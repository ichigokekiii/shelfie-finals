<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class MessageController extends Controller
{
    // POST /api/conversations/{conversation}/messages
    public function store(StoreMessageRequest $request, Conversation $conversation)
    {
        // Only the buyer and the seller may write here: anyone else gets 403.
        Gate::authorize('view', $conversation);

        $message = DB::transaction(function () use ($request, $conversation) {
            $message = $conversation->messages()->create([
                'sender_id' => $request->user()->id,
                'body' => $request->validated('body'),
            ]);

            // Moves this conversation to the top of the inbox.
            $conversation->touch();

            return $message;
        });

        return (new MessageResource($message))->response()->setStatusCode(201);
    }
}
