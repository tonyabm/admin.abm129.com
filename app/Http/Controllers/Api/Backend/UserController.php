<?php

namespace App\Http\Controllers\Api\Backend;

use App\Http\Controllers\Api\Controller; 
use Illuminate\Http\Request;
use App\Models\Backend\User;
use App\Models\Backend\SysLog;
use App\Models\Permission;
use App\Models\SysEmail;
use App\Jobs\SendVerifyCodeEmail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;




class UserController extends Controller
{
    const LOG_MENU_USER = 4;


    // Redis key前缀

    const VERIFY_CODE_PREFIX = 'verify_code:';
    const LOGIN_ATTEMPTS_PREFIX = 'login_attempts:';
    const LOGIN_LOCKOUT_PREFIX = 'login_lockout:';
    const EMAIL_SEND_LIMIT_PREFIX = 'email_send_limit:';
    const CAPTCHA_PREFIX = 'captcha:';
    const RESET_TOKEN_PREFIX = 'reset_token:';
    
    // 登录锁定配置
    const MAX_LOGIN_ATTEMPTS = 5;      // 最多失败次数
    const LOCKOUT_MINUTES = 15;         // 锁定时间（分钟）
    const VERIFY_CODE_EXPIRE = 600;     // 验证码过期时间（秒）
    const RESET_TOKEN_EXPIRE = 1800;    // 重置凭证过期时间（秒）
    const SEND_LIMIT_EXPIRE = 60;       // 发送频率限制（秒）


    /**
     * 写入操作日志
     */
    private function writeLog($content, $menuId)
    {
        try {
            $operator = '系统';
            $user = auth('api_admin')->user();
            if ($user && !empty($user->name)) {
                $operator = $user->name;
            }

            SysLog::create([
                'content' => $content,
                'operator' => $operator,
                'menu_id' => $menuId
            ]);

        } catch (\Throwable $e) {
            Log::error('写入日志失败：' . $e->getMessage());
        }
    }


    /**
     * 解密密码（AES-256-CBC）
     */
    private function decryptPassword($encrypted)

    {
        if (empty($encrypted) || strlen($encrypted) < 16) {
            return $encrypted; // 不是加密数据，直接返回
        }

        $key = env('AES_KEY', 'abm129admin2026aeskey32bytes');
        $iv = env('AES_IV', 'abm129admin16by');

        try {
            $decrypted = openssl_decrypt(
                base64_decode($encrypted),
                'aes-256-cbc',
                $key,
                OPENSSL_RAW_DATA,
                $iv
            );
            return $decrypted !== false ? $decrypted : $encrypted;
        } catch (\Exception $e) {
            return $encrypted; // 解密失败，返回原值
        }
    }

    /**
     * 检查并处理登录锁定
     */
    private function checkLoginLockout($email)
    {
        $lockKey = self::LOGIN_LOCKOUT_PREFIX . $email;

        $lockedUntil = Redis::get($lockKey);
        if ($lockedUntil && now()->timestamp < $lockedUntil) {
            $remaining = ceil(($lockedUntil - now()->timestamp) / 60);
            return [
                'locked' => true,
                'remaining' => $remaining,
                'msg' => "账号已被锁定，请 {$remaining} 分钟后再试"
            ];
        }

        return ['locked' => false];
    }

    /**
     * 记录登录失败
     */
    private function recordFailedAttempt($email)
    {
        $attemptsKey = self::LOGIN_ATTEMPTS_PREFIX . $email;
        $lockKey = self::LOGIN_LOCKOUT_PREFIX . $email;

        $attempts = Cache::get($attemptsKey, 0) + 1;
        Cache::put($attemptsKey, $attempts, now()->addMinutes(self::LOCKOUT_MINUTES));

        if ($attempts >= self::MAX_LOGIN_ATTEMPTS) {
            Cache::put($lockKey, now()->addMinutes(self::LOCKOUT_MINUTES)->timestamp, now()->addMinutes(self::LOCKOUT_MINUTES));
            Cache::forget($attemptsKey);
            return true; // 已锁定
        }

        return false;
    }

    /**
     * 清除登录失败记录
     */
    private function clearFailedAttempts($email)
    {
        Cache::forget(self::LOGIN_ATTEMPTS_PREFIX . $email);
        Cache::forget(self::LOGIN_LOCKOUT_PREFIX . $email);
    }

