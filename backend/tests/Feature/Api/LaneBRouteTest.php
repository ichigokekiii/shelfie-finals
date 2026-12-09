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
        ->assertOk();
});

// A missing record gives a plain message, never the model class name.
it('answers every API 404 with a plain message and no model name', function (string $method, string $url) {
    $this->actingAs(App\Models\User::factory()->create(), 'web');

    $response = $this->json($method, $url)->assertNotFound()->assertExactJson(['message' => 'Not found.']);

    expect($response->getContent())->not->toContain('App\\\\Models');
})->with([
    'listing' => ['GET', '/api/listings/9999'],
    'user' => ['GET', '/api/users/9999'],
    'upload' => ['GET', '/api/uploads/9999'],
    'purchase request' => ['PATCH', '/api/purchase-requests/9999'],
    'unknown route' => ['GET', '/api/does-not-exist'],
]);
