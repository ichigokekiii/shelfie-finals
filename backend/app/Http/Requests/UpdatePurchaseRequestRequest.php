<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

// Checks PATCH /api/purchase-requests/{purchaseRequest}.
// The seller sends accepted or declined. The buyer sends cancelled.
class UpdatePurchaseRequestRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', 'in:accepted,declined,cancelled'],
        ];
    }
}
