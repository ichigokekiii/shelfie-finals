<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

// Load listing.images and buyer first, or each row runs its own queries:
// PurchaseRequest::with(['listing.images', 'buyer'])
class PurchaseRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $firstImage = $this->listing->images->first();

        return [
            'id' => $this->id,
            'status' => $this->status,
            'listing' => [
                'id' => $this->listing->id,
                'title' => $this->listing->title,
                'price_centavos' => $this->listing->price_centavos,
                'status' => $this->listing->status,
                'image_url' => $firstImage ? Storage::disk('supabase')->url($firstImage->path) : null,
            ],
            'buyer' => new PublicUserResource($this->buyer),
            'created_at' => $this->created_at->toIso8601ZuluString(),
        ];
    }
}
