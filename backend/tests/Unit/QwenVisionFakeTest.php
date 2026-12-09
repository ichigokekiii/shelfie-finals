<?php

use App\Services\QwenVision;
use Illuminate\Support\Facades\Http;

// These tests read config and use Http, so they need the Laravel app.
uses(Tests\TestCase::class);

beforeEach(function () {
    Http::fake();
    config([
        'services.qwen.detector' => 'fake',
        'services.qwen.key' => null, // The fake must not need the key.
        'services.qwen.base_url' => null,
        'services.qwen.model' => null,
    ]);
});

it('returns the canned items as fractions without any network call', function () {
    $items = (new QwenVision)->detect('/no/such/photo.jpg');

    expect($items)->toHaveCount(4);
    expect($items[0]['label'])->toBe('jacket');

    foreach ($items as $item) {
        expect($item['box']['x'] + $item['box']['width'])->toBeLessThanOrEqual(1.0);
        expect($item['box']['y'] + $item['box']['height'])->toBeLessThanOrEqual(1.0);
    }

    Http::assertNothingSent();
});
