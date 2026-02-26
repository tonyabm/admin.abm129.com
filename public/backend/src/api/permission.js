/**
 * 权限模块 API 层
 * 规范：只允许定义接口地址，禁止写请求逻辑和参数处理
 *
 * 路由前缀：/api/set/permissions
 */
layui.define(function (exports) {
    const api = {
        list:   '/api/set/permissions',
        tree:   '/api/set/permissions/tree',
        detail: function (id) { return '/api/set/permissions/' + id; },
        create: '/api/set/permissions',
        update: function (id) { return '/api/set/permissions/' + id; },
        remove: function (id) { return '/api/set/permissions/' + id; }
    };

    exports('permissionApi', api);
});