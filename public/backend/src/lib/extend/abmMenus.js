layui.define('abmTreeData', function (exports) {
    const tree = layui.abmTreeData;

    const o = {
        storageKey: 'ABM-menus',

        // 保存 menu 数据到 localStorage
        // 注意：数据需要是 children 类型
        setMenus: function (data, autoGenerateJump = true) {
            if (autoGenerateJump) {
                o.generateJump(data);
            }
            localStorage.setItem(o.storageKey, JSON.stringify(data));
        },

        // 获取菜单数据，1 为默认的 children 类型数据，2 为 id-pid 类型数据
        getMenus: function (type = 1) {
            try {
                let menus = JSON.parse(localStorage.getItem(o.storageKey));
                if (2 === type) {
                    menus = tree.changeToPid(menus, 'list');
                }
                return menus;
            } catch (err) {
                console.error(err)
            }
            return [];
        },

        // 有些路由可能没有设置 jump，这里需要我们手动设置
        // 当然，不用管那些不需要跳转的 menu，因为在有子菜单的时候，有 jump 也不会跳转，jump 只是作为权限验证时的一个查找标记
        generateJump: function (data, pName = '') {
            for (const item of data) {
                const j = pName ? (pName + '/' + item.name) : item.name
                if (!item.hasOwnProperty('jump')) {
                    item.jump = j;
                }

                if (item.hasOwnProperty('list') && item.list) {
                    o.generateJump(item.list, j);
                }
            }
        }
    };

    exports('abmMenus', o);
});