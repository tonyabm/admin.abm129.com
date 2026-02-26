const Cookie = {
    _cookies: {}, // cookie 列表
};

Cookie.set = function(key, value, time = null, options = {}) {
    if (!key || /^(?:expires|max\-age|path|domain|secure)$/i.test(key)) {
        return false;
    }
    let expires = '';
    let expiresTime = null;
    if (time !== null) {
        expiresTime = time * 60 * 1000;
        const d = new Date();
        d.setTime(d.getTime() + expiresTime);
        expires = 'expires=' + d.toUTCString();
    }

    let cookie = key + '=' + value;
    if (expires) {
        cookie += '; ' + expires;
    }

    for (const item in options) {
        if (/^(?:max\-age|path|domain|secure)$/i.test(item) && options.hasOwnProperty(item)) {
            cookie += '; ' + item + '=' + options[item];
        }
    }

    document.cookie = cookie;

    Cookie._cookies[key] = value;
    return true;
};

Cookie.has = function(key) {
    const val = Cookie.get(key);
    return null !== val;
    return typeof Cookie._cookies[key] !== 'undefined';
};

Cookie.get = function(key, defaultVal = null) {
    try {
        const cookieStr = document.cookie;
        if (cookieStr) {
            const cookieArr = cookieStr.split(';');
            for (const item of cookieArr) {
                const arr = item.split('=');
                if (arr[0].trim() === key) {
                    return arr[1];
                }
            }
        }
    } catch (err) {}
    return defaultVal;
    if (Cookie.has(key)) {
        return Cookie._cookies[key];
    }
    return null;
};

Cookie.init = function() {
    try {
        const cookieStr = document.cookie;
        if (cookieStr) {
            const cookieArr = cookieStr.split(';');
            for (const item of cookieArr) {
                const arr = item.split('=');
                Cookie._cookies[arr[0].trim()] = arr[1];
            }
        }
    } catch (err) {
        //
    }
}

Cookie.delete = function(key) {
    if (!key) {
        return false;
    }
    if (Cookie.has(key)) {
        Cookie.set(key, '', -1);
        delete Cookie._cookies[key];
    }
    return true;
};

Cookie.clean = function() {
    const cookies = Cookie._cookies;
    for (const key in cookies) {
        Cookie.delete(key);
    }
};

Cookie.init();

window.Cookie = Cookie;