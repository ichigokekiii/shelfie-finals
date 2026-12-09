<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\User;

// Only the two people in a conversation may read it or write to it:
// the buyer who started it and the seller who owns the listing.
class ConversationPolicy
{
    public function view(User $user, Conversation $conversation): bool
    {
        return $user->id === $conversation->buyer_id
            || $user->id === $conversation->listing->user_id;
    }

    public function sendMessage(User $user, Conversation $conversation): bool
    {
        return $this->view($user, $conversation);
    }
}
