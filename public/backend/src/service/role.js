/**
 * 角色模块 Service 层
 * 规范：调用 API 层 + abm，处理数据转换；禁止操作 DOM、调用 layer.msg、控制页面逻辑
 */
layui.define(['abm', 'roleApi'], function (exports) {
    const abm     = layui.abm;
    const roleApi = layui.roleApi;

    const service = {

        /** 渲染角色列表表格（index 页） */
        renderListTable: function () {
            return abm.table({
                elem: '#LAY-set-administrator-role-table',
                url:  roleApi.list,
                cols: [[
                    { field: 'id',           title: 'ID',           width: 80 },
                    { field: 'name',         title: 'Name',         minWidth: 160 },
                    { field: 'display_name', title: 'Display Name', minWidth: 160 },
                    { field: 'guard_name',   title: 'Guard',        width: 120 },
                    { field: 'created_at',   title: 'Created At',   minWidth: 160 }
                ]],
                url:     roleApi.list,
                page:    true,
                toolbar: true,
                text:    { none: 'No data' }
            }, [
                { text: 'Edit',        event: 'edit' },
                { text: 'Permissions', event: 'permissions' },
                { text: 'Delete',      event: 'remove', className: 'layui-btn-danger' }
            ]);

        },

        /** 获取角色详情（含 permissions） */
        getDetail: function (id) {
            return abm.request({ url: roleApi.detail(id) });
        },

        /** 获取全部角色（不分页，供下拉用） */
        getAll: function () {
            return abm.request({ url: roleApi.all });
        },

        /** 新增角色 */
        createRole: function (data, callback) {
            return abm.request({
                url:     roleApi.create,
                type:    'POST',
                data:    data,
                success: callback
            });
        },

        /** 更新角色 */
        updateRole: function (id, data, callback) {
            return abm.request({
                url:     roleApi.update(id),
                type:    'PUT',
                data:    data,
                success: callback
            });
        },

        /** 删除角色 */
        removeRole: function (id, callback) {
            return abm.request({
                url:     roleApi.remove(id),
                type:    'DELETE',
                success: callback
            });
        },

        /** 同步角色权限（传权限 name 数组） */
        syncPermissions: function (roleId, permissions, callback) {
            return abm.request({
                url:     roleApi.syncPermissions(roleId),
                type:    'POST',
                data:    { permissions: permissions },
                success: callback
            });
        }
    };

    exports('roleService', service);
});