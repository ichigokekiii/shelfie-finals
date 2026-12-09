<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks PATCH /api/purchase-requests/{id}. Who may send which status is decided by the policy.
class UpdatePurchaseRequestRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', 'in:accepted,declined,cancelled'],
        ];
    }
}
