<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryRequest extends FormRequest
{
    // Runs before the rules, so the slug made from the name can be validated too.
    protected function prepareForValidation(): void
    {
        $name = $this->input('name');

        if (is_string($name)) {
            // By default slug() spells "@" as "at". An empty dictionary turns that off.
            $this->merge(['slug' => Str::slug($name, dictionary: [])]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:50'],
            // When updating, the category being edited may keep its own slug.
            'slug' => ['required', Rule::unique('categories')->ignore($this->route('category'))],
        ];
    }

    public function messages(): array
    {
        return [
            'slug.required' => 'Use at least one letter or number.',
            'slug.unique' => 'A category with this name already exists.',
        ];
    }
}
