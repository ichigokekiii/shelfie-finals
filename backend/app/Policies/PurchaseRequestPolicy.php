<?php

namespace App\Policies;

use App\Models\Listing;
use App\Models\PurchaseRequest;
use App\Models\User;

// Who may send and answer purchase requests. Laravel finds this policy by its name.
class PurchaseRequestPolicy
{
    // Anyone signed in may ask to buy, except the seller of the listing.
    public function create(User $user, Listing $listing): bool
    {
        return $listing->user_id !== $user->id;
    }

    // Only the seller may accept or decline.
    public function respond(User $user, PurchaseRequest $purchaseRequest): bool
    {
        return $purchaseRequest->listing->user_id === $user->id;
    }

    // Only the buyer may cancel their own request.
    public function cancel(User $user, PurchaseRequest $purchaseRequest): bool
    {
        return $purchaseRequest->buyer_id === $user->id;
    }
}
