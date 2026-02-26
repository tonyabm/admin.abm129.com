<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SysEmail extends Model
{
    protected $table = 'sys_emails';

    protected $fillable = [
        'email', 'subject', 'content', 'status', 'error_msg'
    ];
}
