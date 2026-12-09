<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\Listing;
use App\Models\User;

// Who may start, read and write in a conversation. Laravel finds this policy by its name:
// ConversationPolicy belongs to the Conversation model.
class ConversationPolicy
{
    // Anyone signed in may ask about a listing, except its own seller.
    public function create(User $user, Listing $listing): bool
    {
        return $listing->user_id !== $user->id;
    }

    // Only the two people in the conversation: the buyer, and the seller of the listing.
    public function view(User $user, Conversation $conversation): bool
    {
        return $conversation->buyer_id === $user->id
            || $conversation->listing->user_id === $user->id;
    }
}
