// 对 layui 表格进行的一些扩展
layui.define(['jquery', 'table'], exports => {
    let $     = layui.$,
        table = layui.table

    /**
     * Layui 数据表格扩展
     * @type {{tableRowSpan: tableRowSpan, setTdBgColor: setTdBgColor}}
     */
    let tableExtension = {

        /**
         * @name tableRowSpan
         * @description 合并连续相同的行
         * @param {object} obj
         *
         * -------------------------------------------------------------------------
         * eg.
         * tableExtension.tableRowSpan({
         *     elem: '#table',                                 // 要合并的表格 id
         *     fields: ['name', {'age': 'user.temp.age'}],     // 要合并的字段
         *     data: data                                      // 表格当前页数据
         * })
         *
         * fields 字段的说明：
         * 1. 可以为字符串，当数据对应元素名称和表格 field 相同时可以只传入字符串
         * 2. 当表格 field 和 数据对应字段不相同时，使用对象方式，例如：
         *      data: { temp: {name: 'bruce', age: 18}, temp1: 'tttt'}
         *      表格 field 为 age，对应 data 中的 temp 下的 age，
         *      即可传入 'age': 'temp.age'
         * -------------------------------------------------------------------------
         */
        tableRowSpan: obj => {
            let tbody  = $(obj.elem).next().find('.layui-table-main > .layui-table > tbody'),
                k      = 1,             // k 为要合并的行数
                prevTr = null,          // 前一个 Tr 对象
                thisTr = null           // 当前 Tr 对象

            for (let i = 0; i < obj.data.length; i++) {
                thisTr = tbody.find(`tr[data-index="${ obj.data[i].LAY_TABLE_INDEX }"]`)
                k++

                for (let j = 0; j < obj.fields.length; j++) {
                    let field    = obj.fields[j],
                        thisData = obj.data[i],
                        prevData = obj.data[i - 1]

                    if (prevTr) [field, thisData, prevData] = getRowSpanData(field, thisData, prevData)

                    if (!(prevTr && thisTr && thisData === prevData)) {
                        k = 1
                        prevTr = thisTr
                        break
                    }

                    prevTr.find(`td[data-field="${ field }"]`).attr('rowspan', k)
                    thisTr.find(`td[data-field="${ field }"]`).remove()
                }
            }
        },

        /**
         * 设置 td 的背景色
         * @param {object} obj
         *
         * ----------------------------------------------------------
         * eg.
         * tableExtension.setTdBgColor({
         *     elem: '#table',              // 表格 id
         *     fields: ['name', 'age'],     // 要设置背景色的字段
         *     color: 'green'               // 设置的背景色
         * })
         * ----------------------------------------------------------
         */
        setTdBgColor: obj => {
            let tbody = $(obj.elem).next().find('.layui-table-main > .layui-table > tbody')

            obj.fields.forEach(field => {
                tbody.find(`td[data-field="${ field }"]`).css('background-color', obj.color)
            })
        }

    }

    /**
     * 获取当前和上一条数据的对应字段
     * @param {string|array} field
     * @param {*} thisData
     * @param {*} prevData
     */
    function getRowSpanData(field, thisData, prevData) {
        // 如果字段是字符串类型，直接返回对应数据
        if (typeof field === 'string') {
            return [field, getData(thisData, field, ''), getData(prevData, field, '')]
        }

        // 遍历字段，获取对应数据并返回
        for (let i in field) {
            thisData = getArrDataByDot(field[i], thisData)
            prevData = getArrDataByDot(field[i], prevData)
            return [i, thisData, prevData]
        }
    }

    /**
     * 获取数据中的对应字段，字段是以 . 分隔的
     * @param {string} field
     * @param {object} data
     */
    function getArrDataByDot(field, data) {
        let items = field.split('.')

        for (let item of items) {
            data = getData(data, item)
        }
        return data
    }

    /**
     * 获取数据中对应字段，如果不存在，则返回默认值
     * @param {obj} data
     * @param {string}} field
     * @param {mixed} value
     */
    function getData(data, field, value = null) {
        return (data && data[field]) ? data[field] : value
    }

    exports('tableExtension', tableExtension)
})