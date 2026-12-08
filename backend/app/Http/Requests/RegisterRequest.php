<?php

namespace App\Http\Requests;

use App\Rules\BcryptPassword;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $email = $this->input('email');

        if (is_string($email)) {
            $this->merge(['email' => Str::lower(trim($email))]);
        }
    }

    public function rules(): array
    {
        $adminEmail = Str::lower(trim((string) config('shelfie.admin.email')));

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['bail', 'required', 'string', 'email', 'max:255', Rule::notIn([$adminEmail]), 'unique:users'],
            'password' => ['bail', 'required', 'string', new BcryptPassword, 'confirmed', Password::defaults()],
        ];
    }

    public function messages(): array
    {
        return ['email.not_in' => 'This email is reserved.'];
    }
}
