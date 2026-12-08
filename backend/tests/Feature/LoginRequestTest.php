<?php

use App\Http\Requests\LoginRequest;
use Illuminate\Foundation\Http\Middleware\TrimStrings;
use Illuminate\Support\Facades\Route;

beforeEach(function () {
    Route::post('/test/login-request', fn (LoginRequest $request) => $request->validated());
    Route::post('/test/throttled-login-request', fn (LoginRequest $request) => $request->validated())
        ->middleware('throttle:login');
});

it('lowercases and trims the login email', function () {
    $this->withoutMiddleware(TrimStrings::class);

    $this->postJson('/test/login-request', [
        'email' => '  Ana@Example.COM ',
        'password' => 'x',
    ])->assertOk()->assertJsonPath('email', 'ana@example.com');
});

it('accepts the local admin email', function () {
    $this->postJson('/test/login-request', [
        'email' => 'admin@test',
        'password' => 'x',
    ])->assertOk();
});

it('returns a validation error for a non-string email', function () {
    $this->postJson('/test/throttled-login-request', [
        'email' => ['ana@example.com'],
        'password' => 'x',
    ])->assertUnprocessable()->assertJsonValidationErrors('email');
});

it('counts email case variants toward the same login limit', function () {
    $this->withoutMiddleware(TrimStrings::class);

    for ($attempt = 0; $attempt < 5; $attempt++) {
        $this->postJson('/test/throttled-login-request', [
            'email' => 'ana@example.com',
            'password' => 'x',
        ])->assertOk();
    }

    $this->postJson('/test/throttled-login-request', [
        'email' => ' Ana@Example.COM ',
        'password' => 'x',
    ])->assertTooManyRequests();
});
