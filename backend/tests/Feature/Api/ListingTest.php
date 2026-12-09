<?php

use App\Models\Category;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\PurchaseRequest;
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

it('hides a blocked seller\'s listing from the public', function () {
    $listing = Listing::factory()->create();
    // blocked_at is not fillable, so set it the way the admin page does.
    $listing->seller->forceFill(['blocked_at' => now()])->save();

    $this->getJson("/api/listings/{$listing->id}")->assertNotFound();
});

// A sold listing stays visible to the member who bought it (or asked to), so the
// "View listing" link in their thread or request keeps working.
it('shows a sold listing to a buyer who has a conversation on it', function () {
    $listing = Listing::factory()->create(['status' => 'sold']);
    $buyer = User::factory()->create();
    Conversation::factory()->create(['listing_id' => $listing->id, 'buyer_id' => $buyer->id]);

    $this->actingAs($buyer, 'web')
        ->getJson("/api/listings/{$listing->id}")
        ->assertOk()
        ->assertJsonPath('data.is_owner', false);
});

it('shows a sold listing to a buyer who has a purchase request on it', function () {
    $listing = Listing::factory()->create(['status' => 'sold']);
    $buyer = User::factory()->create();
    PurchaseRequest::factory()->create(['listing_id' => $listing->id, 'buyer_id' => $buyer->id]);

    $this->actingAs($buyer, 'web')
        ->getJson("/api/listings/{$listing->id}")
        ->assertOk();
});

it('hides a sold listing from a member who is only a buyer on another listing', function () {
    $listing = Listing::factory()->create(['status' => 'sold']);
    $other = User::factory()->create();
    Conversation::factory()->create(['buyer_id' => $other->id]);
    PurchaseRequest::factory()->create(['buyer_id' => $other->id]);

    $this->actingAs($other, 'web')
        ->getJson("/api/listings/{$listing->id}")->assertNotFound();
});

it('still hides a sold listing from a guest even when it has buyers', function () {
    $listing = Listing::factory()->create(['status' => 'sold']);
    Conversation::factory()->create(['listing_id' => $listing->id]);

    $this->getJson("/api/listings/{$listing->id}")->assertNotFound();
});

it('keeps a hidden, deleted or blocked-seller listing from its buyer', function (string $case) {
    $listing = Listing::factory()->create(['status' => 'sold']);
    $buyer = User::factory()->create();
    Conversation::factory()->create(['listing_id' => $listing->id, 'buyer_id' => $buyer->id]);
    PurchaseRequest::factory()->create(['listing_id' => $listing->id, 'buyer_id' => $buyer->id]);

    match ($case) {
        'hidden' => $listing->forceFill(['is_hidden' => true])->save(),
        'deleted' => $listing->delete(),
        'blocked' => $listing->seller->forceFill(['blocked_at' => now()])->save(),
    };

    $this->actingAs($buyer, 'web')
        ->getJson("/api/listings/{$listing->id}")->assertNotFound();
})->with(['hidden', 'deleted', 'blocked']);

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

// Update

it('lets the owner update some fields', function () {
    $listing = Listing::factory()->create(['title' => 'Old title', 'price_centavos' => 1000]);

    $this->actingAs($listing->seller, 'web')
        ->patchJson("/api/listings/{$listing->id}", ['title' => 'New title', 'status' => 'sold'])
        ->assertOk()
        ->assertJsonPath('data.title', 'New title')
        ->assertJsonPath('data.status', 'sold')
        ->assertJsonPath('data.price_centavos', 1000);
});

it('ignores a forged user_id and is_hidden on update', function () {
    $listing = Listing::factory()->create(['is_hidden' => true]);
    $other = User::factory()->create();

    $this->actingAs($listing->seller, 'web')
        ->patchJson("/api/listings/{$listing->id}", ['user_id' => $other->id, 'is_hidden' => false])
        ->assertOk();

    $listing->refresh();
    expect($listing->user_id)->not->toBe($other->id)
        ->and($listing->is_hidden)->toBeTrue();
});

it('replaces the photo when the owner sends a new one', function () {
    $listing = Listing::factory()->create();
    $old = $listing->images()->create(['path' => 'listings/old.jpg', 'position' => 0]);
    Storage::disk('supabase')->put('listings/old.jpg', 'old');

    // PHP reads files only from POST, so the browser sends _method=PATCH.
    $this->actingAs($listing->seller, 'web')
        ->post("/api/listings/{$listing->id}", [
            '_method' => 'PATCH',
            'photo' => UploadedFile::fake()->image('new.png'),
        ], ['Accept' => 'application/json'])
        ->assertOk();

    $images = $listing->images()->get();
    expect($images)->toHaveCount(1)
        ->and($images[0]->id)->not->toBe($old->id);
    Storage::disk('supabase')->assertMissing('listings/old.jpg');
    Storage::disk('supabase')->assertExists($images[0]->path);
});

