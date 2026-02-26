<?php

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * @return void
     */
    public function run()
    {
        $now = Carbon::now();

        // ==========================================
        // 1. 填充内部管理员/员工数据 (users 表)
        // ==========================================
        $users = [
            [
                'name' => '系统超管',
                'email' => 'admin@abm129.com',
                'phone' => '13800138000',
                'password' => Hash::make('123456'),
                'department' => 'Management',
                'role_id' => 1,
                'status' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => '合规审核员',
                'email' => 'auth@abm129.com',
                'phone' => '13800138001',
                'password' => Hash::make('123456'),
                'department' => 'Auth', // 对应合规审核部门
                'role_id' => 2,
                'status' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => '采购经理',
                'email' => 'pur@abm129.com',
                'phone' => '13800138002',
                'password' => Hash::make('123456'),
                'department' => 'Pur', // 对应采购定标部门
                'role_id' => 3,
                'status' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        // 清空旧数据并插入新数据
        DB::table('users')->truncate();
        DB::table('users')->insert($users);


        // ==========================================
        // 2. 填充外部供应商客户数据 (customers 表)
        // ==========================================
        $customers = [
            [
                'email' => 'supplier_a@test.com',
                'phone' => '13900139001',
                'password' => Hash::make('123456'),
                'company_name' => 'A级优质材料供应商',
                'contact_name' => '张老板',
                'tax_id' => '91440000000000000A',
                'business_license_url' => '/uploads/licenses/a.png',
                'bank_name' => '中国工商银行',
                'bank_account' => '6222020000000000001',
                'audit_status' => 1, // 1=审核通过，允许正常业务交互
                'reject_reason' => null,
                'is_active' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'email' => 'supplier_b@test.com',
                'phone' => '13900139002',
                'password' => Hash::make('123456'),
                'company_name' => 'B级设备租赁公司',
                'contact_name' => '李经理',
                'tax_id' => '91440000000000000B',
                'business_license_url' => '/uploads/licenses/b.png',
                'bank_name' => '招商银行',
                'bank_account' => '6222020000000000002',
                'audit_status' => 0, // 0=待审核，只能查看基础信息
                'reject_reason' => null,
                'is_active' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'email' => 'supplier_bad@test.com',
                'phone' => '13900139003',
                'password' => Hash::make('123456'),
                'company_name' => '违规空壳公司',
                'contact_name' => '王骗子',
                'tax_id' => '91440000000000000C',
                'business_license_url' => null,
                'bank_name' => null,
                'bank_account' => null,
                'audit_status' => 2, // 2=审核驳回
                'reject_reason' => '资质造假，营业执照不清晰',
                'is_active' => 0, // 账号禁用
                'created_at' => $now,
                'updated_at' => $now,
            ]
        ];

        DB::table('customers')->truncate();
        DB::table('customers')->insert($customers);

        $this->command->info('内部员工与外部供应商测试数据填充完毕！统一登录密码为：123456');
    }
}