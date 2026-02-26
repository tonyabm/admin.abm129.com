layui.define(function (exports) {
    const DEFAULT_COUNTRY = 'US';

    const o = {
        config: {},
        init: function (options = {}) {
            this.config = {
                selected: {},
                id: randomStr(),
            };

            Object.assign(this.config, options);

            if (typeof this.config.el === 'string') {
                this.config.el = {country: this.config.el};
            }

            return this;
        },
        render: function (options = {}) {
            this.init(options);

            this.renderCountrySelect();

            return this;
        },
        renderCountrySelect: function () {
            const that = this;
            this.getCountryData(function (data) {
                that.commonRender('country', data, that.config.selected.country || DEFAULT_COUNTRY, function () {
                    if (that.config.el.province) {
                        that.getData({
                            url: '/abm/states',
                            data: {country_code: that.config.selected.country},
                        }, function (data2) {
                            that.commonRender('province', data2, that.config.selected.province || null, function () {
                                if (that.config.el.city) {
                                    that.getData({
                                        url: '/abm/cities',
                                        data: {country_code: that.config.selected.country, state_code: that.config.selected.province || null}
                                    }, function (data3) {
                                        that.commonRender('city', data3, that.config.selected.city);
                                    });
                                }
                            });
                        });
                    }

                    // 这里对地区的选择进行了限制(只显示在数组中的国家的省份)
                    // if (that.config.el.province && ~[
                    //     'CA', 'CN', 'US'
                    // ].indexOf(that.config.selected.country)) {
                    //     that.getData({
                    //         url: '/abm/states',
                    //         data: {country_code: that.config.selected.country},
                    //     }, function (data2) {
                    //         that.commonRender('province', data2, that.config.selected.province || null);
                    //     });
                    // } else if (that.config.el.province) {
                    //     const elem = document.querySelector(that.config.el.province);
                    //     if (elem) {
                    //         elem.parentElement.parentElement.classList.add('layui-hide');
                    //         elem.querySelector('select[lay-filter="abm-province-selector-' + that.config.id + '"]').innerHTML = '';
                    //     }
                    // }
                });
            });

            return this;
        },
        commonRender: function (type, data, defaultSelected = null, afterSelected = null) {
            const that = this;
            const el = this.config.el[type];

            let key = 'iso2';
            if (type === 'city') { key = 'id'; }

            if (el) {
                const elem = document.querySelector(el);
                if (elem) {
                    let str = '<select lay-search lay-filter="abm-' + type + '-selector-' + this.config.id + '">';
                    for (const item of data) {
                        if (!this.config.selected[type]) {
                            this.config.selected[type] = defaultSelected || item[key];
                        }
                        str += '<option data-name="' + item.name + '" value="' + item[key] + '" ' + (item[key] === this.config.selected[type] ? 'selected' : '') + '>' + item.name + '</option>';
                    }
                    str += '</select>';

                    elem.innerHTML = str;
                    elem.parentElement.parentElement.classList.remove('layui-hide');
                    layui.form.render();

                    afterSelected && typeof afterSelected === 'function' && afterSelected.call(this);

                    layui.form.on('select(abm-' + type + '-selector-' + this.config.id + ')', function (obj) {
                        that.config.selected[type] = obj.value;
                        // 清空下一级选中的数据
                        if (type === 'country') {
                            that.config.selected.province = '';
                            that.config.selected.city     = '';
                        }

                        if (type === 'province') {
                            that.config.selected.city = '';
                        }
                        afterSelected && typeof afterSelected === 'function' && afterSelected.call(that);
                    });
                }
            }
        },
        getCountryData: function (action = null) {
            return this.getData({
                url: '/abm/countries',
            }, action);
        },
        getData: function (remoteOptions = {}, action = null) {
            if (remoteOptions.url) {
                const that = this;
                return this.getRemoteData(remoteOptions.url, remoteOptions.data || {}, function (res) {
                    action && typeof action === 'function' && action.call(that, res);
                });
            }

            return null;
        },
        getRemoteData: function (url, data, action = null) {
            const that = this;
            let result = null;
            ajax({
                url, data,
                async: false,
                success: function (res) {
                    if (res.code === 0) {
                        result = res.data;

                        action && typeof action === 'function' && action.call(that, result);
                    }
                }
            });
            return result;
        },
        getSelected: function (type = ['country', 'province', 'city'], resType = null) {
            if (typeof type === 'string') {
                return this.getTypeSelected(type, resType);
            }

            let res = {};
            for (const item of type) {
                res[item] = this.getTypeSelected(item, resType);
            }
            return res;
        },
        getTypeSelected: function (type, resType) {
            let name = '';
            const selectedEl = getSelectedOption('select[lay-filter="abm-' + type + '-selector-' + this.config.id + '"]');
            if (selectedEl) {
                name = selectedEl.dataset.name;
            }
            const code = this.config.selected[type];
            switch (resType) {
                case 'code':
                    return code;
                case 'name':
                    return name;
                default:
                    return {code, name};
            }
        }
    };

    function getSelectedOption(el) {
        const elem = document.querySelector(el);
        if (elem) {
            const index = elem.selectedIndex;
            if (~index) {
                return elem.querySelectorAll('option')[index];
            }
        }
        return null;
    }

    /**
     * AJAX 请求
     * @param options
     */
    function ajax(options) {
        let url     = options.url,
            type    = (options.type || 'GET').toUpperCase(),
            data    = options.data,
            success = options.success;

        let params = '';
        if (data) {
            let temp = [];
            for (const i in data) {
                temp.push(i + '=' + data[i]);
            }
            if (temp.length) {
                params = temp.join('&');
            }
        }

        if ('GET' === type && params) {
            url += '?' + params;
            params = '';
        }

        let async = true;
        if (false === options.async) {
            async = false;
        }

        const xhr = new XMLHttpRequest();

        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4 && xhr.status === 200) {
                success && typeof success === 'function' && success(JSON.parse(xhr.responseText));
            }
        };

        xhr.open(type, url, async);

        xhr.setRequestHeader('Content-Type', 'application/json');

        xhr.send(params);
    }

    /**
     * 生成随机字符串
     * @param len
     * @returns {string}
     */
    function randomStr(len = 10) {
        const STR = 'AbcDefGhiJklMnoPqrStuVwxYzaBCdEFgHIjKLmNOpQRsTUvWXyZ';
        let res = '';
        for (let i = 0; i < len; ++i) {
            res += STR.charAt(Math.random() * STR.length);
        }
        return res;
    }

    exports('countrySelector', o);
});
