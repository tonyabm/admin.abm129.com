/**
 * 删除数组中的指定元素
 * @param value
 */
// Array.prototype.remove = function (value) {
//     const item = this.find(v => v === value);
//     if (item) {
//         const index = this.indexOf(item);
//         if (~index) {
//             this.splice(index, 1);
//         }
//     }
// };

Object.defineProperty(Array.prototype, 'remove', {
    'value': function (value) {
        const item = this.find(v => v === value);
        if (item) {
            const index = this.indexOf(item);
            if (~index) {
                this.splice(index, 1);
            }
        }
    },
    'writable': true,
});

Object.defineProperty(Array.prototype, 'sum', {
    'value': function () {
        if (!this.length) {
            return 0;
        }
        return this.reduce(function (total, num) {
            return total + num;
        });
    },
    'writable': true,
})

// Array.prototype.sum = function () {
//     if (!this.length) {
//         return 0;
//     }
//     return this.reduce(function (total, num) {
//         return total + num;
//     });
// };


/**
 * 自定义 abm 助手工具
 */
layui.define(['setter', 'transfer', 'treeTable', 'jquery', 'selectPro', 'admin', 'view', 'laytpl', 'layer', 'table', 'form', 'layMoment', 'element', 'abmPermission'], function (exports) {
    const setter = layui.setter,
        $ = layui.jquery,
        admin = layui.admin,
        view = layui.view,
        layer = layui.layer,
        table = layui.table,
        form = layui.form,
        layMoment = layui.layMoment,
        element = layui.element,
        permission = layui.abmPermission,
        laytpl = layui.laytpl,
        treeTable = layui.treeTable,
        selectPro = layui.selectPro,
        transfer = layui.transfer

    const API_PREFIX = '/api';
    const DEFAULT_CHAR_LIST = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._';
    const VERIFY_LIST = {
        empty: /^\s*$/,
        notEmpty: function (value) {
            return !/^\s*$/.test(value);
        },
    };

    const LAYER_TYPE_TIP = 4;

    const REQUIRE_CACHE = [];

    // const DEFAULT_DATETIME_FORMAT = 'MMM DD, YYYY, h:mm:ss A';
    const DEFAULT_DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';

    // 获取 layui 自带的处理 hashchange 的方法
    const LAYUI_HASHCHANGE_ACTION = window.onhashchange;

    const ABM_ROUTER_ONE_KEY = 'ABM_ROUTER_ONE_KEY',
          ABM_ONE_KEYS       = 'ABM_ONE_KEYS';

    // 用来标记是否是因为 tab 的改变，而更改的 hash，
    // 如果是因为 tab 改变，而更改 hash ，则不需要刷新页面（即不需要执行 layui 自带的处理 hashchange 的方法）
    let tabHashChange = false;
    let preventLayuiHashChangeAction = false;   // 是否要阻止 layui 自带的 hashchange 处理方法
    window.onhashchange = function () {
        if (!tabHashChange && !preventLayuiHashChangeAction) {
            LAYUI_HASHCHANGE_ACTION();
            abm.afterRefresh = null;
        }
        // 默认是要处理 layui 的 hashchange 方法的
        tabHashChange = false;
        preventLayuiHashChangeAction = false;
    };

    const resizeFunc = {
        'table': function () {
            for (const id in table.cache) {
                if ($('.layui-table-view[lay-id="' + id + '"]').is(':visible')) {
                    try {
                        table.resize(id);
                    } catch (err) {
                    }
                }
            }
        },
    };


    class Component {
        constructor(options) {
            this.el = options.el || null;
            this.params = options.params || {};
            this.actions = options.actions || {};

            const that = this;

            let root;
            if (null === this.el) {
                root = document;
            } else {
                root = document.querySelector(this.el);
            }

            if (!root) {
                return null;
            }

            const elems = root.querySelectorAll('[abm-component]');

            if (elems) {
                elems.forEach(function (el) {
                    if (el.hasAttribute('abm-complete')) {
                        return
                    }

                    el.id = el.id || abm.randomStr(10, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789');

                    const component = el.getAttribute('abm-component'),
                        template = 'abm-components/' + component.replaceAll('.', '/');

                    let params = (el.getAttribute('abm-params') || '').replaceAll('\'', '"');
                    try {
                        params = JSON.parse(params);
                    } catch (err) {
                        params = that.params[params] || {};
                    }

                    layui.view(el.id).render(template, params).then(function () {
                        const action = el.getAttribute('abm-then');
                        action && that.actions[action] && that.actions[action].call(this);

                    }).done(function () {
                        const action = el.getAttribute('abm-done');
                        action && that.actions[action] && that.actions[action].call(this);

                        el.setAttribute('abm-complete', '')
                    });
                });
            }
        }
    }

    class ABM_Tab {
        constructor(options) {
            this.filter = options.filter;                    // tab 的 filter
            this.name = options.name || 'tab_id';            // hash 中表示 tab id 的字段
            this.getId = options.getId || null;              // 获取 tab id，默认是 lay-id 对应的值
            this.generateId = options.generateId || null;    // 生成 lay-id，如果自定义了获取 lay-id 方法，则需要定义此方法
            this.listened = false;                           // 判断是否已经执行了 listen 方法，防止多次执行

            if (!this.filter) {
                throw '参数 filter 必须存在';
            }
        }

        changeTab() {
            // 页面加载完成之后，根据 layui.router() 来改变 tab 的显示状态
            let id = layui.router().search[this.name];
            if (id) {
                if (this.generateId && typeof this.generateId === 'function') {
                    id = this.generateId(id);
                }
                element.tabChange(this.filter, id);
            }
            tabHashChange = false;
        }

        listen(callback = null) {
            const that = this,
                el = $('.layui-tab[lay-filter="' + that.filter + '"]')

            if (this.listened || !el || !el.length || el.data('listened')) {
                return;
            }
            this.listened = true;
            el.data('listened', 'listened')

            that.changeTab();
            abm.afterRefresh = function () {
                that.changeTab();
            };

            // 监听 tab 的改变
            element.on('tab(' + this.filter + ')', function (obj) {
                // 执行自定义的 callback
                if (callback && typeof callback === 'function') {
                    callback.call(this, obj);
                }

                if (!abm.afterRefresh) {
                    abm.afterRefresh = function () {
                        that.changeTab();
                    };
                }

                // 改变 hash
                let id = $(this).attr('lay-id');
                if (that.getId && typeof that.getId === 'function') {
                    id = that.getId(id);
                }

                const router = layui.router(),
                    path = router.path,
                    search = router.search;

                search[that.name] = id;

                let href = '/' + path.join('/');
                for (const index in search) {
                    if (search.hasOwnProperty(index)) {
                        href += '/' + index + '=' + search[index];
                    }
                }

                // 在改变 hash 之前，设置不执行默认的 layui hashchange
                tabHashChange = true;

                location.hash = href;

            });
        }
    }

    class ABMStorage {
        constructor(type = 'local') {
            switch (type) {
                case 'session':
                    this.storage = sessionStorage;
                    break;
                default:
                    this.storage = localStorage;
            }
        }

        setItem(key, data) {
            try {
                if (typeof data !== 'string') {
                    this.storage.setItem(key, JSON.stringify(data));
                } else {
                    this.storage.setItem(key, data);
                }
            } catch (err) {
                console.log(err);
                return false;
            }
            return true;
        }

        getItem(key) {
            const data = this.storage.getItem(key);
            try {
                return JSON.parse(data);
            } catch (err) {}

            return data;
        }

        removeItem(key) {
            return this.storage.removeItem(key);
        }
    }

    document.querySelectorAll('.abm-tips').forEach(el => {
        const trigger = (el.dataset.trigger || 'hover').toLowerCase();
        const content = el.dataset.content || '';

        if (content && ['click', 'hover'].includes(trigger)) {
            let tipIndex;
            let allowClose = true;
            let timeout;

            function openTip() {
                if (tipIndex) {
                    return tipIndex;
                }

                return layer.open({
                    type: LAYER_TYPE_TIP,
                    content: [content, el],
                    shade: 0,
                    closeBtn: 0,
                    success: (o, index) => {
                        const tipEl = document.getElementById('layui-layer' + index);
                        if (tipEl) {
                            tipEl.addEventListener('mouseenter', () => {
                                allowClose = false;
                                clearTimeout(timeout);
                            });

                            tipEl.addEventListener('mouseleave', () => {
                                allowClose = true;
                                autoCloseTip();
                            });
                        }
                    },
                    end: () => {
                        tipIndex = 0;
                    }
                });
            }

            function autoCloseTip() {
                timeout = setTimeout(() => {
                    if (tipIndex && allowClose) {
                        layer.close(tipIndex);
                        tipIndex = 0;
                    }
                }, 2000);
            }

            if ('click' === trigger) {
                // el.addEventListener('click', () => {
                //     tipIndex = openTip();
                //     allowClose = true;
                //
                //     autoCloseTip();
                // });
            } else if ('hover' === trigger) {
                el.addEventListener('mouseover', () => {
                    tipIndex = openTip();

                    allowClose = false;
                    clearTimeout(timeout);
                });

                el.addEventListener('mouseout', () => {
                    allowClose = true;
                    autoCloseTip();
                });
            }


        }
    });

    // 存储 loading 父元素与其动画对象
    const abmLoadingMap = new Map();

    const abm = {
        waitingModules: [],
        requiredModules: [],
        sessionStorage: new ABMStorage('session'),
        localStorage: new ABMStorage(),
        pageLoadIndex: null,
        appBody: function () {
            return document.getElementById('LAY_app_body');
        },
        verifyLogin: function (res) {
            if (res[setter.response.statusName] === setter.response.statusCode.logout) {
                admin.exit();
            }
        },

        overdueDays: function (date) {
            const end = new Date();
            const start = new Date(date);
            const diff = end.getTime() - start.getTime();
            const days = Math.floor(diff / (24 * 60 * 60 * 1000));
            return Math.max(0, days);
        },

        datetimeToDate: function (datetime) {
            const date = new Date(datetime);
            const year = date.getFullYear();
            const month = date.getMonth() + 1;
            const day = date.getDate();
            return `${year}-${month}-${day}`;
        },

        autocomplete: function (id, list = []) {
            const el = document.getElementById(id);

            el.setAttribute('autocomplete', 'off');

            el.addEventListener('focus', function () {
                _handleInput();
            });


            el.removeEventListener('input', _handleInput);
            el.addEventListener('input', _handleInput);
            el.removeEventListener('keydown', _handleKeyDown);
            el.addEventListener('keydown', _handleKeyDown);

            // 生成 html
            const elem = document.createElement('div');
            elem.classList.add('layui-unselect', 'layui-form-select');
            el.insertAdjacentElement('afterend', elem);
            const HTML = `<dl class="layui-anim layui-anim-upbit" style="top: 6px;">${list.map(item => `<dd lay-value="${item}">${item}</dd>`).join('')}</dl>`;
            elem.innerHTML = HTML;

            function _handleKeyDown(e) {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    _next();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    _prev();
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    _enter();
                } else if (e.key === 'Tab') {
                    _hide(true);
                }
            }

            let selectedIndex = -1;
            function _next() {
                const suggestions = Array.from(elem.querySelectorAll('dd:not(.layui-hide)'));
                if (suggestions.length === 0) {
                    return;
                }

                selectedIndex = (selectedIndex + 1) % suggestions.length;
                _highlight(suggestions);
            }

            function _prev() {
                const suggestions = Array.from(elem.querySelectorAll('dd:not(.layui-hide)'));
                if (suggestions.length === 0) {
                    return;
                }

                selectedIndex = (selectedIndex - 1 + suggestions.length) % suggestions.length;
                _highlight(suggestions);
            }

            function _highlight(suggestions) {
                suggestions.forEach(suggestion => {
                    suggestion.classList.remove('layui-this');
                });
                if (selectedIndex >= 0) {
                    suggestions[selectedIndex].classList.add('layui-this');
                }
            }

            function _enter() {
                const suggestions = Array.from(elem.querySelectorAll('dd:not(.layui-hide)'));
                if (suggestions.length === 0 || selectedIndex < 0) {
                    return;
                }

                el.value = suggestions[selectedIndex].textContent;
                _hide(true);
                selectedIndex = -1;
            }

            function _hide(blur = false) {
                elem.classList.remove('layui-form-selected');
                blur && el.blur();
            }

            function _show() {
                elem.classList.add('layui-form-selected');
            }

            function _handleInput() {
                const value = el.value.toLowerCase();
                // if (value.trim() === '') {
                //   _hide();
                //   return;
                // }

                const suggestions = list.filter(item => (item || '').toLowerCase().includes(value));

                _displaySuggestions(suggestions);
            }

            function _displaySuggestions(suggestions) {
                if (suggestions.length === 0) {
                    _hide();
                    return;
                }

                elem.querySelectorAll('dd').forEach(dd => {
                    dd.removeEventListener('click', _handleDdClick);
                    dd.classList.remove('layui-this');

                    const value = dd.getAttribute('lay-value');
                    if (suggestions.includes(value)) {
                    dd.classList.remove('layui-hide');
                    dd.addEventListener('click', _handleDdClick);
                    } else {
                    dd.classList.add('layui-hide');
                    }
                });

                _show();
            }

            function _handleDdClick(e) {
                el.value = e.target.getAttribute('lay-value');
                _hide(true);
            }

            document.removeEventListener('click', _handleDocumentClick);
            document.addEventListener('click', _handleDocumentClick);

            function _handleDocumentClick(e) {
                if (!elem.contains(e.target) && !el.contains(e.target)) {
                    _hide(true);
                }
            }
        },

        /**
         * 页面跳转功能
         * @param {string} to 
         * @returns 
         */
        redirect: function (to) {
            if (!to) {
                return false;
            }

            if (/^https?:\/\/.*/.test(to)) {
                location.href = to;
            }

            else {
                location.hash = to;
            }
        },

        auth: function () {
            try {
                const userKey = setter.userName || 'abmAdminUser';
                return layui.data(userKey);
            } catch (err) {}

            return null;
        },

        isAdmin: function () {
            const adminList = [
                'bruce.li@china-abm.com',
            ];

            return abm.auth() && abm.auth().email && adminList.includes(abm.auth().email);
        },

        // 更改页面的 hash 而不重新渲染页面
        changeHashTo: function (hash) {
            preventLayuiHashChangeAction = true;
            location.hash = hash;
        },

        // 页面跳转
        redirectTo: function (hash, mode = 'abm') {
            if (mode === 'abm') {
                abm.changeHashTo(hash);
                abm.refresh();
            } else {
                const loadingId = abm.abmLoading(abm.appBody(), { fontSize: '2em' });
                location.hash = hash;
                abm.closeAbmLoading(loadingId);
            }
        },

        refresh: function () {
            const appBody = abm.appBody();

            let loadingId = '';
            if (appBody) {
                loadingId = abm.abmLoading(appBody, {
                    fontSize: '2em',
                });
            }

            layui.index.render(function () {
                if (loadingId) {
                    abm.closeAbmLoading(loadingId);
                }
            });
        },

        debounce: function (fn, delay = 500) {
            let timer = null;

            return function (...args) {
                const that = this;
                clearTimeout(timer);
                timer = setTimeout(() => {
                    fn.apply(that, args);
                }, delay);
            }
        },

        bulingbuling: function (el, times = 0, forward = false) {
            el.style.transition = 'opacity .3s ease';
            el.style.opacity = 0;

            let start = null;
            let count = 0;

            let cycle = 1500;       // 周期，单位是 ms
            function _bulingbuling(timestamp) {
                if (start === null) {
                    start = timestamp;
                }

                const elapsed = timestamp - start;

                if (!elapsed) {
                    el.style.opacity = 1;
                }

                if (elapsed > (cycle * 2 / 3)) {
                    el.style.opacity = 0.3;
                }

                if (elapsed > cycle) {
                    start = null;
                    count++;
                }

                if (times === 0 || count < times) {
                    requestAnimationFrame(_bulingbuling);
                } else if (forward) {
                    el.style.opacity = 1;
                }
            }

            requestAnimationFrame(_bulingbuling);
        },

        closePageLoading: function () {
            abm.closeAbmLoading(abm.pageLoadIndex);
        },

        pageLoading: function (root = null) {
            abm.pageLoadIndex = abm.abmLoading(root, {
                fontSize: '2em',
            });
        },

        abmLoading: function (root = null, config = {}) {
            function _getZIndex() {
                try {
                    if (layer.zIndex) {
                        layer.index++;
                        return layer.zIndex;
                    }
                } catch {}
                return 20000;
            }
            let {zIndex, position, fontSize} = Object.assign({
                zIndex: _getZIndex(),
                position: 'absolute',
                fontSize: '1em',
            }, config || {});

            if (null === root) {
                root     = document.body;
                zIndex   = (config || {}).zIndex || _getZIndex();
                position = (config || {}).position || 'fixed';
                fontSize = (config || {}).fontSize || '2em';
            }

            const id = abm.generateId() + new Date().valueOf();

            const html = `
                <div class="abm-loading" id="${id}" style="position:${position};z-index:${zIndex};inset:0;background-color:rgba(255, 255, 255, 0.8);display:flex;align-items:center;justify-content:center;">
                    <i style="font-size:${fontSize};" class="layui-icon layui-icon-loading-1 layui-anim layui-anim-rotate layui-anim-loop"></i>
                </div>
            `;

            // app body 使用的是 fixed，其它情况使用 relative
            const animationPosition = root === abm.appBody() ? 'fixed' : 'relative';
            const animation = root.animate([
                { position: animationPosition }
            ], {
                fill: 'forwards'
            });
            animation.id = 'ABM-LOADING-ANIMATION-' + id;
            abmLoadingMap.set(root, animation);

            root.insertAdjacentHTML('beforeend', html);

            return id;
        },

        startWith: function (haystack, needle, ignoreCase = true) {
            if (ignoreCase) {
                haystack = haystack.toLowerCase();
                needle = needle.toLowerCase();
            }

            return 0 === haystack.indexOf(needle);
        },

        closeAbmLoading: function (id) {
            return new Promise(function (resolve) {
                const el = document.getElementById(id);
                if (el) {
                    // 添加关闭动画，使 loading 关闭更平滑
                    el.animate([
                        { 'opacity': 0 }
                    ], {
                        duration: 300,
                        fill: 'forwards'
                    }).onfinish = function () {
                        const parent = el.parentElement;
                        if (abmLoadingMap.has(parent)) {
                            abmLoadingMap.get(parent).cancel();
                            abmLoadingMap.delete(parent);
                        }
                        el.remove();
                        resolve();
                    };
                } else {
                    resolve();
                }
            });
        },

        /**
         * 基本的响应行为，注意会根据 res 自动弹窗提醒，如果不需要，则不要使用此方法
         * @param res
         * @param callback
         * @param errCallback
         */
        baseResponseAction: function (res, callback = null, errCallback = null) {
            if (res.code === 0) {
                abm.successMsg(res.msg);
                if (abm.isset(callback) && typeof callback === 'function') {
                    callback(res);
                }
            } else {
                abm.errMsg(res.msg);
                if (abm.isset(errCallback) && typeof errCallback === 'function') {
                    errCallback(res);
                }
            }
        },

        /**
         * 深拷贝
         * @param value
         * @returns {*}
         */
        deepCopy: function (value) {
            // 如果参数不是 object 类型的，那么就直接返回
            if (typeof value !== 'object' || value === null) return value;

            const newObj = value instanceof Array ? [] : {};
            for (const key in value) {
                if (value.hasOwnProperty(key)) {
                    newObj[key] = typeof value[key] === 'object' ? abm.deepCopy(value[key]) : value[key];
                }
            }
            return newObj;
        },

        /**
         * 删除方法
         * @param id
         * @param options
         * @param afterDelete
         */
        delete: function (id, options = {}, afterDelete = null) {
            abm.needPromptAction({
                formType: 0,
                title: 'Pleade input word `delete` confirm delete !'
            }, function (value, index) {
                if (value != 'delete') {
                    abm.errMsg('Pleade input word `delete` confirm delete !');
                    return false;
                }
                layer.close(index);
                abm.deleteAction(id, options, afterDelete);
            });
        },

        /**
         * 删除行为，实际上 delete 和 forceDelete 都调用了此方法
         * @param id
         * @param options
         * @param afterDelete
         */
        deleteAction: function (id, options = {}, afterDelete = null) {
            const url = options.url || getDeleteUrl(id),
                type = options.type || 'DELETE',
                success = afterDelete || options.success || null,
                error = options.error || null,
                data = options.data || {};

            abm.req($.extend(options, { url, type, data, error }, {
                success: function (res) {
                    if (success && typeof success === 'function') {
                        return success(res);
                    }

                    abm.baseResponseAction(res, function () {
                        setTimeout(function () {
                            location.reload();
                        }, 800);
                    });
                },
            }));
        },

        /**
         * 禁用 input 相关元素
         * @param el
         */
        disableBtn: function (el) {
            $(el).attr('disabled', '').addClass('layui-disabled');
        },

        /**
         * 启用 input 相关元素
         * @param el
         */
        enableBtn: function (el) {
            $(el).removeAttr('disabled').removeClass('layui-disabled');
        },

        /**
         * 开启页面搜索
         * @param filter        Submit Button 的 lay-filter 对应的值
         * @param tableId       此参数有三个可选值：
         *                          1. 要刷新的表格的 id 属性（不是 html 中的 id，而是表格基本属性中的 id，具体见 layui 数据表格文档）
         *                          2. 要刷新的表格对象，即 table.render() 的返回值
         *                          3. 一个 function 执行自定义方法
         * @param resetId       Reset Button 的 id
         * @param submitId      Submit Button 的 id，默认与 filter 相同
         */
        enableSearch: function (filter, tableId, resetId = '', submitId = filter) {
            form.render()
            form.on(`submit(${filter})`, function (obj) {
                try {
                    if (tableId) {
                        const options = {
                            where: obj.field,
                            page: { curr: 1 },
                        };

                        switch (typeof tableId) {
                            case 'string':
                                table.reload(tableId, options);
                                break;
                            case 'object':
                                tableId.reload(options);
                                break;
                            case 'function':
                                tableId(obj);
                        }
                    }
                } catch (err) {

                }
                return false;
            });

            if (resetId && typeof resetId === 'string') {
                $(`#${resetId}`).click(function () {
                    setTimeout(function () {
                        $(`#${submitId}`).click();
                    }, 100);
                });
            }
        },

        /**
         * 启用锁屏特效
         */
        enableLockScreen() {
            // 初始化锁屏特效
            //tonyLockScreen.init()
        },

        /**
         * 错误消息提醒
         * @param msg
         * @param options
         */
        errMsg: function (msg, options = {}) {
            layer.msg(msg, $.extend({ icon: 5 }, options));
        },

        /**
         * 强制删除，如果 Model 使用了软删除的话
         * @param id
         * @param options
         * @param afterDelete
         */
        forceDelete: function (id, options = {}, afterDelete = null) {
            abm.needPromptAction({}, function (value, index) {
                if (abm.verify(value, 'empty')) {
                    abm.errMsg('Please Input Note.');
                    return false;
                }

                abm.deleteAction(id, $.extend({
                    data: {
                        force_delete: true,
                        note: value,
                    },
                }, options), afterDelete);

                layer.close(index);
            });
        },

        /**
         * 表单提交
         * @param filter
         * @param action
         * @param disableWhenSubmit
         * @param lastReturn
         */
        formSubmit: function (filter, action = null, disableWhenSubmit = true, lastReturn = false) {
            form.on(`submit(${filter})`, function (obj) {
                try {
                    if (disableWhenSubmit) {
                        abm.disableBtn(this);
                    }

                    if (action && typeof action === 'function') {
                        action.call(this, obj);
                    }
                } catch (err) {
                    //
                }

                return lastReturn;
            });
        },

        // 规范别名：abm.form.submit
        form: {
            submit: function (filter, action = null, disableWhenSubmit = true, lastReturn = false) {
                return abm.formSubmit(filter, action, disableWhenSubmit, lastReturn);
            }
        },

        generateId: function (len = 10) {
            const charList = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

            return abm.randomStr(len, charList);
        },

        /**
         * 获取页面名称（用于判断页面类型）
         * @param defaultName
         * @param id
         * @returns {*}
         */
        getPageName: function (defaultName = '', id = 'page-flag') {
            return getPageType(defaultName, id);
        },

        /**
         * 判断页面是否是 create 页面
         * @param id
         * @returns {*}
         */
        isCreatePage: function (id = 'page-flag') {
            return this.isPage('create', id);
        },

        /**
         * 判断页面是否是 edit 页面
         * @param id
         * @returns {*}
         */
        isEditPage: function (id = 'page-flag') {
            return this.isPage('edit', id);
        },

        isViewPage: function (id = 'page-flag') {
            return this.isPage('view', id);
        },

        /**
         * 判断两个值是否相等，主要是用于判断两个浮点数，如果是不是数字类型，则会判断两个值是否全等
         * [2021-12-17]
         * @param val1
         * @param val2
         * @param delta
         * @returns {boolean}
         */
        isEqual: function (val1, val2, delta = 0.00000001) {
            if (typeof val1 === 'number' && typeof val2 === 'number') {
                return Math.abs(val1 - val2) < delta;
            }
            return val1 === val2;
        },

        /**
         * 判断页面是否为指定页面
         * @param pageName
         * @param id
         * @returns {boolean}
         */
        isPage: function (pageName, id = 'page-flag') {
            return getPageType('', id) === pageName;
        },

        /**
         * 判断父页面是否为指定页面
         * @param pageName
         * @param id
         * @returns {boolean}
         */
        isParentPage: function (pageName, id = 'parent-page-flag') {
            return getPageType('', id) === pageName;
        },

        /**
         * 判断某个变量是否存在，如果变量值为 undefined 或 null 则视为不存在
         * @param value
         * @returns {boolean}
         */
        isset: function (value) {
            return typeof value !== 'undefined' && value !== null;
        },

        loading: function (time = 0) {
            return layer.load(1, {
                shade: [0.8, '#FFF'],
                time,
            });
        },

        closeLayer: function (index) {
            index && layer.close(index);
        },

        /**
         * 需要再次确认的方法，通常用于删除
         * @param text
         * @param options
         * @param afterConfirmed
         * @param cancelConfirm
         */
        needConfirmAction: function (text = 'Are you sure?', options = {}, afterConfirmed = null, cancelConfirm = null) {
            layer.confirm(text, $.extend({
                icon: 3,
                title: 'Confirm',
                btn: ['Yes', 'No'],
                cancel: function (index) {
                    if (abm.isset(cancelConfirm) && typeof cancelConfirm === 'function') {
                        cancelConfirm(index)
                    }
                },
            }, options), function (index) {
                if (abm.isset(afterConfirmed) && typeof afterConfirmed === 'function') {
                    return afterConfirmed(index);
                }

                layer.close(index);
            }, function (index) {
                if (abm.isset(cancelConfirm) && typeof cancelConfirm === 'function') {
                    return cancelConfirm(index);
                }
            });
        },

        /**
         * 需要调用 prompt 的方法
         * @param options
         * @param afterPrompt
         * @param cancelPrompt
         */
        needPromptAction: function (options = {}, afterPrompt = null, cancelPrompt = null) {
            layer.prompt($.extend({
                formType: 2,
                title: 'Please Input',
                btn: ['Yes', 'No'],
                btn2: function (index, layero) {
                    if (cancelPrompt && typeof cancelPrompt === 'function') {
                        cancelPrompt(index, layero);
                    }
                },
                cancel: function (index, layero) {
                    if (cancelPrompt && typeof cancelPrompt === 'function') {
                        cancelPrompt(index, layero);
                    }
                },
            }, options), function (value, index, elem) {
                if (abm.isset(afterPrompt) && typeof afterPrompt === 'function') {
                    return afterPrompt(value, index, elem);
                }
                layer.close(index);
            });
        },

        /**
         * 生成随机字符串
         * @param len
         * @param charList
         * @returns {*}
         */
        randomStr: function (len = 10, charList = DEFAULT_CHAR_LIST) {
            try {
                let charLength = charList.length;
                if (!charLength) {
                    charList = DEFAULT_CHAR_LIST;
                    charLength = charList.length;
                }

                let index;
                let res = '';
                for (let i = 0; i < len; i++) {
                    index = Math.floor(Math.random() * charLength);
                    res += charList[index];
                }
                return res;
            } catch (err) {
                console.error(err);
                return null;
            }
        },

        // 默认的 request 错误处理
        defaultReqError: function (err, callback404 = null, msg404 = '') {
            if (
                err.hasOwnProperty('responseJSON') &&
                err.responseJSON &&
                err.responseJSON.hasOwnProperty('msg') &&
                err.responseJSON.msg
            ) {
                const errJson = err.responseJSON;
                let next   = true;
                let msg    = err.responseJSON.msg;
                let errMsg = 'Error! Please try again!';

                if (errJson.code === 404) {
                    if (callback404 && typeof callback404 === 'function') {
                        next = callback404();
                    } else if (msg404 && typeof msg404 === 'string') {
                        msg  = msg404;
                        next = true;
                    }
                }

                if (next) {
                    if (typeof msg === 'string') {
                        errMsg = ['<p>Error:</p>', msg].join('');
                    } else if (typeof msg === 'object' && msg.length) {
                        errMsg = msg[0] ? ['<p>Error:</p>', msg[0]].join('') : errMsg;
                    }

                    view.error(errMsg, { title: 'Error!' });
                }
            }
        },

        authorizationToken: function () {
            try {
                return layui.data(setter.tableName)[setter.request.tokenName];
            } catch {}

            return '';
        },

        req: function (options) {
            const success = options.success,
                error = options.error,
                request = setter.request,
                response = setter.response;

            options.data = options.data || {};
            options.headers = options.headers || {};

            if (request.tokenName) {
                const sendData = typeof options.data === 'string' ? JSON.parse(options.data) : options.data,
                    tokenName = request.tokenName,
                    defaultToken = layui.data(setter.tableName)[tokenName] || '';

                //if (!(tokenName in sendData)) {
                //    sendData[tokenName] = defaultToken;
                //}

                const headers = options.headers;

                headers[request.tokenNameBear] = tokenName in headers ? headers[tokenName] : defaultToken;
            }

            delete options.success;
            delete options.error;

            const callback404 = options.callback404 || null;
            const msg404      = options.msg404 || '';

            return $.ajax($.extend({
                type: 'get',
                dataType: 'json',
                success: function (res) {
                    abm.verifyLogin(res);
                    if (res[response.statusName] === response.statusCode.ok) {
                        typeof options.done === 'function' && options.done(res);
                    } else {
                        // 其它错误
                    }

                    typeof success === 'function' && success(res);
                },
                error: function (err) {
                    console.log(err)
                    typeof error === 'function' && error(err, abm.defaultReqError);

                    // 没有设置 error 时，调用默认的 error 处理函数
                    if (typeof error === 'undefined') {
                        abm.defaultReqError(err, callback404, msg404);
                    }
                },
            }, options));
        },

        // 规范别名：abm.request
        request: function (options) {
            return abm.req(options);
        },

        export: function (config = {}) {
            console.log(config);
            const url = config.url || '';
            if (!url) {
                throw 'URL couldn\'t be empty!';
            }

            const cols = config.cols || [];
            const total = config.total || 0;
            const perPage = config.perPage || 100;
            const data = config.data || {};

            const totalPages = Math.ceil(total / perPage);

            abm.pageLoading();
            const requests = [];
            const alertLoading = layer.alert('Getting data... <span id="LAY-abm-export-completed-percent">0.00%</span>', {
                closeBtn: 0,
                title: '',
                btn: ['Cancel'],
                shade: 0,
            }, function () {
                requests.forEach(function (request) {
                    request.abort();
                });
                abm.closePageLoading();
            });

            let completed = 0;
            const promiseList = [];
            const elem = document.getElementById('LAY-abm-export-completed-percent');

            for (let page = 1; page <= totalPages; page++) {
                const promise = new Promise(function (resolve, reject) {
                    const request = abm.req({
                        url,
                        data: Object.assign({
                            isExport: true,
                            limit: perPage,
                            page,
                        }, data),
                        success: function (res) {
                            if (res.code === 0 && res.data && res.data.length) {
                                completed++;

                                if (elem) {
                                    elem.innerHTML = ((completed / totalPages) * 100).toFixed(2) + '%';
                                }
                                resolve(res.data);
                            }

                            reject();
                        },
                        error: function () {
                            reject();
                        },
                    });

                    requests.push(request);
                });

                promiseList.push(promise);
            }

            Promise.all(promiseList).then(function (resData) {
                resData = resData.flat();
                if (config.parseData && typeof config.parseData === 'function') {
                    resData = config.parseData(resData);
                }

                const labelList = [];
                const exportData = [];

                cols.forEach(function (col) {
                    labelList.push(col.label);
                });

                resData.forEach(function (item) {
                    const exportItem = cols.map(function (col) {
                        return item[col.key] || '';
                    });

                    exportData.push(exportItem);
                });

                if (window.XLSX) {
                    const XLSX = window.XLSX;
                    const xlsxExportData = [];
                    resData.forEach(function (item) {
                        const xlsxExportItem = {};
                        for (const col of cols) {
                            xlsxExportItem[col.key] = item[col.key] || '';
                        }

                        xlsxExportData.push(xlsxExportItem);
                    });
                    const worksheet = XLSX.utils.json_to_sheet(xlsxExportData);
                    const workbook = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

                    XLSX.utils.sheet_add_aoa(worksheet, [labelList], { origin: 'A1' });

                    XLSX.writeFile(workbook, 'export.xlsx');
                } else {
                    table.exportFile(labelList, exportData, 'csv');
                }
                abm.closePageLoading();
            }).catch(function (err) {
                console.log(err);
                requests.forEach(function (request) {
                    request.abort();
                });
                abm.closePageLoading();
            }).finally(function () {
                layer.close(alertLoading);
            });
        },

        /**
         * 验证不能为空
         * @param value
         * @returns {*}
         */
        required: function (value) {
            return this.verify(value, 'notEmpty');
        },

        /**
         * 保存数据方法，不建议在外部调用
         * @param options
         */
        save: function (options = {}) {
            const success = options.success || null,
            redirectHash = options.redirectHash || null;

            delete options.success;
            abm.req($.extend(options, {
                success: function (res) {
                    if (success && typeof success === 'function') {
                        return success(res);
                    }

                    abm.baseResponseAction(res, function () {
                        setTimeout(function () {
                            location.hash = redirectHash ? redirectHash : getBaseUrl();
                        }, 800);
                    });
                },
            }));
        },

        /**
         * 存储数据方法
         * @param data
         * @param options
         * @param afterStore
         * @returns {*|void}
         */
        store: function (data, options = {}, afterStore = null) {
            const url = options.url || getStoreUrl(),
                type = options.type || 'POST',
                success = afterStore || options.success || null,
                error = options.error || null;

            return abm.save($.extend(options, { url, type, data, success, error }));
        },

        /**
         * 成功消息提醒
         * @param msg
         * @param options
         */
        successMsg: function (msg, options = {}) {
            layer.msg(msg, $.extend({ icon: 6 }, options));
        },

        /**
         * 规范别名：abm.table
         * @param options
         * @param actions
         * @returns {*}
         */
        table: function (options, actions = []) {
            return abm.tableRender(options, actions);
        },

        /**
         * 加强版的 table.render()
         * @param options
         * @param actions
         * @returns {*}
         */
        tableRender: function (options, actions = []) {
            if (!hasToolBar(options.cols || []) && actions.length) {
                const tplId = createTableActionsTpl(actions);

                // 防止刷新时重复添加，将模板复制到 table 的前面，在刷新页面时随页面一起渲染
                const el = document.getElementById(tplId);
                if (el) {
                    const cloneEl = el.cloneNode(true),
                        thisEl = document.querySelector(options.elem);
                    if (cloneEl && thisEl) {
                        thisEl.insertAdjacentElement('beforeBegin', cloneEl);
                    }
                    el.remove();
                }

                options.cols[0].push({
                    fixed: 'right',
                    title: '操作',
                    toolbar: `#${tplId}`,
                    width: 80,
                    align: 'center',
                });
            }

            const done = options.done || null;
            const obj = Object.assign({
                headers: {
                    Authorization: layui.data(setter.tableName)['access_token'],
                },
                parseData: function (res) {  
                    if(res.count == 0)
                    {
                       return {
                         'code': 201, //接口状态
                         'msg': 'No Data', //提示文本
                         'count': 0, //数据长度
                         'data': [] //数据列表，是直接填充进表格中的数组
                       }
                    }
                    return res; //必须返回，不然有BUG
                },
                text: {
                    'none': 'No Data'
                }
            }, options, {
                done: function (res) {
                    abm.verifyLogin(res);
                    obj.res = res;
                    if (!abm.isset(done) || (typeof done === 'function' && done(res))) {
                        $('.layui-table tr').each(function (_, tr) {
                            const oldBgColor = tr.style.background || tr.style.backgroundColor || '';
                            if (oldBgColor) {
                                $(tr).data('old_bg_color', oldBgColor);
                            }
                        });
                        // 这里的代码有两种情况会执行
                        // 1. 传入的 done 不是 function
                        // 2. 传入的是 function 并且 返回值是 true
                        if (!hasToolBar(options.cols || []) && actions.length) {
                            $('#LAY_app_body').click(function () {
                                $('.abm-table-actions').css('display', 'none');
                                $('.layui-table tr').each(function (_, tr) {
                                    const oldBgColor = $(tr).data('old_bg_color') || '';
                                    $(tr).css('background-color', oldBgColor || '');
                                });
                            });

                            $('.abm-table-actions-box').off('click').click(function (e) {
                                const that = this;
                                const offset = $(this).offset();

                                // const tbody = $(this).parentsUntil('table', 'tbody');
                                const tr = $(this).parentsUntil('tbody', 'tr');

                                setTimeout(function () {
                                    let display = e && e.target.nodeName === 'DD' ? 'none' : 'block';
                                    const el = $(that).find('.abm-table-actions');
                                    const outer = $(that).find('.abm-table-actions-arrow-outer');
                                    const inner = $(that).find('.abm-table-actions-arrow-inner');

                                    // tbody.find('tr').css('background-color', '');

                                    if (!el.find('dd').length) {
                                        return
                                    }

                                    if (display === 'block') {
                                        tr.css({ 'background-color': 'aliceblue' });
                                    }

                                    el.css('display', display);

                                    el.css({
                                        left: offset.left - el.width() + ($(that).width() / 2) - 25 + 'px',
                                        top: offset.top - 4 + 'px',
                                    });
                                    outer.css({
                                        position: 'absolute',
                                        width: 0,
                                        height: 0,
                                        right: '-15px',
                                        top: '9px',
                                        'z-index': 2000,
                                        border: '8px solid transparent',
                                        'border-left-color': '#bbb',
                                    });
                                    inner.css({
                                        position: 'absolute',
                                        width: 0,
                                        height: 0,
                                        border: '7px solid transparent',
                                        'border-left-color': '#fff',
                                        left: '-8px',
                                        top: '-7px',
                                    });

                                    // 调整显示的位置，防止出现在页面底部，导致部分操作不可用
                                    const t = $(window).height() - (el.offset().top - $(document).scrollTop()) - el.height();
                                    if (t <= 5) {
                                        el.css({
                                            top: offset.top - el.height() + 30 + 'px',
                                        });
                                        outer.css({
                                            top: 'unset',
                                            bottom: '9px',
                                        });
                                    }
                                }, 100);
                            });
                        }

                        $('.abm-table-actions [lay-href]').off('click').on('click', function () {
                            let href = $(this).attr('lay-href');
                            if (href) {
                                if (href[0] === '/') {
                                    href = href.substr(1);
                                }
                                if (!href) {
                                    return false;
                                }

                                const newWin = window.open('/backend/start/#/' + href, '_blank');
                                newWin.focus();
                                $('.abm-table-actions').hide();
                                return false;
                            }
                            return true;
                        });
                    }
                }
            });

            

            if (obj.tree) {
                // 如果是树形表格，则使用此方法
                // if(obj.where)
                // {
                //     obj.where.limit = 100;
                // }
                // else
                // {
                //     obj.where = { limit: 100};
                // }

                // 上面的方法会覆盖掉用户自己设置的 limit
                if (!obj.where) {
                    obj.where = { limit: 100 };
                } else if (!obj.where.limit) {
                    obj.where.limit = 100;
                }

                return treeTable.render(obj);
            }
            return table.render(obj);
        },

        /**
         * 更新方法
         * @param data
         * @param id
         * @param options
         * @param afterUpdate
         * @returns {*|void}
         */
        update: function (data, id, options = {}, afterUpdate = null) {
            const url = options.url || getUpdateUrl(id),
                type = options.type || 'PUT',
                success = afterUpdate || options.success || null,
                error = options.error || null;

            return abm.save($.extend(options, { url, type, data, success, error }));
        },

        /**
         * 验证方法
         * @param value
         * @param type
         * @returns {*|*|*}
         */
        verify: function (value, type) {
            if (abm.isset(type) && typeof type === 'string' && abm.isset(VERIFY_LIST[type])) {
                type = VERIFY_LIST[type];
            }

            return verifyAction(value, type);
        },


        /**
         * 获取表单数据值
         * @param el
         * @returns {null}
         */
        formValue: function (el) {
            const $el = document.querySelector(el);
            if ($el) {
                try {
                    const formData = new FormData($el);
                    const obj = {};

                    for (const item of formData.entries()) {
                        obj[item[0]] = item[1];
                    }
                    return obj;
                } catch (err) {
                    //
                }
            }
            return null;
        },

        /**
         * 返回 money 值，默认返回的是有两位小数的数字字符串，如果 format 为 false，那么返回一个浮点数
         * @param value
         * @param format
         * @returns {*}
         */
        moneyVal: function (value, format = true) {
            value = Number(value);
            if (isNaN(value)) {
                value = 0;
            }
            const money = Math.round(value * 100) / 100;
            if (format) {
                return money.toFixed(2);
            }
            return money;
        },

        /**
         * 设置页面值
         * @param key
         * @param value
         * @param el
         */
        setPageVal: function (key, value = null, el = null) {
            if (typeof key === 'string' && abm.isset(value)) {
                setOnePageVal(key, value, '', el);
            }

            if (typeof key === 'object') {
                const prefix = value || '';
                for (const index in key) {
                    if (key.hasOwnProperty(index)) {
                        setOnePageVal(index, key[index], prefix, el);
                    }
                }
            }
        },

        /**
         * 自动导入，用到时导入，没有用到则不导入，防止一次导入过多
         * @param obj
         */
        autoImport: function (obj) {
            const pageName = abm.getPageName().toLowerCase();
            const mod = obj[pageName];

            if (mod) {
                if (typeof mod === 'string') {
                    layui.use(mod, function () {
                        const m = layui[mod]
                        let mo = []

                        if (m && m.models) {
                            abm.loadModels(m.models)
                            mo = m.models.map(v => v.name ? v.name : v)
                        }
                        layui.use(mo, function () {
                            const mm = {}
                            for (const mi of mo) {
                                mm[mi] = layui[mi]
                                const mma = m.models.find(v => v.name === mi)

                                if (mma && mma.id) {
                                    layui[mi].id = mma.id
                                }
                            }
                            layui[mod].run(mm);
                        })
                    });
                } else if (typeof mod.run === 'function') {
                    const models = mod.models
                    let mo = []
                    if (models) {
                        abm.loadModels(models)
                        mo = models.map(v => v.name ? v.name : v)
                    }
                    layui.use(mo, function () {
                        const mm = {}
                        for (const mi of mo) {
                            mm[mi] = layui[mi]
                            const mma = models.find(v => v.name === mi)

                            if (mma && mma.id) {
                                layui[mi].id = mma.id
                            }
                        }
                        mod.run(mm);
                    })
                }
            }
        },

        loadModels: function (models) {
            for (let model of models) {
                if (typeof model === 'string') {
                    model = { name: model }
                }

                abm.loadModule(model.name || '', model.path || 'models/', model.filename || model.name || '')
            }
        },

        loadModule: function (module_name, module_path = 'models/', filename = module_name) {
            try {
                if (layui[module_name]) {
                    return layui[module_name]
                }

                module_path = '/' + module_path.replace(/^\/*(.*?)\/*$/, '$1') + '/'
                const path = '{/}' + setter.base + module_path + filename,
                    mods = {}

                mods[module_name] = path
                layui.extend(mods)
            } catch (err) {
            }

            return {}
        },

        /**
         * 添加 / 删除数组中的一条数据
         * @param arr
         * @param data
         * @param isPush                是否是要添加，默认为 false（如果不是添加，则为删除）
         * @param idName
         * @param itemIdName
         * @returns {self}
         */
        pushOrRemoveOneData: function (arr, data, isPush = false, idName = 'id', itemIdName = 'id') {
            const item = arr.find(v => (v[itemIdName] + '') === (data[idName] + ''));
            if (isPush && !item) {
                arr.push(data);
            }
            if (!isPush && item) {
                arr.remove(item);
            }
        },

        pushOrRemoveOneData_new: function (arr, data, isPush = false) {
            const item = arr.find(v => (v + '') === (data + ''));
            if (isPush && !item) {
                arr.push(data);
            }
            if (!isPush && item) {
                arr.remove(item);
            }
        },

        datetimeFormat: function (datetime, defaultFormat = DEFAULT_DATETIME_FORMAT) {
            return layMoment(datetime).format(defaultFormat);
        },

        /**
         * 检查密码中间件
         * @param next
         */
        checkPasswordMiddleware: function (next, cancelCheck = null) {
            window.event && window.event.preventDefault();

            $('#LAY_app').addClass('layui-hide');

            const cookieStr = document.cookie;
            const cookieName = 'ABM_CHECK_PASSWORD';
            const cookieValue = 'ok';
            if (cookieStr) {
                const cookieArr = cookieStr.split(';');
                for (const item of cookieArr) {
                    if (item.trim() === (cookieName + '=' + cookieValue).trim()) {
                        $('#LAY_app').removeClass('layui-hide');
                        if (next && typeof next === 'function') {
                            next();
                        }
                        return;
                    }
                }
            }

            abm.needPromptAction({
                title: 'Please input your password',
                formType: 1,
                offset: '200px',
            }, function (value, index) {
                abm.req({
                    url: '/api/user/checkPassword',
                    type: 'POST',
                    data: {
                        password: value,
                    },
                    success: function (res) {
                        if (res.code === 0) {
                            layer.close(index);

                            // 设置 cookie，后面几分钟就不需要验证了
                            const d = new Date();
                            d.setTime(d.getTime() + 10 * 60 * 1000);
                            const str = cookieName + '=' + cookieValue + '; expires=' + d.toUTCString() + '; path=/';
                            document.cookie = str;

                            // 验证通过
                            $('#LAY_app').removeClass('layui-hide');
                            if (next && typeof next === 'function') {
                                next();
                            }
                        } else {
                            layer.msg(res.msg, { icon: 5 });
                        }
                    },
                });
            }, function (index, layero) {
                if (cancelCheck && typeof cancelCheck === 'function') {
                    $('#LAY_app').removeClass('layui-hide');
                    cancelCheck(index, layero);
                }
            });
        },

        tab: function (options) {
            const el = $(`.layui-tab[lay-filter="${options.filter}"]`)
            if (!el || !el.length || el.data('listened')) {
                return {
                    listen: function () {
                    },
                }
            }

            return new ABM_Tab(options);
        },

        beforeRefresh: null,

        afterRefresh: null,

        resize: function (type = null) {
            if (type) {
                if (resizeFunc.hasOwnProperty(type)) {
                    resizeFunc[type]();
                }
            } else {
                for (const [key, item] of Object.entries(resizeFunc)) {
                    item();
                }
            }
        },

        /**
         * 前置 Zero
         * @param num
         * @param len
         * @param zero
         * @returns {string}
         */
        prefixZero: function (num, len, zero = '0') {
            return (Array(len).join(zero) + '' + num).slice(-len);
        },

        moneyFormat: function (money, currency = 'USD') {
            try {
                money = money.toString();
                money = money.replaceAll(',', '');
                money = Number(money);

                return money.toLocaleString('en-US', {
                    style: 'currency',
                    currency,
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                });
            } catch (err) {
                console.log(err);
            }

            return false;
        },

        /**
         * 转换时间日期为 UTC 格式，通常存储更新时会用到
         * @param datetime
         * @param format
         * @returns {*}
         */
        changeDatetimeToUTC: function (datetime = null, format = 'yyyy-MM-dd HH:mm:ss') {
            try {
                if (null === datetime) {
                    datetime = new Date();
                }
                if (!(datetime instanceof Date)) {
                    datetime = new Date(datetime);
                }

                const year = datetime.getUTCFullYear(),
                    month = abm.prefixZero(datetime.getUTCMonth() + 1, 2),
                    date = abm.prefixZero(datetime.getUTCDate(), 2),
                    hours = abm.prefixZero(datetime.getUTCHours(), 2),
                    minutes = abm.prefixZero(datetime.getUTCMinutes(), 2),
                    seconds = abm.prefixZero(datetime.getUTCSeconds(), 2);

                return format.replace('yyyy', year)
                    .replace('MM', month)
                    .replace('dd', date)
                    .replace('HH', hours)
                    .replace('mm', minutes)
                    .replace('ss', seconds);

            } catch (err) {
                console.error(err);
            }

            return datetime;
        },

        /**
         * 打开 icon 选择窗口
         * @param options
         */
        openIconFrame: function (options = {}) {
            new Promise(function (resolve, reject) {
                const template = options.template || '';
                if (options.data) {
                    renderIconFrame(resolve, options.data, template, options.afterSelected);
                } else if (localStorage.getItem('ABM_icons')) {
                    const localData = JSON.parse(localStorage.getItem('ABM_icons'));
                    renderIconFrame(resolve, localData, template, options.afterSelected);
                } else {
                    const url = options.url || '/api/user/siteIcon',
                        type = options.type || 'post';

                    abm.req({
                        url, type,
                    }).then(function (res) {
                        if (res.code === 0) {
                            renderIconFrame(resolve, res.data, template, options.afterSelected);
                        }
                    });
                }
            }).then(function (data) {
                if (options.done && typeof options.done === 'function') {
                    options.done(data);
                }
            }, function () {
                //
            });
        },

        renderRoleSelect: function (el, options = {}) {
            return selectPro.render($.extend({
                el,
                language: 'en',
                paging: true,
                pageRemote: true,
                remoteMethod: function (val, cb, show, pageIndex) {
                    const limit = 10;
                    abm.req({
                        url: '/api/set/roles',
                        data: {
                            page: pageIndex,
                            limit,
                        },
                    }).then(function (res) {
                        if (res.code === 0) {
                            cb(res.data, Math.ceil(res.count / limit));
                        }
                    });
                },
                prop: {
                    name: 'display_name',
                    value: 'id',
                },
            }, options));
        },

        renderPermissionTransfer: function (elem, id = 'permission_transfer', value = []) {
            transfer.render({
                elem,
                title: ['All Permissions', 'Enable Permissions'],
                width: 300,
                text: {
                    none: 'No Data',
                },
                id,
                parseData: function (data) {
                    return {
                        value: data.value || data.id,
                        title: data.title || data.display_name,
                        checked: data.checked,
                        disabled: data.disabled,
                    };
                },
                showSearch: true,
                value,
            });

            abm.req({
                url: '/api/set/permission/listData',
                type: 'post',
            }).then(function (res) {
                if (res.code === 0) {
                    transfer.reload(id, {
                        data: abm.deepCopy(res.data),
                    })
                }
            });

            return id;
        },

        renderPermissionSelector: function (id, checked = []) {
            abm.req({
                url: '/api/set/permissions/tree',
            }).then(function (res) {
                const el = document.getElementById(id);
                if (el) {
                    el.innerHTML = createCheckbox(res.data, checked);
                    form.render();

                    form.on('checkbox(permission-select-checkbox)', function (obj) {
                        const parent = obj.elem.parentElement;
                        if (parent) {
                            const next = parent.nextElementSibling;
                            if (next && next.classList.contains('layui-form')) {
                                next.querySelectorAll('input[lay-filter="permission-select-checkbox"]').forEach(function (inputItem) {
                                    inputItem.checked = obj.elem.checked;
                                });
                                form.render();
                            }
                        }
                    });
                }
            });
        },

        component: function (options = {}) {
            return new Component(options);
        },

        openFullPageFrame: function (title = '', content = '', onSuccess = null) {
            return layer.open({
                title, content, type: 1,
                area: ['100%', '100%'],
                success: function (layerObj, layerIndex) {
                    onSuccess && typeof onSuccess === 'function' && onSuccess(layerObj, layerIndex)
                },
            })
        },

        getTableData: function (tableId, defaultData = null) {
            try {
                return table.cache[tableId]
            } catch (err) {
            }

            return defaultData
        },

        //*****************************************************************************************
        // 鸡肋方法，不建议使用
        //*****************************************************************************************
        /**
         * 引入子控制器
         * 参数
         * @param modules
         * @returns {null}
         */
        require: function (modules = [], auto = false) {
            if (typeof modules === 'string') {
                modules = [modules];
            }

            if (!(modules instanceof Array)) {
                return null;
            }

            const res = {};
            for (const module of modules) {
                let from, as, path;
                let thisAuto = auto;

                if (typeof module === 'string') {
                    from = as = path = module;
                } else if (typeof module === 'object') {
                    path = module.path;
                    from = module.from || path;
                    as = module.as || from;
                    if (module.hasOwnProperty('auto')) {
                        thisAuto = module.auto;
                    }
                }

                if (from && as && path) {
                    if (thisAuto) {
                        abm.req({
                            url: layui.setter.base + 'controller/' + path + '.js',
                            dataType: 'script',
                            cache: true,
                            async: false,
                        });

                        abm.requiredModules[as] = res[as] = layui[from];

                        const item = abm.waitingModules.find(v => v.as === as);
                        if (item) {
                            const index = abm.waitingModules.indexOf(item);
                            if (~index) {
                                abm.waitingModules.splice(index, 1);
                            }
                        }
                    } else {
                        abm.waitingModules.push({ from, path, as });
                    }
                }
            }

            return res;
        },

        autoRun: function (obj) {
            const pageType = abm.getPageName();
            if (pageType) {
                return abm.run(pageType);
            }
        },

        run: function (pageType) {
            if (!abm.requiredModules.find(v => v.as === pageType)) {
                const module = abm.waitingModules.find(v => v.as === pageType);
                if (module) {
                    abm.require([module], true);
                }
            }
            const obj = abm.requiredModules;

            if (
                pageType !== 'run' &&
                obj.hasOwnProperty(pageType) &&
                obj[pageType] &&
                obj[pageType].hasOwnProperty('run') &&
                typeof obj[pageType]['run'] === 'function'
            ) {
                return obj[pageType]['run']();
            }
        },
        //****************************************************************************************


        /** 加载特效 **/
        jump: function (url, timeOut = 1, res = {}) {
            var index = layer.load(1); //换了种风格

            setTimeout(function () {
                layer.close(index);
                if (res.msg != undefined && res.msg.length) {
                    layer.msg(res.msg);
                    setTimeout(function () {
                        if (res.code == 0) {
                            location.hash = url;
                        } else {
                            location.reload();
                        }

                    }, timeOut * 1000);
                } else {
                    location.hash = url;
                }
            }, timeOut * 1000);
        },

        // json扁平化数据转树形结构
        flat2tree: function (list) {
            const res = [];
            const map = list.reduce((res, v) => (res[v.id] = v, res), {});
            for (const item of list) {
              if (item.pid === 0) {
                res.push(item);
                continue;
              }
              if (item.pid in map) {
                const parent = map[item.pid];
                parent.children = parent.children || [];
                parent.children.push(item);
              }
            }
            return res;
        },

        /**
         * 订单超期提醒(颜色 + 弹窗)
         * @param id
         * @param data
         * @param curr
         * @param est_date
         * @param ship_status
         */
         overdueReminder: function (id, data, curr, est_date, ship_status) {
            // 超期的订单数量
            let eCount = 0;

            // 对数据进行遍历
            data.forEach(function(value, index, array){
                // 只有在订单没有完成时才会做此操作
                if (!value.completed) {
                    // 获取超期时间和订单状态
                    let eTime   = abm.getValByDot(value, est_date);
                    let oStatus = abm.getValByDot(value, ship_status);

                    // 存在超期时间
                    if(eTime){
                        let cTime = abm.timeToTimestamp(eTime) - (new Date()).getTime();

                        eCount += abm.setOrderRowColor(id, index, oStatus, cTime);
                    }
                } else {
                    // 订单已经完成，设置背景为灰色
                    abm.setDataTableRowColor(id,index,"#666", '#f2f2f2');
                }
            });

            // 如果超期的订单数量大于 0，显示提示消息
            if(eCount > 0){
                layer.open({
                    type: 1
                    ,skin: 'layui-layer-molv'
                    ,title: '温馨提示'
                    ,offset: 'rb'
                    ,id: 'abm-tip'
                    ,content: '<div class="abm-tip">当前页' + curr + ',有' + eCount + '个订单超期，请尽快处理</div>'
                    ,btn: '我知道了'
                    ,btnAlign: 'c'
                    ,shade: 0
                    ,anim: 2
                    ,time: 5000
                    ,yes: function(){
                        layer.closeAll();
                    }
                });
            }
        },

        /**
         * 通过 . 字符串，获取对象中的数据
         * @param val
         * @param str
         * @returns {*}
         */
        getValByDot: function (val, str) {
            let arr = str.split('.');
            let res = null;

            arr.forEach(v => {
                res = res === null ? val[v] : res[v];
            });

            return res;
        },

        timeToTimestamp :function (t) {
            var d = new Date(t);
            return d.getTime();
        },

        setOrderRowColor:function (TabDivId,index,oStatus,cTime) {
            var experied = 0;
            if(oStatus <= 1){
                if(cTime <= 0){
                    abm.setDataTableRowColor(TabDivId,index,"#000","#D693BD");
                    experied = 1;
                }
                else if(cTime <= 7 * 24 * 60 * 60 * 1000){
                    abm.setDataTableRowColor(TabDivId,index,"#000","rgb(172, 209, 233)");
                }
                else{
                }
            }else if(oStatus == 3){
                abm.setDataTableRowColor(TabDivId,index,"#777");
            }else{
                //obj.setDataTableRowColor(TabDivId,index,"#f26522");
            }
            return experied;
        },
        setDataTableRowColor:function (TabDivId,RowIndex, ColorString, BgColorString = '') {
            try
            {
                var table_main = $('[lay-id="'+TabDivId+'"]');  //通过class获取table_main
                if (table_main != null && table_main.length > 0)
                {
                    var table = table_main[0].getElementsByClassName('layui-table');  //通过class获取table
                    if (table != null && table.length > 0) {
                        var trs = table[1].querySelectorAll("tr");
                        if (trs != null && trs.length > 0) {
                            trs[RowIndex].style.color = ColorString;
                            if(BgColorString != ''){
                                trs[RowIndex].style.backgroundColor = BgColorString;
                            }
                        }
                    }
                }
            }
            catch(e)
            {
                console.log(e.message);
            }
        },

        // 判断 one_key 是否存在，存在返回 true，不存在返回 false
        oneKeyExists: function (oneKey) {
            if (!oneKey) { return false; }

            const keys    = abm.sessionStorage.getItem(ABM_ONE_KEYS);

            try {
                if (!keys) {
                    return false;
                }
                return !!keys.find(key => key + '' === oneKey + '');
            } catch (err) {
                console.log(err);
            }
            return true;
        },

        // 生成 one_key
        generateOneKey: function () {
            return abm.getOneKeyRouterName();
        },

        // 获取 router name
        getOneKeyRouterName() {
            let routerName = '';
            const path = layui.router().path;
            if (!path.length || !path[0]) {
                routerName = 'dashboard';
            } else {
                routerName = path.join('.');
            }
            return routerName.replace(/(^\.+|\.+$)/g, '');
        },

        // 添加一个 one_key，添加成功返回 true，失败返回 false
        addOneKey: function (key) {
            try {
                let oneKeys = abm.sessionStorage.getItem(ABM_ONE_KEYS);
                if (!oneKeys) {
                    oneKeys = [];
                }
                oneKeys.push(key);
                abm.sessionStorage.setItem(ABM_ONE_KEYS, oneKeys);
            } catch (err) {
                return false;
            }
            return true;
        },

        // 删除指定的 one_key，删除成功返回 true，失败返回 false
        removeOneKey: function (key) {
            try {
                const keys = abm.sessionStorage.getItem(ABM_ONE_KEYS);
                keys.remove(key);

                abm.sessionStorage.setItem(ABM_ONE_KEYS, keys);
            } catch (err) {
                console.log(err);
                return false;
            }
            return true;
        },

        // 清除所有的 one_key，成功返回 true，失败返回 false
        // 通常在刷新页面，或第一次打开页面时使用
        clearAllOneKeys: function () {
            try {
                abm.sessionStorage.removeItem(ABM_ONE_KEYS);
            } catch (err) {
                return false;
            }
            return true;
        },

        // 只运行一次，防止重复多次运行，运行成功返回 callable 的返回值，失败返回 null
        // callable ......... 要运行的函数
        // oneKey ........... 自定义的 key，默认是根据 router 自动生成，但每个页面生成的 key 是唯一的
        one: function (callable, oneKey = null) {
            // 没有设置 callable 则不执行
            if (!callable) { return null; }

            // 生成 key 失败，则不执行
            const key = oneKey || abm.generateOneKey();
            if (!key) {
                console.log('ABM::one say: generate key error!');
                return null;
            }

            // 生成的 key 已存在，则不执行
            if (abm.oneKeyExists(key)) { return null; }

            try {
                // 添加 key 失败，则不执行
                if (!abm.addOneKey(key)) { throw 'add one key error' }

                return callable.call();
            } catch (err) {
                abm.removeOneKey(key);
            }
            return null;
        },

        prepareExportData: function (data, cols) {
            const res = [];
            for (const item of data) {
                const resItem = [];
                for (const field in cols) {
                    const val = typeof item[field] === 'undefined' ? '' : item[field];
                    resItem.push(val);
                }
                resItem.remove = null;
                resItem.sum = null;
                res.push(resItem);
            }
            return res;
        },
        prepareExportTitle: function (cols) {
            const res = [];
            for (const key in cols) {
                const col = cols[key];
                res.push(col);
            }
            return res;
        },
        tableExportAll: function (tableId, cols = {}, reqObj = {}, prepareData = null) {
            let loadIndex;
            let cancelingLoader;
            const loadDotId = abm.generateId();

            try {
                loadIndex = layer.open({
                    title: false,
                    closeBtn: 0,
                    btnAlign: 'c',
                    shade: [0.8, '#fff'],
                    content: '<div>Getting data<span id="' + loadDotId + '">...</span></div>',
                    btn: ['Cancel'],
                    success: function () {
                        let len = 3;
                        let loadInterval = setInterval(function () {
                            if (abm.canceledExport(tableId)) {
                                clearInterval(loadInterval);
                            }
                            len = (len % 3) + 1;
                            $('#' + loadDotId).html('.'.repeat(len));
                        }, 500);

                        abm.reqExportData(tableId, Object.assign({
                            afterGet: function (data) {
                                clearInterval(loadInterval);
                                layer.close(loadIndex);

                                if (abm.canceledExport(tableId)) {
                                    layer.close(cancelingLoader);
                                } else {
                                    if (prepareData && typeof prepareData === 'function') {
                                        prepareData(data);
                                    }
                                    const exportData = abm.prepareExportData(data, cols);
                                    const title = abm.prepareExportTitle(cols);
                                    table.exportFile(title, exportData, 'csv');
                                }
                            },
                        }, reqObj), cols, prepareData);
                    },
                    yes: function () {
                        cancelingLoader = layer.msg('Is canceling...', {
                            icon: 16,
                            time: 20000,    // 最长等 20s
                        });
                        abm.cancelExport(tableId);
                    }
                });
            } catch (err) {
                //
            }
        },

        canceledExport: function (tableId) {
            // table not exists or data-canceled_export is '1'
            const el = $('#' + tableId);
            return !el.length || el.data('canceled_export');
        },

        cancelExport: function (tableId) {
            $('#' + tableId).data('canceled_export', '1');
        },

        enableExport: function (tableId) {
            $('#' + tableId).data('canceled_export', '');
        },

        reqExportData: function (tableId, obj = {}, cols = null, prepareData = null) {
            if (!obj.url) return null;

            const resData = [];

            const url = obj.url,
                type = obj.type || 'get',
                where = obj.where || {},
                lastId = obj.lastId || 0,
                afterGet = obj.afterGet || null,
                limit = obj.limit || 500;

            if (abm.canceledExport(tableId)) {
                layer.msg('Canceled!');
                abm.enableExport(tableId);
                return [];
            }

            abm.req({
                url, type,
                data: Object.assign({is_export: true, limit, last_id: lastId, cols}, where),
                success: function (res) {
                    if (res.code === 0 && res.data) {
                        let maxId = lastId + limit;

                        const data = res.data;
                        if (prepareData && typeof prepareData === 'function') {
                            prepareData(data);
                        }
                        for (const item of data) {
                            const resItem = {
                                'id': item.id,
                            };
                            for (const field in cols) {
                                const val = typeof item[field] === 'undefined' ? '' : item[field];
                                resItem[field] = val;
                            }
                            resData.push(resItem);
                            // resData.push(item);
                            maxId = Math.max(maxId, item.id);
                        }

                        if (res.data && (limit > 0) && res.data.length >= limit) {
                            abm.reqExportData(tableId, {
                                url, type, where, lastId: maxId, limit,
                                afterGet: function (data) {
                                    for (const item of data) {
                                        resData.push(item);
                                    }
                                    if (afterGet && typeof afterGet === 'function') {
                                        afterGet(resData);
                                    }
                                }
                            }, cols, prepareData);
                        } else {
                            if (afterGet && typeof afterGet === 'function') {
                                afterGet(resData);
                            }
                        }
                    }
                }
            });
        },

        decodeURIComponent : function (str) {
            return decodeURIComponent(str);
        },

        getTimezoneOffset: function () {
            return (new Date).getTimezoneOffset();
        },

        localToUTC: function (datetime) {
            if (typeof datetime === 'string') {
                datetime = datetime.trim();

                if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(datetime)) {
                    datetime = datetime + ' 00:00:00';
                }

                datetime = new Date(datetime);
            }

            // datetime 必须是日期对象
            if (!(datetime instanceof Date)) {
                return null;
            }

            return abm.datetimeToString(datetime, 'UTC');
        },

        UTCToLocal: function (datetime) {
            if (typeof datetime === 'string') {
                datetime = datetime.trim();

                if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(datetime)) {
                    datetime = datetime + ' 00:00:00';
                }

                datetime = new Date(datetime + 'Z');
            }

            if (!(datetime instanceof Date)) {
                return null;
            }

            return abm.datetimeToString(datetime);
        },

        // 获取当前日期对象
        now: function (timezone = '') {
            return abm.datetimeToString(new Date(), timezone);
        },

        // 将日期对象转换成字符串
        datetimeToString: function (datetime, timezone = '') {
            if (timezone === 'UTC') {
                const year = datetime.getUTCFullYear();
                const month = abm.padZero(datetime.getUTCMonth() + 1);
                const date = abm.padZero(datetime.getUTCDate());
                const hours = abm.padZero(datetime.getUTCHours());
                const minutes = abm.padZero(datetime.getUTCMinutes());
                const seconds = abm.padZero(datetime.getUTCMinutes());

                return `${year}-${month}-${date} ${hours}:${minutes}:${seconds}`;
            }

            else {
                const year = datetime.getFullYear();
                const month = abm.padZero(datetime.getMonth() + 1);
                const date = abm.padZero(datetime.getDate());
                const hours = abm.padZero(datetime.getHours());
                const minutes = abm.padZero(datetime.getMinutes());
                const seconds = abm.padZero(datetime.getMinutes());

                return `${year}-${month}-${date} ${hours}:${minutes}:${seconds}`;
            }
        },

        padZero: function (num, len = 2) {
            return `${'0'.repeat(len - num.toString().length)}${num}`;
        }
    },

        getDefaultIconFrameTemplate = function () {
            return '<div class="layui-card"><div class="layui-card-body">' +
                '<table class="layui-table"><thead><tr><th>Name</th><th>Class</th><th>Unicode</th><th>Show</th><th>Select</th></tr>' +
                '</thead><tbody>{{# for (const item of d) { }} <tr><td data-field="name">{{ item.name || "" }}</td>' +
                '<td data-field="class">{{ item.class || "" }}</td><td data-field="unicode">{{ (item.unicode || "").replace("&", "&amp;") }}</td>' +
                '<td><i class="layui-icon">{{ item.unicode || "" }}</i></td>' +
                '<td><button class="layui-btn layui-btn-xs abm-icon-select-btn" data-id="{{ item.id || \'\' }}" type="button">Select</button></td>' +
                '</tr> {{# } }}</tbody></table></div></div>';
        },

        renderIconFrame = function (resolve, data, template = '', afterSelected = null) {
            if (!template) {
                template = getDefaultIconFrameTemplate();
            }

            const content = laytpl(template).render(data);
            const layerIndex = layer.open({
                type: 1,
                title: 'Icon',
                content,
                area: ['800px', '500px'],
                success: function () {
                    $('.abm-icon-select-btn').off('click').on('click', function () {
                        const p = $(this).parent().parent();
                        const d = {
                            'id': $(this).data('id'),
                            'name': p.find('[data-field="name"]').text(),
                            'class': p.find('[data-field="class"]').text(),
                            'unicode': p.find('[data-field="unicode"]').text(),
                        };

                        if (afterSelected && typeof afterSelected === 'function') {
                            afterSelected(d, layerIndex);
                        }
                    });

                    resolve(data);
                },
            });
        },

        createCheckbox = function (data, checked = []) {
            let str = '<div class="layui-form" style="padding-left: 30px;">';

            // 判断这一级是否展开显示
            const expand = data.find(function (item) {
                return item.children && item.children.length;
            }) ? true : false;

            for (const item of data) {
                str += `<div style="padding: 10px 0;`;
                if (!expand) {
                    str += 'display: inline-block;';
                }
                str += `"><input type="checkbox" lay-filter="permission-select-checkbox" lay-skin="primary" value="${item.id}" data-name="${item.name}" title="${item.display_name}"`
                if (~checked.indexOf(parseInt(item.id)) || ~checked.indexOf(item.id + '')) {
                    str += ' checked';
                }
                str += `></div>`;
                if (item.children && item.children.length) {
                    str += createCheckbox(item.children, checked);
                }
            }
            return str + '</div>';
        },

        hasToolBar = function (cols) {
            for (const col of cols) {
                if (abm.isset(col.toolbar) && typeof col.toolbar === 'string') {
                    return true;
                }
            }
            return false;
        },

        createTableActionsTpl = function (actions, tplId = '') {
            tplId = tplId || abm.randomStr(10, 'abcdefghijklmnopqrstuvwxyz');

            let tpl = '<script type="text/html" class="layui-hide" id="' + tplId + '"><div class="abm-table-actions-box">\n' +
                '                    <span class="abm-table-actions-icon">\n' +
                '                        <i class="layui-icon layui-icon-more-vertical"></i>\n' +
                '                    </span>\n' +
                '                    <div class="abm-table-actions">\n' +
                '                        <div class="layui-form-select layui-form-selected">\n' +
                '                            <div class="abm-table-actions-arrow-outer">'+
                '                                <div class="abm-table-actions-arrow-inner"></div>' +
                '                            </div>' +
                '                            <dl>';
            for (const action of actions) {
                // 显示 action 的情况
                // 1. 没有设置 permission
                // 2. 设置了 permission ，且 permission 是字符串，并且权限验证通过
                // 3. 设置了 permission，且 permission 是 Object 类型，且有 operator 和 permissions 属性
                //    operator 属性为字符串， permissions 属性为 Array，且权限验证通过
                if (
                    !abm.isset(action.permission) ||
                    (
                        (typeof action.permission === 'string' && permission.can(action.permission)) ||
                        ((Object.prototype.toString.call(action.permission) === '[object Object]') && (
                            action.permission.hasOwnProperty('operator') &&
                            action.permission.hasOwnProperty('permissions') &&
                            Object.prototype.toString.call(action.permission.permissions) === '[object Array]' &&
                            typeof action.permission.operator === 'string' &&
                            ~['all', 'any'].indexOf(action.permission.operator)
                        ) && (
                                'all' === action.permission.operator ?
                                    permission.canAll(action.permission.permissions) :
                                    permission.canAny(action.permission.permissions)
                            ))
                    )
                ) {
                    if (abm.isset(action.show) && action.show && typeof action.show === 'string') {
                        tpl += `{{# if (${action.show}) { }}\n`;
                    }
                    if (abm.isset(action.hide) && action.hide && typeof action.hide === 'string') {
                        tpl += `{{# if (!(${action.hide})) { }}\n`;
                    }
                    tpl += '<dd ';
                    if (action.event) {
                        tpl += `lay-event="${action.event}"`;
                    }
                    if (action.attrs) {
                        for (const attrName in action.attrs) {
                            if (action.attrs.hasOwnProperty(attrName)) {
                                tpl += ` ${attrName}="${action.attrs[attrName]}"`;
                            }
                        }
                    }
                    tpl += `>${action.text}</dd>\n`;
                    if (
                        (abm.isset(action.show) && action.show && typeof action.show === 'string') ||
                        (abm.isset(action.hide) && action.hide && typeof action.hide === 'string')
                    ) {
                        tpl += '{{# } }}\n';
                    }
                }
            }
            tpl += '</dl>\n' +
                '                        </div>\n' +
                '                    </div>\n' +
                '                </div></script>';

            $(document).find('body').append(tpl);

            return tplId;
        },

        verifyAction = function (value, reg) {
            try {
                if (typeof reg === 'function') {
                    return reg(value);
                }

                if (typeof reg === 'object') {
                    if (abm.isset(reg['reg'])) {
                        return verifyAction(value, reg['reg']);
                    }
                    return reg.test(value);
                }

                if (typeof reg === 'string') {
                    return new RegExp(reg).test(value);
                }
            } catch (err) {
            }

            return value === reg;
        },

        getStoreUrl = function () {
            return getApiUrl(getBaseUrl());
        },

        getBaseUrl = function () {
            const path = [].concat(layui.router().path);
            if (path.length > 1) {
                path.splice(path.length - 1);
            }
            return '/' + path.join('/');
        },

        getUpdateUrl = function (id) {
            return getStoreUrl() + '/' + id;
        },

        getDeleteUrl = function (id) {
            const path = [].concat(layui.router().path);
            return getApiUrl('/' + path.join('/') + '/' + id);
        },

        getApiUrl = function (url) {
            return API_PREFIX + url;
        },

        getPageType = function (defaultType = '', id = 'page-flag') {
            const el = document.getElementById(id);
            if (el) {
                return ($(el).data('page') || defaultType).toLowerCase();
            }
            return defaultType.toLowerCase();
        },

        setOnePageVal = function (key, value, prefix = '', el = null) {
            const elem = $(el || document).find(`*[data-field="${prefix + key}"]`);
            if (!elem.length) {
                return false;
            }
            let defaultVal = elem.data('default');
            if (defaultVal === undefined) {
                defaultVal = '';
            }

            let type = elem.data('type');
            if (type) {
                switch (type) {
                    case 'money':
                        value = abm.moneyVal(value);
                        break;
                    case 'datetime':
                        if (value) {
                            const datetimeFormat = elem.data('format') || DEFAULT_DATETIME_FORMAT;
                            value = layMoment(value).format(datetimeFormat);
                        }
                        break;
                    case 'email':
                        if (value) {
                            value = `<a href="mailto:${value}">${value}</a>`
                        }
                        break;
                    case 'phone':
                    case 'telephone':
                        if (value) {
                            value = `<a href="tel:${value}">${value}</a>`
                        }
                        break
                }
            }
            elem.html(value || defaultVal);
        };

    // other function
    // form div class
    // submit button class
    // reser button class
    $('.abm-rest-btn').click(function () {
        var loader = layer.load();
        $('.abm-custom-search-form').find('input').val('');
        setTimeout(function () {
            $('.abm-custom-search-submit').click();
        }, 300);
        layer.close(loader);
    });

    admin.events.refresh = function () {
        layui.index.render(abm.afterRefresh);
    };


    exports('abm', abm);
});

