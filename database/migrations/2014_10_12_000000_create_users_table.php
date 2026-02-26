<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateUsersTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('users', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('name');
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->string('phone', 20)->nullable()->comment('联系电话');

            // 结合流程图中的内部职能模块，增加部门或角色标识字段
            $table->string('department')->nullable()->comment('所属部门: Auth合规, Pur采购, Proj项目, Asset资产, Fin财务, HR人事');
            $table->tinyInteger('role_id')->default(0)->comment('角色权限ID(关联角色表)');
            
            $table->tinyInteger('status')->default(1)->comment('账号状态: 1=正常, 0=禁用');
            
            $table->rememberToken();
            $table->timestamps();
            $table->softDeletes(); // 建议加上软删除，内部员工离职不直接物理删除
        });

        // 添加表注释 (仅限 MySQL)
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE `users` comment '内部后台用户表(员工)'");
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('users');
    }
}
