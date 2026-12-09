<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// The text is returned exactly as stored. React escapes it when it shows it.
class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,
            'is_mine' => $this->sender_id === $request->user()->id,
            'created_at' => $this->created_at->toIso8601ZuluString(),
        ];
    }
}
