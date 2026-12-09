<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks POST /api/conversations/{conversation}/messages.
class StoreMessageRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'max:2000'],
        ];
    }
}
