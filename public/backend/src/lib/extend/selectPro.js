layui.define(['jquery'], function (exports) {
    const $ = layui.jquery

    if (typeof xmSelect === 'undefined') {
        $.ajax({
            url: layui.setter.base + 'lib/extend/xm-select.js',
            dataType: 'script',
            cache: true,
            async: false,
        })
    }

    const selectPro = Object.assign({}, xmSelect)

    selectPro.render = function (options) {
        return window.xmSelect.render(Object.assign({
            style: {
                boxSizing: 'border-box',
                minHeight: '38px',
                lineHeight: '38px'
            },
            filterMethod: function (val, item, index, prop) {
                return item[prop.name].toLowerCase().indexOf(val.toLowerCase()) > -1;
            }
        }, options))
    }

    exports('selectPro', selectPro)
})