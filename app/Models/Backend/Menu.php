<?php

namespace App\Models\Backend;

use Illuminate\Database\Eloquent\Model;

class Menu extends Model
{
    /**
     * 与迁移文件一致的表名
     *
     * @var string
     */
    protected $table = 'menus';

    /**
     * 允许批量赋值的字段
     *
     * @var array
     */
    protected $fillable = [
        'parent_id',       // 父级菜单ID
        'name',            // 菜单标识/路由名（LayuiAdmin 用于匹配状态）
        'title',           // 菜单标题
        'icon',            // 菜单图标
        'jump',            // 跳转路径
        'permission_name', // 绑定的权限名（对应 spatie permissions 表中的 name）
        'sort',            // 排序
    ];

    /**
     * 自动转换字段类型
     *
     * @var array
     */
    protected $casts = [
        'parent_id' => 'integer',
        'sort'      => 'integer',
    ];

    /**
     * 定义父级菜单关联
     *
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo
     */
    public function parent()
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /**
     * 定义子级菜单关联（用于递归获取菜单树）
     *
     * @return \Illuminate\Database\Eloquent\Relations\HasMany
     */
    public function children()
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sort', 'asc');
    }

    /**
     * 作用域：只获取顶级菜单
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @return \Illuminate\Database\Eloquent\Builder
     */
    public function scopeRoot($query)
    {
        return $query->where('parent_id', 0);
    }
}