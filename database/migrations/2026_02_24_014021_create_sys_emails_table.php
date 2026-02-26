<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateSysEmailsTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('sys_emails', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('email')->comment('接收邮箱');
            $table->string('subject')->comment('邮件主题');
            $table->text('content')->comment('邮件正文内容');
            $table->tinyInteger('status')->default(0)->comment('发送状态: 0=队列发送中, 1=发送成功, 2=发送失败');
            $table->text('error_msg')->nullable()->comment('失败原因');
            $table->timestamps();
        });
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE `sys_emails` comment '系统邮件发送记录表'");
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('sys_emails');
    }
}
