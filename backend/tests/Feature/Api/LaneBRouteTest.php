<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

// Every lane B route is built, so the 501 lists are gone. The tests for each route live in
// DiscoveryTest, ProfileAndSavesTest, MessagesTest and PurchaseRequestsTest.

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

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
