<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;

class AesDecrypt
{
    /**
     * 处理传入的请求，自动解密 password 字段
     */
    public function handle(Request $request, Closure $next)
    {
        // 获取加密密钥和IV
        $key = env('AES_KEY', 'abm129admin2026aeskey32bytes');
        $iv = env('AES_IV', 'abm129admin16by');

        // 需要解密的字段
        $fieldsToDecrypt = ['password'];

        foreach ($fieldsToDecrypt as $field) {
            if ($request->has($field)) {
                $encrypted = $request->input($field);

                // 检查是否看起来是加密的字符串（以字母数字组成）
                if (!empty($encrypted) && strlen($encrypted) > 16) {
                    try {
                        // 使用 OpenSSL 进行 AES-256-CBC 解密
                        $decrypted = openssl_decrypt(
                            base64_decode($encrypted),
                            'aes-256-cbc',
                            $key,
                            OPENSSL_RAW_DATA,
                            $iv
                        );

                        // 如果解密成功，替换请求中的值
                        if ($decrypted !== false) {
                            $request->merge([$field => $decrypted]);
                        }
                    } catch (\Exception $e) {
                        // 解密失败时保持原值（可能是明文密码）
                    }
                }
            }
        }

        return $next($request);
    }
}
