<?php

use App\Models\Conversation;
use App\Models\Listing;
use App\Models\PurchaseRequest;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

// Every planned route answers 501 until its lane writes the logic.
// A lane removes its row from these lists when it builds the route.

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// Route model binding answers 404 for a missing row, so each URL needs a real one.
function skeletonUrl(string $url): string
{
    $models = [
        '{listing}' => Listing::class,
        '{upload}' => Upload::class,
        '{user}' => User::class,
        '{conversation}' => Conversation::class,
        '{purchaseRequest}' => PurchaseRequest::class,
    ];

    foreach ($models as $placeholder => $model) {
        if (str_contains($url, $placeholder)) {
            $url = str_replace($placeholder, $model::factory()->create()->getKey(), $url);
        }
    }

    return $url;
}

dataset('public routes', [
    // Lane A
    ['GET', '/api/listings/{listing}'],
    // Lane B
    ['GET', '/api/categories'],
    ['GET', '/api/listings'],
    ['GET', '/api/users/{user}'],
]);

dataset('member routes', [
    // Lane A
    ['POST', '/api/listings'],
    ['PATCH', '/api/listings/{listing}'],
    ['DELETE', '/api/listings/{listing}'],
    ['GET', '/api/me/listings'],
    ['POST', '/api/uploads'],
    ['GET', '/api/uploads/{upload}'],
    ['GET', '/api/uploads/{upload}/image'],
    ['POST', '/api/uploads/{upload}/detect'],
    ['POST', '/api/uploads/{upload}/publish'],
    // Lane B
    ['PATCH', '/api/me/profile'],
    ['POST', '/api/listings/{listing}/save'],
    ['DELETE', '/api/listings/{listing}/save'],
    ['GET', '/api/me/saves'],
    ['POST', '/api/listings/{listing}/conversations'],
    ['GET', '/api/conversations'],
    ['GET', '/api/conversations/{conversation}'],
    ['POST', '/api/conversations/{conversation}/messages'],
    ['POST', '/api/listings/{listing}/purchase-requests'],
    ['GET', '/api/me/purchase-requests'],
    ['PATCH', '/api/purchase-requests/{purchaseRequest}'],
]);

it('answers 501 on a public route', function (string $method, string $url) {
    $this->json($method, skeletonUrl($url))->assertStatus(501);
})->with('public routes');

it('answers 401 to a guest on a member route', function (string $method, string $url) {
    $this->json($method, skeletonUrl($url))->assertUnauthorized();
})->with('member routes');

it('answers 501 to a member on a member route', function (string $method, string $url) {
    $url = skeletonUrl($url);

    $this->actingAs(User::factory()->create(), 'web')->json($method, $url)->assertStatus(501);
})->with('member routes');

it('accepts the profile update as a POST with a spoofed PATCH method', function () {
    $this->actingAs(User::factory()->create(), 'web')
        ->post('/api/me/profile', ['_method' => 'PATCH'], ['Accept' => 'application/json'])
        ->assertStatus(501);
});
