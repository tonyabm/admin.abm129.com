/**
 * 用户模块 API 定义
 */
layui.define(function (exports) {
    const api = {
        list: '/api/set/users',
        detail: function (id) {
            return `/api/set/users/${id}`;
        },
        create: '/api/set/users',
        update: function (id) {
            return `/api/set/users/${id}`;
        },
        remove: function (id) {
            return `/api/set/users/${id}`;
        },
        unlock: function (id) {
            return `/api/set/users/${id}/unlock`;
        },
        password: function (id) {
            return `/api/set/users/${id}/password`;
        },
        logs: function () {
            return '/api/set/users/logs';
        }
    };



    exports('userApi', api);
});
