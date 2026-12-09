<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\PurchaseRequest;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class PurchaseRequestController extends Controller
{
    public function index()
    {
        abort(501);
    }

    public function store(Listing $listing)
    {
        abort(501);
    }

    public function update(PurchaseRequest $purchaseRequest)
    {
        abort(501);
    }
}
