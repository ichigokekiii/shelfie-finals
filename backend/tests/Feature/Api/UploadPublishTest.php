<?php

use App\Models\Category;
use App\Models\DetectionCandidate;
use App\Models\Listing;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
    Storage::fake('uploads');
    Storage::fake('supabase');
});

// A 200 x 100 photo: the left half is red, the right half is blue.
function uploadWithRealPhoto(array $state = []): Upload
{
    $image = imagecreatetruecolor(200, 100);
    imagefilledrectangle($image, 0, 0, 99, 99, imagecolorallocate($image, 255, 0, 0));
    imagefilledrectangle($image, 100, 0, 199, 99, imagecolorallocate($image, 0, 0, 255));
    ob_start();
    imagepng($image);
    Storage::disk('uploads')->put('rooms/room.png', ob_get_clean());

    return Upload::factory()->create(['path' => 'rooms/room.png', 'status' => 'detected', ...$state]);
}

function publishItem(array $changes = []): array
{
    return array_merge([
        'box' => ['x' => 0.5, 'y' => 0, 'width' => 0.5, 'height' => 1],
        'title' => 'Blue box',
        'description' => 'Barely used.',
        'condition' => 'like_new',
        'price_centavos' => 45000,
        'category_id' => Category::factory()->create()->id,
    ], $changes);
}

function publish($test, Upload $upload, array $items, ?string $key = 'key-1')
{
    $headers = $key === null ? [] : ['Idempotency-Key' => $key];

    return $test->postJson("/api/uploads/{$upload->id}/publish", ['items' => $items], $headers);
}

it('crops each box and creates one listing per item', function () {
    $upload = uploadWithRealPhoto();
    $candidate = DetectionCandidate::factory()->for($upload)->create(['label' => 'kettle']);

    $response = publish($this->actingAs($upload->user, 'web'), $upload, [
        publishItem(['candidate_id' => $candidate->id, 'title' => 'Red side', 'box' => ['x' => 0, 'y' => 0, 'width' => 0.5, 'height' => 1]]),
        publishItem(['title' => 'Blue side']),
    ])->assertCreated()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.title', 'Red side')
        ->assertJsonPath('data.1.title', 'Blue side')
        ->assertJsonPath('data.0.seller.id', $upload->user_id)
        ->assertJsonPath('data.0.is_owner', true);

    expect(Listing::count())->toBe(2)
        ->and($upload->fresh()->status)->toBe('published')
        ->and($upload->fresh()->publish_key)->toBe('key-1');

    // Each listing has its own 100 x 100 crop of the right colour.
    foreach (['Red side' => [255, 0, 0], 'Blue side' => [0, 0, 255]] as $title => [$r, $g, $b]) {
        $listing = Listing::where('title', $title)->sole();
        $bytes = Storage::disk('supabase')->get($listing->images()->sole()->path);
        $crop = imagecreatefromstring($bytes);
        $centre = imagecolorsforindex($crop, imagecolorat($crop, 50, 50));

        expect([imagesx($crop), imagesy($crop)])->toBe([100, 100])
            ->and(abs($centre['red'] - $r) + abs($centre['green'] - $g) + abs($centre['blue'] - $b))->toBeLessThan(30);
    }

    // The original photo never appears in a public path or the response.
    expect($response->getContent())->not->toContain('rooms/room.png');
});

it('saves a hand-drawn box as a manual candidate, even after detection failed', function () {
    $upload = uploadWithRealPhoto(['status' => 'detection_failed']);

    publish($this->actingAs($upload->user, 'web'), $upload, [publishItem()])->assertCreated();

    expect($upload->candidates()->sole()->only('source', 'label', 'x', 'width'))
        ->toBe(['source' => 'manual', 'label' => 'Blue box', 'x' => 0.5, 'width' => 0.5]);
});

it('returns the same listings with 200 for a repeated key and creates nothing', function () {
    $upload = uploadWithRealPhoto();
    $this->actingAs($upload->user, 'web');

    $first = publish($this, $upload, [publishItem(), publishItem(['title' => 'Second'])])->assertCreated();
    $again = publish($this, $upload, [publishItem(), publishItem(['title' => 'Second'])])->assertOk();

    expect($again->json('data.*.id'))->toBe($first->json('data.*.id'))
        ->and(Listing::count())->toBe(2)
        ->and(Storage::disk('supabase')->allFiles())->toHaveCount(2)
        ->and($upload->candidates()->count())->toBe(2);
});

it('answers 409 when the upload was already published with another key', function () {
    $upload = uploadWithRealPhoto();
    $this->actingAs($upload->user, 'web');

    publish($this, $upload, [publishItem()], 'key-1')->assertCreated();
    publish($this, $upload, [publishItem()], 'key-2')->assertConflict();

    expect(Listing::count())->toBe(1);
});

it('answers 409 when the key was used for another upload', function () {
    $seller = User::factory()->create();
    $first = uploadWithRealPhoto(['user_id' => $seller->id]);
    $second = uploadWithRealPhoto(['user_id' => $seller->id]);
    $this->actingAs($seller, 'web');

    publish($this, $first, [publishItem()], 'same-key')->assertCreated();
    publish($this, $second, [publishItem()], 'same-key')->assertConflict();

    expect(Listing::count())->toBe(1);
});

it('answers 403 to another member and creates nothing', function () {
    $upload = uploadWithRealPhoto();

    publish($this->actingAs(User::factory()->create(), 'web'), $upload, [publishItem()])->assertForbidden();

    expect(Listing::count())->toBe(0);
});

it('answers 401 to a guest', function () {
    $upload = uploadWithRealPhoto();

    publish($this, $upload, [publishItem()])->assertUnauthorized();
});

it('rejects bad items with 422 using dotted names and saves nothing', function (array $changes, string $field) {
    $upload = uploadWithRealPhoto();

    publish($this->actingAs($upload->user, 'web'), $upload, [publishItem(), publishItem($changes)])
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);

    expect(Listing::count())->toBe(0)
        ->and(Storage::disk('supabase')->allFiles())->toBe([])
        ->and($upload->fresh()->status)->toBe('detected');
})->with([
    'negative price' => [['price_centavos' => -1], 'items.1.price_centavos'],
    'no title' => [['title' => ''], 'items.1.title'],
    'unknown condition' => [['condition' => 'broken'], 'items.1.condition'],
    'missing category' => [['category_id' => 999999], 'items.1.category_id'],
    'box outside the photo' => [['box' => ['x' => 0.8, 'y' => 0, 'width' => 0.5, 'height' => 1]], 'items.1.box'],
    'box with no width' => [['box' => ['x' => 0.1, 'y' => 0, 'width' => 0, 'height' => 1]], 'items.1.box.width'],
    'negative box corner' => [['box' => ['x' => -0.1, 'y' => 0, 'width' => 0.5, 'height' => 1]], 'items.1.box.x'],
    'no box' => [['box' => null], 'items.1.box'],
]);

it('rejects a candidate from another upload', function () {
    $upload = uploadWithRealPhoto();
    $otherCandidate = DetectionCandidate::factory()->create();

    publish($this->actingAs($upload->user, 'web'), $upload, [publishItem(['candidate_id' => $otherCandidate->id])])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('items.0.candidate_id');
});

it('rejects an empty item list and a missing key', function () {
    $upload = uploadWithRealPhoto();
    $this->actingAs($upload->user, 'web');

    publish($this, $upload, [])->assertUnprocessable()->assertJsonValidationErrors('items');
    publish($this, $upload, [publishItem()], null)->assertUnprocessable()->assertJsonValidationErrors('idempotency_key');

    expect(Listing::count())->toBe(0);
});
