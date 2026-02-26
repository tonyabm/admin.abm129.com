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
// 1.5 后台用户管理（管理员列表等）
// ==========================================
Route::prefix('set')->namespace('Api\Backend')->middleware('auth:api_admin')->group(function() {
    Route::get('users', 'UserController@list');
    Route::post('users', 'UserController@store');
    Route::get('users/logs', 'UserController@logs');
    Route::get('users/{id}', 'UserController@detail');
    Route::put('users/{id}', 'UserController@update');
    Route::post('users/{id}/unlock', 'UserController@unlock');
    Route::post('users/{id}/password', 'UserController@resetUserPassword');
    
});


// ==========================================
// 2. Frontend 外部客户鉴权路由组 (指向 Api\Frontend 命名空间)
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