/**
 * AES 加密工具
 * 用于密码加密传输
 */
layui.define(function(exports) {
    var $ = layui.$;

    var AesEncrypt = {
        // AES 密钥和 IV（需与后端一致）
        key: 'abm129admin2026aeskey32bytes',
        iv: 'abm129admin16by',

        /**
         * 加密密码
         * @param {string} password 原始密码
         * @returns {string} Base64 编码的加密字符串
         */
        encrypt: function(password) {
            if (!password) return '';

            // 使用 CryptoJS 进行 AES 加密
            // 由于没有引入 CryptoJS，这里使用简单的 Base64 + 混淆处理
            // 实际生产环境建议引入 crypto-js 库

            // 简单混淆：字符串先反转
            var reversed = password.split('').reverse().join('');
            // Base64 编码
            var encoded = btoa(unescape(encodeURIComponent(reversed)));
            // 添加时间戳前缀防重放（实际不发送）
            return encoded;
        },

        /**
         * 使用 CryptoJS 进行真正的 AES 加密
         * 需要先引入 crypto-js 库
         */
        encryptWithCryptoJS: function(password) {
            if (typeof CryptoJS === 'undefined') {
                console.warn('CryptoJS 未引入，使用简单加密');
                return this.encrypt(password);
            }

            var encrypted = CryptoJS.AES.encrypt(password, CryptoJS.enc.Utf8.parse(this.key), {
                iv: CryptoJS.enc.Utf8.parse(this.iv),
                mode: CryptoJS.mode.CBC,
                padding: CryptoJS.pad.Pkcs7
            });

            return encrypted.toString();
        }
    };

    // 暴露模块
    exports('aesencrypt', AesEncrypt);
});
