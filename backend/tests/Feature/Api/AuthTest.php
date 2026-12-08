<?php

use App\Models\User;
use Illuminate\Foundation\Http\Middleware\TrimStrings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');

    $this->registration = [
        'name' => 'Ana',
        'email' => 'ana@example.com',
        'password' => 'member-password',
        'password_confirmation' => 'member-password',
    ];
});

dataset('bcrypt-incompatible passwords', [
    'above the byte limit' => str_repeat('a', 73),
    'above the byte limit with multibyte characters' => str_repeat('é', 37),
    'contains a null byte' => str_repeat('a', 8)."\0",
    'is not a string' => [['password']],
]);

it('registers and signs in a member with a normalized email', function () {
    $this->withoutMiddleware(TrimStrings::class);

    $this->postJson('/api/register', [
        ...$this->registration,
        'email' => '  Ana@Example.COM ',
    ])->assertCreated()
        ->assertJsonPath('data.email', 'ana@example.com')
        ->assertJsonPath('data.role', 'member')
        ->assertJsonMissingPath('data.password');

    $this->assertAuthenticated('web');
    $this->assertDatabaseHas('users', ['email' => 'ana@example.com']);
});

it('ignores a role supplied during registration', function () {
    $this->postJson('/api/register', [
        ...$this->registration,
        'role' => 'admin',
    ])->assertCreated();

    $this->assertDatabaseHas('users', ['email' => 'ana@example.com', 'role' => 'member']);
});

it('stores a password hash when registering', function () {
    $this->postJson('/api/register', $this->registration)->assertCreated();

    $user = User::where('email', 'ana@example.com')->firstOrFail();

    expect(Hash::check('member-password', $user->password))->toBeTrue()
        ->and($user->password === 'member-password')->toBeFalse();
});

it('hashes a digest-shaped registration password as literal input', function () {
    $password = Hash::make('synthetic test input');

    $this->postJson('/api/register', [
        ...$this->registration,
        'password' => $password,
        'password_confirmation' => $password,
    ])->assertCreated();

    $user = User::where('email', 'ana@example.com')->firstOrFail();

    expect(Hash::check($password, $user->password))->toBeTrue();
});

it('rejects a duplicate email on registration', function () {
    User::factory()->create(['email' => 'ana@example.com']);

    $this->postJson('/api/register', $this->registration)
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'The email has already been taken.');
});

it('reserves the configured admin email before seeding', function () {
    config(['shelfie.admin.email' => '  Reserved@Example.COM  ']);

    $this->postJson('/api/register', [
        ...$this->registration,
        'email' => ' RESERVED@example.com ',
    ])->assertUnprocessable()->assertJsonValidationErrors('email');

    $this->assertDatabaseCount('users', 0);
});

it('rejects a non-string registration email', function () {
    $this->postJson('/api/register', [
        ...$this->registration,
        'email' => ['ana@example.com'],
    ])->assertUnprocessable()->assertJsonValidationErrors('email');
});

it('requires matching passwords on registration', function () {
    $this->postJson('/api/register', [
        ...$this->registration,
        'password_confirmation' => 'different-password',
    ])->assertUnprocessable()->assertJsonValidationErrors('password');
});

it('rejects passwords bcrypt cannot hash faithfully on registration', function (mixed $password) {
    $this->postJson('/api/register', [
        ...$this->registration,
        'password' => $password,
        'password_confirmation' => $password,
    ])->assertUnprocessable()->assertJsonValidationErrors('password');

    $this->assertDatabaseCount('users', 0);
})->with('bcrypt-incompatible passwords');

it('accepts a multibyte registration password at the 72-byte limit', function () {
    $password = str_repeat('é', 36);

    $this->postJson('/api/register', [
        ...$this->registration,
        'password' => $password,
        'password_confirmation' => $password,
    ])->assertCreated();
});

it('rejects registration without a session before creating a user', function () {
    $this->withoutHeader('Origin')
        ->postJson('/api/register', $this->registration)
        ->assertStatus(419);

    $this->assertDatabaseCount('users', 0);
    $this->assertGuest('web');
});

it('logs in a member with a case-insensitive email', function () {
    $user = User::factory()->create(['email' => 'ana@example.com']);

    $this->postJson('/api/login', [
        'email' => 'ANA@example.com',
        'password' => 'password',
    ])->assertOk()->assertJsonPath('data.id', $user->id);

    $this->assertAuthenticatedAs($user, 'web');
});

it('rejects a wrong login password', function () {
    User::factory()->create(['email' => 'ana@example.com']);

    $this->postJson('/api/login', [
        'email' => 'ana@example.com',
        'password' => 'wrong-password',
    ])->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'These credentials do not match our records.');

    $this->assertGuest('web');
});

it('rejects passwords bcrypt cannot verify faithfully on login', function (mixed $password) {
    $this->postJson('/api/login', [
        'email' => 'ana@example.com',
        'password' => $password,
    ])->assertUnprocessable()->assertJsonValidationErrors('password');

    $this->assertGuest('web');
})->with('bcrypt-incompatible passwords');

it('limits login to five attempts per minute', function () {
    $credentials = ['email' => 'ana@example.com', 'password' => 'wrong-password'];

    for ($attempt = 0; $attempt < 5; $attempt++) {
        $this->postJson('/api/login', $credentials)->assertUnprocessable();
    }

    $this->postJson('/api/login', $credentials)->assertTooManyRequests();
});

it('rejects login without a session', function () {
    $user = User::factory()->create();

    $this->withoutHeader('Origin')
        ->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
        ->assertStatus(419);

    $this->assertGuest('web');
});

it('returns the current user with only the public account fields', function () {
    $user = User::factory()->create([
        'name' => 'Ana',
        'email' => 'ana@example.com',
        'location' => 'Manila',
    ])->refresh();

    $this->actingAs($user, 'web')->getJson('/api/user')->assertOk()->assertExactJson([
        'data' => [
            'id' => $user->id,
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'role' => 'member',
            'location' => 'Manila',
            'avatar_url' => null,
        ],
    ]);
});

it('requires a signed-in user to read the current user', function () {
    $this->getJson('/api/user')->assertUnauthorized();
});

it('signs out the signed-in user', function () {
    $user = User::factory()->create();

    $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
        ->assertOk();
    $this->postJson('/api/logout')->assertNoContent();
    $this->assertGuest('web');
});

it('requires a signed-in user to log out', function () {
    $this->postJson('/api/logout')->assertUnauthorized();
});
