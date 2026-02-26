layui.define(function (exports) {
    const treeData = {
        // 将 children 类型的树形数据，转换成 pid 类型
        changeToPid: function (data, childrenName = 'children', idName = 'id', pidName = 'pid') {
            let res = [];
            for (const datum of data) {
                const children = datum[childrenName];
                delete datum[childrenName];
                res.push(datum);

                if (children) {
                    for (const child of children) {
                        child[pidName] = datum[idName];
                    }
                    const list = treeData.changeToPid(children, childrenName, idName, pidName);
                    for (const item of list) {
                        res.push(item);
                    }
                }
            }

            return res;
        },

        changeToChildren: function (data, childrenName = 'children', idName = 'id', pidName = 'pid', rootPid = 0) {
            let root = data.filter(function (item) {
                return item[pidName] === rootPid;
            });

            if (root.length) {
                for (const item of root) {
                    root[childrenName] = treeData.changeToChildren(data, childrenName, idName, pidName, item[idName]);
                }
            }
            return root;
        }
    };

    exports('abmTreeData', treeData);
});