<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

// Load these first, or each row runs its own queries:
// with(['listing.images', 'listing.seller', 'buyer', 'latestMessage'])
// `messages` only appears when it was loaded (the single conversation and the first message).
class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $viewerId = $request->user()->id;
        $listing = $this->listing;

        // The person on the other side of the chat.
        $otherUser = $viewerId === $this->buyer_id ? $listing->seller : $this->buyer;
        $firstImage = $listing->images->first();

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
            'last_message' => $this->latestMessage ? [
                'body' => $this->latestMessage->body,
                'created_at' => $this->latestMessage->created_at->toIso8601ZuluString(),
            ] : null,
            'messages' => MessageResource::collection($this->whenLoaded('messages')),
        ];
    }
}
