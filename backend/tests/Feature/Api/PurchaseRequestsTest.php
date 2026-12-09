<?php

use App\Models\Listing;
use App\Models\ListingImage;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

function answerRequest(User $user, PurchaseRequest $purchaseRequest, string $status)
{
    return test()->actingAs($user, 'web')
        ->patchJson("/api/purchase-requests/{$purchaseRequest->id}", ['status' => $status]);
}

// Asking to buy

it('sends a purchase request', function () {
    $buyer = User::factory()->create(['location' => 'Cebu']);
    $listing = Listing::factory()->create(['title' => 'Camera', 'price_centavos' => 185000]);
    ListingImage::factory()->for($listing)->create(['path' => 'listings/camera.jpg', 'position' => 0]);

    $response = $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertCreated();

    $request = PurchaseRequest::sole();
    expect($request)->buyer_id->toBe($buyer->id)->listing_id->toBe($listing->id)->status->toBe('pending');
    expect($response->json('data'))->toBe([
        'id' => $request->id,
        'status' => 'pending',
        'listing' => [
            'id' => $listing->id,
            'title' => 'Camera',
            'price_centavos' => 185000,
            'status' => 'available',
            'image_url' => Storage::disk('supabase')->url('listings/camera.jpg'),
        ],
        'buyer' => ['id' => $buyer->id, 'name' => $buyer->name, 'location' => 'Cebu', 'avatar_url' => null],
        'created_at' => $request->created_at->toIso8601ZuluString(),
    ]);
});

it('ignores a forged buyer', function () {
    $buyer = User::factory()->create();
    $listing = Listing::factory()->create();

    $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests", ['buyer_id' => User::factory()->create()->id])
        ->assertCreated();

    expect(PurchaseRequest::sole()->buyer_id)->toBe($buyer->id);
});

it('does not let the seller ask to buy their own listing', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($listing->seller, 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertForbidden();

    expect(PurchaseRequest::count())->toBe(0);
});

it('answers 409 for a sold item', function () {
    $listing = Listing::factory()->create(['status' => 'sold']);

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertConflict();

    expect(PurchaseRequest::count())->toBe(0);
});

it('answers 409 when the buyer already has a pending request', function () {
    $existing = PurchaseRequest::factory()->create();

    $this->actingAs($existing->buyer, 'web')
        ->postJson("/api/listings/{$existing->listing_id}/purchase-requests")
        ->assertConflict();

    expect(PurchaseRequest::count())->toBe(1);
});

it('lets a buyer ask again after cancelling', function () {
    $cancelled = PurchaseRequest::factory()->create(['status' => 'cancelled']);

    $this->actingAs($cancelled->buyer, 'web')
        ->postJson("/api/listings/{$cancelled->listing_id}/purchase-requests")
        ->assertCreated();
});

it('answers 404 for a hidden listing', function () {
    $listing = Listing::factory()->create(['is_hidden' => true]);

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/purchase-requests")
        ->assertNotFound();
});

// My requests

it('lists incoming and outgoing requests, newest first', function () {
    $me = User::factory()->create();
    $myListing = Listing::factory()->for($me, 'seller')->create();
    $olderIncoming = PurchaseRequest::factory()->for($myListing)->create(['created_at' => now()->subHour()]);
    $newerIncoming = PurchaseRequest::factory()->for($myListing)->create(['created_at' => now()]);
    $outgoing = PurchaseRequest::factory()->for($me, 'buyer')->create(['status' => 'declined']);
    PurchaseRequest::factory()->create();

    $response = $this->actingAs($me, 'web')->getJson('/api/me/purchase-requests')->assertOk();

    expect(collect($response->json('data.incoming'))->pluck('id')->all())->toBe([$newerIncoming->id, $olderIncoming->id]);
    expect(collect($response->json('data.outgoing'))->pluck('id')->all())->toBe([$outgoing->id]);
    $response->assertJsonPath('data.outgoing.0.status', 'declined');
});

