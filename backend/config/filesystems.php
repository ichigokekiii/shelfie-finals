<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'serve' => true,
            'throw' => false,
            'report' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => rtrim(env('APP_URL', 'http://localhost'), '/').'/storage',
            'visibility' => 'public',
            'throw' => false,
            'report' => false,
        ],

        // With SHELFIE_STORAGE=local, the "uploads" and "supabase" disks are plain folders,
        // so the app runs without Supabase keys. The code uses the same disk names either way.
        ...(env('SHELFIE_STORAGE') === 'local' ? [

            // Private original room photos. No URL on purpose.
            'uploads' => [
                'driver' => 'local',
                'root' => storage_path('app/private/uploads'),
                'throw' => true,
                'report' => false,
            ],

            // Published item photos, served by `php artisan storage:link`.
            'supabase' => [
                'driver' => 'local',
                'root' => storage_path('app/public/listing-photos'),
                'url' => rtrim(env('APP_URL', 'http://localhost'), '/').'/storage/listing-photos',
                'visibility' => 'public',
                'throw' => true,
                'report' => false,
            ],

        ] : [

            // Supabase Storage speaks the same language as Amazon S3, so we use the s3 driver.
            // Private bucket for original room photos. It has no public URL on purpose.
            'uploads' => [
                'driver' => 's3',
                'key' => env('SUPABASE_S3_KEY'),
                'secret' => env('SUPABASE_S3_SECRET'),
                'region' => env('SUPABASE_S3_REGION'),
                'bucket' => 'uploads',
                'endpoint' => env('SUPABASE_S3_ENDPOINT'),
                'use_path_style_endpoint' => true,
                'throw' => true,
                'report' => false,
            ],

            // Public bucket for published item photos.
            'supabase' => [
                'driver' => 's3',
                'key' => env('SUPABASE_S3_KEY'),
                'secret' => env('SUPABASE_S3_SECRET'),
                'region' => env('SUPABASE_S3_REGION'),
                'bucket' => 'listing-photos',
                'url' => env('SUPABASE_PUBLIC_URL'),
                'endpoint' => env('SUPABASE_S3_ENDPOINT'),
                'use_path_style_endpoint' => true,
                'throw' => true,
                'report' => false,
            ],

        ]),

    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];
