<?php

namespace App\Http\Controllers\Api\Backend;

use App\Http\Controllers\Api\Controller;
use App\Models\Backend\Permission;
use App\Models\Backend\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PermissionController extends Controller
{
    // =========================================================
    //  初始化
    // =========================================================

    /**
     * [修复1] Auth::guard('api') → auth('api_admin')
     *         原代码指向前台 guard，后台用户无法通过验证。
     *
     * [修复2] 构造函数中 return response()->json(...) 在 Laravel 中无法中断请求，
     *         鉴权拦截应交给路由层 middleware('auth:api_admin') 统一处理，
     *         构造函数只负责将已认证用户注入属性。
     *
     * @var User|null
     */
    protected $user;

    public function __construct()
    {
        $this->user = auth('api_admin')->user();
    }

    // =========================================================
    //  接口
    // =========================================================

    /**
     * 权限列表（分页，按 pid 层级过滤）
     *
     * GET /api/set/permissions?pid=0&limit=10&page=1
     */
    public function index(Request $request)
    {
        $query = Permission::query();

        if ($request->has('pid')) {
            $query->where('pid', (int) $request->get('pid', 0));
        }

        if ($name = $request->get('name')) {
            $query->where('name', 'like', '%' . $name . '%');
        }

        if ($displayName = $request->get('display_name')) {
            $query->where('display_name', 'like', '%' . $displayName . '%');
        }

        $permissions = $query
            ->orderBy('sort')
            ->orderBy('id')
            ->paginate($request->get('limit', 10));

        return $this->layuiTableResponse($permissions->items(), $permissions->total());
    }

    /**
     * 权限树（递归，含 children，供角色权限分配弹窗和父级下拉使用）
     *
     * GET /api/set/permissions/tree
     * 路由必须定义在 {permission} 参数路由之前，否则 "tree" 会被当作模型 ID
     */
    public function tree()
    {
        $tree = Permission::getTreeData();
        return $this->successResponse('Success', $tree);
    }

    /**
     * 当前登录用户的菜单树
     * 仅返回 is_menu=1 且当前用户有权访问的节点
     *
     * [修复] $this->user 为 null 时原代码会在 $auth->can() 处抛 Fatal Error，
     *        加入 null 检查后提前返回空数组。
     */
    public function menu()
    {
        if (!$this->user) {
            return $this->successResponse('Success', []);
        }

        try {
            /** @var User $auth */
            $auth = $this->user;

            $menus = Permission::getTreeData(
                0,
                'list',
                // deepFilter：只取 is_menu = 1 的节点
                function (Builder $query) {
                    $query->where('is_menu', 1);
                },
                null,
                // afterGet：过滤掉当前用户无权访问的节点
                function ($permissions) use ($auth) {
                    foreach ($permissions as $key => $permission) {
                        if (!$auth->can($permission->name)) {
                            unset($permissions[$key]);
                        }
                    }
                }
            );

            return $this->successResponse('Success', $menus);
        } catch (\Exception $e) {
            Log::error('获取菜单失败：' . $e->getMessage());
            return $this->failResponse($e->getMessage(), []);
        }
    }

    /**
     * 新增权限
     *
     * POST /api/set/permissions
     *
     * [修复] 补充自动填充 guard_name = api_admin 和 sort 自增，
     *        Spatie 权限系统依赖 guard_name，缺失会导致权限匹配失败。
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'pid'          => 'required|integer|min:0',
            'name'         => 'required|string|max:128|unique:permissions',
            'display_name' => 'nullable|string|max:128',
            'is_menu'      => 'required|integer|in:0,1',
            'jump'         => 'nullable|string|max:255',
            'icon'         => 'nullable|string|max:128',
            'sort'         => 'nullable|integer|min:0',
        ]);

        // [修复] Spatie 依赖 guard_name，必须显式写入
        $data['guard_name'] = 'api_admin';

        // [修复] sort 未传时自动递增，保证新节点排在现有权限之后
        if (!isset($data['sort'])) {
            $data['sort'] = Permission::generateSort();
        }

        try {
            $permission = Permission::create($data);
            return $this->successResponse('Created!', $permission);
        } catch (\Exception $e) {
            Log::error('创建权限失败：' . $e->getMessage());
            return $this->failResponse('Error!');
        }
    }

    /**
     * 权限详情
     *
     * GET /api/set/permissions/{permission}
     */
    public function show(Permission $permission)
    {
        return $this->successResponse('Success', $permission);
    }

    /**
     * 更新权限
     *
     * PUT /api/set/permissions/{permission}
     *
     * [修复1] 参数顺序调整为 (Request $request, Permission $permission)，
     *         符合 Laravel 路由模型绑定约定（Request 在前，模型在后）。
     *         原代码顺序为 (Permission $permission, Request $request)，
     *         在部分 Laravel 版本中路由模型绑定可能无法正确注入。
     *
     * [修复2] 加入循环引用检测，防止将父节点设为自身或子孙节点造成无限递归。
     *
     * [修复3] 用 DB::transaction 包裹，更新失败自动回滚。
     */
    public function update(Request $request, Permission $permission)
    {
        $data = $request->validate([
            'pid'          => 'required|integer|min:0',
            'name'         => 'required|string|max:128|unique:permissions,name,' . $permission->id,
            'display_name' => 'nullable|string|max:128',
            'is_menu'      => 'required|integer|in:0,1',
            'jump'         => 'nullable|string|max:255',
            'icon'         => 'nullable|string|max:128',
            'sort'         => 'nullable|integer|min:0',
        ]);

        // [修复] pid 不为 0 时才做循环引用检测
        $newPid = (int) $data['pid'];
        if ($newPid !== 0 && $this->wouldCreateCycle($permission->id, $newPid)) {
            return $this->failResponse('不能将父节点设置为自身或子节点');
        }

        try {
            DB::beginTransaction();
            $permission->update($data);
            DB::commit();
            return $this->successResponse('Updated!', $permission);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('更新权限失败：' . $e->getMessage());
            return $this->failResponse('Error!');
        }
    }

    /**
     * 删除权限（调用模型的 deepDelete，递归删除所有子权限）
     *
     * DELETE /api/set/permissions/{permission}
     */
    public function destroy(Permission $permission)
    {
        if ($permission->deepDelete()) {
            return $this->successResponse('Deleted!');
        }
        return $this->failResponse('Error');
    }

    // =========================================================
    //  私有辅助
    // =========================================================

    /**
     * 检测将 $permissionId 的父节点改为 $newPid 是否会产生循环引用
     * 即：$newPid 是否是 $permissionId 的后代节点
     */
    private function wouldCreateCycle(int $permissionId, int $newPid): bool
    {
        if ($newPid === $permissionId) {
            return true;
        }

        // 沿 $newPid 向上追溯，若祖先链中出现 $permissionId 则循环
        $current = Permission::query()->find($newPid);
        while ($current && (int) $current->pid !== 0) {
            if ((int) $current->pid === $permissionId) {
                return true;
            }
            $current = Permission::query()->find($current->pid);
        }

        return false;
    }
}