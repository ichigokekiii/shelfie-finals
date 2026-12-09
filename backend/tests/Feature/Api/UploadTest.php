<?php

use App\Models\DetectionCandidate;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
    Storage::fake('uploads');
    Storage::fake('supabase');
});

function postPhoto($test, $photo, array $extra = [])
{
    return $test->post('/api/uploads', ['photo' => $photo, ...$extra], ['Accept' => 'application/json']);
}

// Upload a photo

it('keeps the photo private and returns a new upload with no candidates', function () {
    $seller = User::factory()->create();
    $forger = User::factory()->create();

    $response = postPhoto($this->actingAs($seller, 'web'), UploadedFile::fake()->image('room.jpg'), ['user_id' => $forger->id])
        ->assertCreated();

    $upload = Upload::sole();
    expect($response->json('data'))->toBe([
        'id' => $upload->id,
        'status' => 'uploaded',
        'image_url' => "/api/uploads/{$upload->id}/image",
        'candidates' => [],
    ]);
    expect($upload->user_id)->toBe($seller->id);

    // The original sits on the private disk only, and its path is never sent out.
    Storage::disk('uploads')->assertExists($upload->path);
    expect(Storage::disk('supabase')->allFiles())->toBe([])
        ->and($response->getContent())->not->toContain($upload->path);
});

it('accepts a PNG photo', function () {
    postPhoto($this->actingAs(User::factory()->create(), 'web'), UploadedFile::fake()->image('room.png'))
        ->assertCreated();
});

it('rejects a bad photo with 422 and saves nothing', function ($photo) {
    postPhoto($this->actingAs(User::factory()->create(), 'web'), $photo)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('photo');

    expect(Upload::count())->toBe(0)
        ->and(Storage::disk('uploads')->allFiles())->toBe([]);
})->with([
    'no photo' => [null],
    'a PDF' => [fn () => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf')],
    'a GIF' => [fn () => UploadedFile::fake()->image('cat.gif')],
    'over 10 MB' => [fn () => UploadedFile::fake()->image('big.jpg')->size(10241)],
]);

it('answers 401 to a guest who uploads', function () {
    postPhoto($this, UploadedFile::fake()->image('room.jpg'))->assertUnauthorized();
});

// Show an upload

it('shows the owner their upload with its candidates', function () {
    $upload = Upload::factory()->create(['status' => 'detected']);
    $candidate = DetectionCandidate::factory()->for($upload)->create([
        'label' => 'kettle', 'x' => 0.12, 'y' => 0.3, 'width' => 0.2, 'height' => 0.25, 'source' => 'qwen',
    ]);

    $this->actingAs($upload->user, 'web')
        ->getJson("/api/uploads/{$upload->id}")
        ->assertOk()
        ->assertExactJson(['data' => [
            'id' => $upload->id,
            'status' => 'detected',
            'image_url' => "/api/uploads/{$upload->id}/image",
            'candidates' => [[
                'id' => $candidate->id,
                'label' => 'kettle',
                'source' => 'qwen',
                'box' => ['x' => 0.12, 'y' => 0.3, 'width' => 0.2, 'height' => 0.25],
            ]],
        ]]);
});

it('answers 403 when another member opens an upload or its photo', function (string $suffix) {
    $upload = Upload::factory()->create();

    $this->actingAs(User::factory()->create(), 'web')
        ->getJson("/api/uploads/{$upload->id}{$suffix}")
        ->assertForbidden();
})->with(['upload' => [''], 'photo' => ['/image']]);

it('answers 401 to a guest who opens an upload or its photo', function (string $suffix) {
    $upload = Upload::factory()->create();

    $this->getJson("/api/uploads/{$upload->id}{$suffix}")->assertUnauthorized();
})->with(['upload' => [''], 'photo' => ['/image']]);

// The private photo

it('sends the owner the photo bytes', function () {
    $upload = Upload::factory()->create(['path' => 'rooms/room.jpg']);
    Storage::disk('uploads')->put('rooms/room.jpg', 'the photo bytes');

    $response = $this->actingAs($upload->user, 'web')
        ->get("/api/uploads/{$upload->id}/image")
        ->assertOk();

    expect($response->streamedContent())->toBe('the photo bytes');
});

it('answers 404 when the photo file is missing', function () {
    $upload = Upload::factory()->create();

    $this->actingAs($upload->user, 'web')
        ->getJson("/api/uploads/{$upload->id}/image")
        ->assertNotFound();
});

it('answers 429 after 20 uploads in a minute', function () {
    Storage::fake('uploads');
    $this->withHeader('Origin', 'http://localhost:5173');
    $this->actingAs(User::factory()->create(), 'web');

    foreach (range(1, 20) as $ignored) {
        $this->postJson('/api/uploads', ['photo' => UploadedFile::fake()->image('room.jpg')])->assertCreated();
    }

    $this->postJson('/api/uploads', ['photo' => UploadedFile::fake()->image('room.jpg')])
        ->assertStatus(429)
        ->assertJsonStructure(['message']);
});

it('rejects a photo with huge pixel dimensions', function () {
    $response = postPhoto($this->actingAs(User::factory()->create(), 'web'), UploadedFile::fake()->image('big.jpg', 8001, 100))
        ->assertUnprocessable();

    expect($response->json('errors.photo.0'))->toBe('The photo is too large in pixels. Use one up to 8000 by 8000.');
    expect(Upload::count())->toBe(0);
});

it('rejects a text file renamed to jpg', function () {
    // A real file on disk, because a fake file reports its type from the name, not the content.
    $path = tempnam(sys_get_temp_dir(), 'notes');
    file_put_contents($path, 'just some text');
    $notAnImage = new UploadedFile($path, 'notes.jpg', 'image/jpeg', null, true);

    postPhoto($this->actingAs(User::factory()->create(), 'web'), $notAnImage)->assertUnprocessable()->assertJsonValidationErrors('photo');
});
