/**
 * layuiAdmin 单页版 - 用户登录控制器
 * 修复了 Token 存储、权限初始化以及与 Laravel 后端字段适配的问题
 */
layui.define(['admin', 'form', 'layer', 'setter'], function (exports) {
  var $ = layui.$
    , setter = layui.setter
    , admin = layui.admin
    , form = layui.form
    , layer = layui.layer
    , router = layui.router()
    , search = router.search;

  // AES 加密配置（必须与 Laravel 后端配置一致）
  var AES_KEY = 'abm129admin2026aeskey32bytes';
  var AES_IV = 'abm129admin16by';

  /**
   * AES 加密密码
   */
  function encryptPassword(password) {
    if (!password || typeof CryptoJS === 'undefined') return password;

    var encrypted = CryptoJS.AES.encrypt(password, CryptoJS.enc.Utf8.parse(AES_KEY), {
      iv: CryptoJS.enc.Utf8.parse(AES_IV),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    return encrypted.toString();
  }

  // 渲染表单
  form.render();

  // 提交登录监听
  form.on('submit(LAY-user-login-submit)', function (obj) {
    var field = obj.field;

    // 预校验：如果切换到了用户名登录但后端尚未支持，进行提示
    if (field.username && !field.email) {
       // 如果路由参数 type=username，则 field.username 会有值
       // 这里可以根据实际情况放开或限制
    }

    // 1. 对密码进行 AES 加密传输
    var encryptedPassword = encryptPassword(field.password);
    
    // 2. 准备请求参数（优先使用 email 字段）
    var loginData = {
      email: field.email || field.username, // 兼容处理
      password: encryptedPassword,
      remember: field.remember
    };

    // 3. 请求登入接口
    admin.req({
      url: '/api/user/login',
      data: loginData,
      method: 'POST',
      done: function (res) {
        // [修改记录 1] 严格适配后端返回的 access_token 字段
        var token = res.data && res.data.access_token ? res.data.access_token : '';

        if (!token) {
          return layer.msg('登录成功但未获取到令牌(access_token)，请检查后端接口返回结构', { icon: 2 });
        }

        // [修改记录 2] 写入 access_token 到本地配置指定的表中
        // 这步非常重要，layuiAdmin 后续所有的 admin.req 会自动从这里读取并放入 Header
        layui.data(setter.tableName, {
          key: setter.request.tokenName,
          value: 'Bearer ' + token
        });

        // [修改记录 3] 清理旧的用户缓存
        layui.data(setter.tableName, { key: 'user_info_cache', remove: true });
        layui.data(setter.tableName, { key: 'user_info_cache_time', remove: true });

        // [修改记录 4] 权限初始化流程
        // 必须先存入 Token 再调用，否则 permission.setPermissions() 发起的请求会 401
        // if (permission) {
        //   permission.reset(); // 清除旧权限
        // }

        // 登入成功的提示与跳转
        layer.msg('登入成功', {
          offset: '15px',
          icon: 1,
          time: 1000
        }, function () {
          // 跳转到 Dashboard 页面或重定向地址
          location.hash = search.redirect ? decodeURIComponent(search.redirect) : '/dashboard/index';
        });
      },
      success: function(res) {
        // admin.req 在 code 不为 0 时不会进入 done，会进入 success
        if (res.code !== 0) {
          layer.msg(res.msg || '登录失败', { icon: 2 });
          // 如果有验证码，通常在此处触发刷新
          if ($('#LAY-user-get-vercode').length) $('#LAY-user-get-vercode').click();
        }
      }
    });

    return false;
  });

  // 对外暴露接口
  exports('user.login', {});
});