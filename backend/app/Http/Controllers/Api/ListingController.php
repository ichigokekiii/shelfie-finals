<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Listing;

// Lane A owns this file. See handoff/API-CONTRACT.md.
class ListingController extends Controller
{
    public function show(Listing $listing)
    {
        abort(501);
    }

    public function store()
    {
        abort(501);
    }

    public function update(Listing $listing)
    {
        abort(501);
    }

    public function destroy(Listing $listing)
    {
        abort(501);
    }
}
