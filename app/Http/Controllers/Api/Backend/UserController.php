<?php

namespace App\Http\Controllers\Api\Backend;

use App\Http\Controllers\Api\Controller;
use Illuminate\Http\Request;
use App\Models\Backend\User;
use App\Models\Backend\SysLog;
use App\Models\Permission;
use App\Models\SysEmail;
use App\Jobs\SendVerifyCodeEmail;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;


class UserController extends Controller
{
    const LOG_MENU_USER = 4;

    // 缓存 key 前缀
    const VERIFY_CODE_PREFIX    = 'verify_code:';
    const LOGIN_ATTEMPTS_PREFIX = 'login_attempts:';
    const LOGIN_LOCKOUT_PREFIX  = 'login_lockout:';
    const EMAIL_SEND_LIMIT_PREFIX = 'email_send_limit:';
    const CAPTCHA_PREFIX        = 'captcha:';
    const RESET_TOKEN_PREFIX    = 'reset_token:';

    // 登录锁定配置
    const MAX_LOGIN_ATTEMPTS = 5;       // 最多失败次数
    const LOCKOUT_MINUTES    = 15;      // 锁定时间（分钟）
    const VERIFY_CODE_EXPIRE = 600;     // 验证码过期时间（秒）
    const RESET_TOKEN_EXPIRE = 1800;    // 重置凭证过期时间（秒）
    const SEND_LIMIT_EXPIRE  = 60;      // 发送频率限制（秒）


