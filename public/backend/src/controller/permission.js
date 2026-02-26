/**
 * 权限模块 Controller 层
 * 规范：页面初始化、事件绑定、调用 Service；禁止写接口地址、直接用 admin.req
 * 生命周期：init → bindEvent → destroy
 * index / create / edit 三个页面复用此文件
 */
layui.define(['abm', 'form', 'table', 'layer', 'selectPro', 'permissionService'], function (exports) {
    const abm               = layui.abm;
    const form              = layui.form;
    const table             = layui.table;
    const layer             = layui.layer;
    const selectPro         = layui.selectPro;
    const permissionService = layui.permissionService;

    // 模块级缓存，destroy 时清理
    let selectIns = null;   // 父级下拉组件实例
    let currentPid = 0;
    let currentPrevId = '0';


    // =========================================================
    //  工具函数
    // =========================================================

    /**
     * 将权限树中当前编辑节点及其子节点标记为 disabled
     * 防止将自身或子节点设为父节点，造成循环
     */
    function disableSelfAndChildren(tree, selfId) {
        if (!selfId) return;
        for (const item of tree) {
            if (item.id + '' === selfId + '' || item.pid + '' === selfId + '') {
                item.disabled = true;
                disableSelfAndChildren(item.children || [], item.id);
            } else {
                disableSelfAndChildren(item.children || [], selfId);
            }
        }
    }

    /** 初始化父级下拉（create 和 edit 共用） */
    function initPidSelect(initValue, selfId) {
        selectIns = selectPro.render({
            el:          '#LAY-permission-form_pid_select',
            filterable:  true,
            tree: {
                show:          true,
                strict:        false,
                expandedKeys:  [],
                showFolderIcon: false,
                clickCheck:    true,
                clickExpand:   false,
            },
            model: {
                icon:  'hidden',
                label: { type: 'text' }
            },
            radio:       true,
            clickClose:  true,
            theme:       { color: '#5fb878' },
            prop:        { name: 'display_name', value: 'id' },
            initValue:   [initValue || 0],
            language:    'en',
            name:        'pid',
        });

        // 拉取权限树并填入下拉
        permissionService.getTree().then(function (res) {
            if (res.code === 0) {
                const data = abm.deepCopy(res.data) || [];
                disableSelfAndChildren(data, selfId);
                data.unshift({ id: 0, display_name: 'Root' });
                selectIns.update({ data: data });
                selectIns.changeExpandedKeys(true);
            }
        });

        // 图标选择器
        $('.choose-icon').off('click').on('click', function () {
            abm.openIconFrame({
                afterSelected: function (data, index) {
                    $('[name="icon"]').val(data.class);
                    $('#icon-box').html('<i class="layui-icon ' + data.class + '"></i>');
                    layer.close(index);
                }
            });
        });

        // 重置图标
        $('.reset-icon').off('click').on('click', function () {
            $('[name="icon"]').val('');
            $('#icon-box').html('');
        });
    }

    /** 操作后跳回上一级权限列表（保留层级参数） */
    function backToList() {
        const search = layui.router().search;
        setTimeout(function () {
            const pid     = search.pid     || 0;
            const prevId  = search.prev_id || '0';
            location.hash = '/set/administrators/permission/pid=' + pid + '/prev_id=' + prevId;
        }, 1000);
    }

    function defaultAction(res) {
        abm.baseResponseAction(res, backToList);
    }

    // =========================================================
    //  INDEX 页
    // =========================================================
    function initIndex() {
        const search  = layui.router().search;
        currentPid    = search.pid     || 0;
        currentPrevId = search.prev_id || '0';

        permissionService.renderListTable({ pid: currentPid }, function () {
            // 控制"返回上一级"按钮显隐
            const el = $('#LAY-set-administrators-permission-last_level-btn');
            if (currentPid + '' === '0') {
                el.remove();
            } else {
                el.removeClass('layui-hide');
            }
            // 动态注入行操作按钮（需要携带层级参数）
            return true;
        });

    }

    function bindIndexEvents() {
        // 行按钮操作
        table.on('tool(LAY-user-back-permission)', function (obj) {
            if (obj.event === 'sub') {
                location.hash = '/set/administrators/permission/pid=' + obj.data.id + '/prev_id=' + currentPrevId + '_' + obj.data.pid;
            }
            if (obj.event === 'edit') {
                location.hash = '/set/administrators/permission_edit/id=' + obj.data.id + '/prev_id=' + currentPrevId + '/pid=' + currentPid;
            }
        });

        // 工具栏"返回上一级"
        table.on('toolbar(LAY-user-back-permission)', function (obj) {
            if (obj.event === 'last_level') {
                if (currentPrevId + '' === '0') {
                    location.hash = '/set/administrators/permission';
                    return;
                }
                const ids        = (currentPrevId + '').split('_');
                const lastPrevId = ids.pop();
                location.hash    = '/set/administrators/permission/pid=' + lastPrevId + '/prev_id=' + ids.join('_');
            }
        });

        // 新增按钮
        $('#LAY-set-administrators-permission-new-btn').off('click').on('click', function () {
            location.hash = '/set/administrators/permission_add/prev_id=' + currentPrevId + '/pid=' + currentPid;
        });
    }

    // =========================================================
    //  CREATE 页
    // =========================================================
    function initCreate() {
        const search = layui.router().search;
        form.render();
        initPidSelect(search.pid || 0, null);
    }

    function bindCreateEvents() {
        abm.form.submit('save-permission', function (obj) {
            permissionService.createPermission(obj.field, defaultAction);
        }, false);
    }

    // =========================================================
    //  EDIT 页
    // =========================================================
    function initEdit() {
        const id = layui.router().search.id;
        form.render();
        initPidSelect(0, id);   // 先渲染下拉，等详情回来再 update initValue

        // 拉取详情回填
        permissionService.getDetail(id).then(function (res) {
            if (res.code === 0) {
                const data = res.data;
                form.val('LAY-set-administrators-permission_edit-form', data);

                // 更新父级下拉选中值
                if (selectIns) {
                    selectIns.update({ initValue: [data.pid || 0] });
                }

                // 回填图标
                if (data.icon) {
                    $('[name="icon"]').val(data.icon);
                    $('#icon-box').html('<i class="layui-icon ' + data.icon + '"></i>');
                } else {
                    $('[name="icon"]').val('');
                    $('#icon-box').html('');
                }

                // 回填 radio（is_menu）
                form.render('radio');
            }
        });
    }

    function bindEditEvents() {
        const id = layui.router().search.id;

        // 保存
        abm.form.submit('save-permission', function (obj) {
            permissionService.updatePermission(id, obj.field, defaultAction);
        }, false);

        // 删除
        $('#LAY-set-administrators-permission_edit-delete-btn').off('click').on('click', function () {
            layer.confirm('Delete this permission and all its children?', {
                icon: 3, title: 'Confirm Delete', btn: ['Delete', 'Cancel']
            }, function () {
                permissionService.removePermission(id, defaultAction);
            });
        });
    }

    // =========================================================
    //  生命周期入口
    // =========================================================
    const Controller = {
        init: function () {
            if (abm.isPage('index'))  initIndex();
            if (abm.isPage('create')) initCreate();
            if (abm.isPage('edit'))   initEdit();

            this.bindEvent();
        },

        bindEvent: function () {
            if (abm.isPage('index'))  bindIndexEvents();
            if (abm.isPage('create')) bindCreateEvents();
            if (abm.isPage('edit'))   bindEditEvents();
        },

        destroy: function () {
            selectIns = null;

            if (table.off) {
                table.off('tool(LAY-user-back-permission)');
                table.off('toolbar(LAY-user-back-permission)');
            }
            $('#LAY-set-administrators-permission-new-btn').off('click');
            $('#LAY-set-administrators-permission_edit-delete-btn').off('click');
            $('.choose-icon').off('click');
            $('.reset-icon').off('click');
        }
    };

    Controller.init();

    layui.admin && layui.admin.on && layui.admin.on('hash(destroy)', function () {
        Controller.destroy();
    });

    exports('permission', {});
});
