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
    // Any other listing is only for its owner. Others get 404, so they cannot even tell
    // that it exists.
    public function view(?User $user, Listing $listing): Response
    {
        if ($listing->status === 'available' && ! $listing->is_hidden && ! $listing->seller->isBlocked()) {
            return Response::allow();
        }

        return $user !== null && $user->id === $listing->user_id
            ? Response::allow()
            : Response::denyAsNotFound();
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
