<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdatePurchaseRequestRequest;
use App\Http\Resources\PurchaseRequestResource;
use App\Models\Listing;
use App\Models\PurchaseRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class PurchaseRequestController extends Controller
{
    // GET /api/me/purchase-requests
    // Incoming: requests on my listings. Outgoing: requests I sent. Newest first.
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $incoming = PurchaseRequest::query()
            ->whereHas('listing', fn ($listing) => $listing->where('user_id', $userId))
            ->with(['listing.images', 'buyer'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $outgoing = PurchaseRequest::query()
            ->where('buyer_id', $userId)
            ->with(['listing.images', 'buyer'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'data' => [
                'incoming' => PurchaseRequestResource::collection($incoming)->resolve($request),
                'outgoing' => PurchaseRequestResource::collection($outgoing)->resolve($request),
            ],
        ]);
    }

    // POST /api/listings/{listing}/purchase-requests
    public function store(Request $request, Listing $listing)
    {
        // A hidden listing cannot be found by the public.
        abort_if($listing->is_hidden, 404);

        // The seller may not ask to buy their own listing: 403.
        Gate::authorize('create', [PurchaseRequest::class, $listing]);

        $buyerId = $request->user()->id;

        $purchaseRequest = DB::transaction(function () use ($listing, $buyerId) {
            // Lock the listing row so a sale happening at the same moment has to wait for us.
            $listing = Listing::lockForUpdate()->findOrFail($listing->id);

            abort_if($listing->status !== 'available', 409, 'This item is already sold.');

            $alreadyPending = $listing->purchaseRequests()
                ->where('buyer_id', $buyerId)
                ->where('status', 'pending')
                ->exists();
            abort_if($alreadyPending, 409, 'You already sent a request for this item.');

            // The buyer is always the signed-in user, never a value from the request.
            return $listing->purchaseRequests()->create(['buyer_id' => $buyerId]);
        });

        $purchaseRequest->load(['listing.images', 'buyer']);

        return (new PurchaseRequestResource($purchaseRequest))->response()->setStatusCode(201);
    }

    // PATCH /api/purchase-requests/{purchaseRequest}
    public function update(UpdatePurchaseRequestRequest $request, PurchaseRequest $purchaseRequest)
    {
        $status = $request->validated('status');

        // The buyer cancels. The seller accepts or declines. Anyone else gets 403.
        Gate::authorize($status === 'cancelled' ? 'cancel' : 'respond', $purchaseRequest);

        DB::transaction(function () use ($purchaseRequest, $status) {
            // Lock the listing row. If two answers arrive at once, the second waits here
            // until the first is saved, then sees the new state below. So an item sells only once.
            $listing = Listing::withTrashed()->lockForUpdate()->findOrFail($purchaseRequest->listing_id);

            // Read the request again now that we hold the lock.
            $purchaseRequest->refresh();
            abort_if($purchaseRequest->status !== 'pending', 409, 'This request was already answered.');

            if ($status === 'accepted') {
                abort_if($listing->status !== 'available' || $listing->trashed(), 409, 'This item is already sold.');

                $listing->update(['status' => 'sold']);

                // Everyone else who was waiting for this item is declined.
                $listing->purchaseRequests()
                    ->where('status', 'pending')
                    ->whereKeyNot($purchaseRequest->id)
                    ->update(['status' => 'declined']);
            }

            $purchaseRequest->update(['status' => $status]);
        });

        $purchaseRequest->load(['listing.images', 'buyer']);

        return new PurchaseRequestResource($purchaseRequest);
    }
}
