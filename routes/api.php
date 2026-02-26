<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

// ==========================================
// 0. Captcha 验证码路由 (无需鉴权)
// ==========================================
Route::prefix('captcha')->namespace('Api')->group(function() {
    Route::get('/', 'CaptchaController@generate')->name('captcha.generate');
    Route::post('/verify', 'CaptchaController@verify')->name('captcha.verify');
});

// mews/captcha 内置路由
Route::get('captcha/image', function() {
    return captcha('default');
})->name('captcha.image');


Route::group(['prefix' => 'menus', 'middleware' => ['api', 'auth:api_admin']], function () {
    Route::get('/', 'Api\Backend\MenuController@getMenus');
});

// ==========================================
// 1. Backend 管理员鉴权路由组 (指向 Api\Backend 命名空间)
// ==========================================
Route::prefix('user')->namespace('Api\Backend')->group(function() {
    // 开放接口 (无需 Token)
    Route::post('login', 'UserController@login')->name('user.login');
    Route::post('register', 'UserController@register')->name('user.register');
    Route::post('getVerifyCode', 'UserController@getVerifyCode')->name('user.getVerifyCode');
    Route::post('verifyCode', 'UserController@verifyCode')->name('user.verifyCode');
    Route::post('resetPassword', 'UserController@resetPassword')->name('user.resetPassword');

    // 保护接口 (需携带 Bearer Token)
    Route::middleware('auth:api_admin')->group(function() {
        Route::get('info', 'UserController@info')->name('user.info');
        Route::post('logout', 'UserController@logout')->name('user.logout');
        Route::post('changepw', 'UserController@changePw')->name('user.changepw');
        Route::post('save', 'UserController@save')->name('user.save');

        Route::get('permissions', 'UserController@permissions');

        // 判断当前登录用户是否有指定权限
        Route::post('can', 'UserController@can')->name('user.can');
    });
});

// ==========================================
// 2. 后台管理 set 路由组（全部需要 auth:api_admin）
// 包含：用户管理 / 角色管理 / 权限管理
// ==========================================
Route::prefix('set')->namespace('Api\Backend')->middleware('auth:api_admin')->group(function () {

    // ------------------------------------------
    // 2.1 用户管理
    // ------------------------------------------
    Route::get('users',                   'UserController@list');
    Route::post('users',                  'UserController@store');
    Route::get('users/logs',              'UserController@logs');       // 注意：须在 {id} 路由前
    Route::get('users/{id}',              'UserController@detail');
    Route::put('users/{id}',              'UserController@update');
    Route::post('users/{id}/unlock',      'UserController@unlock');
    Route::post('users/{id}/password',    'UserController@resetUserPassword');

    // ------------------------------------------
    // 2.2 角色管理
    // GET    /api/set/roles              列表（分页）
    // GET    /api/set/roles/all          全部角色（不分页，用于下拉）
    // POST   /api/set/roles              新增
    // GET    /api/set/roles/{role}       详情（含 permissions）
    // PUT    /api/set/roles/{role}       更新
    // DELETE /api/set/roles/{role}       删除
    // POST   /api/set/roles/{role}/permissions  同步角色权限
    // ------------------------------------------
    Route::get('roles/all',                     'RoleController@all');      // 须在 {role} 前
    Route::get('roles',                         'RoleController@index');
    Route::post('roles',                        'RoleController@store');
    Route::get('roles/{role}',                  'RoleController@show');
    Route::put('roles/{role}',                  'RoleController@update');
    Route::delete('roles/{role}',               'RoleController@destroy');
    Route::post('roles/{role}/permissions',     'RoleController@permissions');

    // ------------------------------------------
    // 2.3 权限管理
    // GET    /api/set/permissions           列表（分页，支持 ?pid=0 按层级过滤）
    // GET    /api/set/permissions/tree      权限树（递归，用于下拉和分配弹窗）
    // POST   /api/set/permissions           新增
    // GET    /api/set/permissions/{permission}   详情
    // PUT    /api/set/permissions/{permission}   更新
    // DELETE /api/set/permissions/{permission}   删除（递归删除子节点）
    // ------------------------------------------
    Route::get('permissions/tree',              'PermissionController@tree');   // 须在 {permission} 前
    Route::get('permissions',                   'PermissionController@index');
    Route::post('permissions',                  'PermissionController@store');
    Route::get('permissions/{permission}',      'PermissionController@show');
    Route::put('permissions/{permission}',      'PermissionController@update');
    Route::delete('permissions/{permission}',   'PermissionController@destroy');
});

// ==========================================
// 3. Frontend 外部客户鉴权路由组 (指向 Api\Frontend 命名空间)
// ==========================================
Route::prefix('customer')->namespace('Api\Frontend')->group(function() {
    // 开放接口
    Route::post('login', 'CustomerAuthController@login')->name('customer.login');
    Route::post('register', 'CustomerAuthController@register')->name('customer.register');
    
    // 保护接口
    Route::middleware('auth:api_customer')->group(function() {
        Route::get('profile', 'CustomerAuthController@profile')->name('customer.profile');
        Route::post('logout', 'CustomerAuthController@logout')->name('customer.logout');
    });
});