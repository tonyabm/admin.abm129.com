/**
 * 角色模块 Controller 层
 * 规范：页面初始化、事件绑定、调用 Service；禁止写接口地址、直接用 admin.req
 * 生命周期：init → bindEvent → destroy
 * 单文件控制在 300 行以内，index / create / edit / permissions 四个页面复用此文件
 */
layui.define(['abm', 'form', 'table', 'layer', 'admin', 'view', 'roleService'], function (exports) {
    const abm         = layui.abm;
    const form        = layui.form;
    const table       = layui.table;
    const layer       = layui.layer;
    const admin       = layui.admin;
    const view        = layui.view;
    const roleService = layui.roleService;


    // 模块级缓存，destroy 时清理
    let tableIns = null;

    // 操作后默认跳转回列表
    function backToList() {
        setTimeout(function () {
            location.hash = '/set/administrators/role';
        }, 1000);
    }

    // 列表重载
    function reloadTable() {
        if (tableIns && typeof tableIns.reload === 'function') {
            tableIns.reload();
        }
    }

    // 通用响应处理
    function defaultAction(res) {
        abm.baseResponseAction(res, backToList);
    }


    // =========================================================
    //  INDEX 页
    // =========================================================
    function initIndex() {
        tableIns = roleService.renderListTable();
    }

    function bindIndexEvents() {
        // 搜索
        abm.enableSearch(
            'LAY-set-administrator-role-search-btn',
            tableIns,
            'LAY-set-administrator-role-reset-btn'
        );

        // 表格行操作
        table.on('tool(LAY-set-administrator-role-table)', function (obj) {
            if (obj.event === 'edit') {
                openEditPopup(obj.data.id);
                return;
            }
            if (obj.event === 'permissions') {
                location.hash = '/set/administrators/role/permissions/id=' + obj.data.id;
                return;
            }
            if (obj.event === 'remove') {
                layer.confirm('Delete role [' + obj.data.display_name + ']? This cannot be undone.', {
                    icon: 3, title: 'Confirm Delete', btn: ['Delete', 'Cancel']
                }, function () {
                    roleService.removeRole(obj.data.id, function (res) {
                        abm.baseResponseAction(res, reloadTable);
                    });
                });
            }
        });

    }


    // =========================================================
    //  CREATE 页
    // =========================================================
    function initCreate() {}

    function bindCreateEvents() {
        abm.form.submit('LAY-set-administrator-role_add-save-btn', function (obj) {
            roleService.createRole(obj.field, defaultAction);
        });
    }

    // =========================================================
    //  EDIT 页（用于路由直开）
    // =========================================================
    function initEdit() {
        const id = layui.router().search.id;

        // 拉取数据回填表单
        roleService.getDetail(id).then(function (res) {
            if (res.code === 0) {
                form.val('LAY-set-administrator-role_edit-form', res.data);
                form.render('select', 'LAY-set-administrator-role_edit-form');
            }
        });
    }

    function bindEditEvents() {
        const id = layui.router().search.id;

        // 保存
        abm.form.submit('LAY-set-administrator-role_edit-save-btn', function (obj) {
            roleService.updateRole(id, obj.field, defaultAction);
        });

        // 删除
        $('#LAY-set-administrator-role_edit-delete-btn').off('click').on('click', function () {
            layer.confirm('Delete this role? This cannot be undone.', {
                icon: 3, title: 'Confirm Delete', btn: ['Delete', 'Cancel']
            }, function () {
                roleService.removeRole(id, defaultAction);
            });
        });
    }

    // =========================================================
    //  POPUP 编辑
    // =========================================================
    function openEditPopup(id) {
        if (!id) return;

        admin.popup({
            title: 'Edit Role',
            area: ['600px', '480px'],
            id: `LAY-role-edit-popup-${id}`,
            success: function (layero, index) {
                view(this.id).render('role/edit').done(function () {

                    const submitFilter = `LAY-role-edit-submit-${Date.now()}-${id}`;
                    const submitBtn = layero.find('[lay-filter="LAY-set-administrator-role_edit-save-btn"]');
                    submitBtn.attr('lay-filter', submitFilter);
                    form.render();

                    roleService.getDetail(id).then(function (res) {
                        if (res && res.code === 0) {
                            form.val('LAY-set-administrator-role_edit-form', res.data || {});
                            form.render('select', 'LAY-set-administrator-role_edit-form');
                        }
                    });

                    abm.form.submit(submitFilter, function (obj) {
                        roleService.updateRole(id, obj.field, function (res) {
                            if (res && res.code === 0) {
                                layer.msg('Updated', { icon: 1, time: 1200 });
                                layer.close(index);
                                reloadTable();
                                return;
                            }
                            layer.msg(res && res.msg ? res.msg : 'Update failed', { icon: 2 });
                        });
                    });
                });
            }
        });
    }


    // =========================================================
    //  PERMISSIONS 页（角色权限分配）
    // =========================================================
    function initPermissions() {
        const id = layui.router().search.id;

        roleService.getDetail(id).then(function (res) {
            if (res.code !== 0) return;

            // 显示角色名
            abm.setPageVal('role.display_name', res.data.display_name);

            // 已分配的权限 name 列表
            const assignedNames = (res.data.permissions || []).map(function (p) {
                return p.name;
            });

            // 渲染权限选择器（abm 封装，带层级父子联动勾选）
            abm.renderPermissionSelector('permission-list-box', assignedNames);
        });
    }

    function bindPermissionsEvents() {
        // 保存权限
        $('#save-permission').off('click').on('click', function () {
            const permissions = [];
            document.querySelectorAll('#permission-list-box input[type="checkbox"]:checked')
                .forEach(function (el) {
                    permissions.push(el.dataset.name);
                });

            const id = layui.router().search.id;
            roleService.syncPermissions(id, permissions, function (res) {
                abm.baseResponseAction(res, function () {
                    location.hash = '/set/administrators/role';
                }, 1000);
            });
        });
    }

    // =========================================================
    //  生命周期入口
    // =========================================================
    const Controller = {
        init: function () {
            if (abm.isPage('index'))       initIndex();
            if (abm.isPage('create'))      initCreate();
            if (abm.isPage('edit'))        initEdit();
            if (abm.isPage('permissions')) initPermissions();

            this.bindEvent();
        },

        bindEvent: function () {
            if (abm.isPage('index'))       bindIndexEvents();
            if (abm.isPage('create'))      bindCreateEvents();
            if (abm.isPage('edit'))        bindEditEvents();
            if (abm.isPage('permissions')) bindPermissionsEvents();
        },

        destroy: function () {
            tableIns = null;
            // 清理 table 工具事件，防止 iframe 切换重复绑定
            if (table.off) table.off('tool(LAY-set-administrator-role-table)');
            $('#LAY-set-administrator-role_edit-delete-btn').off('click');
            $('#save-permission').off('click');
        }
    };

    Controller.init();

    // 单页 iframe 销毁钩子
    layui.admin && layui.admin.on && layui.admin.on('hash(destroy)', function () {
        Controller.destroy();
    });

    exports('role', {});
});
