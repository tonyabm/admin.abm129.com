/**
 * 角色模块 API 层
 * 规范：只允许定义接口地址，禁止写请求逻辑和参数处理
 *
 * 路由前缀：/api/set/roles
 */
layui.define(function (exports) {
    const api = {
        list:    '/api/set/roles',
        all:     '/api/set/roles/all',
        detail:  function (id) { return '/api/set/roles/' + id; },
        create:  '/api/set/roles',
        update:  function (id) { return '/api/set/roles/' + id; },
        remove:  function (id) { return '/api/set/roles/' + id; },
        syncPermissions: function (id) { return '/api/set/roles/' + id + '/permissions'; }
    };

    exports('roleApi', api);
});