it('answers 403 when another member updates a listing', function () {
    $listing = Listing::factory()->create(['title' => 'Mine']);

    $this->actingAs(User::factory()->create(), 'web')
        ->patchJson("/api/listings/{$listing->id}", ['title' => 'Stolen'])
        ->assertForbidden();

    expect($listing->fresh()->title)->toBe('Mine');
});

it('rejects bad update input with 422 and changes nothing', function (array $input, string $field) {
    $listing = Listing::factory()->create(['title' => 'Same', 'price_centavos' => 1000]);

    $this->actingAs($listing->seller, 'web')
        ->patchJson("/api/listings/{$listing->id}", $input)
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);

    expect($listing->fresh()->only('title', 'price_centavos'))->toBe(['title' => 'Same', 'price_centavos' => 1000]);
})->with([
    'empty title' => [['title' => '', 'price_centavos' => 5], 'title'],
    'negative price' => [['title' => 'Changed', 'price_centavos' => -1], 'price_centavos'],
    'unknown status' => [['title' => 'Changed', 'status' => 'gone'], 'status'],
    'unknown condition' => [['title' => 'Changed', 'condition' => 'broken'], 'condition'],
]);

// Delete

it('deletes a listing without history and its photo files', function () {
    $listing = Listing::factory()->create();
    $listing->images()->create(['path' => 'listings/a.jpg', 'position' => 0]);
    Storage::disk('supabase')->put('listings/a.jpg', 'photo');

    $this->actingAs($listing->seller, 'web')
        ->deleteJson("/api/listings/{$listing->id}")
        ->assertNoContent();

    expect(Listing::withTrashed()->find($listing->id))->toBeNull();
    Storage::disk('supabase')->assertMissing('listings/a.jpg');
});

it('soft deletes a listing with history and keeps its photo', function (string $history) {
    $listing = Listing::factory()->create();
    $listing->images()->create(['path' => 'listings/a.jpg', 'position' => 0]);
    Storage::disk('supabase')->put('listings/a.jpg', 'photo');
    $history::factory()->for($listing)->create();

    $this->actingAs($listing->seller, 'web')
        ->deleteJson("/api/listings/{$listing->id}")
        ->assertNoContent();

    expect(Listing::find($listing->id))->toBeNull()
        ->and(Listing::withTrashed()->find($listing->id)->trashed())->toBeTrue();
    Storage::disk('supabase')->assertExists('listings/a.jpg');
})->with([
    'a conversation' => [Conversation::class],
    'a purchase request' => [PurchaseRequest::class],
]);

it('answers 403 when another member deletes a listing', function () {
    $listing = Listing::factory()->create();

    $this->actingAs(User::factory()->create(), 'web')
        ->deleteJson("/api/listings/{$listing->id}")
        ->assertForbidden();

    expect(Listing::find($listing->id))->not->toBeNull();
});

it('answers 401 to a guest on update and delete', function () {
    $listing = Listing::factory()->create();

    $this->patchJson("/api/listings/{$listing->id}", ['title' => 'x'])->assertUnauthorized();
    $this->deleteJson("/api/listings/{$listing->id}")->assertUnauthorized();
});

it('tells only the owner whether a listing is hidden', function () {
    $listing = Listing::factory()->create(['is_hidden' => true]);

    $this->actingAs($listing->seller, 'web')
        ->getJson("/api/listings/{$listing->id}")
        ->assertOk()
        ->assertJsonPath('data.is_hidden', true);
});

it('leaves is_hidden out for a guest', function () {
    $listing = Listing::factory()->create();

    $this->getJson("/api/listings/{$listing->id}")
        ->assertOk()
        ->assertJsonMissingPath('data.is_hidden');
});

it('shows is_hidden false to the owner of a visible listing', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($listing->seller, 'web')
        ->getJson("/api/listings/{$listing->id}")
        ->assertJsonPath('data.is_hidden', false);
});

it('gives a friendly message when the price is too high', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($listing->seller, 'web')
        ->patchJson("/api/listings/{$listing->id}", ['price_centavos' => 2147483648])
        ->assertUnprocessable()
        ->assertJsonPath('errors.price_centavos.0', 'Price is too high.');

    $this->actingAs($listing->seller, 'web')
        ->postJson('/api/listings', ['price_centavos' => 2147483648])
        ->assertUnprocessable()
        ->assertJsonPath('errors.price_centavos.0', 'Price is too high.');
});
