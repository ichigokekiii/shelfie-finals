<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

// Every lane A route is built, so the 501 checks are gone. Each route's own tests
// (ListingTest, MyListingTest, UploadTest, UploadDetectTest, UploadPublishTest) cover it now.

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// These stay after the route is built.
it('answers 404 to an ID that is not a number', function (string $url) {
    $this->getJson($url)->assertNotFound();
})->with([
    '/api/listings/abc',
    '/api/uploads/abc',
]);
