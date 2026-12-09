<?php

namespace App\Console\Commands;

use App\Services\QwenVision;
use Illuminate\Console\Command;
use RuntimeException;

class DetectItems extends Command
{
    protected $signature = 'shelfie:detect {path : A JPEG or PNG photo, absolute or relative to backend/}
        {--raw : Print the corners exactly as the model gave them, to check the box format}';

    protected $description = 'Send one photo to Qwen and print the items and boxes as JSON (fractions of the photo, or --raw corners)';

    // Laravel creates the QwenVision object and passes it in ("dependency injection").
    public function handle(QwenVision $qwen): int
    {
        $path = $this->argument('path');

        if (! str_starts_with($path, '/')) {
            $path = base_path($path);
        }

        $start = microtime(true);

        try {
            $items = $this->option('raw') ? $qwen->detectRaw($path) : $qwen->detect($path);
        } catch (RuntimeException $problem) {
            $this->error($problem->getMessage());

            return self::FAILURE;
        }

        $seconds = round(microtime(true) - $start, 2);
        [$width, $height] = is_file($path) ? getimagesize($path) : [null, null];

        $this->line(json_encode([
            'model' => config('services.qwen.model'),
            'width' => $width,
            'height' => $height,
            'seconds' => $seconds,
            'items' => $items,
        ], JSON_PRETTY_PRINT));

        return self::SUCCESS;
    }
}
