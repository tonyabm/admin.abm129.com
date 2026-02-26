layui.define(['abmTreeData', 'abmMenus', 'setter'], function (exports) {
    const tree = layui.abmTreeData,
          abmMenus = layui.abmMenus,
          setter = layui.setter;

    const normalizePermissions = function (permissions) {
        if (!permissions) return [];

        if (Array.isArray(permissions)) {
            return permissions.filter(v => typeof v === 'string');
        }

        if ('[object Object]' === Object.prototype.toString.call(permissions)) {
            return Object.values(permissions).filter(v => typeof v === 'string');
        }

        return [];
    };

    const permission = {

        storageKey: setter.permissionName,


        remoteUrl: '/api/user/permissions',

        checkAttr: 'data-permission',

        enableRouteKey: 'ENABLE_ROUTES',

        disableRouteKey: 'DISABLE_ROUTES',

        reset: function () {
            sessionStorage.removeItem(permission.enableRouteKey);
            sessionStorage.removeItem(permission.disableRouteKey);
        },

        // 判断当前登录用户是否拥有某个权限
        can: function (name = '') {
            const permissions = permission.getPermissions();

            if (!permissions || !permissions.length) return false;
            if (permissions.includes('*:*:*') || permissions.includes('*')) return true;

            return ~permissions.indexOf(name);
        },


        // 判断
        canAny: function (names = []) {
            if (!(names instanceof Array)) {
                console.error('canAny 方法只能传 Array 类型的参数!');
                return false;
            }

            for (const name of names) {
                if (permission.can(name)) {
                    return true;
                }
            }

            return false;
        },

        canAll: function (names = []) {
            if (!(names instanceof Array)) {
                console.error('canAll 方法只能传 Array 类型的参数!');
                return false;
            }

            for (const name of names) {
                if (!permission.can(name)) {
                    return false;
                }
            }

            return true;
        },

        // 获取当前用户所拥有的权限
        getPermissions: function () {
            if (!localStorage.getItem(permission.storageKey)) {
                // return [];
                // return permission.getPermissionsFromRemote();
                return permission.setPermissions();
            }
            const permissionStr = localStorage.getItem(permission.storageKey);
            try {
                return normalizePermissions(JSON.parse(permissionStr));
            } catch (err) {}

            return [];
        },


        getPermissionsFromRemote: function () {
            let xhr = null,
                permissions = [];

            if (window.XMLHttpRequest) {
                xhr = new XMLHttpRequest();
            } else {
                xhr = new ActiveXObject('Microsoft.XMLHTTP');
            }

            xhr.onreadystatechange = function () {
                if (xhr.readyState === 4 && xhr.status === 200) {
                    try {
                        const json = JSON.parse(xhr.response);
                        if (json && json.code === 0) {
                            permissions = normalizePermissions(json.data);
                        }
                    } catch (err) {}
                }
            };

            xhr.open('GET', permission.remoteUrl, false);
            xhr.setRequestHeader('Authorization', layui.data(layui.setter.tableName)['access_token']);
            xhr.send();

            return permissions;
        },


        setPermissions: function (permissions = null) {
            if (null === permissions) {
                permissions = permission.getPermissionsFromRemote();
            }

            const normalized = normalizePermissions(permissions);
            if (normalized.length) {
                localStorage.setItem(permission.storageKey, JSON.stringify(normalized));
                return Object.assign([], normalized);
            }

            // 如果是其它值，则清空现有的 permission 列表
            localStorage.removeItem(permission.storageKey);
            return [];
        },


        autoCheck: function () {
            document.querySelectorAll(`[${permission.checkAttr}]`).forEach(function (el) {
                const permissionStr = el.dataset.permission || '';

                if (permissionStr) {
                    const permissionOperator = ['&', '|'].find(v => permissionStr.includes(v)) || '',
                          permissionArr      = Boolean(permissionOperator) ? permissionStr.split(permissionOperator) : [permissionStr];

                    let hasPermission = false;

                    switch (permissionOperator) {
                        case '&':
                            hasPermission = permission.canAll(permissionArr);
                            break;
                        case '|':
                            hasPermission = permission.canAny(permissionArr);
                            break;
                        default:
                            hasPermission = permission.can(permissionStr);
                    }
                    if (hasPermission) {
                        el.removeAttribute(permission.checkAttr);
                    } else {
                        el.remove();
                    }
                }
            });
        },

        routeHasPermission: function (route = null) {
            if (null === route) {
                route = layui.router();
            }
  
            switch (Object.prototype.toString.call(route)) {
               
                case '[object Object]':
                    if (
                        !route.hasOwnProperty('path') ||
                        Object.prototype.toString.call(route.path) !== '[object Array]'
                    ) {
                        return false;
                    }
                    route = route.path;

                case '[object Array]':
                    try {
                        route = route.join('/');
                    } catch (err) {
                        return false;
                    }
                case '[object String]':
                    try {
                        // 1. 从本地判断
                        const disableRouteStorage = sessionStorage.getItem('DISABLE_ROUTES'),
                              disableRoutes = disableRouteStorage ? Object.assign([], JSON.parse(disableRouteStorage)) : [];
                        if (disableRoutes.find(v => v + '' === route + '')) {
                            return false;
                        }

                        const enableRouteStorage = sessionStorage.getItem('ENABLE_ROUTES'),
                              enableRoutes = enableRouteStorage ? Object.assign([], JSON.parse(enableRouteStorage)) : [];
                        if (enableRoutes.find(v => v + '' === route + '')) {
                            return true;
                        }
                        // 2. 从服务器判断
                        if (!route || route === 'template/tips/noPermission') {
                            return true;
                        }
                        let flag = false;
                        layui.admin.req({
                            url: '/api/user/can',
                            type: 'post',
                            async: false,
                            data: {
                                jump: route
                            },
                            success: function (res) {
                                if (res.code === 0) {
                                    flag = res.data;
                                }
                            }
                        });
                        if (flag) {
                            enableRoutes.push(route);
                            sessionStorage.setItem('ENABLE_ROUTES', JSON.stringify(enableRoutes));
                        } else {
                            disableRoutes.push(route);
                            //sessionStorage.setItem('DISABLE_ROUTES', JSON.stringify(disableRoutes));
                        }
                        return flag;
                        // const menus = abmMenus.getMenus(2);
                        // const item = menus.find(v => v.jump === route);
                        //
                        // if (!item || !item.permissions || !item.permissions.length) {
                        //     return true;
                        // }
                        //
                        // const permissions = item.permissions.map(function (item) {
                        //     if (Object.prototype.toString.call(item) === '[object Object]') {
                        //         return item.name;
                        //     }
                        //     return item;
                        // });
                        //
                        // return permission.canAny(permissions);
                    } catch (err) {
                        console.error(err);
                        return false;
                    }
            }
            return false;
        }
    };

    exports('abmPermission', permission);
});