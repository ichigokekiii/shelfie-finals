<?php

use App\Http\Controllers\Api\AuthenticatedSessionController;
use App\Http\Controllers\Api\CurrentUserController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\RegisteredUserController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [RegisteredUserController::class, 'store']);
Route::post('/login', [AuthenticatedSessionController::class, 'store'])->middleware('throttle:login');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', CurrentUserController::class);
    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy']);
});

Route::get('/health', HealthController::class);
