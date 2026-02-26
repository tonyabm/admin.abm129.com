/**
 * 权限模块 Service 层
 * 规范：调用 API 层 + abm，处理数据转换；禁止操作 DOM、调用 layer.msg、控制页面逻辑
 */
layui.define(['abm', 'permissionApi'], function (exports) {
    const abm           = layui.abm;
    const permissionApi = layui.permissionApi;

    const service = {

        /** 渲染权限列表表格（index 页，支持按 pid 筛选子级） */
        renderListTable: function (where, doneCallback) {
            return abm.table({
                elem:    '#LAY-user-back-permission',
                url:     permissionApi.list,
                where:   where || {},
                cols: [[
                    { field: 'id',           title: 'ID',          width: 80 },
                    { field: 'name',         title: 'Name',        minWidth: 180 },
                    { field: 'display_name', title: 'Display Name',minWidth: 160 },
                    { field: 'jump',         title: 'Jump',        minWidth: 180 },
                    { field: 'icon',   title: 'Icon',    width: 80,
                      templet: '#LAY-set-administrators-permission-table-icon-tpl', align: 'center' },
                    { field: 'is_menu',title: 'Is Menu', width: 90,
                      templet: '#LAY-set-administrators-permission-table-is_menu-tpl', align: 'center' },
                    { title: 'Actions', align: 'center', toolbar: '#LAY-set-administrators-permission-table-bar-tpl', width: 200 }
                ]],

                page:    true,
                toolbar: '#LAY-set-administrator-permission-table-toolbar-tpl',
                text:    { none: 'No data' },
                done:    doneCallback || null
            }, [
                // 行操作按钮在 controller 中动态生成，因为需要携带 prev_id 层级参数
            ]);
        },

        /** 获取权限树（用于父级下拉、分配权限弹窗） */
        getTree: function () {
            return abm.request({ url: permissionApi.tree });
        },

        /** 获取权限详情 */
        getDetail: function (id) {
            return abm.request({ url: permissionApi.detail(id) });
        },

        /** 新增权限 */
        createPermission: function (data, callback) {
            return abm.request({
                url:     permissionApi.create,
                type:    'POST',
                data:    data,
                success: callback
            });
        },

        /** 更新权限 */
        updatePermission: function (id, data, callback) {
            return abm.request({
                url:     permissionApi.update(id),
                type:    'PUT',
                data:    data,
                success: callback
            });
        },

        /** 删除权限（后端递归删除子权限） */
        removePermission: function (id, callback) {
            return abm.request({
                url:     permissionApi.remove(id),
                type:    'DELETE',
                success: callback
            });
        }
    };

    exports('permissionService', service);
});