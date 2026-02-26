/**
 * Page 扩展，根据传入的参数自动生成页面
 */

// 各类组件模板
const TITLE_TPL = `
<title>{{ d.title }}</title>
`

const BREADCRUMB_TPL = `
<div class="layui-card layadmin-header">
    <div class="layui-breadcrumb" lay-filter="{{ d.filter || '' }}">
        {{# for (const item of d.items) { }}
            {{# if (item.href) { }}
                <a lay-href="{{ item.href }}">{{ item.title }}</a>
            {{# } else { }}
                <a><cite>{{ item.title }}</cite></a>
            {{# } }}
        {{# } }}
    </div>
</div>
`

const FORM_TPL = `
<form class="layui-form abm-xlg_label-form" lay-filter="{{ d.filter || '' }}" id="{{ d.id || '' }}">
    {{# for (const item of d.items) { }}
        {{# if (item.formatTemplate) { }}
        {{ item.formatTemplate }}
        {{# } }}
    {{# } }}
</form>
`

const DEFAULT_FORM_TEXT_TPL = `
<div class="layui-form-item">
<label class="layui-form-label {{ d.required ? 'abm-label-required' : '' }}">{{ d.label }}</label>
<div class="layui-input-{{ d.display || 'block' }}">
<input type="{{ d.type || 'text' }}" class="layui-input" name="{{ d.name }}" value="{{ d.value || '' }}">
</div>
</div>
`

const DEFAULT_FORM_SELECT_TPL = `
<div class="layui-form-item">
<label class="layui-form-label {{ d.required ? 'abm-label-required' : '' }}">{{ d.label }}</label>
<div class="layui-input-{{ d.display || 'block' }}">
<select name="{{ d.name }}" id="{{ d.id || '' }}">
{{# for (const option of options) { }}
    {{# if (option.value === d.value) { }}
        <option value="{{ option.value }}" selected>{{ option.text }}</option>
    {{# } else { }}
        <option value="{{ option.value }}">{{ option.text }}</option>
    {{# } }}
{{# } }}
</select>
</div>
</div>
`

layui.define(['laytpl', 'jquery', 'abm'], function (exports) {
    const LayTpl = layui.laytpl,
        $ = layui.jquery,
        abm = layui['abm']

    // 允许 render 的组件（注意顺序）
    let enableRenderType = ['title', 'breadcrumb', 'form']
    let templates = {
        title: TITLE_TPL,
        breadcrumb: BREADCRUMB_TPL,
        form: FORM_TPL
    }

    const options = {
        elem: 'body',
        data: {
            title: '',
            breadcrumb: {
                filter: '',
                items: [{
                    href: '',
                    title: '',
                }]
            },
            form: {
                filter: '',
                id: '',
                items: [{
                    type: 'text',
                    name: '',
                    verify: '',
                    value: '',
                    id: '',
                    template: '',       // 自定义模板，不使用 layui 的 input
                }, {
                    type: 'select',
                    name: '',
                    verify: '',
                    value: '',
                    id: '',
                    options: [{
                        value: '',
                        text: '',
                    }],
                    url: '',
                    method: '',
                    parseData: function (res) {
                        //
                    }
                }, {
                    type: 'checkbox',
                    name: '',
                    verify: '',
                    checked: '',
                    values: ['', ''],
                }],
            }
        },
        before: {
            title: '',
            breadcrumb: function () {
                //
            }
        },
        after: {
            //
        },
        inContainer: ['form', 'table'],     // 需要注意顺序
        formFields: ['form', 'formCopy'],
        done: function () {
            //
        }
    }

    // 对外开放接口
    const page = {
        render: function (renderType = '', options = {}) {
            let loadIndex = layui.layer.load()
            let html = ''
            if (!renderType) {
                // 没有传入 renderType，默认 render 所有
                html = renderAllTemplate(options)
            } else {
                // 如果第一个参数是 object 类型的数据，将其当作 options 来操作
                if (typeof renderType === 'object') {
                    options = $.extend({}, renderType)
                    html = renderAllTemplate(options)
                } else {
                    if (!inArray(renderType, enableRenderType)) {
                        return console.error(renderType + ' not found!')
                    }
                    // render 指定 type 的内容
                    if (options.data && options.data[renderType]) {
                        if (inArray(renderType, options.formFields || ['form'])) {
                            formatFormItems(options.data[renderType].items || [])
                        }
                        html = renderTemplate(templates[renderType] || '', options.data[renderType])
                    }
                }
            }

            let position = options.position || 'append'
            if (!inArray(position, ['append', 'prepend', 'before', 'after'])) {
                position = 'append'
            }
            $(options.elem || 'body')[position](html)

            // 在 render 完成之后执行的操作
            layui.element.init()
            if (options.done && typeof options.done === 'function') {
                options.done()
            }

            layui.layer.close(loadIndex)
        },

        setEnableRenderType: function (type) {
            enableRenderType = type
            return this
        },

        setTemplate: function (type, template) {
            const typeofType = typeof type
            switch (typeofType) {
                case 'string':
                    templates[type] = template || ''
                    return this
                case 'object':
                    templates = type
                    return this
                default:
                    return this
            }
        },

        getTemplate: function (type = '') {
            if (!type) {
                return templates
            }
            if (typeof templates[type] !== 'undefined') {
                return templates[type]
            }
            return ''
        }
    }

    function renderTemplate(template, data) {
        return LayTpl(template).render(data)
    }

    function formatTemplate(template) {
        const type = typeof template
        switch (type) {
            case 'string':
                return template
            case 'function':
                return template()
            default:
                return ''
        }
    }

    function formatFormItems(items) {
        for (const item of items) {
            if (item.type === 'select' && item.url) {
                abm.req({
                    url: item.url,
                    type: item.method || 'GET',
                    async: false,
                    success: function (res) {
                        if (item.parseData && typeof item.parseData === 'function') {
                            const temp = item.parseData(res)
                            if (temp) {
                                item.options = Object.assign({}, temp.options)
                            }
                        }
                    }
                })
            } else {
                item.template = item.template || getFormTemplateByType(item.type.toLowerCase())
                item.formatTemplate = LayTpl(item.template).render(item)
            }
        }

        return items
    }

    function getFormTemplateByType(type) {
        switch (type) {
            case 'select':
                return DEFAULT_FORM_SELECT_TPL
            case 'hidden':
                return '<input type="hidden" name="{{ d.name }}" value="{{ d.value }}">'
            case 'text':
            case 'password':
            default:
                return DEFAULT_FORM_TEXT_TPL
        }
    }

    function renderAllTemplate(options) {
        let html = ''
        for (const type of enableRenderType) {
            if (options.before && options.before[type]) {
                html += formatTemplate(options.before[type])
            }
            if (options.data && options.data[type]) {
                if (inArray(type, options.formFields || ['form'])) {
                    formatFormItems(options.data[type].items || [])
                }
                html += renderTemplate(templates[type] || '', options.data[type])
            }
            if (options.after && options.after[type]) {
                html += formatTemplate(options.after[type])
            }
        }
        return html
    }

    function inArray(value, arr) {
        return ~arr.indexOf(value)
    }

    exports('page', page)
})