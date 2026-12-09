<?php

use App\Models\Category;
use App\Models\DetectionCandidate;
use App\Models\Listing;
use App\Models\Upload;
use App\Models\User;
use App\Services\PhotoOrientation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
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

it('words item errors with friendly names and the item number', function () {
    $upload = uploadWithRealPhoto();

    $response = publish($this->actingAs($upload->user, 'web'), $upload, [
        publishItem(),
        publishItem(['description' => '', 'price_centavos' => '', 'condition' => 'broken']),
    ])->assertUnprocessable();

    expect($response->json('errors'))
        ->toHaveKey('items.1.description')
        ->and($response->json('errors')['items.1.description'][0])->toBe('The item 2 description is required.')
        ->and($response->json('errors')['items.1.price_centavos'][0])->toBe('The item 2 price is required.')
        ->and($response->json('errors')['items.1.condition'][0])->toBe('The selected item 2 condition is invalid.');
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

// A JPEG of the given colours with an EXIF Orientation tag, as phones save a rotated shot.
function jpegWithOrientation(int $orientation): string
{
    $image = imagecreatetruecolor(200, 100);
    imagefilledrectangle($image, 0, 0, 99, 99, imagecolorallocate($image, 255, 0, 0));
    imagefilledrectangle($image, 100, 0, 199, 99, imagecolorallocate($image, 0, 0, 255));
    ob_start();
    imagejpeg($image, null, 100);
    $jpeg = ob_get_clean();

    // APP1 segment: "Exif", then a tiny big-endian TIFF with one Orientation entry.
    $tiff = "MM\x00\x2A\x00\x00\x00\x08"."\x00\x01"."\x01\x12\x00\x03\x00\x00\x00\x01".pack('n', $orientation)."\x00\x00"."\x00\x00\x00\x00";
    $segment = "Exif\x00\x00".$tiff;

    return substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($segment) + 2).$segment.substr($jpeg, 2);
}

function centreColour(string $bytes): array
{
    $crop = imagecreatefromstring($bytes);

    return [imagesx($crop), imagesy($crop), imagecolorsforindex($crop, imagecolorat($crop, intdiv(imagesx($crop), 2), intdiv(imagesy($crop), 2)))];
}

it('crops the upright photo when the JPEG has an EXIF orientation', function () {
    if (! function_exists('exif_read_data')) {
        $this->markTestSkipped('The exif extension is not installed.');
    }

    $upload = uploadWithRealPhoto();
    // Orientation 6: stored sideways, shown rotated 90 degrees clockwise, so red ends up on top.
    Storage::disk('uploads')->put($upload->path, jpegWithOrientation(6));

    publish($this->actingAs($upload->user, 'web'), $upload, [
        publishItem(['title' => 'Top', 'box' => ['x' => 0, 'y' => 0, 'width' => 1, 'height' => 0.5]]),
        publishItem(['title' => 'Bottom', 'box' => ['x' => 0, 'y' => 0.5, 'width' => 1, 'height' => 0.5]]),
    ])->assertCreated();

    foreach (['Top' => 255, 'Bottom' => 0] as $title => $red) {
        $listing = Listing::where('title', $title)->sole();
        [$width, $height, $colour] = centreColour(Storage::disk('supabase')->get($listing->images()->sole()->path));

        // The upright photo is 100 wide and 200 tall, so each half is 100 x 100.
        expect([$width, $height])->toBe([100, 100])
            ->and(abs($colour['red'] - $red))->toBeLessThan(40);
    }
});

it('turns each EXIF orientation upright', function (int $orientation, int $width, int $height, array $topLeft) {
    $photo = imagecreatetruecolor(4, 2);
    // Top-left pixel red, the rest black.
    imagefilledrectangle($photo, 0, 0, 3, 1, imagecolorallocate($photo, 0, 0, 0));
    imagesetpixel($photo, 0, 0, imagecolorallocate($photo, 255, 0, 0));

    $upright = PhotoOrientation::apply($photo, $orientation);

    // Where the red marker lands tells us the transform is right.
    $red = null;
    foreach (range(0, imagesy($upright) - 1) as $y) {
        foreach (range(0, imagesx($upright) - 1) as $x) {
            if ((imagecolorat($upright, $x, $y) >> 16 & 255) > 200) {
                $red = [$x, $y];
            }
        }
    }

    expect([imagesx($upright), imagesy($upright)])->toBe([$width, $height])
        ->and($red)->toBe($topLeft);
})->with([
    'normal' => [1, 4, 2, [0, 0]],
    'mirrored' => [2, 4, 2, [3, 0]],
    'upside down' => [3, 4, 2, [3, 1]],
    'flipped vertically' => [4, 4, 2, [0, 1]],
    'transposed' => [5, 2, 4, [0, 0]],
    'clockwise' => [6, 2, 4, [1, 0]],
    'transversed' => [7, 2, 4, [1, 3]],
    'counter-clockwise' => [8, 2, 4, [0, 3]],
]);

it('flattens a transparent PNG onto white when it makes the JPEG crop', function () {
    $image = imagecreatetruecolor(200, 100);
    imagealphablending($image, false);
    imagesavealpha($image, true);
    imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));
    ob_start();
    imagepng($image);
    $upload = uploadWithRealPhoto();
    Storage::disk('uploads')->put($upload->path, ob_get_clean());

    publish($this->actingAs($upload->user, 'web'), $upload, [publishItem()])->assertCreated();

    [, , $colour] = centreColour(Storage::disk('supabase')->get(Listing::sole()->images()->sole()->path));

    expect($colour['red'])->toBeGreaterThan(240)->and($colour['green'])->toBeGreaterThan(240)->and($colour['blue'])->toBeGreaterThan(240);
});

