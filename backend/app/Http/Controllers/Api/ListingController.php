<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreListingRequest;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Lane A owns this file. See handoff/API-CONTRACT.md.
class ListingController extends Controller
{
    public function show(Request $request, Listing $listing)
    {
        // A public route, so the viewer may be a guest (null).
        $viewer = $request->user('sanctum');

        Gate::forUser($viewer)->authorize('view', $listing);

        return new ListingResource($this->loadForResource($listing, $viewer?->id));
    }

    public function store(StoreListingRequest $request)
    {
        $photoPath = $request->file('photo')->store('listings', 'supabase');

        // Creating through the user's relationship sets user_id to the signed-in user,
        // so a user_id sent by the browser is never used.
        $listing = DB::transaction(function () use ($request, $photoPath) {
            $listing = $request->user()->listings()->create($request->safe()->except('photo'));
            $listing->images()->create(['path' => $photoPath, 'position' => 0]);

            return $listing;
        });

        return (new ListingResource($this->loadForResource($listing, $request->user()->id)))
            ->response()
            ->setStatusCode(201);
    }

    public function update(Listing $listing)
    {
        abort(501);
    }

    public function destroy(Listing $listing)
    {
        abort(501);
    }

    // Load what ListingResource shows, with only the viewer's own save.
    private function loadForResource(Listing $listing, ?int $viewerId): Listing
    {
        return $listing->load([
            'category',
            'images',
            'seller',
            'saves' => fn ($query) => $query->where('user_id', $viewerId),
        ]);
    }
}
