<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Upload;

// Lane A owns this file. See handoff/API-CONTRACT.md.
class UploadController extends Controller
{
    public function store()
    {
        abort(501);
    }

    public function show(Upload $upload)
    {
        abort(501);
    }

    public function image(Upload $upload)
    {
        abort(501);
    }

    public function detect(Upload $upload)
    {
        abort(501);
    }

    public function publish(Upload $upload)
    {
        abort(501);
    }
}
