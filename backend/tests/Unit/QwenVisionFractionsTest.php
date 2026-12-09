<?php

use App\Services\QwenVision;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

// These tests read config and use Http, so they need the Laravel app.
uses(Tests\TestCase::class);

it('converts pixel corners to fractions of the photo', function () {
    // A photo 800 wide and 600 high.
    expect(QwenVision::toFractions([80, 60, 480, 360], 800, 600, 'pixels'))
        ->toBe(['x' => 0.1, 'y' => 0.1, 'width' => 0.5, 'height' => 0.5]);
});

it('converts 0 to 1000 corners to fractions, whatever the photo size', function () {
    expect(QwenVision::toFractions([100, 200, 600, 700], 800, 600, 'thousand'))
        ->toBe(['x' => 0.1, 'y' => 0.2, 'width' => 0.5, 'height' => 0.5]);
});

it('clamps a box that sticks out of the photo', function () {
    expect(QwenVision::toFractions([-50, -30, 900, 700], 800, 600, 'pixels'))
        ->toBe(['x' => 0.0, 'y' => 0.0, 'width' => 1.0, 'height' => 1.0]);
});

it('returns an empty array for a box with no area', function (array $box) {
    expect(QwenVision::toFractions($box, 800, 600, 'pixels'))->toBe([]);
})->with([
    'zero width' => [[100, 100, 100, 200]],
    'zero height' => [[100, 100, 200, 100]],
    'entirely outside the photo' => [[900, 100, 1000, 200]],
]);

it('rejects a format it does not know', function () {
    QwenVision::toFractions([1, 2, 3, 4], 800, 600, 'percent');
})->throws(InvalidArgumentException::class);

it('returns fractions from a real-mode call', function () {
    Http::preventStrayRequests();
    Storage::fake('local');
    config([
        'services.qwen.detector' => 'qwen',
        'services.qwen.box_format' => 'pixels',
        'services.qwen.key' => 'test-key',
        'services.qwen.base_url' => 'https://qwen.test/v1',
        'services.qwen.model' => 'test-model',
    ]);
    Http::fake(['qwen.test/v1/chat/completions' => Http::response([
        'choices' => [['message' => ['content' => '[{"label":"kettle","box":[80,60,480,360]},{"label":"offscreen","box":[900,10,950,50]}]']]],
    ])]);

    $photo = tempnam(sys_get_temp_dir(), 'photo');
    imagejpeg(imagecreatetruecolor(800, 600), $photo);

    $items = (new QwenVision)->detect($photo);
    unlink($photo);

    // The box outside the photo is dropped.
    expect($items)->toBe([['label' => 'kettle', 'box' => ['x' => 0.1, 'y' => 0.1, 'width' => 0.5, 'height' => 0.5]]]);
});

it('uses the thousand format when the setting says so', function () {
    Http::preventStrayRequests();
    config([
        'services.qwen.detector' => 'qwen',
        'services.qwen.box_format' => 'thousand',
        'services.qwen.key' => 'test-key',
        'services.qwen.base_url' => 'https://qwen.test/v1',
        'services.qwen.model' => 'test-model',
    ]);
    Http::fake(['*' => Http::response([
        'choices' => [['message' => ['content' => '[{"label":"kettle","box":[100,200,600,700]}]']]],
    ])]);

    $photo = tempnam(sys_get_temp_dir(), 'photo');
    imagejpeg(imagecreatetruecolor(800, 600), $photo);

    $items = (new QwenVision)->detect($photo);
    unlink($photo);

    expect($items[0]['box'])->toBe(['x' => 0.1, 'y' => 0.2, 'width' => 0.5, 'height' => 0.5]);
});


it('refuses a bad box format before the paid call', function () {
    Http::fake();
    config(['services.qwen.detector' => 'qwen', 'services.qwen.box_format' => 'percent']);

    $photo = tempnam(sys_get_temp_dir(), 'photo');
    imagejpeg(imagecreatetruecolor(800, 600), $photo);

    try {
        (new QwenVision)->detect($photo);
    } finally {
        unlink($photo);
    }
})->throws(InvalidArgumentException::class);

it('sends nothing when the box format is bad', function () {
    Http::fake();
    config(['services.qwen.detector' => 'qwen', 'services.qwen.box_format' => 'percent']);

    expect(fn () => (new QwenVision)->detect('/no/such/photo.jpg'))->toThrow(InvalidArgumentException::class);
    Http::assertNothingSent();
});

it('drops a box that rounds to zero width or height', function () {
    // 0.00001 of the photo rounds to 0.0 at 4 decimals.
    expect(QwenVision::toFractions([0, 0, 0.01, 300], 1000, 600, 'pixels'))->toBe([]);
    expect(QwenVision::toFractions([0, 0, 500, 0.01], 1000, 600, 'pixels'))->toBe([]);
});
