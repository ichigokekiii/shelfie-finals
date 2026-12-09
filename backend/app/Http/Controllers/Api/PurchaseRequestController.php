<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdatePurchaseRequestRequest;
use App\Http\Resources\PurchaseRequestResource;
use App\Models\Listing;
use App\Models\PurchaseRequest;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class PurchaseRequestController extends Controller
{
    // GET /api/me/purchase-requests
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        // with() loads the listing, its photos and the buyer in a few queries, not one per row.
        $query = PurchaseRequest::with(['listing.images', 'buyer'])->latest()->latest('id');

        // Incoming: other people asking to buy my listings.
        $incoming = (clone $query)->whereHas('listing', fn ($listing) => $listing->where('user_id', $userId))->get();
        // Outgoing: my own requests to buy.
        $outgoing = (clone $query)->where('buyer_id', $userId)->get();

        return response()->json([
            'data' => [
                'incoming' => PurchaseRequestResource::collection($incoming),
                'outgoing' => PurchaseRequestResource::collection($outgoing),
            ],
        ]);
    }

    // POST /api/listings/{listing}/purchase-requests
    public function store(Request $request, Listing $listing)
    {
        // A hidden listing is invisible to the public. (A deleted one already gave 404.)
        abort_if($listing->is_hidden, 404);

        // Same rule as conversations: a blocked seller's listing is invisible, so answer 404.
        $seller = $listing->seller;
        abort_if($seller->blocked_at !== null, 404);

        Gate::authorize('create', [PurchaseRequest::class, $listing]);

        try {
            $purchaseRequest = DB::transaction(function () use ($request, $listing) {
                // Lock the listing so it cannot be sold while we check it.
                $locked = Listing::lockForUpdate()->findOrFail($listing->id);

                abort_unless($locked->status === 'available', 409, 'This listing is already sold.');

                $alreadyPending = $locked->purchaseRequests()
                    ->where('buyer_id', $request->user()->id)
                    ->where('status', 'pending')
                    ->exists();
                abort_if($alreadyPending, 409, 'You already have a pending request for this listing.');

                $purchaseRequest = new PurchaseRequest;
                $purchaseRequest->listing_id = $locked->id;
                $purchaseRequest->buyer_id = $request->user()->id;
                $purchaseRequest->save();

                return $purchaseRequest;
            });
        } catch (UniqueConstraintViolationException) {
            // The database index is the last guard against two clicks at the same moment.
            abort(409, 'You already have a pending request for this listing.');
        }

        return (new PurchaseRequestResource($purchaseRequest->load(['listing.images', 'buyer'])))
            ->response()
            ->setStatusCode(201);
    }

    // PATCH /api/purchase-requests/{purchaseRequest}
    public function update(UpdatePurchaseRequestRequest $request, PurchaseRequest $purchaseRequest)
    {
        $status = $request->validated('status');

        // The seller accepts or declines. The buyer cancels. Anyone else, or the wrong
        // person with the wrong status, gets 403.
        Gate::authorize($status === 'cancelled' ? 'cancel' : 'respond', $purchaseRequest);

        DB::transaction(function () use ($purchaseRequest, $status) {
            // Lock the listing first (also when it is deleted), so two decisions queue up.
            $listing = Listing::withTrashed()->lockForUpdate()->findOrFail($purchaseRequest->listing_id);

            // Read the request again inside the lock: someone may have decided it already.
            $current = PurchaseRequest::findOrFail($purchaseRequest->id);
            abort_unless($current->status === 'pending', 409, 'This request was already decided.');

            if ($status === 'accepted') {
                abort_if($listing->trashed() || $listing->is_hidden, 409, 'This listing is no longer available.');
                abort_unless($listing->status === 'available', 409, 'This listing is already sold.');

                $listing->status = 'sold';
                $listing->save();

                // Every other waiting buyer is told no.
                PurchaseRequest::where('listing_id', $listing->id)
                    ->where('status', 'pending')
                    ->where('id', '!=', $current->id)
                    ->update(['status' => 'declined']);
            }

            $current->status = $status;
            $current->save();
        });

        return new PurchaseRequestResource($purchaseRequest->fresh(['listing.images', 'buyer']));
    }
}
