<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMessageRequest;
use App\Http\Resources\ConversationResource;
use App\Models\Conversation;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class ConversationController extends Controller
{
    // GET /api/conversations
    // Conversations where I am the buyer or the seller, newest message first.
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $conversations = Conversation::query()
            ->where(function ($where) use ($userId) {
                $where->where('buyer_id', $userId)
                    ->orWhereHas('listing', fn ($listing) => $listing->where('user_id', $userId));
            })
            ->with([
                'listing.images',
                'listing.seller',
                'buyer',
                // Only the newest message is needed for the preview.
                'messages' => fn ($messages) => $messages->latest('id')->limit(1),
            ])
            // Sending a message touches the conversation, so updated_at is the time of the newest message.
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get();

        return ConversationResource::collection($conversations);
    }

    // POST /api/listings/{listing}/conversations
    // Starts a conversation with its first message, or adds the message to the existing one.
    public function store(StoreMessageRequest $request, Listing $listing)
    {
        // A sold or hidden listing cannot be found by the public.
        abort_unless($listing->status === 'available' && ! $listing->is_hidden, 404);

        // The seller may not message themselves about their own listing: 403.
        Gate::authorize('create', [Conversation::class, $listing]);

        $user = $request->user();

        // Both writes succeed together or not at all.
        $conversation = DB::transaction(function () use ($request, $listing, $user) {
            // One conversation per listing and buyer. createOrFirst finds the existing one,
            // and the unique (listing_id, buyer_id) index stops a duplicate.
            $conversation = $listing->conversations()->createOrFirst(['buyer_id' => $user->id]);

            // The sender is always the signed-in user, never a value from the request.
            $conversation->messages()->create([
                'sender_id' => $user->id,
                'body' => $request->validated('body'),
            ]);
            $conversation->touch();

            return $conversation;
        });

        $conversation->load([
            'listing.images',
            'listing.seller',
            'buyer',
            'messages' => fn ($messages) => $messages->latest('id')->limit(1),
        ]);

        // 201 for a new conversation, 200 when the message went into an existing one.
        return (new ConversationResource($conversation))
            ->response()
            ->setStatusCode($conversation->wasRecentlyCreated ? 201 : 200);
    }

    // GET /api/conversations/{conversation}
    public function show(Conversation $conversation)
    {
        // Only the buyer and the seller: anyone else gets 403.
        Gate::authorize('view', $conversation);

        $conversation->load([
            'listing.images',
            'listing.seller',
            'buyer',
            'messages' => fn ($messages) => $messages->oldest('id'),
        ]);

        return new ConversationResource($conversation);
    }
}
