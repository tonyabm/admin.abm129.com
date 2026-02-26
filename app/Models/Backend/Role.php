<?php
namespace App\Models\Backend;

class Role extends \Spatie\Permission\Models\Role
{
    protected $guard_name = 'api_admin';

    protected $fillable = [
        'name', 'guard_name', 'display_name'
    ];
}