it('replays with 200 when another request published with the same key during this one', function () {
    $upload = uploadWithRealPhoto();
    $this->actingAs($upload->user, 'web');
    $first = publish($this, $upload, [publishItem()], 'key-1')->assertCreated();

    // Make this request look like it started before the first one finished.
    DB::table('uploads')->where('id', $upload->id)->update(['status' => 'detected', 'publish_key' => null]);
    $raced = false;
    DB::beforeExecuting(function (string $sql) use ($upload, &$raced) {
        if (! $raced && str_contains($sql, 'from "uploads" where "publish_key"')) {
            $raced = true;
            DB::table('uploads')->where('id', $upload->id)->update(['status' => 'published', 'publish_key' => 'key-1']);
        }
    });

    publish($this, $upload, [publishItem()], 'key-1')
        ->assertOk()
        ->assertJsonPath('data.0.id', $first->json('data.0.id'));

    expect(Listing::count())->toBe(1)->and(Storage::disk('supabase')->allFiles())->toHaveCount(1);
});

it('rejects the same candidate twice', function () {
    $upload = uploadWithRealPhoto();
    $candidate = DetectionCandidate::factory()->for($upload)->create();

    publish($this->actingAs($upload->user, 'web'), $upload, [
        publishItem(['candidate_id' => $candidate->id]),
        publishItem(['candidate_id' => $candidate->id]),
    ])->assertUnprocessable()->assertJsonValidationErrors('items.1.candidate_id');

    expect(Listing::count())->toBe(0);
});

it('rejects a box that rounds to no pixels with 422 and saves nothing', function () {
    $upload = uploadWithRealPhoto();

    // 0.001 of 200 pixels is 0.2, which rounds to 0.
    publish($this->actingAs($upload->user, 'web'), $upload, [
        publishItem(),
        publishItem(['box' => ['x' => 0.1, 'y' => 0, 'width' => 0.001, 'height' => 1]]),
    ])->assertUnprocessable()->assertJsonValidationErrors('items.1.box');

    expect(Listing::count())->toBe(0)
        ->and(Storage::disk('supabase')->allFiles())->toBe('' === '' ? [] : [])
        ->and($upload->fresh()->status)->toBe('detected');
});

it('answers 422 when the stored photo is not an image', function () {
    $upload = uploadWithRealPhoto();
    Storage::disk('uploads')->put($upload->path, 'not an image');

    publish($this->actingAs($upload->user, 'web'), $upload, [publishItem()])->assertUnprocessable();
});
