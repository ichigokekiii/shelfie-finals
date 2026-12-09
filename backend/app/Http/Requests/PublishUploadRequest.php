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

    // Friendly names for the messages. :position is the item's place in the list, from 1.
    public function attributes(): array
    {
        return [
            'items.*.title' => 'item :position title',
            'items.*.description' => 'item :position description',
            'items.*.condition' => 'item :position condition',
            'items.*.price_centavos' => 'item :position price',
            'items.*.category_id' => 'item :position category',
            'items.*.box' => 'item :position box',
            'items.*.box.x' => 'item :position box x',
            'items.*.box.y' => 'item :position box y',
            'items.*.box.width' => 'item :position box width',
            'items.*.box.height' => 'item :position box height',
        ];
    }

    // Laravel's default "required" text adds the word "field". Drop it for the item fields.
    public function messages(): array
    {
        return [
            'items.*.title.required' => 'The :attribute is required.',
            'items.*.description.required' => 'The :attribute is required.',
            'items.*.condition.required' => 'The :attribute is required.',
            'items.*.price_centavos.required' => 'The :attribute is required.',
            'items.*.category_id.required' => 'The :attribute is required.',
            'items.*.box.required' => 'The :attribute is required.',
            'items.*.box.x.required' => 'The :attribute is required.',
            'items.*.box.y.required' => 'The :attribute is required.',
            'items.*.box.width.required' => 'The :attribute is required.',
            'items.*.box.height.required' => 'The :attribute is required.',
        ];
    }

    // Checks that need two fields at once: each box must stay inside the photo,
    // and one suggested box may be published only once.
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $seenCandidates = [];

                foreach ((array) $this->input('items', []) as $index => $item) {
                    $candidateId = $item['candidate_id'] ?? null;

                    if (is_numeric($candidateId)) {
                        if (in_array((int) $candidateId, $seenCandidates, true)) {
                            $validator->errors()->add("items.$index.candidate_id", 'This detected item is already in the list.');
                        }
                        $seenCandidates[] = (int) $candidateId;
                    }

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
