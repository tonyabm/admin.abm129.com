/**
 * 定义所有的页面组件扩展
 */
layui.define(['setter'], function (exports) {
    const setter = layui.setter;

    exports('pageExtends', {
        // user 相关
        'user.login': 'user/login',
        'user.register': 'user/register',
        'user.forget': 'user/forget',
        'user.logout': 'user/logout',

        // API / Service 扩展
        'userApi': '{/}' + setter.base + 'api/user',
        'userService': '{/}' + setter.base + 'service/user'
    });
});
