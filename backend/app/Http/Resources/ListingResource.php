<?php

namespace App\Http\Resources;

use App\Models\ListingImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

// List queries must eager load category, images, seller and the viewer's saves,
// or each row runs its own queries:
// with(['category', 'images', 'seller', 'saves' => fn ($query) => $query->where('user_id', $viewerId)])
class ListingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Public routes have no auth middleware, so ask the Sanctum guard directly. Null for guests.
        $viewer = $request->user('sanctum');
        $isOwner = $viewer !== null && $this->seller->is($viewer);

        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'condition' => $this->condition,
            'price_centavos' => $this->price_centavos,
            'status' => $this->status,
            'category' => new CategoryResource($this->category),
            'images' => $this->images->map(fn (ListingImage $image) => [
                'url' => Storage::disk('supabase')->url($image->path),
                'position' => $image->position,
            ]),
            'seller' => new PublicUserResource($this->seller),
            'is_owner' => $isOwner,
            // Only the owner can see a hidden listing, so only the owner is told.
            'is_hidden' => $this->when($isOwner, fn () => (bool) $this->is_hidden),
            'is_saved' => $viewer !== null && $this->saves->contains('user_id', $viewer->id),
            'created_at' => $this->created_at->toIso8601ZuluString(),
        ];
    }
}
