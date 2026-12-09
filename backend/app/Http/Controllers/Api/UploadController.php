<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUploadRequest;
use App\Http\Resources\UploadResource;
use App\Models\Upload;
use App\Services\QwenVision;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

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

    public function detect(Request $request, Upload $upload)
    {
        Gate::forUser($request->user())->authorize('update', $upload);

        // QwenVision reads a file path, and the photo may live in Supabase,
        // so copy it to a temporary file first.
        $tempPath = tempnam(sys_get_temp_dir(), 'shelfie-');

        try {
            file_put_contents($tempPath, Storage::disk('uploads')->get($upload->path));
            $items = app(QwenVision::class)->detect($tempPath);
        } catch (RuntimeException $problem) {
            // Qwen failed or timed out. Hand-drawn boxes are kept, so the seller can still publish.
            report($problem);
            $upload->update(['status' => 'detection_failed']);

            return response()->json(['message' => 'Item detection failed. Try again or draw the boxes yourself.'], 502);
        } finally {
            // Runs on success and failure alike.
            @unlink($tempPath);
        }

        DB::transaction(function () use ($upload, $items) {
            // A new run replaces Qwen's old suggestions but keeps boxes the seller drew.
            $upload->candidates()->where('source', 'qwen')->delete();

            foreach ($items as $item) {
                $upload->candidates()->create([
                    'label' => $item['label'],
                    'x' => $item['box']['x'],
                    'y' => $item['box']['y'],
                    'width' => $item['box']['width'],
                    'height' => $item['box']['height'],
                    'source' => 'qwen',
                ]);
            }

            $upload->update(['status' => 'detected']);
        });

        return new UploadResource($upload->load('candidates'));
    }

    public function publish(Upload $upload)
    {
        abort(501);
    }
}
