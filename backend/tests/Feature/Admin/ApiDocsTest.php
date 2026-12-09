<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
});

it('documents each listing route with its method, path and summary', function (string $route, string $summary, string $errors) {
    $this->actingAs(User::factory()->admin()->create())->get(route('admin.api-docs'))
        ->assertOk()
        ->assertSeeTextInOrder([$route, $summary, $errors]);
})->with([
    ['GET /api/listings', 'Browse listings, newest first, 24 per page.', 'Errors: 422.'],
    ['GET /api/listings/{listing}', 'Show one listing.', 'Errors: 404 when missing, hidden, sold, deleted or its seller is blocked, except for its owner.'],
    ['POST /api/listings', 'Create a listing with one photo.', 'Errors: 401, 422.'],
    ['PATCH /api/listings/{listing}', 'Change any listing field, or its status.', 'Errors: 401, 403, 404, 422.'],
    ['DELETE /api/listings/{listing}', 'Delete a listing.', 'Errors: 401, 403, 404.'],
    ['GET /api/me/listings', 'Your own listings, including sold ones.', 'Errors: 401.'],
]);

it('shows an example request and response for each route', function () {
    $this->actingAs(User::factory()->admin()->create())->get(route('admin.api-docs'))
        ->assertSeeText('Example request', false)
        ->assertSeeText('Olympus Trip camera')
        ->assertSeeText('201 Created')
        ->assertSeeText('204 No Content');
});

it('explains the 401, 403, 404 and 422 cases with their bodies', function () {
    $this->actingAs(User::factory()->admin()->create())->get(route('admin.api-docs'))
        ->assertSeeTextInOrder([
            '401', 'Not signed in', '{"message":"Unauthenticated."}',
            '403', 'Signed in but not allowed (for example not the owner)', '{"message":"This action is unauthorized."}',
            '404', 'Missing, or hidden, sold, deleted or its seller is blocked, unless you are the owner', '{"message":"..."}',
            '422', 'Invalid input', 'The title field is required.',
        ]);
});

it('forbids a member', function () {
    $this->actingAs(User::factory()->create())->get(route('admin.api-docs'))->assertForbidden();
});

it('sends a guest to the admin login', function () {
    $this->get(route('admin.api-docs'))->assertRedirect('/admin/login');
});
