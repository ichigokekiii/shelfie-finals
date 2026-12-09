<?php

use App\Models\Conversation;
use App\Models\Listing;
use App\Models\ListingImage;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
    Storage::fake('supabase');
    $this->admin = User::factory()->admin()->create();
});

/** A listing with one photo that really exists on the fake disk. */
function listingWithPhoto(): Listing
{
    $listing = Listing::factory()->create(['title' => 'Desk Lamp']);
    ListingImage::factory()->for($listing)->create(['path' => 'listings/lamp.jpg']);
    Storage::disk('supabase')->put('listings/lamp.jpg', 'photo');

    return $listing;
}

it('hides a listing from the public and shows it again', function () {
    $listing = Listing::factory()->create(['title' => 'Desk Lamp']);

    $this->actingAs($this->admin)->from('/admin/listings')->patch("/admin/listings/{$listing->id}/hide")
        ->assertRedirect('/admin/listings')
        ->assertSessionHas('status', 'Hid Desk Lamp.');

    expect(Listing::visible()->count())->toBe(0);

    $this->actingAs($this->admin)->from('/admin/listings')->patch("/admin/listings/{$listing->id}/unhide")
        ->assertRedirect('/admin/listings')
        ->assertSessionHas('status', 'Unhid Desk Lamp.');

    expect(Listing::visible()->count())->toBe(1);
});

it('soft deletes a listing with history and keeps its photo', function (string $history) {
    $listing = listingWithPhoto();
    $history::factory()->for($listing)->create();

    $this->actingAs($this->admin)->from('/admin/listings')->delete("/admin/listings/{$listing->id}")
        ->assertRedirect('/admin/listings')
        ->assertSessionHas('status', 'Deleted Desk Lamp. Its message and purchase history is kept.');

    $this->assertSoftDeleted($listing);
    $this->assertDatabaseCount('listing_images', 1);
    Storage::disk('supabase')->assertExists('listings/lamp.jpg');
})->with([
    'a conversation' => Conversation::class,
    'a purchase request' => PurchaseRequest::class,
]);

it('removes a listing with no history, along with its photo', function () {
    $listing = listingWithPhoto();

    $this->actingAs($this->admin)->from('/admin/listings')->delete("/admin/listings/{$listing->id}")
        ->assertRedirect('/admin/listings')
        ->assertSessionHas('status', 'Deleted Desk Lamp.');

    $this->assertModelMissing($listing);
    $this->assertDatabaseCount('listing_images', 0);
    Storage::disk('supabase')->assertMissing('listings/lamp.jpg');
});

it('still deletes a listing whose photo file is missing', function () {
    $listing = listingWithPhoto();
    Storage::disk('supabase')->delete('listings/lamp.jpg');

    $this->actingAs($this->admin)->delete("/admin/listings/{$listing->id}")
        ->assertSessionHas('status', 'Deleted Desk Lamp.');

    $this->assertModelMissing($listing);
});

it('still deletes a listing when photo storage fails', function () {
    $listing = listingWithPhoto();
    Storage::shouldReceive('disk->delete')->once()->andThrow(new RuntimeException('Storage is down.'));

    $this->actingAs($this->admin)->from('/admin/listings')->delete("/admin/listings/{$listing->id}")
        ->assertRedirect('/admin/listings')
        ->assertSessionHas('status', 'Deleted Desk Lamp.');

    $this->assertModelMissing($listing);
});

it('answers 404 to a second delete', function (bool $hasHistory) {
    $listing = Listing::factory()->create();

    if ($hasHistory) {
        Conversation::factory()->for($listing)->create();
    }

    $this->actingAs($this->admin)->delete("/admin/listings/{$listing->id}")->assertRedirect();
    $this->actingAs($this->admin)->delete("/admin/listings/{$listing->id}")->assertNotFound();
})->with(['soft deleted' => true, 'removed' => false]);

it('answers 404 to hide and unhide on a soft-deleted listing', function (string $action) {
    $listing = Listing::factory()->create();
    $listing->delete();

    $this->actingAs($this->admin)->patch("/admin/listings/{$listing->id}/{$action}")->assertNotFound();
})->with(['hide', 'unhide']);

it('offers hide or unhide, and delete, named after each listing', function () {
    $shown = Listing::factory()->create(['title' => 'Desk Lamp']);
    $hidden = Listing::factory()->create(['title' => 'Old Chair']);
    $hidden->forceFill(['is_hidden' => true])->save();

    $this->actingAs($this->admin)->get('/admin/listings')
        ->assertSee('action="'.route('admin.listings.hide', $shown).'"', false)
        ->assertSee('action="'.route('admin.listings.unhide', $hidden).'"', false)
        ->assertDontSee('action="'.route('admin.listings.unhide', $shown).'"', false)
        ->assertDontSee('action="'.route('admin.listings.hide', $hidden).'"', false)
        ->assertSee('action="'.route('admin.listings.destroy', $shown).'"', false)
        ->assertSee([
            'Hide<span class="sr-only"> Desk Lamp</span>',
            'Unhide<span class="sr-only"> Old Chair</span>',
            'Delete<span class="sr-only"> Desk Lamp</span>',
        ], false);
});

it('keeps a hostile title from breaking out of the confirm dialog', function () {
    $b = chr(92); // a backslash
    Listing::factory()->create(['title' => '\'"<script>alert(1)</script>']);

    $this->actingAs($this->admin)->get('/admin/listings')
        ->assertDontSee('<script>alert(1)', false)
        ->assertSee("confirm('Delete {$b}u0027{$b}u0022{$b}u003Cscript", false);
});

dataset('listing actions', [
    'hide' => ['patch', '/admin/listings/{id}/hide'],
    'unhide' => ['patch', '/admin/listings/{id}/unhide'],
    'delete' => ['delete', '/admin/listings/{id}'],
]);

it('sends a guest to the admin login', function (string $method, string $url) {
    $listing = Listing::factory()->create();

    $this->{$method}(str_replace('{id}', $listing->id, $url))->assertRedirect('/admin/login');
})->with('listing actions');

it('forbids a member', function (string $method, string $url) {
    $listing = Listing::factory()->create();

    $this->actingAs(User::factory()->create())
        ->{$method}(str_replace('{id}', $listing->id, $url))
        ->assertForbidden();

    $this->assertNotSoftDeleted($listing);
})->with('listing actions');
