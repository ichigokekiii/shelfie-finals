<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks POST /api/listings/{listing}/conversations: the buyer's first message.
class StoreConversationRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'max:2000'],
        ];
    }
}
