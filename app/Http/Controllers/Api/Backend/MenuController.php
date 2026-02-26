<?php

namespace App\Http\Controllers\Api\Backend;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Backend\Menu;

class MenuController extends Controller
{
    /**
     * 获取动态菜单
     */
    public function getMenus(Request $request)
    {
        $user = $request->user(); // 获取当前通过 api_admin 认证的用户
        $allMenus = Menu::orderBy('sort', 'asc')->get();

        // 过滤有权访问的菜单
        $allowedMenus = $allMenus->filter(function ($menu) use ($user) {
            if (empty($menu->permission_name)) return true;
            // 检查权限
            return $user->hasRole('super-admin') || $user->hasPermissionTo($menu->permission_name, 'api_admin');
        });

        return response()->json([
            'code' => 0,
            'msg' => 'success',
            'data' => $this->buildTree($allowedMenus, 0)
        ]);
    }

    private function buildTree($elements, $parentId = 0)
    {
        $branch = [];
        foreach ($elements as $element) {
            if ($element->parent_id == $parentId) {
                $children = $this->buildTree($elements, $element->id);
                $item = [
                    'name'  => $element->name,
                    'title' => $element->title,
                    'icon'  => $element->icon,
                ];
                if (!empty($element->jump)) $item['jump'] = $element->jump;
                if ($children) $item['list'] = $children;
                $branch[] = $item;
            }
        }
        return $branch;
    }
}