// Answering

it('accepts a request, marks the item sold and declines the other pending requests', function () {
    $listing = Listing::factory()->create();
    $chosen = PurchaseRequest::factory()->for($listing)->create();
    $other = PurchaseRequest::factory()->for($listing)->create();
    $cancelled = PurchaseRequest::factory()->for($listing)->create(['status' => 'cancelled']);

    answerRequest($listing->seller, $chosen, 'accepted')
        ->assertOk()
        ->assertJsonPath('data.status', 'accepted')
        ->assertJsonPath('data.listing.status', 'sold');

    expect($listing->fresh()->status)->toBe('sold');
    expect($chosen->fresh()->status)->toBe('accepted');
    expect($other->fresh()->status)->toBe('declined');
    expect($cancelled->fresh()->status)->toBe('cancelled');
});

it('sells the item only once when accepting twice', function () {
    $listing = Listing::factory()->create();
    $first = PurchaseRequest::factory()->for($listing)->create();
    $second = PurchaseRequest::factory()->for($listing)->create();

    answerRequest($listing->seller, $first, 'accepted')->assertOk();
    answerRequest($listing->seller, $first, 'accepted')->assertConflict();
    answerRequest($listing->seller, $second, 'accepted')->assertConflict();

    expect(PurchaseRequest::where('status', 'accepted')->count())->toBe(1);
});

it('answers 409 when accepting a request for an item already sold another way', function () {
    $request = PurchaseRequest::factory()->create();
    $request->listing->update(['status' => 'sold']);

    answerRequest($request->listing->seller, $request, 'accepted')->assertConflict();

    expect($request->fresh()->status)->toBe('pending');
});

it('lets the seller decline', function () {
    $request = PurchaseRequest::factory()->create();

    answerRequest($request->listing->seller, $request, 'declined')->assertOk()->assertJsonPath('data.status', 'declined');

    expect($request->listing->fresh()->status)->toBe('available');
});

it('lets the buyer cancel', function () {
    $request = PurchaseRequest::factory()->create();

    answerRequest($request->buyer, $request, 'cancelled')->assertOk()->assertJsonPath('data.status', 'cancelled');
});

it('answers 403 when the wrong person answers', function (string $who, string $status) {
    $request = PurchaseRequest::factory()->create();
    $user = match ($who) {
        'buyer' => $request->buyer,
        'seller' => $request->listing->seller,
        'outsider' => User::factory()->create(),
    };

    answerRequest($user, $request, $status)->assertForbidden();

    expect($request->fresh()->status)->toBe('pending');
    expect($request->listing->fresh()->status)->toBe('available');
})->with([
    'buyer accepts' => ['buyer', 'accepted'],
    'buyer declines' => ['buyer', 'declined'],
    'seller cancels' => ['seller', 'cancelled'],
    'outsider accepts' => ['outsider', 'accepted'],
    'outsider cancels' => ['outsider', 'cancelled'],
]);

it('answers 409 when the request was already answered', function () {
    $request = PurchaseRequest::factory()->create(['status' => 'cancelled']);

    answerRequest($request->listing->seller, $request, 'accepted')->assertConflict();
});

it('rejects a bad status with 422', function (mixed $status) {
    $request = PurchaseRequest::factory()->create();

    $this->actingAs($request->listing->seller, 'web')
        ->patchJson("/api/purchase-requests/{$request->id}", ['status' => $status])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('status');
})->with(['pending', 'sold', '', null]);

it('answers 401 to a guest', function (string $method, string $url) {
    $request = PurchaseRequest::factory()->create();
    $url = str_replace(['{listing}', '{purchaseRequest}'], [$request->listing_id, $request->id], $url);

    $this->json($method, $url)->assertUnauthorized();
})->with([
    ['POST', '/api/listings/{listing}/purchase-requests'],
    ['GET', '/api/me/purchase-requests'],
    ['PATCH', '/api/purchase-requests/{purchaseRequest}'],
]);
