<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class PublicProfileController extends Controller
{
    public function show(User $user)
    {
        abort(501);
    }
}
