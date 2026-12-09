<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ListingResource;
use Illuminate\Http\Request;

// Lane A owns this file. See handoff/API-CONTRACT.md.
class MyListingController extends Controller
{
    // The signed-in seller's own listings, sold and hidden ones included, newest first.
    // Soft-deleted listings are left out automatically.
    public function index(Request $request)
    {
        $user = $request->user();

        $listings = $user->listings()
            ->with([
                'category',
                'images',
                'seller',
                'saves' => fn ($query) => $query->where('user_id', $user->id),
            ])
            ->latest()
            ->paginate(24);

        return ListingResource::collection($listings);
    }
}
