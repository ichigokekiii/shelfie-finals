<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks the "edit a listing" form. "sometimes" means: check the field only if it was sent,
// so the owner can change one field at a time.
class UpdateListingRequest extends FormRequest
{
    // Runs before rules(), so another member gets 403 even if the input is also bad.
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('listing'));
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'required', 'string', 'max:5000'],
            'condition' => ['sometimes', 'required', 'in:new,like_new,good,fair'],
            'price_centavos' => ['sometimes', 'required', 'integer', 'min:0', 'max:2147483647'],
            'category_id' => ['sometimes', 'required', 'integer', 'exists:categories,id'],
            'status' => ['sometimes', 'required', 'in:available,sold'],
            'photo' => ['sometimes', 'required', 'image', 'mimes:jpeg,png', 'max:10240'],
        ];
    }

    public function messages(): array
    {
        return [
            'price_centavos.max' => 'Price is too high.',
        ];
    }
}
