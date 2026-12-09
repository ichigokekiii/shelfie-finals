<?php

namespace App\Http\Resources;

use App\Models\DetectionCandidate;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// Lane A owns this file. The original photo is private, so this never shows its storage
// path. The browser fetches the photo through the owner-only image route instead.
class UploadResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'image_url' => "/api/uploads/{$this->id}/image",
            'candidates' => $this->candidates->map(fn (DetectionCandidate $candidate) => [
                'id' => $candidate->id,
                'label' => $candidate->label,
                'source' => $candidate->source,
                'box' => [
                    'x' => $candidate->x,
                    'y' => $candidate->y,
                    'width' => $candidate->width,
                    'height' => $candidate->height,
                ],
            ]),
        ];
    }
}
