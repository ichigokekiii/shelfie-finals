<?php

use App\Models\User;
use Illuminate\Auth\Events\Login;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;

uses(RefreshDatabase::class);

it('shows the admin login form', function () {
    $this->withoutVite();

    $this->get('/admin/login')->assertOk()->assertSeeText(['Email', 'Password', 'Log in']);
});

it('signs in an admin using a normalized email', function () {
    $admin = User::factory()->admin()->create(['email' => 'admin@test']);

    $this->post('/admin/login', [
        'email' => '  Admin@Test ',
        'password' => 'password',
    ])->assertRedirect('/admin');

    $this->assertAuthenticatedAs($admin);
});

it('shows a readable error without signing in a member', function () {
    $member = User::factory()->create();
    $loginEventFired = false;

    Event::listen(Login::class, function () use (&$loginEventFired) {
        $loginEventFired = true;
    });

    $this->from('/admin/login')->post('/admin/login', [
        'email' => $member->email,
        'password' => 'password',
    ])->assertRedirect('/admin/login')
        ->assertSessionHasErrors(['email' => 'This account cannot use the admin panel.'])
        ->assertSessionHasInput('email', $member->email)
        ->assertSessionMissing('_old_input.password');

    $this->assertGuest();
    expect($loginEventFired)->toBeFalse();
});

it('shows the regular credentials error for a wrong password', function () {
    $member = User::factory()->create();

    $this->from('/admin/login')->post('/admin/login', [
        'email' => $member->email,
        'password' => 'wrong-password',
    ])->assertRedirect('/admin/login')
        ->assertSessionHasErrors(['email' => 'These credentials do not match our records.']);

    $this->assertGuest();
});

it('returns to the admin login after logout', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->post('/admin/logout')->assertRedirect('/admin/login');

    $this->assertGuest();
});
