<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Listing;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class ConversationController extends Controller
{
    public function index()
    {
        abort(501);
    }

    public function store(Listing $listing)
    {
        abort(501);
    }

    public function show(Conversation $conversation)
    {
        abort(501);
    }
}
