<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks a message body. Used to start a conversation and to send a message in one.
// Laravel trims the text first, so a body of only spaces counts as missing.
class StoreMessageRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'body' => ['required', 'string', 'max:2000'],
        ];
    }
}
