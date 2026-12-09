<?php

use App\Http\Resources\CategoryResource;
use App\Http\Resources\ListingResource;
use App\Http\Resources\PublicUserResource;
use App\Http\Resources\UserResource;
use App\Models\Listing;
use App\Models\ListingImage;
use App\Models\Save;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    // The real listing route is still a 501 stub, so these tests add their own route.
    Route::middleware('api')->get(
        '/api/test/listings/{listing}',
        fn (Listing $listing) => new ListingResource($listing),
    );
});

function listingJson(Listing $listing): array
{
    return test()->getJson("/api/test/listings/{$listing->id}")->assertOk()->json('data');
}

it('returns exactly the listing keys in the API contract', function () {
    $seller = User::factory()->create(['location' => 'Manila']);
    $listing = Listing::factory()->for($seller, 'seller')->create(['created_at' => '2026-12-09 09:00:00']);
    ListingImage::factory()->for($listing)->create(['path' => 'listings/second.jpg', 'position' => 1]);
    ListingImage::factory()->for($listing)->create(['path' => 'listings/first.jpg', 'position' => 0]);

    expect(listingJson($listing))->toBe([
        'id' => $listing->id,
        'title' => $listing->title,
        'description' => $listing->description,
        'condition' => $listing->condition,
        'price_centavos' => $listing->price_centavos,
        'status' => 'available',
        'category' => [
            'id' => $listing->category->id,
            'name' => $listing->category->name,
            'slug' => $listing->category->slug,
        ],
        'images' => [
            ['url' => Storage::disk('supabase')->url('listings/first.jpg'), 'position' => 0],
            ['url' => Storage::disk('supabase')->url('listings/second.jpg'), 'position' => 1],
        ],
        'seller' => ['id' => $seller->id, 'name' => $seller->name, 'location' => 'Manila', 'avatar_url' => null],
        'is_owner' => false,
        'is_saved' => false,
        'created_at' => '2026-12-09T09:00:00Z',
    ]);
});

it('returns an empty image list for a listing with no photos', function () {
    expect(listingJson(Listing::factory()->create())['images'])->toBe([]);
});

it('marks the listing as owned only for its seller', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($listing->seller, 'web');

    expect(listingJson($listing))->toMatchArray(['is_owner' => true, 'is_saved' => false]);
});

it('marks the listing as saved for the member who saved it', function () {
    $listing = Listing::factory()->create();
    $save = Save::factory()->for($listing)->create();

    $this->actingAs($save->user, 'web');

    expect(listingJson($listing))->toMatchArray(['is_owner' => false, 'is_saved' => true]);
});

it('does not mark the listing as saved for a different member', function () {
    $listing = Listing::factory()->create();
    Save::factory()->for($listing)->create();

    $this->actingAs(User::factory()->create(), 'web');

    expect(listingJson($listing)['is_saved'])->toBeFalse();
});

it('keeps email, role and file paths out of public shapes', function () {
    $user = User::factory()->create();
    $user->avatar_path = 'avatars/ana.jpg';
    $user->save();

    expect((new PublicUserResource($user->fresh()))->resolve())->toBe([
        'id' => $user->id,
        'name' => $user->name,
        'location' => null,
        'avatar_url' => Storage::disk('supabase')->url('avatars/ana.jpg'),
    ]);

    $listing = Listing::factory()->for($user, 'seller')->create();
    ListingImage::factory()->for($listing)->create();
    $json = json_encode(listingJson($listing));

    expect($json)->not->toContain('"email"')
        ->not->toContain('"role"')
        ->not->toContain('"path"')
        ->not->toContain('avatar_path')
        ->not->toContain($user->email);
});

it('adds the avatar URL to the signed-in user shape', function () {
    $user = User::factory()->create();
    $user->avatar_path = 'avatars/ana.jpg';

    expect((new UserResource($user))->resolve(request())['avatar_url'])
        ->toBe(Storage::disk('supabase')->url('avatars/ana.jpg'));
});

it('returns exactly the category keys', function () {
    $category = Listing::factory()->create()->category;

    expect(array_keys((new CategoryResource($category))->resolve()))->toBe(['id', 'name', 'slug']);
});
