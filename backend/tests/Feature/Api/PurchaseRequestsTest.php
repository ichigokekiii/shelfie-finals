<?php

use App\Models\Listing;
use App\Models\ListingImage;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// Creating a request

it('lets a buyer request an available listing', function () {
    $listing = Listing::factory()->create();
    ListingImage::factory()->create(['listing_id' => $listing->id]);
    $buyer = User::factory()->create();

    $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertCreated()
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.listing.id', $listing->id)
        ->assertJsonPath('data.listing.title', $listing->title)
        ->assertJsonPath('data.buyer.id', $buyer->id)
        ->assertJsonStructure(['data' => [
            'id', 'status', 'created_at',
            'listing' => ['id', 'title', 'price_centavos', 'status', 'image_url'],
            'buyer' => ['id', 'name', 'location', 'avatar_url'],
        ]])
        ->assertJsonMissingPath('data.buyer.email');

    expect(PurchaseRequest::count())->toBe(1);
});

it('answers 401 to a guest who requests to buy', function () {
    $listing = Listing::factory()->create();

    $this->postJson("/api/listings/{$listing->id}/purchase-requests")->assertUnauthorized();
});

it('refuses the seller who requests their own listing', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($listing->seller, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertForbidden();
});

it('answers 404 for a missing, hidden or deleted listing', function () {
    $buyer = User::factory()->create();
    $hidden = Listing::factory()->create(['is_hidden' => true]);
    $deleted = Listing::factory()->create();
    $deleted->delete();

    $this->actingAs($buyer, 'web');
    $this->postJson('/api/listings/999999/purchase-requests')->assertNotFound();
    $this->postJson("/api/listings/{$hidden->id}/purchase-requests")->assertNotFound();
    $this->postJson("/api/listings/{$deleted->id}/purchase-requests")->assertNotFound();
});

it('answers 409 when the listing is sold', function () {
    $listing = Listing::factory()->create(['status' => 'sold']);

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertStatus(409);
});

it('answers 409 when the buyer already has a pending request', function () {
    $listing = Listing::factory()->create();
    $buyer = User::factory()->create();
    PurchaseRequest::factory()->create(['listing_id' => $listing->id, 'buyer_id' => $buyer->id]);

    $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertStatus(409);

    expect(PurchaseRequest::count())->toBe(1);
});

it('lets a buyer ask again after cancelling', function () {
    $listing = Listing::factory()->create();
    $buyer = User::factory()->create();
    PurchaseRequest::factory()->create(['listing_id' => $listing->id, 'buyer_id' => $buyer->id, 'status' => 'cancelled']);

    $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertCreated();
});

// Listing my requests

it('lists incoming and outgoing requests for the signed-in member only', function () {
    $me = User::factory()->create();
    $myListing = Listing::factory()->create(['user_id' => $me->id]);
    $otherListing = Listing::factory()->create();
    $incoming = PurchaseRequest::factory()->create(['listing_id' => $myListing->id]);
    $outgoing = PurchaseRequest::factory()->create(['listing_id' => $otherListing->id, 'buyer_id' => $me->id]);
    PurchaseRequest::factory()->create(); // between two strangers

    $this->actingAs($me, 'web')
        ->getJson('/api/me/purchase-requests')
        ->assertOk()
        ->assertJsonCount(1, 'data.incoming')
        ->assertJsonCount(1, 'data.outgoing')
        ->assertJsonPath('data.incoming.0.id', $incoming->id)
        ->assertJsonPath('data.outgoing.0.id', $outgoing->id);
});

it('answers 401 to a guest who lists requests', function () {
    $this->getJson('/api/me/purchase-requests')->assertUnauthorized();
});

// Deciding

function pendingRequest(): PurchaseRequest
{
    return PurchaseRequest::factory()->create();
}

function decide(User $user, PurchaseRequest $request, string $status)
{
    return test()->actingAs($user, 'web')
        ->patchJson("/api/purchase-requests/{$request->id}", ['status' => $status]);
}

it('lets the seller accept: the listing is sold and other pending requests are declined', function () {
    $request = pendingRequest();
    $listing = $request->listing;
    $other = PurchaseRequest::factory()->create(['listing_id' => $listing->id]);
    $cancelledEarlier = PurchaseRequest::factory()->create(['listing_id' => $listing->id, 'status' => 'cancelled']);

    decide($listing->seller, $request, 'accepted')
        ->assertOk()
        ->assertJsonPath('data.status', 'accepted')
        ->assertJsonPath('data.listing.status', 'sold');

    expect($listing->fresh()->status)->toBe('sold');
    expect($other->fresh()->status)->toBe('declined');
    expect($cancelledEarlier->fresh()->status)->toBe('cancelled');
});

