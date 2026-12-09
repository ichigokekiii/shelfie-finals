<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks the room photo. Bad input gets a 422 before the controller runs.
class StoreUploadRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            // JPEG or PNG, at most 10 MB (Laravel counts in kilobytes).
            'photo' => ['required', 'image', 'mimes:jpeg,png', 'max:10240'],
        ];
    }
}
