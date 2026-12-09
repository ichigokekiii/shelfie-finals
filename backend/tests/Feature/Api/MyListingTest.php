<?php

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

it('lists only my own listings, including sold and hidden ones, newest first', function () {
    $me = User::factory()->create();
    $old = Listing::factory()->for($me, 'seller')->create(['status' => 'sold', 'created_at' => now()->subDay()]);
    $new = Listing::factory()->for($me, 'seller')->create(['is_hidden' => true]);
    Listing::factory()->create(); // someone else's

    $this->actingAs($me, 'web')
        ->getJson('/api/me/listings')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.id', $new->id)
        ->assertJsonPath('data.1.id', $old->id)
        ->assertJsonPath('data.1.status', 'sold')
        ->assertJsonPath('data.0.is_owner', true)
        ->assertJsonStructure(['data', 'links', 'meta']);
});

it('leaves out my deleted listings', function () {
    $me = User::factory()->create();
    Listing::factory()->for($me, 'seller')->create()->delete();

    $this->actingAs($me, 'web')->getJson('/api/me/listings')->assertOk()->assertJsonCount(0, 'data');
});

it('answers 401 to a guest', function () {
    $this->getJson('/api/me/listings')->assertUnauthorized();
});
