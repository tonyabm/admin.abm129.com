<?php

namespace App\Models\Backend;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable implements JWTSubject
{
    use Notifiable;

    use HasRoles;

    protected $table = 'users';

    // guid name
    protected $guard_name = 'api_admin';

    protected $fillable = [
        'name', 'email', 'phone', 'password', 'department', 'role_id', 'status', 'error_times'
    ];


    protected $hidden = [
        'password', 'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
    ];

    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims()
    {
        return [
            'guard' => 'api_admin'
        ];
    }

    /**
     * 当仅有 role_id 时，同步到 Spatie 角色关系
     */
    public function ensureRoleFromRoleId(): void
    {
        if (empty($this->role_id)) {
            return;
        }

        $role = \Spatie\Permission\Models\Role::query()
            ->where('id', $this->role_id)
            ->where('guard_name', $this->guard_name)
            ->first();

        if ($role && !$this->hasRole($role->name)) {
            $this->syncRoles([$role]);
        }
    }
}