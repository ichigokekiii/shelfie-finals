<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks the "create a listing" form. Bad input gets a 422 before the controller runs.
class StoreListingRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:5000'],
            'condition' => ['required', 'in:new,like_new,good,fair'],
            // Whole centavos. Postgres does not enforce "unsigned", so min:0 is needed.
            'price_centavos' => ['required', 'integer', 'min:0', 'max:2147483647'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            // JPEG or PNG, at most 10 MB (Laravel counts in kilobytes).
            'photo' => ['required', 'image', 'mimes:jpeg,png', 'max:10240'],
        ];
    }

    public function messages(): array
    {
        return [
            'price_centavos.max' => 'Price is too high.',
        ];
    }
}
