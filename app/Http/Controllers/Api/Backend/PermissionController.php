<?php

namespace App\Http\Controllers\Api\Backend;

use App\Models\Backend\Permission;
use App\Models\Backend\User;
use App\Models\Backend\Role;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use JWTAuth;

class PermissionController extends Controller
{

    protected $user;

    public function __construct()
    {

        $this->user = Auth::guard('api')->user();
        
        if(!$this->user)
        {
            return response()->json(['code' => '1001', 'msg' => 'Login expired', 'status' => 'error']);
        }
    }

    public function index(Request $request)
    {
        $query = Permission::query();

        if ($request->has('pid')) {
            $pid = $request->get('pid', 0);
            $query->where('pid', $pid);
        }

        $permissions = $query->orderBy('sort')->orderBy('id')->paginate($request->get('limit', 10));

        return $this->layuiTableResponse($permissions->items(), $permissions->total());
    }

    public function tree()
    {
        $tree = Permission::getTreeData();

        return $this->successResponse('Success', $tree);
    }

    public function menu()
    {
        try {
            /**
             * @var User $auth
             */
            $auth = $this->user;
            
            $menus = Permission::getTreeData(0, 'list', function (Builder $query) {
                $query->where('is_menu', 1);
            }, null, function ($permissions) use ($auth) {
                foreach ($permissions as $key => $permission) {
                    if (!$auth->can($permission->name)) {
                        unset($permissions[$key]);
                    }
                }
            });

            return $this->successResponse('Success', $menus);
        } catch (\Exception $e) {
            return $this->failResponse($e->getMessage(), []);
        }


    }

    public function store(Request $request)
    {
        // 1. 验证数据
        $data = $request->validate([
            'pid' => 'required|integer|min:0',
            'name' => 'required|string|max:128|unique:permissions',
            'display_name' => 'nullable|string|max:128',
            'is_menu' => 'required|integer|in:0,1',
            // 'menu_title' => 'nullable|string|max:128',
            'jump' => 'nullable|string|max:255',
            'icon' => 'nullable|string|max:128',
        ]);

        // 2. 存储数据
        if ($permission = Permission::create($data)) {
            return $this->successResponse('Created!', $permission);
        }

        return $this->failResponse('Error!');
    }

    public function show(Permission $permission)
    {
        return $this->successResponse('Success', $permission);
    }

    public function update(Permission $permission, Request $request)
    {
        $data = $request->validate([
            'pid' => 'required|integer|min:0',
            'name' => 'required|string|max:128|unique:permissions,name,' . $permission->id,
            'display_name' => 'nullable|string|max:128',
            'is_menu' => 'required|integer|in:0,1',
            // 'menu_title' => 'nullable|string|max:128',
            'jump' => 'nullable|string|max:255',
            'icon' => 'nullable|string|max:128',
        ]);

        if ($permission->update($data)) {
            return $this->successResponse('Updated!', $permission);
        }
        return $this->failResponse('Error!');
    }

    public function destroy(Permission $permission)
    {
        if ($permission->deepDelete()) {
            return $this->successResponse('Deleted!');
        }
        return $this->failResponse('Error');
    }
}
