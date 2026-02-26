(function () {
  if (typeof layui === 'undefined') {
    return;
  }

  function loadLayer() {
    return new Promise(function (resolve, reject) {
      try {
        layui.use('layer', function () {
          resolve(layui.layer);
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  function _extractSize(str) {
    const match = str.match(/^\d+/);
    const num = match ? match[0] : '';
    const unit = str.substring(num.length);

    return [parseFloat(num), unit];
  }

  loadLayer().then(function (layer) {
    if (typeof layer === 'undefined') {
      return;
    }

    const _open = layer.open;
    layer.open = function (options) {

      // 处理小屏兼容性
      try {
        const maxWidth = document.documentElement.clientWidth;
        const maxHeight = document.documentElement.clientHeight;

        if (typeof options.area === 'undefined') {
          throw '无需操作';
        }

        let offsetLeft = 0;
        let offsetTop = 0;
        if (typeof options.offset === 'string' && options.offset !== 'auto') {
          offsetTop = options.offset;
        }
        if (typeof options.offset === 'object') {
          offsetTop = options.offset[0];
          offsetLeft = options.offset[1];
        }
        if (offsetLeft) {
          const [leftNum, leftUnit] = _extractSize(offsetLeft);
          offsetLeft = leftNum;
        }
        if (offsetTop) {
          const [topNum, topUnit] = _extractSize(offsetTop);
          offsetTop = topNum;
        }

        if (typeof options.area === 'string') {
          options.area = options.area === 'auto' ? ['', ''] : [options.area, ''];
        }
        const [width, height] = options.area;
        if (width) {
          const [widthNum, widthUnit] = _extractSize(width);
          if (widthNum + offsetLeft > maxWidth) {
            options.area[0] = (maxWidth - offsetLeft) + widthUnit;
          }
        }
        if (height) {
          const [heightNum, heightUnit] = _extractSize(height);
          if (heightNum + offsetTop > maxHeight) {
            options.area[1] = (maxHeight - offsetTop) + heightUnit;
          }
        }
      } catch (e) {}

      return _open.call(layer, options);
    }
  });

})();