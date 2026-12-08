<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('sends a guest to the admin login', function () {
    $this->get('/admin')->assertRedirect('/admin/login');
});

it('shows the forbidden page when a member opens the admin panel', function () {
    $this->withoutVite();
    $member = User::factory()->create();

    $this->actingAs($member)->get('/admin')
        ->assertForbidden()
        ->assertSeeText('This page is for Shelfie admins.');
});

it('shows the dashboard to an admin', function () {
    $this->withoutVite();
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->get('/admin')
        ->assertOk()
        ->assertSeeText('Signed in as '.$admin->name);
});
