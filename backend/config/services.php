<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'qwen' => [
        'key' => env('QWEN_API_KEY'),
        'base_url' => env('QWEN_BASE_URL'),
        'model' => env('QWEN_MODEL'),
        // pixels or thousand: how the model writes box corners (set from the V10 spike).
        'box_format' => env('QWEN_BOX_FORMAT', 'pixels'),
        // qwen or fake. fake returns canned items with no key and no network call.
        'detector' => env('SHELFIE_DETECTOR', 'qwen'),
    ],

];
