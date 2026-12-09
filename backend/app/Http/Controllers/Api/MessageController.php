<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use Illuminate\Support\Facades\Gate;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class MessageController extends Controller
{
    // POST /api/conversations/{conversation}/messages
    public function store(StoreMessageRequest $request, Conversation $conversation)
    {
        // The policy answers 403 unless the user is the buyer or the listing's seller.
        Gate::authorize('sendMessage', $conversation);

        $message = $conversation->messages()->make(['body' => $request->validated('body')]);
        $message->sender_id = $request->user()->id;
        $message->save();

        return (new MessageResource($message))->response()->setStatusCode(201);
    }
}