    // =========================================================
    //  私有辅助方法
    // =========================================================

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
                'content'  => $content,
                'operator' => $operator,
                'menu_id'  => $menuId,
            ]);
        } catch (\Throwable $e) {
            Log::error('写入日志失败：' . $e->getMessage());
        }
    }

    /**
     * 解密密码（AES-256-CBC）
     *
     * 前端使用 CryptoJS.AES.encrypt(password, key, {iv, mode:CBC, padding:Pkcs7})
     * CryptoJS 默认输出 Base64 字符串，后端对应 openssl_decrypt + OPENSSL_RAW_DATA
     */
    private function decryptPassword($encrypted)
    {
        if (empty($encrypted) || strlen($encrypted) < 16) {
            return $encrypted;
        }

        // [修复] 不在代码中硬编码密钥默认值，必须通过 .env 配置
        $key = env('AES_KEY');
        $iv  = env('AES_IV');

        if (empty($key) || empty($iv)) {
            Log::error('AES_KEY 或 AES_IV 未在 .env 中配置');
            return $encrypted;
        }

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
            Log::warning('密码解密失败：' . $e->getMessage());
            return $encrypted;
        }
    }

    /**
     * 检查登录是否被 Cache 锁定
     *
     * [修复] 原代码误用未引入的 Redis Facade，统一改用 Cache Facade
     */
    private function checkLoginLockout($email)
    {
        $lockKey     = self::LOGIN_LOCKOUT_PREFIX . $email;
        $lockedUntil = Cache::get($lockKey);   // [修复] Redis::get → Cache::get

        if ($lockedUntil && now()->timestamp < (int) $lockedUntil) {
            $remaining = (int) ceil(((int) $lockedUntil - now()->timestamp) / 60);
            return [
                'locked'    => true,
                'remaining' => $remaining,
                'msg'       => "账号已被锁定，请 {$remaining} 分钟后再试",
            ];
        }

        return ['locked' => false];
    }

    /**
     * 记录登录失败次数，达到上限时写入 Cache 锁定
     */
    private function recordFailedAttempt($email)
    {
        $attemptsKey = self::LOGIN_ATTEMPTS_PREFIX . $email;
        $lockKey     = self::LOGIN_LOCKOUT_PREFIX  . $email;

        $attempts = Cache::get($attemptsKey, 0) + 1;
        Cache::put($attemptsKey, $attempts, now()->addMinutes(self::LOCKOUT_MINUTES));

        if ($attempts >= self::MAX_LOGIN_ATTEMPTS) {
            Cache::put(
                $lockKey,
                now()->addMinutes(self::LOCKOUT_MINUTES)->timestamp,
                now()->addMinutes(self::LOCKOUT_MINUTES)
            );
            Cache::forget($attemptsKey);
            return true; // 本次触发锁定
        }

        return false;
    }

    /**
     * 登录成功或管理员解封后清除失败计数与锁定标记
     */
    private function clearFailedAttempts($email)
    {
        Cache::forget(self::LOGIN_ATTEMPTS_PREFIX . $email);
        Cache::forget(self::LOGIN_LOCKOUT_PREFIX  . $email);
    }


    // =========================================================
    //  公开接口（无需 Token）
    // =========================================================

    /**
     * 发送邮箱验证码（先校验图形验证码）
     */
    public function getVerifyCode(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email'   => 'required|email',
            'captcha' => 'required|string',
            'key'     => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => '参数不完整']);
        }

        // 校验图形验证码
        $captchaKey   = $request->key;
        $captchaValue = $request->captcha;
        $cachedCaptcha = Cache::get(self::CAPTCHA_PREFIX . $captchaKey);

        if (!$cachedCaptcha) {
            return response()->json(['code' => 1002, 'msg' => '图形验证码已过期，请刷新重试']);
        }

        $valid = Str::startsWith($cachedCaptcha, '$2y$')
            ? password_verify(strtolower($captchaValue), $cachedCaptcha)
            : strtolower($captchaValue) === strtolower($cachedCaptcha);

        if (!$valid) {
            return response()->json(['code' => 1003, 'msg' => '图形验证码错误']);
        }

        // 验证通过后立即删除图形验证码，防止重复使用
        Cache::forget(self::CAPTCHA_PREFIX . $captchaKey);

        $email = $request->email;

        // 发送频率限制（1 分钟内只允许发送 1 次）
        $sendLimitKey = self::EMAIL_SEND_LIMIT_PREFIX . $email;
        if (Cache::has($sendLimitKey)) {
            return response()->json(['code' => 1004, 'msg' => '发送过于频繁，请稍后再试']);
        }

        // 生成 6 位随机数字验证码
        $code = rand(100000, 999999);

        Cache::put(self::VERIFY_CODE_PREFIX . $email, $code, now()->addMinutes(10));
        Cache::put($sendLimitKey, true, now()->addMinutes(1));

        $subject = '系统验证码';
        $content = "【项目管理系统】您的验证码是：{$code}，有效期为10分钟。请勿将此验证码泄露给他人。如非本人操作，请忽略此邮件。";

        $sysEmail = SysEmail::create([
            'email'   => $email,
            'subject' => $subject,
            'content' => $content,
            'status'  => 0,
        ]);

        SendVerifyCodeEmail::dispatch($sysEmail->id);

        return response()->json(['code' => 0, 'msg' => '验证码发送成功，请查收邮件']);
    }

    /**
     * 管理员 / 内部员工注册
     */
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email'    => 'required|email|unique:users',
            'vercode'  => 'required|string',
            'password' => 'required|string|min:6|regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/',
            'nickname' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $email   = $request->email;
        $vercode = $request->vercode;

        // 先校验验证码，再解密密码
        $cachedCode = Cache::get(self::VERIFY_CODE_PREFIX . $email);
        if (!$cachedCode || (string) $cachedCode !== (string) $vercode) {
            return response()->json(['code' => 1002, 'msg' => '验证码错误或已过期']);
        }

        $password = $this->decryptPassword($request->password);

        User::create([
            'name'       => $request->nickname,
            'email'      => $email,
            'password'   => Hash::make($password),
            'status'     => 1,
            'role_id'    => 0,
            'department' => 'New',
        ]);

        // 注册成功后销毁验证码与发送频率限制
        Cache::forget(self::VERIFY_CODE_PREFIX    . $email);
        Cache::forget(self::EMAIL_SEND_LIMIT_PREFIX . $email);

        return response()->json(['code' => 0, 'msg' => '注册成功', 'data' => null]);
    }

    /**
     * 找回密码 —— 第一步：校验邮箱验证码，返回一次性重置 Token
     *
     * 前端 forget.js 调用 POST /api/user/verifyCode，成功后凭 token 跳转重置密码页
     */
    public function verifyCode(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email'   => 'required|email',
            'vercode' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $email   = $request->email;
        $vercode = $request->vercode;

        // [修复] 先确认用户存在，避免消耗验证码后告知"邮箱未注册"
        $user = User::where('email', $email)->first();
        if (!$user) {
            return response()->json(['code' => 1003, 'msg' => '该邮箱未注册任何账号']);
        }

        $cachedCode = Cache::get(self::VERIFY_CODE_PREFIX . $email);
        if (!$cachedCode || (string) $cachedCode !== (string) $vercode) {
            return response()->json(['code' => 1002, 'msg' => '验证码错误或已过期']);
        }

        // 生成一次性重置 Token
        $token = Str::random(40);
        Cache::put(
            self::RESET_TOKEN_PREFIX . $token,
            $email,
            now()->addSeconds(self::RESET_TOKEN_EXPIRE)
        );

        // 验证成功后销毁验证码
        Cache::forget(self::VERIFY_CODE_PREFIX . $email);

        return response()->json([
            'code' => 0,
            'msg'  => '验证成功',
            'data' => ['token' => $token],
        ]);
    }

    /**
     * 找回密码 —— 第二步：凭重置 Token 或验证码提交新密码
     */
    public function resetPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email'    => 'required|email',
            'vercode'  => 'nullable|string',
            'token'    => 'nullable|string',
            'password' => 'required|string|min:6|regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $email   = $request->email;
        $vercode = $request->vercode;
        $token   = $request->token;

        if (empty($vercode) && empty($token)) {
            return response()->json(['code' => 1001, 'msg' => '验证码或重置凭证不能为空']);
        }

        // [修复] 先查用户是否存在，再消耗 token/验证码
        $user = User::where('email', $email)->first();
        if (!$user) {
            return response()->json(['code' => 1003, 'msg' => '该邮箱未注册任何账号']);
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
            $cachedCode = Cache::get(self::VERIFY_CODE_PREFIX . $email);
            if (!$cachedCode || (string) $cachedCode !== (string) $vercode) {
                return response()->json(['code' => 1002, 'msg' => '验证码错误或已过期']);
            }
            Cache::forget(self::VERIFY_CODE_PREFIX . $email);
        }

        $password       = $this->decryptPassword($request->password);
        $user->password = Hash::make($password);
        $user->save();

        return response()->json(['code' => 0, 'msg' => '密码重置成功，请使用新密码登录']);
    }

    /**
     * 管理员登录
     *
     * 修复列表：
     *  1. checkLoginLockout 原使用未引入的 Redis Facade，已统一为 Cache
     *  2. 登录失败逻辑中 status===0 的 return 会让 isLocked 分支永远不可达，已重排顺序
     *  3. expires_in 改为读取 JWT 配置的实际 TTL，不再硬编码
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => '表单验证失败']);
        }

        $email = $request->email;

        // 检查 Cache 锁定（优先，避免继续走数据库）
        $lockCheck = $this->checkLoginLockout($email);
        if ($lockCheck['locked']) {
            return response()->json(['code' => 1004, 'msg' => $lockCheck['msg']]);
        }

        // 先查用户，统一在用户不存在时也进行失败计数，防止邮箱枚举
        $user = User::where('email', $email)->first();

        // 账号禁用检查（在密码校验之前，节省解密开销）
        if ($user && $user->status !== 1) {
            return response()->json(['code' => 1003, 'msg' => '账号已被禁用']);
        }

        // 解密并尝试登录
        $password    = $this->decryptPassword($request->password);
        $credentials = ['email' => $email, 'password' => $password];

        if (!$token = auth('api_admin')->attempt($credentials)) {
            // ---- 登录失败处理 ----

            // 1. Cache 失败计数（并判断是否触发锁定）
            $isLocked = $this->recordFailedAttempt($email);

            // 2. 同步到数据库 error_times（仅当用户存在时）
            if ($user) {
                $user->error_times = (int) $user->error_times + 1;
                if ($user->error_times >= self::MAX_LOGIN_ATTEMPTS) {
                    $user->status = 0;
                }
                $user->save();
            }

            // [修复] 先返回锁定提示，再返回禁用提示，避免 status=0 之后的 isLocked 分支不可达
            if ($isLocked || ($user && $user->status === 0)) {
                return response()->json(['code' => 1004, 'msg' => '密码错误次数过多，账号已锁定15分钟']);
            }

            // 统一错误信息，防止用户枚举
            return response()->json(['code' => 1002, 'msg' => '账号或密码错误']);
        }

        // ---- 登录成功 ----
        $this->clearFailedAttempts($email);

        $authUser = auth('api_admin')->user();

        // 二次确认账号状态（防止 JWT attempt 与数据库状态竞态）
        if ($authUser->status !== 1) {
            auth('api_admin')->logout();
            return response()->json(['code' => 1003, 'msg' => '账号已被禁用']);
        }

        // 清空数据库失败次数
        if ((int) $authUser->error_times > 0) {
            $authUser->error_times = 0;
            $authUser->save();
        }

        // [修复] expires_in 读取 JWT 配置的实际 TTL，不再硬编码 86400
        $ttl = auth('api_admin')->factory()->getTTL() * 60;

        return response()->json([
            'code' => 0,
            'msg'  => '登录成功',
            'data' => [
                'access_token' => $token,
                'token_type'   => 'bearer',
                'expires_in'   => $ttl,
            ],
        ]);
    }

    /**
     * 获取当前登录用户信息
     */
    public function info()
    {
        return response()->json([
            'code' => 0,
            'msg'  => 'success',
            'data' => auth('api_admin')->user(),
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


    // =========================================================
    //  保护接口（需 Bearer Token）
    // =========================================================

    /**
     * 获取当前登录用户的权限列表
     */
    public function permissions(Request $request)
    {
        /** @var User $user */
        $user = $request->user();

        if ($user) {
            $user->ensureRoleFromRoleId();
        }

        if ($user && $user->hasRole('super-admin')) {
            return response()->json(['code' => 0, 'data' => ['*:*:*']]);
        }

        $permissions = $user ? $user->getAllPermissions()->pluck('name') : [];

        return response()->json(['code' => 0, 'data' => $permissions]);
    }

    /**
     * 判断当前登录用户是否拥有某个前端路由对应的权限
     *
     * [修复] Auth::guard('api') 改为 auth('api_admin')，与本控制器统一的 guard 保持一致
     */
    public function can(Request $request)
    {
        $jump = $request->get('jump');

        if (!$jump) {
            return $this->successResponse('No Permission!', false);
        }

        // 个人信息页默认放行
        if ($jump === 'set/user/info') {
            return $this->successResponse('Validated!', true);
        }

        $permission = Permission::query()->where('jump', $jump)->first();

        if (!$permission) {
            Log::info(['没找到该权限记录', $jump]);
            return $this->successResponse('Validated!', true);
        }

        /** @var User $auth */
        $auth = auth('api_admin')->user();   // [修复] Auth::guard('api') → auth('api_admin')

        return $this->successResponse('Validated!', $auth->can($permission->name));
    }

    /**
     * 修改当前登录用户密码（占位，待实现）
     */
    public function changePw(Request $request)
    {
        return response()->json(['code' => 0, 'msg' => 'mock']);
    }

    /**
     * 保存当前登录用户资料（占位，待实现）
     */
    public function save(Request $request)
    {
        return response()->json(['code' => 0, 'msg' => 'mock']);
    }

    /**
     * 头像上传（占位，待实现）
     */
    public function avatarUpload(Request $request)
    {
        return response()->json(['code' => 0, 'msg' => 'mock']);
    }


    // =========================================================
    //  后台用户管理接口（需 Bearer Token，建议路由单独加权限中间件）
    // =========================================================

    /**
     * 后台用户列表（供 Layui 表格使用）
     */
    public function list(Request $request)
    {
        $query = User::query();

        $name   = trim((string) $request->get('name', $request->get('username', '')));
        $email  = trim((string) $request->get('email', ''));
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
        $page  = (int) $request->get('page', 1);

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
            'msg'  => 'success',
            'data' => [
                'id'          => $user->id,
                'name'        => $user->name,
                'email'       => $user->email,
                'phone'       => $user->phone,
                'status'      => $user->status,
                'error_times' => $user->error_times,
            ],
        ]);
    }

    /**
     * 新增用户
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name'     => 'required|string|max:50',
            'email'    => 'required|email|unique:users,email',
            'phone'    => 'nullable|string|max:20',
            'password' => 'required|string|min:6',
            'status'   => 'nullable|integer|in:0,1',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $password = $this->decryptPassword($request->password);

        $user = User::create([
            'name'        => $request->name,
            'email'       => $request->email,
            'phone'       => $request->phone,
            'password'    => Hash::make($password),
            'status'      => $request->get('status', 1),
            'role_id'     => 0,
            'error_times' => 0,
        ]);

        $this->writeLog('新增用户：' . $user->name . '(' . $user->email . ')', self::LOG_MENU_USER);

        return response()->json(['code' => 0, 'msg' => '创建成功', 'data' => $user]);
    }

    /**
     * 编辑用户（仅允许修改邮箱与手机号）
     */
    public function update(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|unique:users,email,' . $id,
            'phone' => 'nullable|string|max:20',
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
     * 管理员重置指定用户密码
     */
    public function resetUserPassword(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'password' => 'required|string|min:6|regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => $validator->errors()->first()]);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json(['code' => 1004, 'msg' => '用户不存在']);
        }

        $password       = $this->decryptPassword($request->password);
        $user->password = Hash::make($password);

        if (!$user->save()) {
            return response()->json(['code' => 1005, 'msg' => '修改失败']);
        }

        $this->writeLog('修改用户密码：' . $user->name . '(' . $user->email . ')', self::LOG_MENU_USER);

        return response()->json(['code' => 0, 'msg' => '密码已更新']);
    }

    /**
     * 解封用户
     *
     * [修复] 同时清除 Cache 锁定记录，否则解封后用户仍被 Cache 拦截
     */
    public function unlock($id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['code' => 1004, 'msg' => '用户不存在']);
        }

        $user->error_times = 0;
        $user->status      = 1;
        $user->save();

        // [修复] 必须同时清除 Cache 里的锁定与失败计数，否则解封无效
        $this->clearFailedAttempts($user->email);

        $this->writeLog('解封用户：' . $user->name . '(' . $user->email . ')', self::LOG_MENU_USER);

        return response()->json(['code' => 0, 'msg' => '解封成功']);
    }

    /**
     * 用户操作日志列表
     */
    public function logs(Request $request)
    {
        $limit = (int) $request->get('limit', 10);
        $page  = (int) $request->get('page', 1);

        $logs = SysLog::query()
            ->where('menu_id', self::LOG_MENU_USER)
            ->orderByDesc('id')
            ->paginate($limit, ['*'], 'page', $page);

        return $this->layuiTableResponse($logs->items(), $logs->total(), 'success');
    }
}