<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreConversationRequest;
use App\Http\Resources\ConversationResource;
use App\Models\Conversation;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class ConversationController extends Controller
{
    // GET /api/conversations: every chat where I am the buyer or the seller.
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $conversations = Conversation::query()
            ->where(function ($query) use ($userId) {
                $query->where('buyer_id', $userId)
                    ->orWhereHas('listing', fn ($listing) => $listing->where('user_id', $userId));
            })
            ->with(['listing.images', 'listing.seller', 'buyer', 'latestMessage'])
            ->withMax('messages', 'created_at')
            ->orderByDesc('messages_max_created_at')
            ->orderByDesc('id')
            ->get();

        return ConversationResource::collection($conversations);
    }

    // POST /api/listings/{listing}/conversations
    public function store(StoreConversationRequest $request, Listing $listing)
    {
        // Sold, hidden and deleted listings cannot be found by the public.
        abort_unless(Listing::visible()->whereKey($listing->id)->exists(), 404);
        // A seller cannot start a chat with themselves.
        abort_if($listing->user_id === $request->user()->id, 403);

        // Both writes succeed together or not at all.
        $conversation = DB::transaction(function () use ($request, $listing) {
            // One conversation per listing and buyer: reuse it when it already exists.
            $conversation = $listing->conversations()->createOrFirst(['buyer_id' => $request->user()->id]);

            $message = $conversation->messages()->make(['body' => $request->validated('body')]);
            $message->sender_id = $request->user()->id;
            $message->save();

            return $conversation;
        });

        $conversation->load(['listing.images', 'listing.seller', 'buyer', 'latestMessage', 'messages']);

        return (new ConversationResource($conversation))
            ->response()
            ->setStatusCode($conversation->wasRecentlyCreated ? 201 : 200);
    }

    // GET /api/conversations/{conversation}
    public function show(Conversation $conversation)
    {
        Gate::authorize('view', $conversation);

        $conversation->load([
            'listing.images',
            'listing.seller',
            'buyer',
            'latestMessage',
            'messages' => fn ($messages) => $messages->orderBy('created_at')->orderBy('id'),
        ]);

        return new ConversationResource($conversation);
    }
}
