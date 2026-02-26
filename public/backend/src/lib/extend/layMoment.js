layui.define('jquery', function(exports) {
    const $ = layui.jquery;

    if (typeof moment === 'undefined') {
        $.ajax({
            url: layui.setter.base + 'lib/extend/moment/moment.min.js',
            dataType: 'script',
            cache: true,
            async: false
        });
    }

    const layMoment = moment;

    exports('layMoment', layMoment);
});