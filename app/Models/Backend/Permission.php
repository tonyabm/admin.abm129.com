<?php

namespace App\Models\Backend;

class Permission extends \Spatie\Permission\Models\Permission
{
    protected $table = 'permissions';

    protected $guard = 'api_admin';
    protected $guard_name = 'api_admin';

    public function getTable()
    {
        return $this->table;
    }

    protected $appends = ['title'];

    public function getTitleAttribute()
    {
        return $this->getAttribute('display_name');
    }

    public static function getTreeData($pid = 0, $childrenName = 'children', $deepFilter = null, $filter = null, $afterGet = null)
    {
        $query = self::query();
        if (is_integer($pid)) {
            $query->where('pid', $pid);
        }

        if ($deepFilter && is_callable($deepFilter)) {
            $deepFilter($query);
        }

        if ($filter && is_callable($filter)) {
            $filter($query);
        }

        $permissions = $query->orderBy('sort')->orderBy('id')->get();
        if ($afterGet && is_callable($afterGet)) {
            $afterGet($permissions);
        }
        foreach ($permissions as $permission) {
            $permission->$childrenName = self::getTreeData($permission->id, $childrenName, $deepFilter, null, $afterGet);
        }

        return $permissions;
    }

    public static function generateSort()
    {
        try {
            $last_sort = self::query()->max('sort');
            return $last_sort + 1;
        } catch (\Exception $e) {}

        return 1;
    }

    public function deepDelete()
    {
        try {
            $this->delete();

            $children = self::query()->where('pid', $this->id)->get();
            foreach ($children as $child) {
                /**
                 * @var self $child
                 */
                $child->deepDelete();
            }
        } catch (\Exception $e) {
            return false;
        }
        return true;
    }
}
