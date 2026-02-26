/**

 @Name：layuiAdmin 公共业务
 @Author：贤心
 @Site：http://www.layui.com/admin/
 @License：LPPL
    
 */
 
layui.define(function(exports){
  var $ = layui.$
  ,layer = layui.layer
  ,setter = layui.setter
  ,admin = layui.admin;


  // AES 配置（需与后端一致）
  var AES_KEY = 'abm129admin2026aeskey32bytes';
  var AES_IV = 'abm129admin16by';

  // 用户信息缓存配置
  var USER_CACHE_KEY = 'user_info_cache';
  var USER_CACHE_TIME_KEY = 'user_info_cache_time';
  var USER_CACHE_TTL = 10 * 60 * 1000; // 10 分钟
  var USER_INFO_REFRESH = 60 * 1000;   // 1 分钟内不重复请求
  var lastFetchAt = 0;
  var fetching = false;

  function encryptText(text) {
    if (!text) return '';
    if (typeof CryptoJS === 'undefined') {
      console.warn('CryptoJS 未引入，无法进行 AES 加密');
      return '';
    }

    var encrypted = CryptoJS.AES.encrypt(text, CryptoJS.enc.Utf8.parse(AES_KEY), {
      iv: CryptoJS.enc.Utf8.parse(AES_IV),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    return encrypted.toString();
  }

  function decryptText(cipher) {
    if (!cipher) return '';
    if (typeof CryptoJS === 'undefined') {
      console.warn('CryptoJS 未引入，无法进行 AES 解密');
      return '';
    }

    try {
      var bytes = CryptoJS.AES.decrypt(cipher, CryptoJS.enc.Utf8.parse(AES_KEY), {
        iv: CryptoJS.enc.Utf8.parse(AES_IV),
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      });
      return bytes.toString(CryptoJS.enc.Utf8);
    } catch (e) {
      return '';
    }
  }

  function setLocalValue(key, value) {
    layui.data(setter.tableName, {
      key: key,
      value: value
    });
  }

  function removeLocalValue(key) {
    layui.data(setter.tableName, {
      key: key,
      remove: true
    });
  }

  function setCachedUser(user) {
    if (!user) return;
    var text = JSON.stringify(user);
    var encrypted = encryptText(text);
    if (!encrypted) return;
    setLocalValue(USER_CACHE_KEY, encrypted);
    setLocalValue(USER_CACHE_TIME_KEY, Date.now());
  }

  function clearCachedUser() {
    removeLocalValue(USER_CACHE_KEY);
    removeLocalValue(USER_CACHE_TIME_KEY);
  }

  function getCachedUser() {
    var local = layui.data(setter.tableName) || {};
    var encrypted = local[USER_CACHE_KEY];
    var cacheTime = local[USER_CACHE_TIME_KEY];
    if (!encrypted || !cacheTime) return null;

    if (Date.now() - Number(cacheTime) > USER_CACHE_TTL) {
      clearCachedUser();
      return null;
    }

    var decrypted = decryptText(encrypted);
    if (!decrypted) {
      clearCachedUser();
      return null;
    }

    try {
      return JSON.parse(decrypted);
    } catch (e) {
      clearCachedUser();
      return null;
    }
  }

  function getDisplayName(user) {
    if (!user) return '管理员';
    return user.nickname || user.name || user.username || user.email || '管理员';
  }

  function renderUserInfo(user) {
    if (!user) return;
    $('#LAY-user-nickname').text(getDisplayName(user));
    layui.element && layui.element.render('nav', 'layadmin-layout-right');
  }

  function forceLogout(message) {
    if (message) {
      layer.msg(message, { icon: 2, time: 1500 });
    }
    clearCachedUser();
    removeLocalValue(setter.userName);
    admin.exit();
  }

  function requestUserInfo(options) {
    options = options || {};

    if (fetching) return;

    var local = layui.data(setter.tableName) || {};
    if (!local[setter.request.tokenName]) {
      return forceLogout('登录状态已失效，请重新登录');
    }

    fetching = true;

    admin.req({
      url: setter.baseServer + 'api/user/info',
      type: 'get',
      data: {},
      done: function(res){
        var user = res.data || {};
        setCachedUser(user);
        renderUserInfo(user);
        lastFetchAt = Date.now();
        fetching = false;
        typeof options.done === 'function' && options.done(user);
      },
      success: function(res){
        if (res.code !== 0) {
          fetching = false;
          if (res.code === setter.response.statusCode.logout || res.code === 1001) {
            forceLogout(res.msg || '登录状态已失效，请重新登录');
            return;
          }
          typeof options.fail === 'function' && options.fail(res);
        }
      },
      error: function(){
        fetching = false;
      }
    });
  }

  function ensureUserInfo(options) {
    options = options || {};
    var cached = getCachedUser();
    if (cached) renderUserInfo(cached);

    var now = Date.now();
    var shouldFetch = !cached || (now - lastFetchAt > USER_INFO_REFRESH);

    if (options.force) {
      shouldFetch = true;
    }

    if (shouldFetch) {
      requestUserInfo(options);
    }
  }

  function initUserInfo() {
    var router = layui.router();
    var path = (router && router.path && router.path.length) ? router.path.join('/') : '';

    if (path.indexOf('user/login') === 0 || path.indexOf('user/reg') === 0 || path.indexOf('user/forget') === 0) {
      return;
    }

    ensureUserInfo();
  }

  //退出
  admin.events.logout = function(){
    admin.req({
      url: setter.baseServer + 'api/user/logout'
      ,type: 'post'
      ,data: {}
      ,done: function(){
        clearCachedUser();
        layui.data(setter.tableName, {
          key: setter.request.tokenName
          ,remove: true
        });

        admin.exit();
      }

    });
  };

  initUserInfo();

  //对外暴露的接口
  exports('common', {
    ensureUserInfo: ensureUserInfo,
    getCachedUser: getCachedUser,
    renderUserInfo: renderUserInfo,
    clearCachedUser: clearCachedUser
  });
});