    /**
     * 发送邮箱验证码（先验证图形验证码）
     */
    public function getVerifyCode(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'captcha' => 'required|string',
            'key' => 'required|string'
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => '参数不完整']);
        }

        // 验证图形验证码
        $captchaKey = $request->key;
        $captchaValue = $request->captcha;
        $cachedCaptcha = Cache::get(self::CAPTCHA_PREFIX . $captchaKey);
        
        if (!$cachedCaptcha) {
            return response()->json(['code' => 1002, 'msg' => '图形验证码已过期，请刷新重试']);
        }
        
        // 支持 bcrypt 哈希与明文两种验证码存储方式
        if (Str::startsWith($cachedCaptcha, '$2y$10$')) {
            if (!password_verify(strtolower($captchaValue), $cachedCaptcha)) {
                return response()->json(['code' => 1003, 'msg' => '图形验证码错误']);
            }
        } else {
            if (strtolower($captchaValue) !== strtolower($cachedCaptcha)) {
                return response()->json(['code' => 1003, 'msg' => '图形验证码错误']);
            }
        }
        
        // 验证成功，删除图形验证码
        Cache::forget(self::CAPTCHA_PREFIX . $captchaKey);


        $email = $request->email;
        
        // 检查发送频率限制（1分钟内只能发送1次）
        $sendLimitKey = self::EMAIL_SEND_LIMIT_PREFIX . $email;
        if (Cache::has($sendLimitKey)) {
            return response()->json(['code' => 1004, 'msg' => '发送过于频繁，请稍后再试']);
        }

        // 生成6位随机数字验证码
        $code = rand(100000, 999999);

        // 将验证码存入 Redis 缓存，有效期 10 分钟
        Cache::put(self::VERIFY_CODE_PREFIX . $email, $code, now()->addMinutes(10));
        
        // 设置发送频率限制
        Cache::put($sendLimitKey, true, now()->addMinutes(1));

        // 1. 组装邮件内容
        $subject = '系统验证码';
        $content = "【项目管理系统】您的验证码是：{$code}，有效期为10分钟。请勿将此验证码泄露给他人。如非本人操作，请忽略此邮件。";

        // 2. 将邮件内容保存到 sys_emails 表中
        $sysEmail = SysEmail::create([
            'email' => $email,
            'subject' => $subject,
            'content' => $content,
            'status' => 0 // 初始状态：0=队列中
        ]);

        // 3. 将任务推入队列进行异步发送
        SendVerifyCodeEmail::dispatch($sysEmail->id);

        return response()->json([
            'code' => 0,
            'msg' => '验证码发送成功，请查收邮件'
        ]);
    }

    /**
     * 管理员/内部员工注册
     */
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|unique:users',
            'vercode' => 'required|string',
            'password' => 'required|string|min:6|regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/',
            'nickname' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        // 解密密码
        $password = $this->decryptPassword($request->password);

        $email = $request->email;
        $vercode = $request->vercode;

        // 校验 Redis 中的验证码
        $cachedCode = Cache::get(self::VERIFY_CODE_PREFIX . $email);
        
        if (!$cachedCode || $cachedCode != $vercode) {
            return response()->json(['code' => 1002, 'msg' => '验证码错误或已过期']);
        }
        
        // 创建新用户
        $user = User::create([
            'name' => $request->nickname,
            'email' => $email,
            'password' => Hash::make($password),
            'status' => 1,      // 默认启用
            'role_id' => 0,     // 默认无特殊权限，需超管后续分配
            'department' => 'New'
        ]);

        // 注册成功后销毁验证码
        Cache::forget(self::VERIFY_CODE_PREFIX . $email);

        return response()->json([
            'code' => 0,
            'msg' => '注册成功',
            'data' => null
        ]);
    }

    /**
     * 找回密码 / 重置密码
     */
    public function resetPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'vercode' => 'nullable|string',
            'token' => 'nullable|string',
            'password' => 'required|string|min:6|regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        // 解密密码
        $password = $this->decryptPassword($request->password);

        $email = $request->email;
        $vercode = $request->vercode;
        $token = $request->token;

        if (empty($vercode) && empty($token)) {
            return response()->json(['code' => 1001, 'msg' => '验证码或重置凭证不能为空']);
        }

        if (!empty($token)) {
            $tokenEmail = Cache::get(self::RESET_TOKEN_PREFIX . $token);
            if (!$tokenEmail) {
                return response()->json(['code' => 1002, 'msg' => '重置凭证已过期，请重新验证邮箱']);
            }
            if ($tokenEmail !== $email) {
                return response()->json(['code' => 1002, 'msg' => '重置凭证无效']);
            }
            Cache::forget(self::RESET_TOKEN_PREFIX . $token);
        } else {
            // 校验 Redis 中的验证码
            $cachedCode = Cache::get(self::VERIFY_CODE_PREFIX . $email);
            
            if (!$cachedCode || $cachedCode != $vercode) {
                return response()->json(['code' => 1002, 'msg' => '验证码错误或已过期']);
            }

            // 成功后销毁验证码
            Cache::forget(self::VERIFY_CODE_PREFIX . $email);
        }

        // 查询用户是否存在
        $user = User::where('email', $email)->first();
        if (!$user) {
            return response()->json(['code' => 1003, 'msg' => '该邮箱未注册任何账号']);
        }

        // 更新密码
        $user->password = Hash::make($password);
        $user->save();


        return response()->json([
            'code' => 0,
            'msg' => '密码重置成功，请使用新密码登录'
        ]);
    }

    /**
     * 管理员登录
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => '表单验证失败']);
        }

        $email = $request->email;
        $user = User::where('email', $email)->first();

        if ($user && $user->status !== 1) {
            return response()->json(['code' => 1003, 'msg' => '账号已被禁用']);
        }

        // 检查登录锁定
        $lockCheck = $this->checkLoginLockout($email);
        if ($lockCheck['locked']) {
            return response()->json(['code' => 1004, 'msg' => $lockCheck['msg']]);
        }

        // 解密密码
        $password = $this->decryptPassword($request->password);

        $credentials = ['email' => $email, 'password' => $password];

        if (! $token = auth('api_admin')->attempt($credentials)) {
            // 记录失败次数
            $isLocked = $this->recordFailedAttempt($email);
            $attempts = Cache::get(self::LOGIN_ATTEMPTS_PREFIX . $email, 0);

            if ($user) {
                $user->error_times = (int) $user->error_times + 1;
                if ($user->error_times >= 5) {
                    $user->status = 0;
                }
                $user->save();

                if ($user->status === 0) {
                    return response()->json(['code' => 1003, 'msg' => '账号已被禁用']);
                }
            }

            if ($isLocked) {
                return response()->json(['code' => 1004, 'msg' => '密码错误次数过多，账号已锁定15分钟']);
            }
            return response()->json(['code' => 1002, 'msg' => '账号或密码错误']);
        }

        // 登录成功，清除失败记录
        $this->clearFailedAttempts($email);

        $user = auth('api_admin')->user();

        if ($user->status !== 1) {
            auth('api_admin')->logout();
            return response()->json(['code' => 1003, 'msg' => '账号已被禁用']);
        }

        if ((int) $user->error_times > 0) {
            $user->error_times = 0;
            $user->save();
        }

        return response()->json([
            'code' => 0,
            'msg' => '登录成功',
            'data' => [
                'access_token' => $token,
                'token_type' => 'bearer',
                'expires_in' => auth('api_admin')->factory()->getTTL() * 60 * 24
            ]
        ]);
    }


    /**
     * 获取当前用户信息
     */
    public function info()
    {
        return response()->json([
            'code' => 0,
            'msg' => 'success',
            'data' => auth('api_admin')->user()
        ]);
    }

    /**
     * 退出登录
     */
    public function logout()
    {
        auth('api_admin')->logout();
        return response()->json(['code' => 0, 'msg' => '退出成功']);
    }

    // 预留接口，适配前端其它资料修改操作
    public function verifyCode(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'vercode' => 'required|string'
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $email = $request->email;
        $vercode = $request->vercode;

        // 校验 Redis 中的验证码
        $cachedCode = Cache::get(self::VERIFY_CODE_PREFIX . $email);
        if (!$cachedCode || $cachedCode != $vercode) {
            return response()->json(['code' => 1002, 'msg' => '验证码错误或已过期']);
        }

        $token = Str::random(40);
        Cache::put(self::RESET_TOKEN_PREFIX . $token, $email, now()->addSeconds(self::RESET_TOKEN_EXPIRE));

        // 验证成功后销毁验证码
        Cache::forget(self::VERIFY_CODE_PREFIX . $email);

        return response()->json([
            'code' => 0,
            'msg' => '验证成功',
            'data' => ['token' => $token]
        ]);
    }

    public function changePw(Request $request) { return response()->json(['code' => 0, 'msg' => 'mock']); }
    public function save(Request $request) { return response()->json(['code' => 0, 'msg' => 'mock']); }
    public function avatarUpload(Request $request) { return response()->json(['code' => 0, 'msg' => 'mock']); }

    /**
     * 获取当前登录用户的权限列表
     */
    public function permissions(Request $request)
    {
        $user = $request->user();

        if ($user) {
            $user->ensureRoleFromRoleId();
        }

        // 如果是超级管理员，通常返回所有权限或特定标识
        if ($user && $user->hasRole('super-admin')) {
            return response()->json([
                'code' => 0,
                'data' => ['*:*:*'] // 或者返回具体的权限名集合
            ]);
        }

        // 获取 Spatie 权限名集合
        $permissions = $user->getAllPermissions()->pluck('name');

        return response()->json([
            'code' => 0,
            'data' => $permissions
        ]);
    }

    /**
     * 后台用户列表（用于 Layui 表格）
     */
    public function list(Request $request)
    {
        $query = User::query();

        $name = trim((string) $request->get('name', $request->get('username', '')));
        $email = trim((string) $request->get('email', ''));
        $status = $request->get('status', null);

        if ($name !== '') {
            $query->where('name', 'like', '%' . $name . '%');
        }

        if ($email !== '') {
            $query->where('email', 'like', '%' . $email . '%');
        }

        if ($status !== null && $status !== '') {
            $query->where('status', (int) $status);
        }

        $limit = (int) $request->get('limit', 10);
        $page = (int) $request->get('page', 1);

        $users = $query->orderByDesc('id')->paginate($limit, ['*'], 'page', $page);

        return $this->layuiTableResponse($users->items(), $users->total(), 'success');
    }

    /**
     * 获取用户详情
     */
    public function detail($id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['code' => 1004, 'msg' => '用户不存在']);
        }

        return response()->json([
            'code' => 0,
            'msg' => 'success',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'status' => $user->status,
                'error_times' => $user->error_times
            ]
        ]);
    }

    /**
     * 新增用户
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:50',
            'email' => 'required|email|unique:users,email',
            'phone' => 'nullable|string|max:20',
            'password' => 'required|string|min:6',
            'status' => 'nullable|integer|in:0,1',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $password = $this->decryptPassword($request->password);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($password),
            'status' => $request->get('status', 1),
            'role_id' => 0,
            'error_times' => 0
        ]);

        $this->writeLog('新增用户：' . $user->name . '(' . $user->email . ')', self::LOG_MENU_USER);

        return response()->json([
            'code' => 0,
            'msg' => '创建成功',
            'data' => $user
        ]);
    }


    /**
     * 编辑用户（仅允许修改邮箱与手机号）
     */
    public function update(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|unique:users,email,' . $id,
            'phone' => 'nullable|string|max:20'
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json(['code' => 1004, 'msg' => '用户不存在']);
        }

        $user->email = $request->email;
        $user->phone = $request->phone;
        $user->save();

        $this->writeLog('编辑用户：' . $user->name . '(' . $user->email . ')', self::LOG_MENU_USER);

        return response()->json(['code' => 0, 'msg' => '更新成功']);

    }

    /**
     * 重置用户密码
     */
    public function resetUserPassword(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'password' => 'required|string|min:6|regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/'
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json(['code' => 1004, 'msg' => '用户不存在']);
        }

        $password = $this->decryptPassword($request->password);
        $user->password = Hash::make($password);
        if (!$user->save()) {
            return response()->json(['code' => 1005, 'msg' => '修改失败']);
        }

        $this->writeLog('修改用户密码：' . $user->name . '(' . $user->email . ')', self::LOG_MENU_USER);

        return response()->json(['code' => 0, 'msg' => '密码已更新']);

    }


    /**
     * 解封用户
     */
    public function unlock($id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['code' => 1004, 'msg' => '用户不存在']);
        }

        $user->error_times = 0;
        $user->status = 1;
        $user->save();

        $this->writeLog('解封用户：' . $user->name . '(' . $user->email . ')', self::LOG_MENU_USER);

        return response()->json(['code' => 0, 'msg' => '解封成功']);

    }

    /**
     * 用户操作日志列表
     */
    public function logs(Request $request)
    {
        $limit = (int) $request->get('limit', 10);
        $page = (int) $request->get('page', 1);

        $query = SysLog::query()->where('menu_id', self::LOG_MENU_USER);

        $logs = $query->orderByDesc('id')->paginate($limit, ['*'], 'page', $page);


          return $this->layuiTableResponse($logs->items(), $logs->total(), 'success');
    }


    public function can(Request $request)

    {
        $jump = $request->get('jump');
        if ($jump) {

            if($jump == 'set/user/info')
            {
                return $this->successResponse('Validated!', true);
            }

            $permission = Permission::query()->where('jump', $jump)->first();

            // 权限不存在时，默认返回 false
            $resWhenNoPermission = true;
            if (!$permission) {
                Log::info(["没找到该权限记录", $jump]);
                return $this->successResponse('Validated!', $resWhenNoPermission);
            }
            /**
             * @var User $auth
             */
            $auth = Auth::guard('api')->user();


            #Log::info(["找到权限记录", $jump, $auth->username, $auth->can($permission->name)]);

            return $this->successResponse('Validated!', $auth->can($permission->name));
        }
        return $this->successResponse('No Permission!', false);
    }

}