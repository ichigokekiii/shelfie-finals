<?php

namespace App\Console\Commands;

use App\Services\QwenVision;
use Illuminate\Console\Command;
use RuntimeException;

class DetectItems extends Command
{
    protected $signature = 'shelfie:detect {path : A JPEG or PNG photo, absolute or relative to backend/}';

    protected $description = 'Send one photo to Qwen and print the items and boxes as JSON';

    // Laravel creates the QwenVision object and passes it in ("dependency injection").
    public function handle(QwenVision $qwen): int
    {
        $path = $this->argument('path');

        if (! str_starts_with($path, '/')) {
            $path = base_path($path);
        }

        $start = microtime(true);

        try {
            $items = $qwen->detect($path);
        } catch (RuntimeException $problem) {
            $this->error($problem->getMessage());

            return self::FAILURE;
        }

        $seconds = round(microtime(true) - $start, 2);
        [$width, $height] = getimagesize($path);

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
