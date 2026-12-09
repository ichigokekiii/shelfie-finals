<?php

use App\Models\Listing;
use App\Models\Save;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
    Storage::fake('supabase');
});

// The browser sends the profile form as POST with _method=PATCH so PHP can read the file.
function updateProfile(User $user, array $fields)
{
    return test()->actingAs($user, 'web')
        ->post('/api/me/profile', ['_method' => 'PATCH', ...$fields], ['Accept' => 'application/json']);
}

// Profile

it('updates the name and location', function () {
    $user = User::factory()->create(['name' => 'Old', 'location' => null]);

    updateProfile($user, ['name' => 'Ana', 'location' => 'Manila'])
        ->assertOk()
        ->assertJsonPath('data.name', 'Ana')
        ->assertJsonPath('data.location', 'Manila')
        ->assertJsonPath('data.email', $user->email);

    expect($user->fresh())->name->toBe('Ana')->location->toBe('Manila');
});

it('clears the location when it is sent empty', function () {
    $user = User::factory()->create(['location' => 'Manila']);

    updateProfile($user, ['location' => ''])->assertOk()->assertJsonPath('data.location', null);
});

it('keeps fields that are not sent', function () {
    $user = User::factory()->create(['name' => 'Ana', 'location' => 'Manila']);

    updateProfile($user, ['location' => 'Cebu'])->assertOk();

    expect($user->fresh())->name->toBe('Ana')->location->toBe('Cebu');
});

it('saves a new avatar and deletes the old one', function () {
    $user = User::factory()->create();

    updateProfile($user, ['avatar' => UploadedFile::fake()->image('first.jpg')])->assertOk();
    $firstPath = $user->fresh()->avatar_path;
    Storage::disk('supabase')->assertExists($firstPath);

    $response = updateProfile($user, ['avatar' => UploadedFile::fake()->image('second.png')])->assertOk();
    $secondPath = $user->fresh()->avatar_path;

    expect($secondPath)->not->toBe($firstPath);
    Storage::disk('supabase')->assertExists($secondPath);
    Storage::disk('supabase')->assertMissing($firstPath);
    $response->assertJsonPath('data.avatar_url', Storage::disk('supabase')->url($secondPath));
});

it('rejects bad profile input with 422 and changes nothing', function (array $fields, string $field) {
    $user = User::factory()->create(['name' => 'Ana']);

    updateProfile($user, $fields)->assertUnprocessable()->assertJsonValidationErrors($field);

    expect($user->fresh())->name->toBe('Ana')->avatar_path->toBeNull();
})->with([
    'empty name' => [['name' => ''], 'name'],
    'long name' => [['name' => str_repeat('a', 256)], 'name'],
    'long location' => [['location' => str_repeat('a', 256)], 'location'],
    'not an image' => [fn () => ['avatar' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf')], 'avatar'],
    'a gif' => [fn () => ['avatar' => UploadedFile::fake()->image('cat.gif')], 'avatar'],
    'over 10 MB' => [fn () => ['avatar' => UploadedFile::fake()->image('big.jpg')->size(10241)], 'avatar'],
]);

it('ignores role and email sent to the profile form', function () {
    $user = User::factory()->create(['email' => 'ana@example.com']);

    updateProfile($user, ['role' => 'admin', 'email' => 'other@example.com'])->assertOk();

    expect($user->fresh())->role->toBe('member')->email->toBe('ana@example.com');
});

// Saves

it('saves a listing once even when asked twice', function () {
    $user = User::factory()->create();
    $listing = Listing::factory()->create();

    $this->actingAs($user, 'web')->postJson("/api/listings/{$listing->id}/save")->assertNoContent();
    $this->actingAs($user, 'web')->postJson("/api/listings/{$listing->id}/save")->assertNoContent();

    expect(Save::where('user_id', $user->id)->where('listing_id', $listing->id)->count())->toBe(1);
});

it('unsaves a listing', function () {
    $save = Save::factory()->create();

    $this->actingAs($save->user, 'web')->deleteJson("/api/listings/{$save->listing_id}/save")->assertNoContent();

    expect(Save::count())->toBe(0);
});

it('only removes the signed-in member\'s own save', function () {
    $other = Save::factory()->create();

    $this->actingAs(User::factory()->create(), 'web')
        ->deleteJson("/api/listings/{$other->listing_id}/save")
        ->assertNoContent();

    expect(Save::count())->toBe(1);
});

it('answers 404 when saving a listing the public cannot see', function (array $state) {
    $listing = Listing::factory()->create($state);

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/save")
        ->assertNotFound();

    expect(Save::count())->toBe(0);
})->with([
    'sold' => [['status' => 'sold']],
    'hidden' => [['is_hidden' => true]],
]);

it('answers 404 when saving a missing listing', function () {
    $this->actingAs(User::factory()->create(), 'web')->postJson('/api/listings/999999/save')->assertNotFound();
});

it('lists only my own saves that are still visible', function () {
    $user = User::factory()->create();
    $mine = Save::factory()->for($user)->create();
    Save::factory()->for($user)->for(Listing::factory()->state(['status' => 'sold']))->create();
    Save::factory()->for($user)->for(Listing::factory()->state(['is_hidden' => true]))->create();
    Save::factory()->create();

    $response = $this->actingAs($user, 'web')->getJson('/api/me/saves')->assertOk();

    expect(collect($response->json('data'))->pluck('id')->all())->toBe([$mine->listing_id]);
    $response->assertJsonPath('data.0.is_saved', true)->assertJsonPath('meta.total', 1);
});

it('returns the second page of my saves', function () {
    $user = User::factory()->create();
    Save::factory()->count(25)->for($user)->create();

    $response = $this->actingAs($user, 'web')->getJson('/api/me/saves?page=2')->assertOk();

    $response->assertJsonCount(1, 'data')->assertJsonPath('meta.current_page', 2)->assertJsonPath('meta.total', 25);
});

it('answers 204 when unsaving a listing that is now hidden or sold', function (array $state) {
    $save = Save::factory()->create();
    $save->listing->forceFill($state)->save();

    $this->actingAs($save->user, 'web')->deleteJson("/api/listings/{$save->listing_id}/save")->assertNoContent();

    expect(Save::count())->toBe(0);
})->with([
    'sold' => [['status' => 'sold']],
    'hidden' => [['is_hidden' => true]],
]);

it('does not show my saves to another member', function () {
    Save::factory()->count(2)->create();

    $this->actingAs(User::factory()->create(), 'web')
        ->getJson('/api/me/saves')
        ->assertOk()
        ->assertJsonCount(0, 'data');
});

it('answers 401 to a guest', function (string $method, string $url) {
    $listing = Listing::factory()->create();

    $this->json($method, str_replace('{listing}', $listing->id, $url))->assertUnauthorized();
})->with([
    ['PATCH', '/api/me/profile'],
    ['POST', '/api/listings/{listing}/save'],
    ['DELETE', '/api/listings/{listing}/save'],
    ['GET', '/api/me/saves'],
]);
