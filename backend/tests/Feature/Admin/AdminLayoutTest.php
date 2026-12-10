<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('shows the wordmark, the Admin tag and a sign-out form to a signed-in admin', function () {
    $this->withoutVite();
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->get('/admin')
        ->assertOk()
        // "false" tells Laravel to look for the raw HTML instead of escaping it first.
        ->assertSeeInOrder(['<header', '>Shelfie</', '>Admin</', 'action="'.route('admin.logout').'"', 'Log out'], false);
});

it('links back to the configured main screen from %s', function (string $path) {
    $this->withoutVite();
    config(['app.frontend_url' => 'http://localhost:5180']);
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->get($path)
        ->assertOk()
        ->assertSeeInOrder(['href="http://localhost:5180"', 'Back to main screen'], false);
})->with(['/admin', '/admin/categories']);

it('hides the main screen link from a member on the forbidden page', function () {
    $this->withoutVite();
    $member = User::factory()->create();

    $this->actingAs($member)->get('/admin')
        ->assertForbidden()
        ->assertDontSeeText('Back to main screen');
});
