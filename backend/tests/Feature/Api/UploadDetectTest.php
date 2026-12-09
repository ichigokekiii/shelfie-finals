<?php

use App\Models\DetectionCandidate;
use App\Models\Upload;
use App\Models\User;
use App\Services\QwenVision;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
    Storage::fake('uploads');
});

// An upload whose private photo file exists on the fake disk.
function uploadWithPhoto(): Upload
{
    $upload = Upload::factory()->create(['path' => 'rooms/room.jpg']);
    Storage::disk('uploads')->put('rooms/room.jpg', 'the photo bytes');

    return $upload;
}

it('saves the items Qwen finds and returns them', function () {
    $upload = uploadWithPhoto();
    $seenPath = null;

    // A stand-in for the real service, so no key or paid call is needed.
    $this->mock(QwenVision::class)
        ->shouldReceive('detect')
        ->once()
        ->withArgs(function (string $path) use (&$seenPath) {
            $seenPath = $path;

            // Qwen gets a temporary copy of the private photo.
            return file_get_contents($path) === 'the photo bytes';
        })
        ->andReturn([
            ['label' => 'kettle', 'box' => ['x' => 0.12, 'y' => 0.3, 'width' => 0.2, 'height' => 0.25]],
            ['label' => 'lamp', 'box' => ['x' => 0.5, 'y' => 0.1, 'width' => 0.3, 'height' => 0.6]],
        ]);

    $this->actingAs($upload->user, 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertOk()
        ->assertJsonPath('data.status', 'detected')
        ->assertJsonCount(2, 'data.candidates')
        ->assertJsonPath('data.candidates.0.label', 'kettle')
        ->assertJsonPath('data.candidates.0.source', 'qwen')
        ->assertJsonPath('data.candidates.0.box', ['x' => 0.12, 'y' => 0.3, 'width' => 0.2, 'height' => 0.25]);

    expect($upload->fresh()->status)->toBe('detected')
        ->and($upload->candidates()->count())->toBe(2)
        // The temporary copy is removed afterwards.
        ->and(file_exists($seenPath))->toBeFalse();
});

it('returns an empty list when Qwen finds nothing', function () {
    $upload = uploadWithPhoto();
    $this->mock(QwenVision::class)->shouldReceive('detect')->andReturn([]);

    $this->actingAs($upload->user, 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertOk()
        ->assertJsonPath('data.status', 'detected')
        ->assertJsonPath('data.candidates', []);
});

it('replaces old Qwen items on a second run but keeps hand-drawn boxes', function () {
    $upload = uploadWithPhoto();
    DetectionCandidate::factory()->for($upload)->create(['label' => 'old guess', 'source' => 'qwen']);
    DetectionCandidate::factory()->for($upload)->create(['label' => 'my box', 'source' => 'manual']);
    $this->mock(QwenVision::class)->shouldReceive('detect')->andReturn([
        ['label' => 'kettle', 'box' => ['x' => 0.1, 'y' => 0.1, 'width' => 0.2, 'height' => 0.2]],
    ]);

    $this->actingAs($upload->user, 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertOk();

    expect($upload->candidates()->orderBy('label')->pluck('label')->all())->toBe(['kettle', 'my box']);
});

it('answers 502 and marks the upload when Qwen fails', function () {
    $upload = uploadWithPhoto();
    DetectionCandidate::factory()->for($upload)->create(['label' => 'my box', 'source' => 'manual']);
    $this->mock(QwenVision::class)->shouldReceive('detect')->andThrow(new RuntimeException('Could not reach Qwen.'));

    $this->actingAs($upload->user, 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertStatus(502)
        ->assertJsonStructure(['message']);

    // The seller can still publish boxes drawn by hand.
    expect($upload->fresh()->status)->toBe('detection_failed')
        ->and($upload->candidates()->pluck('label')->all())->toBe(['my box']);
});

it('answers 403 to another member and never calls Qwen', function () {
    $upload = uploadWithPhoto();
    $this->mock(QwenVision::class)->shouldNotReceive('detect');

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertForbidden();
});

it('answers 401 to a guest', function () {
    $upload = uploadWithPhoto();

    $this->postJson("/api/uploads/{$upload->id}/detect")->assertUnauthorized();
});

it('answers 409 for a published upload and never calls Qwen or changes the status', function () {
    $upload = uploadWithPhoto();
    $upload->update(['status' => 'published']);
    $this->mock(QwenVision::class)->shouldNotReceive('detect');

    $this->actingAs($upload->user, 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertConflict()
        ->assertJsonStructure(['message']);

    expect($upload->fresh()->status)->toBe('published');
});

it('answers 502 and marks the upload for any error, not only RuntimeException', function () {
    $upload = uploadWithPhoto();
    $this->mock(QwenVision::class)->shouldReceive('detect')->andThrow(new TypeError('Bad shape from Qwen.'));

    $this->actingAs($upload->user, 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertStatus(502)
        ->assertJsonStructure(['message']);

    expect($upload->fresh()->status)->toBe('detection_failed');
});

it('answers 502 when the stored photo cannot be read', function () {
    $upload = Upload::factory()->create(['path' => 'rooms/missing.jpg']);
    $this->mock(QwenVision::class)->shouldNotReceive('detect');

    $this->actingAs($upload->user, 'web')
        ->postJson("/api/uploads/{$upload->id}/detect")
        ->assertStatus(502);

    expect($upload->fresh()->status)->toBe('detection_failed');
});

it('answers 429 after 10 detect requests in a minute', function () {
    $upload = uploadWithPhoto();
    $this->mock(QwenVision::class)->shouldReceive('detect')->andReturn([]);
    $this->actingAs($upload->user, 'web');

    foreach (range(1, 10) as $ignored) {
        $this->postJson("/api/uploads/{$upload->id}/detect")->assertOk();
    }

    $this->postJson("/api/uploads/{$upload->id}/detect")
        ->assertStatus(429)
        ->assertJsonStructure(['message']);
});
