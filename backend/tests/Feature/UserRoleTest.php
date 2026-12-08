<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;

uses(RefreshDatabase::class);

it('adds role, location and avatar path to the users table', function () {
    expect(Schema::hasColumns('users', ['role', 'location', 'avatar_path']))->toBeTrue();
});

it('makes new users members by default', function () {
    $user = User::create([
        'name' => 'Ana',
        'email' => 'ana@example.com',
        'password' => 'password',
    ])->fresh();

    expect($user->role)->toBe('member');
});

it('keeps role out of mass assignment', function () {
    expect((new User)->getFillable())->not->toContain('role');
});

it('lets admins through the admin gate and denies members', function () {
    $admin = User::factory()->admin()->create();
    $member = User::factory()->create()->fresh();

    expect(Gate::forUser($admin)->allows('admin'))->toBeTrue()
        ->and(Gate::forUser($member)->allows('admin'))->toBeFalse();
});
