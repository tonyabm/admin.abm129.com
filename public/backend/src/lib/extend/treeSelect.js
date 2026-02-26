/**
 * 自定义树形 Select 组件
 */
layui.define(['admin', 'form', 'jquery'], function (exports) {
    const admin = layui.admin,
          form  = layui.form,
          $ = layui.jquery

    // 对外接口
    const treeSelect = {
        cache: [],
        render: function (options) {
            /*
             * options 说明：
             * elem             要渲染的 select ID
             * id               当前 treeSelect ID
             * url              异步请求的 url
             * method           异步请求类型，默认为 GET
             * where            异步请求条件
             * data             数据列表，如果 url 存在，则此设置无效
             * parseData        异步获取数据后，对数据的操作
             * done             渲染完成后的操作
             * isPidData        是否是 id，pid 类型的数据
             * select           Select 选项
             */

            /*
             * select 选项说明
             * selectedId       选中的 ID，值为数字或字符串
             * disabledId       禁用的 ID，值为数组，因为不只可以禁一个
             * valueField       value 字段，默认为 id
             * showField        显示的字段，默认为 name
             * firstOption      第一个 option
             */

            const config = Object.assign({
                method: 'GET',
            }, options)

            const obj = new Class(options.id || options.elem, config)

            if (this.cache.find(v => v.id === config.id)) {
                throw '请不要对同一个 ID 进行多次 render'
            }
            this.cache.push(obj)

            return obj.render()
        },
        reload: function (id, options) {
            const obj = this.cache.find(v => v.id === id)
            if (obj) {
                obj.reload(options)
            }
        },
    }

    const Class = function (id, config) {
        this.id     = id
        this.config = config
        this.config.select = this.config.select || {}
    }

    Class.prototype.render = function () {
        if (this.config.url) {
            getData(this, run)
        } else {
            const data       = this.config.data
            this.config.data = { code: 0, msg: '', data }
            run(this)
        }

        return this
    }

    Class.prototype.reload = function () {
        //
    }

    Class.prototype.select = function (value) {
        const elem = this.config.elem
        const el = document.getElementById(elem)

        console.log(elem, el, value)

        if (el) {
            $(el).val(value)
            form.render()
        }
    }

    /**
     * 获取数据，传入的 obj 是上面对应的 Class 实例
     * @param obj
     * @param afterDone
     */
    const getData = function (obj, afterDone) {
        const options = obj.config

        admin.req({
            url: options.url,
            type: options.method || 'GET',
            data: options.where || {},
            success: function (res) {
                if (
                    obj.config.parseData &&
                    typeof obj.config.parseData === 'function'
                ) {
                    obj.config.data = obj.config.parseData(res)
                } else if (res.code === 0) {
                    obj.config.data = res
                }

                afterDone(obj)
            },
        })
    }

    /**
     * 生成 option 字符串
     * @param data
     * @param options
     * @param options.valueField
     * @param options.showField
     * @param options.disabledId
     * @param options.selectedId
     * @param deep
     * @returns {string}
     */
    const createOptions = function (data, options, deep = 0) {
        let str          = ''
        const disabledId = options.disabledId

        for (const index in data) {
            let item = {}
            if (data.hasOwnProperty(index)) {
                item = data[index]
            }
            const char = index === (data.length - 1 + '') ? '└ ' : '├ '

            const optionValue = item[options.valueField || 'id'],
                  disabled    = item.disabled ||
                                (disabledId &&
                                 (~disabledId.indexOf(item.id + '') ||
                                ~disabledId.indexOf(item.pid + ''))
                                )
                      ? 'disabled'
                      : '',
                  selected = item.selected || (options.selectedId + '' === optionValue + '') ? 'selected' : ''

            str += `<option value="${optionValue}" ${disabled} ${selected}>${'　'.repeat(
                deep * 2) + char}${item[options.showField || 'name']}</option>`

            if (item.children && item.children.length) {
                str += createOptions(item.children, options, deep + 1)
            }
        }
        return str
    }

    /**
     * 格式化数据，将 pid 类型的数据转换为 children 类型
     * @param obj
     */
    const formatData = function (obj) {
        let data         = obj.config.data.data
        const disabledId = obj.config.select.disabledId

        let minPid = null

        for (const item of data) {
            if (minPid === null || Number(item.pid) < minPid) {
                minPid = Number(item.pid)
            }

            if (
                disabledId &&
                (~disabledId.indexOf(item.pid + '') ||
                ~disabledId.indexOf(item.id + ''))
            ) {
                item.disabled = true
                if (!~disabledId.indexOf(item.id + '')) {
                    disabledId.push(item.id + '')
                }
            }

            if (obj.config.isPidData) {
                const parent = data.find(v => v.id + '' === item.pid + '')
                if (parent) {
                    if (parent.children) {
                        parent.children.push(item)
                    } else {
                        parent.children = [item]
                    }
                }
            }
        }

        if (obj.config.isPidData) {
            obj.config.formatData = data.filter(v => v.pid + '' === minPid + '')
        } else {
            obj.config.formatData = data
        }
    }

    /**
     * 执行操作
     * @param obj
     */
    const run = function (obj) {
        formatData(obj)

        const str = (obj.config.select['firstOption'] || '') +
                    createOptions(obj.config.formatData, obj.config.select)

        const el = document.getElementById(obj.config.elem)

        if (el && el.nodeName === 'SELECT') {
            el.innerHTML = str

            form.render()
        }

        obj.config.done && typeof obj.config.done === 'function' && obj.config.done(obj)
    }

    exports('treeSelect', treeSelect)
})