<?php

namespace App\Models\Backend;

use Illuminate\Database\Eloquent\Model;

class SysLog extends Model
{
    protected $table = 'sys_logs';

    protected $fillable = [
        'content', 'operator', 'menu_id'
    ];
}
