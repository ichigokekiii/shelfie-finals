<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class BcryptPassword implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            $fail('The password must be a string.');

            return;
        }

        if (strlen($value) > 72) {
            $fail('The password must be 72 bytes or fewer.');

            return;
        }

        if (str_contains($value, "\0")) {
            $fail('The password contains an unsupported character.');
        }
    }
}
