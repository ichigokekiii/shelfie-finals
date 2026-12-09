<?php

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Http::preventStrayRequests(); // A test must never call the real Qwen API.
    Storage::fake('local');
    config([
        'services.qwen.key' => 'test-key',
        'services.qwen.base_url' => 'https://qwen.test/v1',
        'services.qwen.model' => 'test-model',
        'services.qwen.box_format' => 'pixels',
    ]);

    $this->photo = tempnam(sys_get_temp_dir(), 'photo');
    imagejpeg(imagecreatetruecolor(800, 600), $this->photo);
});

afterEach(function () {
    @unlink($this->photo);
});

function qwenReplies(string $content): void
{
    Http::fake(['qwen.test/v1/chat/completions' => Http::response([
        'choices' => [['message' => ['content' => $content]]],
    ])]);
}

it('sends the photo to Qwen and prints the items as JSON', function () {
    qwenReplies('[{"label":"kettle","box":[10,20,200,300]}]');

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(0);

    $result = json_decode(Artisan::output(), true);
    expect($result['model'])->toBe('test-model');
    expect($result['width'])->toBe(800);
    expect($result['height'])->toBe(600);
    expect($result['items'])->toBe([['label' => 'kettle', 'box' => ['x' => 0.0125, 'y' => 0.0333, 'width' => 0.2375, 'height' => 0.4667]]]);
    expect($result['seconds'])->toBeGreaterThanOrEqual(0);

    Http::assertSent(fn ($request) => $request->url() === 'https://qwen.test/v1/chat/completions'
        && $request->hasHeader('Authorization', 'Bearer test-key')
        && $request['model'] === 'test-model'
        && str_starts_with($request['messages'][0]['content'][0]['image_url']['url'], 'data:image/jpeg;base64,'));
});

it('prints the corners exactly as the model gave them with --raw', function () {
    qwenReplies('[{"label":"kettle","box":[10,20,200,300]}]');

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo, '--raw' => true]))->toBe(0);

    expect(json_decode(Artisan::output(), true)['items'])->toBe([['label' => 'kettle', 'box' => [10, 20, 200, 300]]]);
});

it('prints the canned items in fake mode without a key or a network call', function () {
    config(['services.qwen.detector' => 'fake', 'services.qwen.key' => null]);
    Http::fake();

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(0);

    expect(json_decode(Artisan::output(), true)['items'][0]['label'])->toBe('jacket');
    Http::assertNothingSent();
});

it('fails readably when Qwen answers with an error', function () {
    Http::fake(['*' => Http::response('secret provider details', 500)]);

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(1);
    expect(Artisan::output())
        ->toContain('Qwen answered with HTTP status 500.')
        ->not->toContain('secret provider details');
});

it('fails readably when Qwen cannot be reached', function () {
    Http::fake(fn () => throw new ConnectionException('timed out'));

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(1);
    expect(Artisan::output())->toContain('Could not reach Qwen.');
});

it('keeps a reply it cannot read, so a paid call is not wasted', function () {
    qwenReplies('I can see a kettle.');

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(1);

    $files = Storage::disk('local')->files('spike');
    expect($files)->toHaveCount(1);
    expect(Storage::disk('local')->get($files[0]))->toBe('I can see a kettle.');
    expect(Artisan::output())->toContain($files[0]);
});

it('keeps the whole response when it holds no text answer', function (mixed $body) {
    Http::fake(['*' => Http::response($body)]);

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(1);

    $files = Storage::disk('local')->files('spike');
    expect($files)->toHaveCount(1);
    expect(Storage::disk('local')->get($files[0]))->toContain('lamp');
    expect(Artisan::output())->toContain($files[0]);
})->with([
    'content is a list' => [['choices' => [['message' => ['content' => [['text' => 'lamp']]]]]]],
    'not the expected shape' => [['output' => 'lamp']],
    'a web page' => ['<html>lamp</html>'],
]);

it('asks for the settings before sending anything', function () {
    config(['services.qwen.key' => null]);
    Http::fake();

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(1);
    expect(Artisan::output())->toContain('QWEN_API_KEY');
    Http::assertNothingSent();
});

it('refuses a bad file without calling Qwen', function (Closure $breakPhoto, string $message) {
    Http::fake();
    $breakPhoto($this->photo);

    expect(Artisan::call('shelfie:detect', ['path' => $this->photo]))->toBe(1);
    expect(Artisan::output())->toContain($message);
    Http::assertNothingSent();
})->with([
    'missing' => [fn (string $path) => unlink($path), 'No file found'],
    'not a photo' => [fn (string $path) => file_put_contents($path, 'hello'), 'JPEG or PNG'],
    'over 10 MB' => [function (string $path) {
        $file = fopen($path, 'r+');
        ftruncate($file, 10 * 1024 * 1024 + 1);
        fclose($file);
    }, 'larger than 10 MB'],
]);
