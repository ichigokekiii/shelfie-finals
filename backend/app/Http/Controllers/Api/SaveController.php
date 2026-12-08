<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Listing;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class SaveController extends Controller
{
    public function index()
    {
        abort(501);
    }

    public function store(Listing $listing)
    {
        abort(501);
    }

    public function destroy(Listing $listing)
    {
        abort(501);
    }
}
