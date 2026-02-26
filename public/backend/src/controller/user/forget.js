layui.define(['admin', 'form', 'abm', 'layer', 'setter', 'jquery'], function (exports) {
  var $ = layui.$
    , setter = layui.setter
    , admin = layui.admin
    , abm = layui.abm
    , form = layui.form
    , layer = layui.layer
    , router = layui.router();

  // AES 加密配置（需与后端一致）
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

  form.render();

  // 加载图形验证码
  function loadCaptcha() {
    $.get(setter.baseServer + 'api/captcha?t=' + Date.now(), function (res) {
      if (res.code === 0 && res.data && res.data.img) {
        $('#LAY-user-get-vercode').attr('src', res.data.img);
        $('#LAY-user-login-key').val(res.data.key);
        $('#LAY-user-login-captcha').val('');
      } else {
        layer.msg('验证码加载失败，请刷新页面重试');
      }
    }).fail(function () {
      layer.msg('验证码请求失败，请检查网络连接');
    });
  }

  // 点击刷新验证码
  $('#LAY-user-get-vercode').on('click', function () {
    loadCaptcha();
  });

  //发送邮箱验证码
  admin.sendEmailAuthCode({
    elem: '#LAY-user-forget-getsmscode'
    , elemEmail: '#LAY-user-login-email'
    , elemCaptcha: '#LAY-user-login-captcha'
    , elemVercode: '#LAY-user-login-smscode'
    , elemKey: '#LAY-user-login-key'
    , ajax: {
      url: setter.baseServer + 'api/user/getVerifyCode',
      type: 'POST',
      success: function () {
        loadCaptcha();
      }
    }
  });

  //找回密码下一步（验证邮箱和验证码）
  form.on('submit(LAY-user-forget-submit)', function (obj) {
    var field = obj.field;

    //请求接口验证邮箱和验证码
    admin.req({
      url: setter.baseServer + 'api/user/verifyCode'
      , data: {
        email: field.email,
        vercode: field.vercode
      }
      , method: 'POST'
      , done: function (res) {
        if (res.code === 0) {
          var resetToken = res.data && res.data.token ? res.data.token : '';
          if (!resetToken) {
            layer.msg('验证成功，但未获取重置凭证，请重新获取验证码');
            loadCaptcha();
            return;
          }
          // 验证成功，跳转到重置密码页面，使用 encodeURIComponent 处理可能包含特殊符号的参数
          location.hash = '/user/forget/type=resetpass/email=' + encodeURIComponent(field.email) + '/token=' + encodeURIComponent(resetToken);
        } else {
          layer.msg(res.msg);
          // 刷新验证码
          loadCaptcha();
        }
      }
    });

    return false;
  });

  //重置密码
  form.on('submit(LAY-user-forget-resetpass)', function (obj) {
    var field = obj.field;

    // 双重保险：确保传递给后端的是解码后的正确邮箱与 Token 字符
    var submitEmail = decodeURIComponent(field.email || '');
    var submitToken = decodeURIComponent(field.token || '');

    //确认密码
    if (field.password !== field.repassword) {
      return layer.msg('两次输入的密码不一致，请重新输入');
    }

    // 密码强度检查（至少包含大小写字母和数字）
    if (field.password.length < 6) {
      return layer.msg('密码长度至少为6位', { icon: 2 });
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(field.password)) {
      return layer.msg('密码需至少包含大写字母、小写字母和数字', { icon: 2 });
    }

    // 对密码进行 AES 加密传输
    var encryptedPassword = encryptPassword(field.password);

    //请求接口重置密码
    admin.req({
      url: setter.baseServer + 'api/user/resetPassword'
      , data: {
        email: submitEmail,
        token: submitToken,
        password: encryptedPassword
      }
      , method: 'POST'
      , done: function (res) {
        if (res.code === 0) {
          layer.msg(res.msg, {
            offset: '15px'
            , icon: 1
            , time: 1500
          }, function () {
            location.hash = '/user/login'; //跳转到登入页
          });
        } else {
          layer.msg(res.msg, { icon: 2 });
        }
      }
    });

    return false;
  });

  // 初始化
  if (router.search.type !== 'resetpass') {
    // 加载图形验证码
    loadCaptcha();
  }

  exports('user.forget', {});
});
