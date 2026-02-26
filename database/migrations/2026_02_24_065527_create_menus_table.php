<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateMenusTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('menus', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->integer('parent_id')->default(0)->comment('父级菜单ID');
            $table->string('name')->comment('菜单标识/路由名');
            $table->string('title')->comment('菜单标题');
            $table->string('icon')->nullable()->comment('菜单图标');
            $table->string('jump')->nullable()->comment('跳转路径');
            $table->string('permission_name')->nullable()->comment('绑定的权限名(为空则开放)');
            $table->integer('sort')->default(0)->comment('排序');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('menus');
    }
}
