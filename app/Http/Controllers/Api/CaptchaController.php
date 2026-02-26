<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Mews\Captcha\Captcha;

class CaptchaController extends Controller
{
    /**
     * @var Captcha
     */
    protected $captcha;
    
    // Redis key前缀
    const CAPTCHA_KEY_PREFIX = 'captcha:';
    
    public function __construct(Captcha $captcha)
    {
        $this->captcha = $captcha;
    }
    
    /**
     * 生成图形验证码（使用 mews/captcha）
     */
    public function generate()
    {
        try {
            // 生成随机key
            $captchaKey = Str::random(32);
            
            // 生成验证码（mews/captcha 返回格式）
            $captchaResult = $this->captcha->create('default', true);
            
            // 添加调试日志，记录实际返回格式
            Log::debug('Captcha generation result', [
                'type' => gettype($captchaResult),
                'is_array' => is_array($captchaResult),
                'count' => is_array($captchaResult) ? count($captchaResult) : 0,
                'keys' => is_array($captchaResult) ? array_keys($captchaResult) : null,
                'structure' => is_array($captchaResult) ? $captchaResult : null
            ]);
            
            // 安全地处理返回结果
            if (is_array($captchaResult)) {
                // 处理标准索引数组格式: [验证码文本, base64图片]
                if (isset($captchaResult[0])) {
                    $code = $captchaResult[0];
                    $imgData = isset($captchaResult[1]) ? $captchaResult[1] : null;
                    
                    // 如果第二个参数是数组（根据用户反馈）
                    if (is_array($imgData) && isset($imgData['img'])) {
                        $base64Image = $imgData['img'];
                    } else {
                        // 否则直接使用
                        $base64Image = $imgData;
                    }
                }
                // 处理关联数组格式: ['sensitive' => ..., 'key' => ..., 'img' => ...]
                elseif (isset($captchaResult['img'])) {
                    $base64Image = $captchaResult['img'];
                    $captchaCodeKey = $captchaResult['key'] ?? null;
                    
                    // 获取配置中的加密设置
                    $encrypt = config('captcha.default.encrypt', false);
                    if ($encrypt && !empty($captchaCodeKey)) {
                        // 如果加密启用，尝试解密key
                        try {
                            $code = \Illuminate\Support\Facades\Crypt::decrypt($captchaCodeKey);
                        } catch (\Exception $e) {
                            Log::warning('Failed to decrypt captcha key, using as-is', ['key' => $captchaCodeKey]);
                            $code = $captchaCodeKey;
                        }
                    } else {
                        $code = $captchaCodeKey;
                    }
                } else {
                    Log::error('Captcha generation failed: unexpected format', [
                        'result_type' => gettype($captchaResult),
                        'result' => $captchaResult
                    ]);
                    throw new \Exception('Captcha generation failed: unexpected format');
                }
                
                // 确保所有必要数据存在
                if (empty($code) || empty($base64Image)) {
                    throw new \Exception('Captcha generation failed: missing code or image data');
                }
            } else {
                Log::error('Captcha generation failed: unexpected format', [
                    'result_type' => gettype($captchaResult),
                    'result' => $captchaResult
                ]);
                throw new \Exception('Captcha generation failed: unexpected format');
            }
            
            // 确保base64包含data URI前缀
            if (!str_starts_with($base64Image, 'data:image')) {
                $base64Image = 'data:image/png;base64,' . $base64Image;
            }
            
            // 将验证码存入Redis，有效期10分钟（600秒）
            // 如果code是bcrypt哈希（以$2y$10$开头），则原样存储，否则存储小写
            if (Str::startsWith($code, '$2y$10$')) {
                $valueToStore = $code;
            } else {
                $valueToStore = strtolower($code);
            }
            Cache::put(self::CAPTCHA_KEY_PREFIX . $captchaKey, $valueToStore, 600);
            
            return response()->json([
                'code' => 0,
                'msg' => 'success',
                'data' => [
                    'img' => $base64Image,
                    'key' => $captchaKey
                ]
            ]);
            
        } catch (\Exception $e) {
            Log::error('Captcha generation error: ' . $e->getMessage());

            return response()->json([
                'code' => 500,
                'msg' => '验证码生成失败',
            ]);
        }
    }
    
    /**
     * 验证图形验证码
     */
    public function verify(Request $request)
    {
        try {
            $validator = \Validator::make($request->all(), [
                'key' => 'required|string',
                'captcha' => 'required|string'
            ]);
            
            if ($validator->fails()) {
                return response()->json([
                    'code' => 1001,
                    'msg' => '参数错误'
                ]);
            }
            
            $key = $request->key;
            $captcha = $request->captcha;
            
            // 从Redis获取验证码
            $cachedCode = Cache::get(self::CAPTCHA_KEY_PREFIX . $key);
            
            if (!$cachedCode) {
                return response()->json([
                    'code' => 1002,
                    'msg' => '验证码已过期，请刷新重试'
                ]);
            }
            
            // 验证验证码（不区分大小写）
            // 如果存储的是bcrypt哈希（以$2y$10$开头），则使用password_verify验证
            if (Str::startsWith($cachedCode, '$2y$10$')) {
                // 验证码不区分大小写，将用户输入转为小写后验证
                if (!password_verify(strtolower($captcha), $cachedCode)) {
                    return response()->json([ 
                        'code' => 1003,
                        'msg' => '验证码错误'
                    ]);
                }
            } else {
                // 存储的是明文（小写），直接比较
                if (strtolower($captcha) !== $cachedCode) {
                    return response()->json([ 
                        'code' => 1003,
                        'msg' => '验证码错误'
                    ]);
                }
            }
            
            // 验证成功，删除Redis中的验证码
            Cache::forget(self::CAPTCHA_KEY_PREFIX . $key);
            
            return response()->json([
                'code' => 0,
                'msg' => '验证成功'
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'code' => 500,
                'msg' => '验证失败，请重试'
            ]);
        }
    }
}