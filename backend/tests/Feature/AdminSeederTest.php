<?php

use App\Models\User;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    config([
        'shelfie.admin.email' => '  Admin@Test ',
        'shelfie.admin.password' => 'test-only-password',
    ]);
});

it('creates one admin with a normalized email and hashed password', function () {
    $this->seed(AdminSeeder::class);

    $admin = User::sole();

    expect($admin->name)->toBe('Shelfie Admin')
        ->and($admin->email)->toBe('admin@test')
        ->and($admin->role)->toBe('admin')
        ->and(Hash::check('test-only-password', $admin->password))->toBeTrue();
});

it('hashes a digest-shaped configured admin password as literal input', function () {
    $password = Hash::make('synthetic test input');
    config(['shelfie.admin.password' => $password]);

    $this->seed(AdminSeeder::class);

    expect(Hash::check($password, User::sole()->password))->toBeTrue();
});

it('updates the existing admin when the seeder runs again', function () {
    $this->seed(AdminSeeder::class);
    $adminId = User::sole()->id;
    config(['shelfie.admin.password' => 'new-test-only-password']);

    $this->seed(AdminSeeder::class);
    $admin = User::sole();

    expect($admin->id)->toBe($adminId)
        ->and(Hash::check('new-test-only-password', $admin->password))->toBeTrue();
});

it('requires the configured admin credentials', function (string $setting) {
    config([$setting => '']);

    expect(fn () => $this->seed(AdminSeeder::class))
        ->toThrow(RuntimeException::class, 'Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.');
})->with(['shelfie.admin.email', 'shelfie.admin.password']);

it('rejects an invalid configured admin email before creating a user', function () {
    config(['shelfie.admin.email' => 'invalid-admin-email']);

    expect(fn () => $this->seed(AdminSeeder::class))
        ->toThrow(RuntimeException::class, 'Set a valid ADMIN_EMAIL in backend/.env.');

    $this->assertDatabaseCount('users', 0);
});

it('rejects an unsupported configured admin password before creating a user', function (string $password) {
    config(['shelfie.admin.password' => $password]);

    expect(fn () => $this->seed(AdminSeeder::class))
        ->toThrow(RuntimeException::class, 'Set a non-blank ADMIN_PASSWORD in backend/.env with at most 72 bytes and no null bytes.');

    $this->assertDatabaseCount('users', 0);
})->with([
    'over 72 bytes' => str_repeat('é', 37),
    'contains a null byte' => "test\0password",
    'only whitespace' => '   ',
]);

it('refuses to promote or overwrite an existing member at the configured email', function () {
    $member = User::factory()->create(['email' => 'admin@test']);
    $originalAttributes = $member->fresh()->getRawOriginal();

    expect(fn () => $this->seed(AdminSeeder::class))
        ->toThrow(RuntimeException::class, 'The configured admin email already belongs to a member.');

    expect(User::sole()->getRawOriginal())->toBe($originalAttributes);
});
