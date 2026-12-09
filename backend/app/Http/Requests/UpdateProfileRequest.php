<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks POST /api/me/profile (sent with _method=PATCH). Every field is optional,
// so the browser can change only one of them. Email and role are not allowed here.
class UpdateProfileRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            // "sometimes": only checked when sent. When sent, it may not be blank.
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'location' => ['sometimes', 'nullable', 'string', 'max:255'],
            // max is in kilobytes: 10240 KB = 10 MB.
            'avatar' => ['sometimes', 'file', 'mimes:jpeg,png', 'max:10240'],
        ];
    }
}
