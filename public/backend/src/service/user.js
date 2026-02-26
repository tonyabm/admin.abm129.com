/**
 * 用户模块 Service
 */
layui.define(['abm', 'userApi'], function (exports) {
    const abm = layui.abm;
    const userApi = layui.userApi;

    const service = {
        renderListTable: function () {
            const actions = [
                { text: '编辑', event: 'edit' },
                { text: '修改密码', event: 'password' }
            ];

            return abm.tableRender({
                elem: '#LAY-set-administrators-list-table',
                url: userApi.list,
                cols: [[
                    { field: 'id', title: 'ID', width: 80 },
                    { field: 'name', title: '姓名', minWidth: 120 },
                    { field: 'email', title: '邮箱', minWidth: 180 },
                    { field: 'phone', title: '手机号', minWidth: 120 },
                    { field: 'department', title: '部门', minWidth: 120 },
                    { field: 'status', title: '状态', templet: '#LAY-set-administrators-list-table-status-tpl', width: 140 },
                    { field: 'created_at', title: '创建时间', minWidth: 160 }
                ]],
                page: true,
                text: { none: '暂无数据' },
                parseData: function (res) {
                    if (res.count === 0) {
                        return {
                            code: 0,
                            msg: '暂无数据',
                            count: 0,
                            data: []
                        };
                    }
                    return res;
                },
                toolbar: '#LAY-set-administrators-list-table-toolbar-tpl'
            }, actions);
        },

        renderLogTable: function () {
            return abm.tableRender({
                elem: '#LAY-user-log-table',
                url: userApi.logs(),
                cols: [[
                    { field: 'id', title: 'ID', width: 80 },
                    { field: 'content', title: '内容', minWidth: 300 },
                    { field: 'operator', title: '操作人', minWidth: 120 },
                    { field: 'menu_id', title: '类型', width: 90, templet: function (d) { return d.menu_id === 4 ? '用户' : '其他'; } },

                    { field: 'created_at', title: '时间', minWidth: 160 }
                ]],
                page: true,
                text: { none: '暂无数据' },
                parseData: function (res) {
                    if (res.count === 0) {
                        return {
                            code: 0,
                            msg: '暂无数据',
                            count: 0,
                            data: []
                        };
                    }
                    return res;
                }
            });

        },

        bindSearch: function (tableIns) {
            abm.enableSearch('LAY-set-administrators-list-search-btn', tableIns, 'LAY-set-administrators-list-reset-btn');
        },


        getDetail: function (id) {
            return abm.req({
                url: userApi.detail(id)
            });
        },

        createUser: function (data, callback) {
            return abm.store(data, { url: userApi.create }, callback);
        },

        updateUser: function (id, data, callback) {
            return abm.update(data, 0, { url: userApi.update(id) }, callback);
        },

        changePassword: function (id, data, callback) {
            return abm.update(data, 0, { url: userApi.password(id), type: 'POST' }, callback);
        },

        unlockUser: function (id, callback) {
            return abm.req({
                url: userApi.unlock(id),
                type: 'POST',
                success: function (res) {
                    if (typeof callback === 'function') {
                        callback(res);
                    }
                }
            });
        }
    };


    exports('userService', service);
});
