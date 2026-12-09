<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

// The PurchaseRequest shape in the API contract. Lane B owns this file.
// Load listing.images and buyer before using it.
class PurchaseRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $listing = $this->listing;
        $firstImage = $listing->images->first();

        return [
            'id' => $this->id,
            'status' => $this->status,
            'listing' => [
                'id' => $listing->id,
                'title' => $listing->title,
                'price_centavos' => $listing->price_centavos,
                'status' => $listing->status,
                'image_url' => $firstImage ? Storage::disk('supabase')->url($firstImage->path) : null,
            ],
            'buyer' => new PublicUserResource($this->buyer),
            'created_at' => $this->created_at->toIso8601ZuluString(),
        ];
    }
}
