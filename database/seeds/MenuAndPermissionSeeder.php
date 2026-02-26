<?php

use Illuminate\Database\Seeder;
use App\Models\Backend\Menu;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use App\Models\Backend\User;

class MenuAndPermissionSeeder extends Seeder
{
    public function run()
    {
        // 关键修复：指定后台使用的 Guard (根据你的 route:list 是 api_admin)
        $guard = 'api_admin';

        // 1. 创建默认权限 (使用 firstOrCreate 预防重复)
        $p1 = Permission::firstOrCreate(['name' => 'menu.dashboard', 'guard_name' => $guard]);
        $p2 = Permission::firstOrCreate(['name' => 'menu.system', 'guard_name' => $guard]);
        $p3 = Permission::firstOrCreate(['name' => 'menu.system.users', 'guard_name' => $guard]);

        // 2. 创建超级管理员角色并赋予权限
        $role = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => $guard]);
        $role->syncPermissions([$p1, $p2, $p3]);

        // 3. 给 ID 为 1 的用户赋予角色
        $user = User::find(1);
        if($user) {
            // 确保用户模型能识别该 guard
            $user->assignRole($role);
        }

        // 4. 填充菜单数据
        // 清空旧菜单重新填充（可选）
        Menu::truncate();

        $dash = Menu::create([
            'parent_id' => 0, 'name' => 'dashboard', 'title' => '控制台', 
            'icon' => 'layui-icon-home', 'jump' => '/', 'permission_name' => 'menu.dashboard', 'sort' => 1
        ]);

        $system = Menu::create([
            'parent_id' => 0, 'name' => 'system', 'title' => '系统管理', 
            'icon' => 'layui-icon-set', 'jump' => '', 'permission_name' => 'menu.system', 'sort' => 2
        ]);

        Menu::create([
            'parent_id' => $system->id, 'name' => 'system_users', 'title' => '用户管理', 
            'icon' => '', 'jump' => '/system/users', 'permission_name' => 'menu.system.users', 'sort' => 1
        ]);
    }
}