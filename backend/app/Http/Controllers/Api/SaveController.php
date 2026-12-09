<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use Illuminate\Http\Request;

// Lane B owns this file. See handoff/API-CONTRACT.md.
// Saves are private: every query here is limited to the signed-in member's own rows.
class SaveController extends Controller
{
    // GET /api/me/saves
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        // Only my saved listings that the public can still see (not sold, hidden or deleted).
        $listings = Listing::visible()
            ->whereHas('saves', fn ($saves) => $saves->where('user_id', $userId))
            ->with([
                'category',
                'images',
                'seller',
                'saves' => fn ($saves) => $saves->where('user_id', $userId),
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(24);

        return ListingResource::collection($listings);
    }

    // POST /api/listings/{listing}/save
    public function store(Request $request, Listing $listing)
    {
        // A sold or hidden listing cannot be found by the public, so it cannot be saved.
        // firstOrFail() answers 404 when visible() filters the listing out.
        Listing::visible()->whereKey($listing->id)->firstOrFail();

        // createOrFirst inserts the row, or finds it if it already exists.
        // The unique (user_id, listing_id) index in the database means it can never be duplicated,
        // even when two clicks arrive at the same time.
        $request->user()->saves()->createOrFirst(['listing_id' => $listing->id]);

        return response()->noContent();
    }

    // DELETE /api/listings/{listing}/save
    public function destroy(Request $request, Listing $listing)
    {
        // Deleting through the user's own saves() means nobody can remove another member's save.
        $request->user()->saves()->where('listing_id', $listing->id)->delete();

        return response()->noContent();
    }
}
