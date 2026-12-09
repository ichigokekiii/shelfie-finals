<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUploadRequest;
use App\Http\Resources\UploadResource;
use App\Models\Upload;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

// Lane A owns this file. See handoff/API-CONTRACT.md.
class UploadController extends Controller
{
    public function store(StoreUploadRequest $request)
    {
        // The private "uploads" disk has no public address.
        $path = $request->file('photo')->store('rooms', 'uploads');

        // Creating through the user's relationship sets user_id to the signed-in user.
        $upload = $request->user()->uploads()->create(['path' => $path]);

        return (new UploadResource($upload->load('candidates')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Upload $upload)
    {
        Gate::forUser($request->user())->authorize('view', $upload);

        return new UploadResource($upload->load('candidates'));
    }

    // Sends the private photo's bytes to its owner, for the item selector screen.
    public function image(Request $request, Upload $upload)
    {
        Gate::forUser($request->user())->authorize('view', $upload);

        abort_unless(Storage::disk('uploads')->exists($upload->path), 404);

        return Storage::disk('uploads')->response($upload->path);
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
