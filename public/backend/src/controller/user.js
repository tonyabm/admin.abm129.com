layui.define(['abm', 'admin', 'view', 'table', 'form', 'jquery', 'layer', 'userService'], function (exports) {
    const abm = layui.abm;
    const admin = layui.admin;
    const view = layui.view;
    const table = layui.table;
    const form = layui.form;
    const $ = layui.jquery;
    const layer = layui.layer;
    const userService = layui.userService;


    const AES_KEY = 'abm129admin2026aeskey32bytes';
    const AES_IV = 'abm129admin16by';

    function encryptPassword(password) {
        if (!password || typeof CryptoJS === 'undefined') {
            return password;
        }

        const encrypted = CryptoJS.AES.encrypt(password, CryptoJS.enc.Utf8.parse(AES_KEY), {
            iv: CryptoJS.enc.Utf8.parse(AES_IV),
            mode: CryptoJS.mode.CBC,
            padding: CryptoJS.pad.Pkcs7
        });

        return encrypted.toString();
    }

    const UserListController = {
        tableIns: null,
        logTableIns: null,
        initialized: false,

        init: function () {
            if (this.initialized) {
                return;
            }
            this.initialized = true;
            this.renderTable();
            this.bindEvent();
        },

        renderTable: function () {
            this.tableIns = userService.renderListTable();
            this.logTableIns = userService.renderLogTable();
        },

        bindEvent: function () {
            userService.bindSearch(this.tableIns);

            $(document).off('click.user.unlock').on('click.user.unlock', '.js-user-unlock', (e) => {
                const id = $(e.currentTarget).data('id');
                if (!id) {
                    return;
                }

                layer.confirm('确认解封该用户？', { icon: 3, title: '提示' }, (index) => {
                    userService.unlockUser(id, (res) => {
                        if (res && res.code === 0) {
                            layer.msg('解封成功', { icon: 1, time: 1200 });
                            this.reloadTables();
                        } else {
                            layer.msg(res && res.msg ? res.msg : '解封失败', { icon: 2 });
                        }
                    });
                    layer.close(index);
                });
            });

            table.on('tool(LAY-set-administrators-list-table)', (obj) => {
                const data = obj.data || {};
                if (!data.id) {
                    return;
                }
                if (obj.event === 'edit') {
                    this.openEditPopup(data.id);
                }
                if (obj.event === 'password') {
                    this.openPasswordPopup(data.id);
                }
            });
        },

        openEditPopup: function (id) {
            admin.popup({
                title: '编辑用户',
                area: ['520px', '420px'],
                id: `LAY-user-edit-popup-${id}`,
                success: function (layero, index) {
                    view(this.id).render('set/administrators/list_edit').done(function () {
                        const submitFilter = `LAY-user-edit-submit-${Date.now()}-${id}`;
                        const submitBtn = layero.find('[lay-filter="LAY-user-edit-submit"]');
                        submitBtn.attr('lay-filter', submitFilter);
                        form.render();

                        userService.getDetail(id).then(function (res) {
                            if (res && res.code === 0) {
                                form.val('LAY-user-edit-form', res.data || {});
                            }
                        });

                        abm.formSubmit(submitFilter, function (obj) {
                            const data = {
                                email: obj.field.email,
                                phone: obj.field.phone
                            };

                            userService.updateUser(id, data, function (res) {
                                if (res && res.code === 0) {
                                    layer.msg('更新成功', { icon: 1, time: 1200 });
                                    layer.close(index);
                                    UserListController.reloadTables();
                                    return;
                                }
                                layer.msg(res && res.msg ? res.msg : '更新失败', { icon: 2 });
                            });
                        });
                    });
                }
            });
        },

        openPasswordPopup: function (id) {
            admin.popup({
                title: '修改密码',
                area: ['520px', '420px'],
                id: `LAY-user-password-popup-${id}`,
                success: function (layero, index) {
                    view(this.id).render('set/administrators/list_password').done(function () {
                        const submitFilter = `LAY-user-password-submit-${Date.now()}-${id}`;
                        const submitBtn = layero.find('[lay-filter="LAY-user-password-submit"]');
                        submitBtn.attr('lay-filter', submitFilter);
                        form.render();

                        userService.getDetail(id).then(function (res) {
                            if (res && res.code === 0) {
                                form.val('LAY-user-password-form', res.data || {});
                            }
                        });

                        abm.formSubmit(submitFilter, function (obj) {
                            const password = obj.field.password;
                            const repassword = obj.field.repassword;
                            if (password !== repassword) {
                                return abm.errMsg('两次输入的密码不一致');
                            }

                            const data = { password: encryptPassword(password) };
                            userService.changePassword(id, data, function (res) {
                                if (res && res.code === 0) {
                                    layer.msg('密码已更新', { icon: 1, time: 1200 });
                                    layer.close(index);
                                    UserListController.reloadTables();
                                    return;
                                }
                                layer.msg(res && res.msg ? res.msg : '修改失败', { icon: 2 });
                            });
                        });
                    });
                }
            });
        },

        reloadTables: function () {
            if (this.tableIns && typeof this.tableIns.reload === 'function') {
                this.tableIns.reload();
            }
            if (this.logTableIns && typeof this.logTableIns.reload === 'function') {
                this.logTableIns.reload();
            }
        },

        destroy: function () {
            $(document).off('click.user.unlock');
            this.tableIns = null;
            this.logTableIns = null;
            this.initialized = false;
        }
    };


    const UserFormController = {
        pageType: '',
        userId: null,

        init: function (pageType) {
            this.pageType = pageType;
            this.userId = layui.router().search.id || null;
            form.render();
            if (this.pageType === 'edit' || this.pageType === 'password') {
                this.loadDetail();
            }
            this.bindEvent();
        },

        loadDetail: function () {
            if (!this.userId) {
                return;
            }
            userService.getDetail(this.userId).then(function (res) {
                if (res && res.code === 0) {
                    form.val('LAY-user-edit-form', res.data || {});
                    form.val('LAY-user-password-form', res.data || {});
                }
            });
        },

        bindEvent: function () {
            if (this.pageType === 'create') {
                abm.formSubmit('LAY-user-create-submit', (obj) => {
                    const data = obj.field;
                    data.status = data.status ? 1 : 0;
                    data.password = encryptPassword(data.password);

                    userService.createUser(data, (res) => {
                        if (res && res.code === 0) {
                            layer.msg('新增成功', { icon: 1, time: 1200 }, function () {
                                location.hash = '/set/administrators/list';
                            });
                            return;
                        }
                        layer.msg(res && res.msg ? res.msg : '新增失败', { icon: 2 });
                    });
                });
            }

            if (this.pageType === 'edit') {
                abm.formSubmit('LAY-user-edit-submit', (obj) => {
                    if (!this.userId) {
                        return;
                    }

                    const data = {
                        email: obj.field.email,
                        phone: obj.field.phone
                    };

                    userService.updateUser(this.userId, data, (res) => {
                        if (res && res.code === 0) {
                            layer.msg('更新成功', { icon: 1, time: 1200 }, function () {
                                location.hash = '/set/administrators/list';
                            });
                            return;
                        }
                        layer.msg(res && res.msg ? res.msg : '更新失败', { icon: 2 });
                    });
                });
            }

            if (this.pageType === 'password') {
                abm.formSubmit('LAY-user-password-submit', (obj) => {
                    if (!this.userId) {
                        return;
                    }

                    const password = obj.field.password;
                    const repassword = obj.field.repassword;
                    if (password !== repassword) {
                        return abm.errMsg('两次输入的密码不一致');
                    }

                    const data = { password: encryptPassword(password) };
                    userService.changePassword(this.userId, data, (res) => {
                        if (res && res.code === 0) {
                            layer.msg('密码已更新', { icon: 1, time: 1200 }, function () {
                                location.hash = '/set/administrators/list';
                            });
                            return;
                        }
                        layer.msg(res && res.msg ? res.msg : '修改失败', { icon: 2 });
                    });
                });
            }
        },

        destroy: function () {
            this.pageType = '';
            this.userId = null;
        }
    };

    if (abm.isPage('index')) {
        UserListController.init();
    }

    if (abm.isPage('create')) {
        UserFormController.init('create');
    }

    if (abm.isPage('edit')) {
        UserFormController.init('edit');
    }

    if (abm.isPage('password')) {
        UserFormController.init('password');
    }

    exports('user', {});
});

