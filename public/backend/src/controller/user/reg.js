layui.define(['admin', 'form', 'layer', 'setter', 'jquery'], function (exports) {
  var $ = layui.$
    , setter = layui.setter
    , admin = layui.admin
    , form = layui.form
    , layer = layui.layer;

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

  // 发送邮箱验证码
  admin.sendEmailAuthCode({
    elem: '#LAY-user-reg-getsmscode'
    , elemEmail: '#LAY-user-login-email'
    , elemCaptcha: '#LAY-user-login-captcha'
    , elemVercode: '#LAY-user-login-vercode'
    , elemKey: '#LAY-user-login-key'
    , ajax: {
      url: setter.baseServer + 'api/user/getVerifyCode',
      type: 'POST'
    }
  });

  // 初始化
  loadCaptcha();

  // 提交注册表单
  form.on('submit(LAY-user-reg-submit)', function (obj) {
    var field = obj.field;

    // 确认密码
    if (field.password !== field.repass) {
      return layer.msg('两次密码输入不一致', { icon: 2 });
    }

    // 密码强度检查（至少包含大小写字母和数字）
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(field.password)) {
      return layer.msg('密码需至少包含大写字母、小写字母和数字', { icon: 2 });
    }

    // 是否同意用户协议
    if (!field.agreement) {
      return layer.msg('你必须同意用户协议才能注册', { icon: 2 });
    }

    // 对密码进行 AES 加密传输
    var encryptedPassword = encryptPassword(field.password);

    // 请求注册接口
    admin.req({
      url: setter.baseServer + 'api/user/register',
      type: 'POST',
      data: {
        email: field.email,
        vercode: field.vercode,
        password: encryptedPassword,
        nickname: field.nickname
      },
      done: function () {
        layer.msg('注册成功', {
          offset: '15px'
          , icon: 1
          , time: 1000
        }, function () {
          location.hash = '/user/login'; //跳转到登入页
        });
      },
      success: function (res) {
        if (res.code !== 0) {
          layer.msg(res.msg || '注册失败，请检查信息', { icon: 2 });
        }
      }
    });

    return false;
  });

  exports('user.reg', {});
});
