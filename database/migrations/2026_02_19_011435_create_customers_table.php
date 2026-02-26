<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateCustomersTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->bigIncrements('id');
            // 基础账号信息 (Sup_Reg)
            $table->string('email')->unique()->comment('登录账号(邮箱)');
            $table->string('phone', 20)->unique()->comment('手机号码');
            $table->string('password')->comment('登录密码');
            
            // 供应商基础信息 (Sup_Info)
            $table->string('company_name')->comment('供应商企业名称');
            $table->string('contact_name')->nullable()->comment('联系人姓名');
            $table->string('tax_id')->nullable()->comment('统一社会信用代码/税号');
            $table->string('business_license_url')->nullable()->comment('营业执照附件路径');
            
            // 财务结算信息 (Sup_Bill / Int_Fin)
            $table->string('bank_name')->nullable()->comment('开户银行');
            $table->string('bank_account')->nullable()->comment('银行账号');
            
            // 合规审核状态 (Int_Auth)
            $table->tinyInteger('audit_status')->default(0)->comment('审核状态: 0=待审核(注册初始), 1=审核通过(可交互), 2=审核驳回');
            $table->string('reject_reason')->nullable()->comment('审核驳回原因');
            
            // 账号控制
            $table->tinyInteger('is_active')->default(1)->comment('账号启用状态: 1=启用, 0=禁用');
            
            $table->rememberToken();
            $table->timestamps();
            $table->softDeletes();
        });

        // 添加表注释 (仅限 MySQL)
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE `customers` comment '外部供应商表(Frontend客户)'");
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('customers');
    }
}
