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
