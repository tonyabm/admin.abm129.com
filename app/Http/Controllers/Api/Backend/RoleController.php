<?php

namespace App\Http\Controllers\Api\Backend;

use App\Http\Controllers\Api\Controller;
use App\Models\Backend\Role;
use App\Models\Backend\Permission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * 角色管理控制器
 *
 * 路由前缀：/api/set/roles
 * 所有接口均需 auth:api_admin 中间件保护
 */
class RoleController extends Controller
{
    /**
     * 角色列表（分页）
     *
     * GET /api/set/roles
     * Query: name, display_name, limit, page
     */
    public function index(Request $request)
    {
        $query = Role::query()->with('permissions');

        if ($name = $request->get('name')) {
            $query->where('name', $name);
        }
        if ($displayName = $request->get('display_name')) {
            $query->where('display_name', 'like', '%' . $displayName . '%');
        }

        $limit = (int) $request->get('limit', 10);
        $page  = (int) $request->get('page', 1);

        $roles = $query->orderByDesc('id')->paginate($limit, ['*'], 'page', $page);

        return $this->layuiTableResponse($roles->items(), $roles->total());
    }

    /**
     * 获取全部角色（不分页，供下拉选择使用）
     *
     * GET /api/set/roles/all
     * 注意：路由必须定义在 {role} 路由之前，否则 "all" 会被当成模型 ID
     */
    public function all()
    {
        $roles = Role::query()->orderBy('id')->get(['id', 'name', 'display_name', 'guard_name']);
        return $this->successResponse('Success', $roles);
    }

    /**
     * 新增角色
     *
     * POST /api/set/roles
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name'         => 'required|string|max:190|unique:roles',
            'display_name' => 'required|string|max:190',
            'guard_name'   => 'nullable|string|max:64',
        ]);

        $data['guard_name'] = $data['guard_name'] ?? 'api_admin';

        try {
            $role = Role::query()->create($data);
            return $this->successResponse('Created!', $role);
        } catch (\Exception $e) {
            Log::error('创建角色失败：' . $e->getMessage());
            return $this->failResponse('创建失败，请检查角色标识是否重复');
        }
    }

    /**
     * 角色详情（含已分配权限列表）
     *
     * GET /api/set/roles/{role}
     */
    public function show(Role $role)
    {
        $role->load('permissions');
        return $this->successResponse('Success!', $role);
    }

    /**
     * 更新角色
     *
     * PUT /api/set/roles/{role}
     */
    public function update(Request $request, Role $role)
    {
        DB::beginTransaction();
        try {
            $data = $request->validate([
                'name'         => 'required|string|max:190|unique:roles,name,' . $role->id,
                'display_name' => 'required|string|max:190',
                'guard_name'   => 'nullable|string|max:64',
            ]);

            if (empty($data['guard_name'])) {
                unset($data['guard_name']);
            }

            $role->update($data);
            DB::commit();
            return $this->successResponse('Updated!', $role);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('更新角色失败：' . $e->getMessage());
            return $this->failResponse('更新失败');
        }
    }

    /**
     * 删除角色
     *
     * DELETE /api/set/roles/{role}
     */
    public function destroy(Role $role)
    {
        try {
            $role->syncPermissions([]);
            $role->delete();
        } catch (\Exception $e) {
            Log::error('删除角色失败：' . $e->getMessage());
            return $this->failResponse($e->getMessage());
        }
        return $this->successResponse('Deleted!');
    }

    /**
     * 同步角色权限
     *
     * POST /api/set/roles/{role}/permissions
     *
     * 支持两种传参方式：
     *   - permissions: [1, 2, 3]           按权限 ID 数组同步
     *   - permissions: ["edit", "delete"]   按权限 name 数组同步（Spatie 原生）
     */
    public function permissions(Role $role, Request $request)
    {
        $request->validate([
            'permissions'   => 'present|array',
            'permissions.*' => 'required',
        ]);

        try {
            $permissions = $request->get('permissions', []);

            if (!empty($permissions) && is_numeric($permissions[0])) {
                $permObjects = Permission::query()
                    ->whereIn('id', $permissions)
                    ->where('guard_name', 'api_admin')
                    ->get();
                $role->syncPermissions($permObjects);
            } else {
                $role->syncPermissions($permissions);
            }
        } catch (\Exception $e) {
            Log::error('同步角色权限失败：' . $e->getMessage());
            return $this->failResponse($e->getMessage());
        }

        return $this->successResponse('Success');
    }
}