it('lets the seller decline without selling the listing', function () {
    $request = pendingRequest();

    decide($request->listing->seller, $request, 'declined')
        ->assertOk()
        ->assertJsonPath('data.status', 'declined');

    expect($request->listing->fresh()->status)->toBe('available');
});

it('lets the buyer cancel', function () {
    $request = pendingRequest();

    decide($request->buyer, $request, 'cancelled')
        ->assertOk()
        ->assertJsonPath('data.status', 'cancelled');
});

it('does not sell twice when the seller accepts twice', function () {
    $request = pendingRequest();
    $seller = $request->listing->seller;

    decide($seller, $request, 'accepted')->assertOk();
    decide($seller, $request, 'accepted')->assertStatus(409);

    expect($request->listing->fresh()->status)->toBe('sold');
    expect($request->fresh()->status)->toBe('accepted');
});

it('sells to one of two competing buyers and drops the listing from the feed', function () {
    $first = pendingRequest();
    $listing = $first->listing;
    $second = PurchaseRequest::factory()->create(['listing_id' => $listing->id]);
    $seller = $listing->seller;

    decide($seller, $first, 'accepted')->assertOk();
    decide($seller, $second, 'accepted')->assertStatus(409);

    expect($first->fresh()->status)->toBe('accepted');
    expect($second->fresh()->status)->toBe('declined');
    expect($listing->fresh()->status)->toBe('sold');
    expect(PurchaseRequest::where('listing_id', $listing->id)->where('status', 'accepted')->count())->toBe(1);

    $this->getJson('/api/listings')->assertOk()->assertJsonMissing(['id' => $listing->id, 'title' => $listing->title]);
});

it('refuses to accept when the listing was already sold', function () {
    $request = pendingRequest();
    $request->listing->update(['status' => 'sold']);

    decide($request->listing->seller, $request, 'accepted')->assertStatus(409);

    expect($request->fresh()->status)->toBe('pending');
});

it('refuses to accept on a hidden listing', function () {
    $request = pendingRequest();
    $request->listing->forceFill(['is_hidden' => true])->save();

    decide($request->listing->seller, $request, 'accepted')->assertStatus(409);

    expect($request->fresh()->status)->toBe('pending');
    expect($request->listing->fresh()->status)->toBe('available');
});

it('refuses to accept on a deleted listing', function () {
    $request = pendingRequest();
    $request->listing->delete();

    decide($request->listing->seller, $request, 'accepted')->assertStatus(409);

    expect($request->fresh()->status)->toBe('pending');
});

it('answers 409 when the seller decides a request that is already decided', function () {
    $request = PurchaseRequest::factory()->create(['status' => 'declined']);

    decide($request->listing->seller, $request, 'accepted')->assertStatus(409);
});

it('answers 409 when the buyer cancels a request that is already decided', function () {
    $request = PurchaseRequest::factory()->create(['status' => 'accepted']);

    decide($request->buyer, $request, 'cancelled')->assertStatus(409);
});

it('does not let the buyer accept or decline', function () {
    $request = pendingRequest();

    decide($request->buyer, $request, 'accepted')->assertForbidden();
    decide($request->buyer, $request, 'declined')->assertForbidden();

    expect($request->fresh()->status)->toBe('pending');
});

it('does not let the seller cancel', function () {
    $request = pendingRequest();

    decide($request->listing->seller, $request, 'cancelled')->assertForbidden();
});

it('answers 403 to a third member', function () {
    $request = pendingRequest();
    $stranger = User::factory()->create();

    decide($stranger, $request, 'accepted')->assertForbidden();
    decide($stranger, $request, 'cancelled')->assertForbidden();

    expect($request->fresh()->status)->toBe('pending');
});

it('answers 422 to a status that is not allowed', function (mixed $status) {
    $request = pendingRequest();

    $this->actingAs($request->listing->seller, 'web')
        ->patchJson("/api/purchase-requests/{$request->id}", ['status' => $status])
        ->assertStatus(422)
        ->assertJsonValidationErrors('status');
})->with(['pending', 'sold', '', null]);

it('answers 401 to a guest who decides', function () {
    $request = pendingRequest();

    $this->patchJson("/api/purchase-requests/{$request->id}", ['status' => 'accepted'])->assertUnauthorized();
});

it('answers 404 and saves nothing when the seller is blocked', function () {
    $seller = User::factory()->create(['blocked_at' => now()]);
    $listing = Listing::factory()->create(['user_id' => $seller->id]);
    $buyer = User::factory()->create();

    $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertNotFound();

    expect(PurchaseRequest::count())->toBe(0);
});
