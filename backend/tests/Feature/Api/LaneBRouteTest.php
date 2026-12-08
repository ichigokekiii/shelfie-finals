<?php

use App\Models\Conversation;
use App\Models\Listing;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

// Lane B routes answer 501 until they are built. Delete your row once the route is built.
// When a list is empty, delete the list and its tests too.

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// Route model binding answers 404 for a missing row, so each URL needs a real one.
function laneBUrl(string $url): string
{
    $models = [
        '{listing}' => Listing::class,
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

dataset('lane B public routes', [
    ['GET', '/api/categories'],
    ['GET', '/api/listings'],
    ['GET', '/api/users/{user}'],
]);

dataset('lane B member routes', [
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
    $this->json($method, laneBUrl($url))->assertStatus(501);
})->with('lane B public routes');

it('answers 401 to a guest on a member route', function (string $method, string $url) {
    $this->json($method, laneBUrl($url))->assertUnauthorized();
})->with('lane B member routes');

it('answers 501 to a member on a member route', function (string $method, string $url) {
    $url = laneBUrl($url);

    $this->actingAs(User::factory()->create(), 'web')->json($method, $url)->assertStatus(501);
})->with('lane B member routes');

// These stay after the route is built.
it('answers 404 to an ID that is not a number', function (string $url) {
    $this->getJson($url)->assertNotFound();
})->with([
    '/api/users/abc',
    '/api/conversations/abc',
]);

it('answers 404 to a purchase request ID that is not a number', function () {
    $this->patchJson('/api/purchase-requests/abc')->assertNotFound();
});

it('accepts the profile update as a POST with a spoofed PATCH method', function () {
    $this->actingAs(User::factory()->create(), 'web')
        ->post('/api/me/profile', ['_method' => 'PATCH'], ['Accept' => 'application/json'])
        ->assertStatus(501);
});
