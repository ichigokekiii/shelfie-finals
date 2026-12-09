<?php

namespace App\Policies;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Auth\Access\Response;

// Who may see or change a listing. Laravel finds this class by its name.
class ListingPolicy
{
    // Anyone, even a guest (null), may see an available listing that is not hidden and
    // whose seller is not blocked (the same rule as Listing::visible()).
    // The owner may see their own listing in any state.
    // A member who bought it (has a conversation or a purchase request on it) may also
    // see it once it is sold, so their "View listing" link keeps working.
    // Anyone else gets 404, so they cannot even tell that it exists.
    public function view(?User $user, Listing $listing): Response
    {
        $sellerIsBlocked = $listing->seller->isBlocked();

        if ($listing->status === 'available' && ! $listing->is_hidden && ! $sellerIsBlocked) {
            return Response::allow();
        }

        if ($user === null) {
            return Response::denyAsNotFound();
        }

        if ($user->id === $listing->user_id) {
            return Response::allow();
        }

        $soldAndPublic = $listing->status === 'sold' && ! $listing->is_hidden && ! $sellerIsBlocked;

        return $soldAndPublic && $this->isBuyerOf($user, $listing)
            ? Response::allow()
            : Response::denyAsNotFound();
    }

    // True when the member started a conversation or sent a purchase request on the listing.
    private function isBuyerOf(User $user, Listing $listing): bool
    {
        return $listing->conversations()->where('buyer_id', $user->id)->exists()
            || $listing->purchaseRequests()->where('buyer_id', $user->id)->exists();
    }

    // Only the owner may change or delete a listing. Returning false gives a 403.
    public function update(User $user, Listing $listing): bool
    {
        return $user->id === $listing->user_id;
    }

    public function delete(User $user, Listing $listing): bool
    {
        return $user->id === $listing->user_id;
    }
}
