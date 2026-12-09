<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;

uses(RefreshDatabase::class);

it('shows a friendly 404 page for an unknown web address', function () {
    $this->get('/no-such-page')
        ->assertNotFound()
        ->assertSee('We could not find that page');
});

it('has a friendly page for each error status', function (int $status, string $text) {
    expect(view("errors.{$status}")->render())->toContain($text);
})->with([
    'expired page' => [419, 'This page expired'],
    'too many requests' => [429, 'Too many requests'],
    'server error' => [500, 'Something went wrong'],
    'maintenance' => [503, 'back soon'],
]);

it('hides file paths on a server error when debug is off', function () {
    config(['app.debug' => false]);
    Route::get('/boom', fn () => throw new RuntimeException('secret detail'));

    $this->get('/boom')
        ->assertStatus(500)
        ->assertSee('Something went wrong')
        ->assertDontSee('secret detail')
        ->assertDontSee('ErrorPagesTest.php')
        ->assertDontSee(base_path());
});
