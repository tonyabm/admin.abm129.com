/**
 * dashboard
 */

layui.define(['common'], function(exports){
  var common = layui.common;

  // 进入 dashboard 页面时，先使用缓存渲染，再校验登录状态
  common.ensureUserInfo({
    force: true
  });

  exports('dashboard', {});
});