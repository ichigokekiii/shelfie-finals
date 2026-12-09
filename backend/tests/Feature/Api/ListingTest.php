<?php

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    // The React app's address, so Sanctum treats the request as a signed-in browser.
    $this->withHeader('Origin', 'http://localhost:5173');
    Storage::fake('supabase');
});

// A valid create request. Tests change one field at a time.
function listingInput(array $changes = []): array
{
    return array_merge([
        'title' => 'Olympus Trip camera',
        'description' => 'Works, light wear.',
        'condition' => 'good',
        'price_centavos' => 185000,
        'category_id' => Category::factory()->create()->id,
        'photo' => UploadedFile::fake()->image('camera.jpg'),
    ], $changes);
}

// Show

it('shows an available listing to a guest', function () {
    $listing = Listing::factory()->create();

    $this->getJson("/api/listings/{$listing->id}")
        ->assertOk()
        ->assertJsonPath('data.id', $listing->id)
        ->assertJsonPath('data.is_owner', false);
});

// One request per test: the auth guard remembers the first signed-in user of a test.
dataset('not public', [
    'hidden' => [['is_hidden' => true]],
    'sold' => [['status' => 'sold']],
]);

it('hides a hidden or sold listing from a guest', function (array $state) {
    $listing = Listing::factory()->create($state);

    $this->getJson("/api/listings/{$listing->id}")->assertNotFound();
})->with('not public');

it('hides a hidden or sold listing from another member', function (array $state) {
    $listing = Listing::factory()->create($state);

    $this->actingAs(User::factory()->create(), 'web')
        ->getJson("/api/listings/{$listing->id}")->assertNotFound();
})->with('not public');

it('shows a hidden or sold listing to its owner', function (array $state) {
    $listing = Listing::factory()->create($state);

    $this->actingAs($listing->seller, 'web')
        ->getJson("/api/listings/{$listing->id}")
        ->assertOk()
        ->assertJsonPath('data.is_owner', true);
})->with('not public');

it('answers 404 for a deleted listing', function () {
    $listing = Listing::factory()->create();
    $listing->delete();

    $this->getJson("/api/listings/{$listing->id}")->assertNotFound();
});

// Create

it('creates a listing with its photo for the signed-in seller', function () {
    $seller = User::factory()->create();
    $forger = User::factory()->create();

    $response = $this->actingAs($seller, 'web')
        ->post('/api/listings', listingInput(['user_id' => $forger->id]), ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('data.title', 'Olympus Trip camera')
        ->assertJsonPath('data.price_centavos', 185000)
        ->assertJsonPath('data.status', 'available')
        ->assertJsonPath('data.seller.id', $seller->id)
        ->assertJsonPath('data.is_owner', true);

    $listing = Listing::sole();
    expect($listing->user_id)->toBe($seller->id)
        ->and($listing->images)->toHaveCount(1);
    Storage::disk('supabase')->assertExists($listing->images[0]->path);
    expect($response->json('data.images.0.url'))->toBe(Storage::disk('supabase')->url($listing->images[0]->path));
});

it('answers 401 to a guest who tries to create a listing', function () {
    $this->post('/api/listings', listingInput(), ['Accept' => 'application/json'])->assertUnauthorized();

    expect(Listing::count())->toBe(0);
});

it('rejects bad input with 422 and saves nothing', function (array $changes, string $field) {
    $this->actingAs(User::factory()->create(), 'web')
        ->post('/api/listings', listingInput($changes), ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);

    expect(Listing::count())->toBe(0);
    expect(Storage::disk('supabase')->allFiles())->toBe([]);
})->with([
    'no title' => [['title' => ''], 'title'],
    'negative price' => [['price_centavos' => -1], 'price_centavos'],
    'price with decimals' => [['price_centavos' => 12.5], 'price_centavos'],
    'unknown condition' => [['condition' => 'broken'], 'condition'],
    'missing category' => [['category_id' => 999999], 'category_id'],
    'no photo' => [['photo' => null], 'photo'],
    'not an image' => [['photo' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf')], 'photo'],
    'GIF image' => [['photo' => UploadedFile::fake()->image('cat.gif')], 'photo'],
    'photo over 10 MB' => [['photo' => UploadedFile::fake()->image('big.jpg')->size(10241)], 'photo'],
]);
