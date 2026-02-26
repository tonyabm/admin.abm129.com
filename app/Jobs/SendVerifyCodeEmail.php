<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use App\Models\SysEmail;
use Exception;

class SendVerifyCodeEmail implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $sysEmailId;

    /**
     * 任务最大尝试次数
     */
    public $tries = 3;

    /**
     * Create a new job instance.
     *
     * @return void
     */
    public function __construct($sysEmailId)
    {
        $this->sysEmailId = $sysEmailId;
    }

    /**
     * Execute the job.
     *
     * @return void
     */
    public function handle()
    {
        // 1. 获取数据库中的邮件记录
        $sysEmail = SysEmail::find($this->sysEmailId);
        
        if (!$sysEmail) {
            return;
        }

        try {
            // 2. 发送邮件
            Mail::raw($sysEmail->content, function ($message) use ($sysEmail) {
                $message->to($sysEmail->email)->subject($sysEmail->subject);
            });

            // 3. 更新状态为成功
            $sysEmail->status = 1; 
            $sysEmail->save();

        } catch (Exception $e) {
            // 4. 发送异常，记录失败原因
            $sysEmail->status = 2; 
            $sysEmail->error_msg = $e->getMessage();
            $sysEmail->save();
            
            // 抛出异常以便队列进行重试
            throw $e; 
        }
    }
}