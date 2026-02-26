<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Captcha configuration for mews/captcha
    |--------------------------------------------------------------------------
    */
    
    'characters' => '2346789abcdefghjmnpqrtuxyzABCDEFGHJMNPQRTUXYZ',
    'default' => [
        'length' => 5,
        'width' => 150,
        'height' => 40,
        'quality' => 90,
        'math' => false,
        'expire' => 60,
        'encrypt' => false,
    ],
    'flat' => [
        'length' => 6,
        'width' => 160,
        'height' => 40,
        'quality' => 90,
        'lines' => 6,
        'bgImage' => false,
        'bgColor' => '#f0f0f0',
        'fontColors' => ['#2c3e50', '#c0392b', '#16a085'],
        'contrast' => -5,
    ],
    'mini' => [
        'length' => 3,
        'width' => 100,
        'height' => 30,
        'quality' => 90,
        'lines' => 2,
        'bgImage' => false,
        'bgColor' => '#f0f0f0',
        'fontColors' => ['#2c3e50', '#c0392b', '#16a085'],
    ],
    'inverse' => [
        'length' => 5,
        'width' => 150,
        'height' => 40,
        'quality' => 90,
        'sensitive' => true,
        'angle' => 15,
        'sharpen' => 10,
        'blur' => 2,
        'invert' => true,
        'contrast' => -5,
    ],
];