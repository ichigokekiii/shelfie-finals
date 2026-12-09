<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

// Checks the "publish these items" request. Item errors use dotted names,
// such as items.0.price_centavos.
class PublishUploadRequest extends FormRequest
{
    // Runs before the rules, so another member gets 403.
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('upload'));
    }

    // The key arrives as a header. Copy it into the input so the rules below can check it.
    protected function prepareForValidation(): void
    {
        $this->merge(['idempotency_key' => $this->header('Idempotency-Key')]);
    }

    public function rules(): array
    {
        return [
            'idempotency_key' => ['required', 'string', 'max:255'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*' => ['array'],
            // A suggested box must belong to this upload. Leave it out for a hand-drawn box.
            'items.*.candidate_id' => [
                'nullable',
                'integer',
                Rule::exists('detection_candidates', 'id')->where('upload_id', $this->route('upload')->id),
            ],
            // Box numbers are fractions of the photo, from 0 to 1.
            'items.*.box' => ['required', 'array'],
            'items.*.box.x' => ['required', 'numeric', 'min:0', 'max:1'],
            'items.*.box.y' => ['required', 'numeric', 'min:0', 'max:1'],
            'items.*.box.width' => ['required', 'numeric', 'gt:0', 'max:1'],
            'items.*.box.height' => ['required', 'numeric', 'gt:0', 'max:1'],
            'items.*.title' => ['required', 'string', 'max:255'],
            'items.*.description' => ['required', 'string', 'max:5000'],
            'items.*.condition' => ['required', 'in:new,like_new,good,fair'],
            'items.*.price_centavos' => ['required', 'integer', 'min:0', 'max:2147483647'],
            'items.*.category_id' => ['required', 'integer', 'exists:categories,id'],
        ];
    }

    // Checks that need two fields at once: each box must stay inside the photo.
    public function after(): array
    {
        return [
            function (Validator $validator) {
                foreach ((array) $this->input('items', []) as $index => $item) {
                    $box = $item['box'] ?? null;

                    if (! is_array($box) || ! is_numeric($box['x'] ?? null) || ! is_numeric($box['y'] ?? null)
                        || ! is_numeric($box['width'] ?? null) || ! is_numeric($box['height'] ?? null)) {
                        continue; // The rules above already report a missing number.
                    }

                    // The small extra allows for rounding, such as 0.1 + 0.9.
                    if ($box['x'] + $box['width'] > 1.0001 || $box['y'] + $box['height'] > 1.0001) {
                        $validator->errors()->add("items.$index.box", 'The box must stay inside the photo.');
                    }
                }
            },
        ];
    }
}
