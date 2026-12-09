<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

// The Conversation shape in the API contract. Lane B owns this file.
// Load listing.images, listing.seller, buyer and messages (oldest first) before using it.
class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $listing = $this->listing;
        $firstImage = $listing->images->first();

        // The other person is the seller when I am the buyer, and the buyer when I am the seller.
        $otherUser = $this->buyer_id === $request->user()->id ? $listing->seller : $this->buyer;

        $lastMessage = $this->messages->last();

        return [
            'id' => $this->id,
            'listing' => [
                'id' => $listing->id,
                'title' => $listing->title,
                'price_centavos' => $listing->price_centavos,
                'status' => $listing->status,
                'image_url' => $firstImage ? Storage::disk('supabase')->url($firstImage->path) : null,
            ],
            'other_user' => new PublicUserResource($otherUser),
            'last_message' => $lastMessage ? [
                'body' => $lastMessage->body,
                'created_at' => $lastMessage->created_at->toIso8601ZuluString(),
            ] : null,
            // Only GET /api/conversations/{conversation} sends the whole message list.
            'messages' => $this->when(
                $request->route('conversation') !== null,
                fn () => MessageResource::collection($this->messages),
            ),
        ];
    }
}
