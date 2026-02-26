if (window.Cookie) {
    const abmLocalTimezone = {
        defaultTimezone: 'UTC',
        cookieKey: 'ABM_LocalTimezone',
    };

    abmLocalTimezone.set = function(timezone = null) {
        if (timezone === null || typeof timezone !== 'undefined') {
            try {
                timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            } catch (err) {
                timezone = abmLocalTimezone.defaultTimezone;
            }
        }
        Cookie.set(abmLocalTimezone.cookieKey, timezone, null, {path: '/'});
    }

    abmLocalTimezone.get = function() {
        return Cookie.get(abmLocalTimezone.cookieKey) || abmLocalTimezone.defaultTimezone;
    }

    abmLocalTimezone.autoSet = function() {
        if (!Cookie.get(abmLocalTimezone.cookieKey)) {
            abmLocalTimezone.set();
        }
    }

    abmLocalTimezone.autoSet();

    window.abmLocalTimezone = abmLocalTimezone;
}
