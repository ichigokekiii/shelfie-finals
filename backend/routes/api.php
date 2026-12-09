<?php

use App\Http\Controllers\Api\AuthenticatedSessionController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\CurrentUserController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\ListingController;
use App\Http\Controllers\Api\ListingFeedController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\MyListingController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\PublicProfileController;
use App\Http\Controllers\Api\PurchaseRequestController;
use App\Http\Controllers\Api\RegisteredUserController;
use App\Http\Controllers\Api\SaveController;
use App\Http\Controllers\Api\UploadController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [RegisteredUserController::class, 'store']);
Route::post('/login', [AuthenticatedSessionController::class, 'store'])->middleware('throttle:login');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', CurrentUserController::class);
    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy']);
});

Route::get('/health', HealthController::class);

// Lane A: listings and photos
// Route binding skips soft-deleted rows. If the owner should still see a deleted listing,
// lane A needs ->withTrashed() on this route plus an owner check.
Route::get('/listings/{listing}', [ListingController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/listings', [ListingController::class, 'store']);
    Route::patch('/listings/{listing}', [ListingController::class, 'update']);
    Route::delete('/listings/{listing}', [ListingController::class, 'destroy']);
    Route::get('/me/listings', [MyListingController::class, 'index']);

    Route::post('/uploads', [UploadController::class, 'store'])->middleware('throttle:uploads');
    Route::get('/uploads/{upload}', [UploadController::class, 'show']);
    Route::get('/uploads/{upload}/image', [UploadController::class, 'image']);
    Route::post('/uploads/{upload}/detect', [UploadController::class, 'detect'])->middleware('throttle:detect');
    Route::post('/uploads/{upload}/publish', [UploadController::class, 'publish']);
});

// Lane B: discovery, profile, saves, messages and purchases
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/listings', [ListingFeedController::class, 'index']);
Route::get('/users/{user}', [PublicProfileController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    // The browser sends POST with _method=PATCH so that PHP can read the avatar file.
    Route::patch('/me/profile', [ProfileController::class, 'update']);

    Route::get('/me/saves', [SaveController::class, 'index']);
    Route::post('/listings/{listing}/save', [SaveController::class, 'store']);
    Route::delete('/listings/{listing}/save', [SaveController::class, 'destroy']);

    Route::get('/conversations', [ConversationController::class, 'index']);
    Route::post('/listings/{listing}/conversations', [ConversationController::class, 'store'])->middleware('throttle:messages');
    Route::get('/conversations/{conversation}', [ConversationController::class, 'show']);
    Route::post('/conversations/{conversation}/messages', [MessageController::class, 'store'])->middleware('throttle:messages');

    Route::get('/me/purchase-requests', [PurchaseRequestController::class, 'index']);
    Route::post('/listings/{listing}/purchase-requests', [PurchaseRequestController::class, 'store']);
    Route::patch('/purchase-requests/{purchaseRequest}', [PurchaseRequestController::class, 'update']);
});
