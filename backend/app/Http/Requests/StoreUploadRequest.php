<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks the room photo. Bad input gets a 422 before the controller runs.
class StoreUploadRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            // JPEG or PNG, at most 10 MB (Laravel counts in kilobytes). The pixel limit stops a
            // small file with huge dimensions from using all the memory when it is decoded.
            'photo' => ['required', 'image', 'mimes:jpeg,png', 'max:10240', 'dimensions:max_width=8000,max_height=8000'],
        ];
    }

    public function messages(): array
    {
        return [
            'photo.dimensions' => 'The photo is too large in pixels. Use one up to 8000 by 8000.',
        ];
    }
}
