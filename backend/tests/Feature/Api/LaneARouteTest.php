<?php

use App\Models\Listing;
use App\Models\Upload;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

// Lane A routes answer 501 until they are built. Delete your row once the route is built.
// When a list is empty, delete the list and its tests too.

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// Route model binding answers 404 for a missing row, so each URL needs a real one.
function laneAUrl(string $url): string
{
    $models = [
        '{listing}' => Listing::class,
        '{upload}' => Upload::class,
    ];

    foreach ($models as $placeholder => $model) {
        if (str_contains($url, $placeholder)) {
            $url = str_replace($placeholder, $model::factory()->create()->getKey(), $url);
        }
    }

    return $url;
}

dataset('lane A public routes', [
    ['GET', '/api/listings/{listing}'],
]);

dataset('lane A member routes', [
    ['POST', '/api/listings'],
    ['PATCH', '/api/listings/{listing}'],
    ['DELETE', '/api/listings/{listing}'],
    ['GET', '/api/me/listings'],
    ['POST', '/api/uploads'],
    ['GET', '/api/uploads/{upload}'],
    ['GET', '/api/uploads/{upload}/image'],
    ['POST', '/api/uploads/{upload}/detect'],
    ['POST', '/api/uploads/{upload}/publish'],
]);

it('answers 501 on a public route', function (string $method, string $url) {
    $this->json($method, laneAUrl($url))->assertStatus(501);
})->with('lane A public routes');

it('answers 401 to a guest on a member route', function (string $method, string $url) {
    $this->json($method, laneAUrl($url))->assertUnauthorized();
})->with('lane A member routes');

it('answers 501 to a member on a member route', function (string $method, string $url) {
    $url = laneAUrl($url);

    $this->actingAs(User::factory()->create(), 'web')->json($method, $url)->assertStatus(501);
})->with('lane A member routes');

// These stay after the route is built.
it('answers 404 to an ID that is not a number', function (string $url) {
    $this->getJson($url)->assertNotFound();
})->with([
    '/api/listings/abc',
    '/api/uploads/abc',
]);
