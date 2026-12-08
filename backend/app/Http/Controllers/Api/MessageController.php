<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class MessageController extends Controller
{
    public function store(Conversation $conversation)
    {
        abort(501);
    }
}
