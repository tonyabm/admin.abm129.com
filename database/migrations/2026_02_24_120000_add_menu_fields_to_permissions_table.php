<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddMenuFieldsToPermissionsTable extends Migration
{
    public function up(): void
    {
        Schema::table('permissions', function (Blueprint $table) {
            $table->unsignedInteger('pid')->default(0)->comment('父权限ID')->after('id');
            $table->string('display_name', 128)->nullable()->comment('显示名称')->after('name');
            $table->unsignedTinyInteger('is_menu')->default(0)->comment('是否是菜单')->after('display_name');
            $table->string('jump', 255)->nullable()->comment('前端的 hash 跳转')->after('is_menu');
            $table->string('icon', 128)->nullable()->comment('图标 class')->after('jump');
            $table->unsignedInteger('sort')->default(0)->comment('排序')->after('icon');
        });
    }

    public function down(): void
    {
        Schema::table('permissions', function (Blueprint $table) {
            $table->dropColumn(['pid', 'display_name', 'is_menu', 'jump', 'icon', 'sort']);
        });
    }
};
