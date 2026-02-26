layui.define(['abm', 'jquery'], function (exports) {
    const abm = layui.abm,
          $   = layui.jquery

    const o = {
        req: function (options, async = false) {
            return abm.req($.extend({ async }, options))
        },
        async: function (options) {
            return this.req(options, true)
        },
        copy: function (data) {
            return abm.deepCopy(data)
        }
    }

    exports('model', o)
})