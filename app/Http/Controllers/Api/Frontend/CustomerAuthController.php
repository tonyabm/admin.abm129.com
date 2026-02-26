<?php

namespace App\Http\Controllers\Api\Frontend;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Customer;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CustomerAuthController extends Controller
{
    /**
     * 客户/供应商登录
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => '表单验证失败', 'data' => $validator->errors()]);
        }

        $credentials = $request->only('email', 'password');

        // 必须显式指定 api_customer
        if (! $token = auth('api_customer')->attempt($credentials)) {
            return response()->json(['code' => 1002, 'msg' => '客户账号或密码错误', 'data' => null]);
        }

        $customer = auth('api_customer')->user();

        // 检查客户账号是否被禁用 (例如被后台风控拉黑)
        if ($customer->is_active !== 1) {
            auth('api_customer')->logout();
            return response()->json(['code' => 1003, 'msg' => '该账号已被冻结，请联系平台', 'data' => null]);
        }

        return $this->respondWithToken($token);
    }

    /**
     * 客户注册
     */
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|unique:customers',
            'password' => 'required|string|min:6',
            'phone' => 'required|string|unique:customers',
            'company_name' => 'required|string'
        ]);

        if ($validator->fails()) {
            return response()->json(['code' => 1001, 'msg' => '注册验证失败', 'data' => $validator->errors()]);
        }

        $customer = Customer::create([
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'company_name' => $request->company_name,
            'audit_status' => 0, // 新注册默认待审核
            'is_active' => 1
        ]);

        return response()->json([
            'code' => 0,
            'msg' => '注册成功，请等待合规审核',
            'data' => $customer
        ]);
    }

    /**
     * 获取登录客户/供应商信息
     */
    public function profile()
    {
        return response()->json([
            'code' => 0,
            'msg' => 'success',
            'data' => auth('api_customer')->user()
        ]);
    }

    /**
     * 客户退出登录
     */
    public function logout()
    {
        auth('api_customer')->logout();

        return response()->json([
            'code' => 0,
            'msg' => '退出登录成功',
            'data' => null
        ]);
    }

    /**
     * 格式化 Token 响应
     */
    protected function respondWithToken($token)
    {
        return response()->json([
            'code' => 0,
            'msg' => '登录成功',
            'data' => [
                'access_token' => $token,
                'token_type' => 'bearer',
                'expires_in' => auth('api_customer')->factory()->getTTL() * 60
            ]
        ]);
    }
}