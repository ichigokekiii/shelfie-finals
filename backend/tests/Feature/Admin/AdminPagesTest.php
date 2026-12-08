<?php

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
});

dataset('admin pages', ['/admin/categories', '/admin/listings', '/admin/users', '/admin/api-docs']);

it('sends a guest to the admin login', function (string $page) {
    $this->get($page)->assertRedirect('/admin/login');
})->with('admin pages');

it('forbids a member', function (string $page) {
    $this->actingAs(User::factory()->create())->get($page)->assertForbidden();
})->with('admin pages');

it('opens for an admin with links to every admin page', function (string $page) {
    $this->actingAs(User::factory()->admin()->create())->get($page)
        ->assertOk()
        ->assertSee([
            'href="'.route('admin.categories.index').'"',
            'href="'.route('admin.listings.index').'"',
            'href="'.route('admin.users.index').'"',
            'href="'.route('admin.api-docs').'"',
        ], false)
        ->assertSee('aria-current="page"', false);
})->with('admin pages');

it('lists categories with their listing counts', function () {
    $category = Category::factory()->create(['name' => 'Gadgets', 'slug' => 'gadgets']);
    Listing::factory()->count(2)->for($category)->create();

    $this->actingAs(User::factory()->admin()->create())->get('/admin/categories')
        ->assertSeeTextInOrder(['Gadgets', 'gadgets', '2'])
        ->assertSeeText(['Add category', 'Edit', 'Delete'])
        ->assertSee('disabled', false);
});

it('lists a listing with its seller, category, price and visibility', function () {
    $seller = User::factory()->create(['name' => 'Ana Seller']);
    $category = Category::factory()->create(['name' => 'Gadgets']);
    Listing::factory()->for($seller, 'seller')->for($category)->create([
        'title' => 'Olympus Trip camera',
        'price_centavos' => 185000,
        'is_hidden' => true,
    ]);

    $this->actingAs(User::factory()->admin()->create())->get('/admin/listings')
        ->assertSeeTextInOrder(['Olympus Trip camera', 'Ana Seller', 'Gadgets', '₱1,850.00', 'Available', 'Hidden'])
        ->assertSeeText(['Add listing', 'Edit', 'Delete']);
});

it('offers a disabled Hide or Unhide button to match the listing', function (bool $isHidden, string $label) {
    Listing::factory()->create(['is_hidden' => $isHidden]);

    $html = $this->actingAs(User::factory()->admin()->create())->get('/admin/listings')->getContent();

    expect($html)->toMatch('/<button[^>]*\sdisabled\s[^>]*>\s*'.$label.'\s*<\/button>/');
})->with([
    'shown listing' => [false, 'Hide'],
    'hidden listing' => [true, 'Unhide'],
]);

it('lists users without their password hashes', function () {
    $member = User::factory()->create(['name' => 'Ben Member', 'email' => 'ben@example.com']);

    $this->actingAs(User::factory()->admin()->create())->get('/admin/users')
        ->assertSeeTextInOrder(['Ben Member', 'ben@example.com', 'Member'])
        ->assertDontSee($member->password)
        ->assertDontSee($member->remember_token);
});

it('splits a long list into pages', function () {
    Category::factory()->count(16)->create();

    $this->actingAs(User::factory()->admin()->create())->get('/admin/categories')
        ->assertSee('/admin/categories?page=2', false);
});

it('shows an empty state', function (string $page, string $message) {
    $this->actingAs(User::factory()->admin()->create())->get($page)->assertSeeText($message);
})->with([
    ['/admin/categories', 'No categories yet.'],
    ['/admin/listings', 'No listings yet.'],
]);

it('documents each listing route with an example', function () {
    $this->actingAs(User::factory()->admin()->create())->get('/admin/api-docs')
        ->assertSeeTextInOrder([
            'GET /api/listings',
            'GET /api/listings/{listing}',
            'POST /api/listings',
            'PATCH /api/listings/{listing}',
            'DELETE /api/listings/{listing}',
            'GET /api/me/listings',
        ])
        ->assertSeeText('Olympus Trip camera');
});
