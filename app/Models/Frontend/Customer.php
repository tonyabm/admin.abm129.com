<?php

namespace App\Models\Frontend;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class Customer extends Authenticatable implements JWTSubject
{
    use Notifiable;

    protected $table = 'customers';

    protected $fillable = [
        'email', 'phone', 'password', 'company_name', 'contact_name', 
        'tax_id', 'business_license_url', 'bank_name', 'bank_account', 
        'audit_status', 'reject_reason', 'is_active'
    ];

    protected $hidden = [
        'password', 'remember_token',
    ];

    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims()
    {
        return [
            'guard' => 'api_customer'
        ];
    }
}