<?php

namespace App\Http\Controllers\Api;

use App\Http\Helpers\Api\ApiResponse;
use App\Http\Controllers\Controller as BaseController;

class Controller extends BaseController
{

    use ApiResponse;
    // 其他通用的Api帮助函数

    /**
     * 返回 layui 数据表格需要的数据
     *
     * @param array $data
     * @param int $count
     * @param string $msg
     * @param int $code
     * @param array $append
     * @return \Illuminate\Contracts\Routing\ResponseFactory|\Illuminate\Http\Response
     */
    protected function layuiTableResponse($data = [], $count = 0, $msg = '', $code = 0, $append = [])
    {
        return response(array_merge(compact('code', 'msg', 'data', 'count'), $append));
    }

    protected function apiResponse($msg = '', $code = 0, $data = null, $status = 200)
    {
        return response(compact('code', 'msg', 'status', 'data'));
    }

    /**
     * 成功 response
     * @param string $msg
     * @param null $data
     * @return \Illuminate\Contracts\Routing\ResponseFactory|\Illuminate\Http\Response
     */
    protected function successResponse($msg = '', $data = null)
    {
        return $this->baseResponse($msg, $data, 0);
    }

    /**
     * 失败 response
     * @param string $msg
     * @param null $data
     * @return \Illuminate\Contracts\Routing\ResponseFactory|\Illuminate\Http\Response
     */
    protected function failResponse($msg = '', $data = null)
    {
        return $this->baseResponse($msg, $data, 1);
    }

    /**
     * 基本的 response
     * @param string $msg
     * @param null $data
     * @param int $code
     * @return \Illuminate\Contracts\Routing\ResponseFactory|\Illuminate\Http\Response
     */
    protected function baseResponse($msg = '', $data = null, $code = 0)
    {
        if (is_array($msg)) {
            $data = $msg['data'] ?? null;
            $msg = $msg['msg'] ?? '';
        }
        return $this->apiResponse($msg, $code, $data);
    }

    /**
     * 标准的 model 返回值对应的响应，即通过 model 返回值，判断是 success 还是 fail
     * @param $modelRes
     * @return \Illuminate\Contracts\Routing\ResponseFactory|\Illuminate\Http\Response
     */
    protected function modelResponse($modelRes)
    {
        if ($modelRes['success']) {
            return $this->successResponse($modelRes);
        }
        return $this->failResponse($modelRes);
    }
}
