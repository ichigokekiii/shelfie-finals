<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use RuntimeException;

// All the talking to the Qwen API lives here.
class QwenVision
{
    private const MAX_BYTES = 10 * 1024 * 1024;

    private const PROMPT = 'List every object in this photo that could be sold secondhand. '
        .'Reply with only a JSON list, like [{"label": "kettle", "box": [x1, y1, x2, y2]}]. '
        .'x1, y1 is the top left corner of the object and x2, y2 is the bottom right corner. '
        .'Use whole numbers.';

    /**
     * Find the items in the photo.
     * Boxes are fractions of the photo from 0 to 1, ready for the screens.
     * SHELFIE_DETECTOR=fake returns canned items and never touches the key or the network.
     *
     * @return array<int, array{label: string, box: array{x: float, y: float, width: float, height: float}}>
     */
    public function detect(string $imagePath): array
    {
        if (config('services.qwen.detector') === 'fake') {
            return self::cannedItems();
        }

        // Check the setting first, so a typo does not waste a paid call.
        $format = config('services.qwen.box_format', 'pixels');
        self::checkFormat($format);

        $raw = $this->detectRaw($imagePath);
        [$width, $height] = getimagesize($imagePath);
        $items = [];

        foreach ($raw as $item) {
            $box = self::toFractions($item['box'], $width, $height, $format);

            // A box with no area cannot be shown, so leave it out.
            if ($box !== []) {
                $items[] = ['label' => $item['label'], 'box' => $box];
            }
        }

        return $items;
    }

    /**
     * Ask Qwen which items are in the photo.
     * Boxes are returned exactly as the model gave them: [x1, y1, x2, y2].
     *
     * @return array<int, array{label: string, box: array<int, int>}>
     */
    public function detectRaw(string $imagePath): array
    {
        $this->checkSettings();
        $type = $this->checkPhoto($imagePath);

        $image = 'data:'.$type.';base64,'.base64_encode(file_get_contents($imagePath));
        $reply = $this->ask($image);

        try {
            return self::parseItems($reply);
        } catch (RuntimeException $problem) {
            throw $this->keepReply($reply, $problem->getMessage());
        }
    }

    /**
     * Turn corners [x1, y1, x2, y2] into a box of fractions of the photo.
     * $format is "pixels" (corners in photo pixels) or "thousand" (a 0 to 1000 scale).
     * Returns an empty array when the box has no area left after clamping to the photo.
     */
    public static function toFractions(array $rawBox, int $imageWidth, int $imageHeight, string $format): array
    {
        self::checkFormat($format);

        [$scaleX, $scaleY] = $format === 'pixels' ? [$imageWidth, $imageHeight] : [1000, 1000];

        [$x1, $y1, $x2, $y2] = $rawBox;

        // Keep every corner inside the photo: 0 to 1.
        $left = max(0.0, min(1.0, $x1 / $scaleX));
        $top = max(0.0, min(1.0, $y1 / $scaleY));
        $right = max(0.0, min(1.0, $x2 / $scaleX));
        $bottom = max(0.0, min(1.0, $y2 / $scaleY));

        $box = [
            'x' => round($left, 4),
            'y' => round($top, 4),
            'width' => round($right - $left, 4),
            'height' => round($bottom - $top, 4),
        ];

        // A box this thin has no area once rounded.
        return $box['width'] > 0 && $box['height'] > 0 ? $box : [];
    }

    private static function checkFormat(string $format): void
    {
        if (! in_array($format, ['pixels', 'thousand'], true)) {
            throw new InvalidArgumentException("Unknown box format: $format. Use pixels or thousand in QWEN_BOX_FORMAT.");
        }
    }

    // The demo items. The same boxes are in frontend/src/sample/upload.js (a test checks they agree).
    private static function cannedItems(): array
    {
        return json_decode(file_get_contents(resource_path('demo/canned-items.json')), true);
    }

    // Each call costs money, so keep an unreadable reply to see what came back.
    private function keepReply(string $reply, string $problem): RuntimeException
    {
        $file = 'spike/failed-reply-'.now()->format('Ymd-His').'.txt';
        Storage::disk('local')->put($file, $reply);

        return new RuntimeException("$problem The reply is saved in $file.");
    }

    /**
     * Turn the model's text answer into a checked list of items.
     */
    public static function parseItems(string $reply): array
    {
        // Models often wrap JSON in a ``` code fence, so remove one if present.
        $json = preg_replace('/^```(?:json)?\s*|\s*```$/', '', trim($reply));
        $items = json_decode($json, true);

        if (! str_starts_with($json, '[') || ! is_array($items)) {
            throw new RuntimeException('Qwen did not reply with a JSON list.');
        }

        return array_map(self::checkItem(...), $items);
    }

    private static function checkItem(mixed $item): array
    {
        $label = $item['label'] ?? null;
        $box = $item['box'] ?? null;

        if (! is_string($label) || ! is_array($box) || ! array_is_list($box) || count($box) !== 4) {
            throw new RuntimeException('Qwen returned an item without a label and four coordinates.');
        }

        foreach ($box as $coordinate) {
            if (! is_int($coordinate)) {
                throw new RuntimeException('Qwen returned a coordinate that is not a whole number.');
            }
        }

        [$x1, $y1, $x2, $y2] = $box;

        if ($x1 >= $x2 || $y1 >= $y2) {
            throw new RuntimeException('Qwen returned a box with its corners the wrong way round.');
        }

        return ['label' => $label, 'box' => $box];
    }

    private function checkSettings(): void
    {
        foreach (['key' => 'QWEN_API_KEY', 'base_url' => 'QWEN_BASE_URL', 'model' => 'QWEN_MODEL'] as $key => $name) {
            if (blank(config("services.qwen.$key"))) {
                throw new RuntimeException("Set $name in backend/.env first.");
            }
        }
    }

    // Returns the photo's media type, for example "image/jpeg".
    private function checkPhoto(string $path): string
    {
        if (! is_file($path)) {
            throw new RuntimeException("No file found at $path.");
        }

        if (filesize($path) > self::MAX_BYTES) {
            throw new RuntimeException('The photo is larger than 10 MB.');
        }

        $type = @getimagesize($path)['mime'] ?? null;

        if (! in_array($type, ['image/jpeg', 'image/png'], true)) {
            throw new RuntimeException('The photo must be a JPEG or PNG image.');
        }

        return $type;
    }

    private function ask(string $image): string
    {
        try {
            $response = Http::withToken(config('services.qwen.key'))
                ->connectTimeout(10)
                ->timeout(60)
                ->post(rtrim(config('services.qwen.base_url'), '/').'/chat/completions', [
                    'model' => config('services.qwen.model'),
                    'messages' => [[
                        'role' => 'user',
                        'content' => [
                            ['type' => 'image_url', 'image_url' => ['url' => $image]],
                            ['type' => 'text', 'text' => self::PROMPT],
                        ],
                    ]],
                ]);
        } catch (ConnectionException) {
            throw new RuntimeException('Could not reach Qwen.');
        }

        if ($response->failed()) {
            // Only the status: the body could repeat private request details.
            throw new RuntimeException("Qwen answered with HTTP status {$response->status()}.");
        }

        $content = $response->json('choices.0.message.content');

        if (! is_string($content)) {
            throw $this->keepReply($response->body(), 'Qwen did not send a text answer.');
        }

        return $content;
    }
}
