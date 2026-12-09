<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ListingController extends Controller
{
    public function index(): View
    {
        // with() loads all sellers and categories up front, not one query per row.
        $listings = Listing::with(['seller', 'category'])->latest()->latest('id')->paginate(15);

        return view('admin.listings.index', ['listings' => $listings]);
    }

    public function hide(Listing $listing): RedirectResponse
    {
        // is_hidden is not fillable, so members cannot set it. forceFill() skips that guard.
        $listing->forceFill(['is_hidden' => true])->save();

        return back()->with('status', "Hid {$listing->title}.");
    }

    public function unhide(Listing $listing): RedirectResponse
    {
        $listing->forceFill(['is_hidden' => false])->save();

        return back()->with('status', "Unhid {$listing->title}.");
    }

    public function destroy(Listing $listing): RedirectResponse
    {
        [$hasHistory, $paths] = DB::transaction(function () use ($listing) {
            // lockForUpdate() makes other writes to this row wait until the transaction ends.
            $locked = Listing::lockForUpdate()->findOrFail($listing->id);

            if ($locked->conversations()->exists() || $locked->purchaseRequests()->exists()) {
                $locked->delete(); // A soft delete: the row stays, marked as deleted.

                return [true, []];
            }

            $paths = $locked->images()->pluck('path')->all();
            $locked->forceDelete(); // Removes the row for good.

            return [false, $paths];
        });

        // Files cannot be rolled back, so they go only after the database change is saved.
        // rescue() reports a storage error without failing the request.
        if ($paths) {
            rescue(fn () => Storage::disk('supabase')->delete($paths));
        }

        $message = "Deleted {$listing->title}.";

        if ($hasHistory) {
            $message .= ' Its message and purchase history is kept.';
        }

        return back()->with('status', $message);
    }
}
