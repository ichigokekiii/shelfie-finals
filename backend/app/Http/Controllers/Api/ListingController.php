<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreListingRequest;
use App\Http\Requests\UpdateListingRequest;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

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

    // UpdateListingRequest already checked that the signed-in user owns the listing.
    public function update(UpdateListingRequest $request, Listing $listing)
    {
        $oldPaths = $listing->images()->pluck('path')->all();
        $newPhotoPath = $request->hasFile('photo')
            ? $request->file('photo')->store('listings', 'supabase')
            : null;

        DB::transaction(function () use ($request, $listing, $newPhotoPath) {
            // Only validated fields, so user_id and is_hidden cannot be changed here.
            $listing->update($request->safe()->except('photo'));

            if ($newPhotoPath !== null) {
                $listing->images()->delete();
                $listing->images()->create(['path' => $newPhotoPath, 'position' => 0]);
            }
        });

        // Remove the old files only after the database change is saved.
        if ($newPhotoPath !== null) {
            Storage::disk('supabase')->delete($oldPaths);
        }

        return new ListingResource($this->loadForResource($listing, $request->user()->id));
    }

    public function destroy(Request $request, Listing $listing)
    {
        Gate::forUser($request->user())->authorize('delete', $listing);

        if ($listing->conversations()->exists() || $listing->purchaseRequests()->exists()) {
            // Soft delete: the row stays (with deleted_at set) so the history survives.
            $listing->delete();
        } else {
            // Nothing points at it, so remove the row for good and then its photo files.
            $paths = $listing->images()->pluck('path')->all();
            $listing->forceDelete();
            Storage::disk('supabase')->delete($paths);
        }

        return response()->noContent();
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
