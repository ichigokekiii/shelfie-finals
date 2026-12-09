<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PublishUploadRequest;
use App\Http\Requests\StoreUploadRequest;
use App\Http\Resources\ListingResource;
use App\Http\Resources\UploadResource;
use App\Models\Listing;
use App\Models\Upload;
use App\Services\QwenVision;
use GdImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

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

    // PublishUploadRequest already checked the owner and every item.
    public function publish(PublishUploadRequest $request, Upload $upload)
    {
        $key = $request->validated('idempotency_key');

        // The same request again (for example a retry after a lost connection):
        // return the listings it made, and create nothing.
        if ($upload->publish_key === $key) {
            return ListingResource::collection($this->publishedListings($upload, $request->user()->id));
        }

        if ($upload->status === 'published') {
            abort(409, 'This photo was already published.');
        }

        if (Upload::where('publish_key', $key)->exists()) {
            abort(409, 'This Idempotency-Key was already used for another photo.');
        }

        $photo = imagecreatefromstring(Storage::disk('uploads')->get($upload->path));
        abort_if($photo === false, 422, 'The photo could not be read.');

        $items = $request->validated('items');
        $cropPaths = [];

        try {
            // Save one cropped photo per item. They go on the public "supabase" disk.
            foreach ($items as $index => $item) {
                $cropPaths[$index] = 'listings/'.Str::uuid().'.jpg';
                Storage::disk('supabase')->put($cropPaths[$index], $this->cropToJpeg($photo, $item['box']));
            }

            DB::transaction(function () use ($request, $upload, $items, $cropPaths, $key) {
                // Lock the upload row, so two requests at the same moment cannot both publish it.
                $locked = Upload::whereKey($upload->id)->lockForUpdate()->first();
                abort_if($locked->status === 'published', 409, 'This photo was already published.');

                foreach ($items as $index => $item) {
                    // A box drawn by hand is kept as a "manual" candidate.
                    if (empty($item['candidate_id'])) {
                        $upload->candidates()->create([
                            'label' => $item['title'],
                            'x' => $item['box']['x'],
                            'y' => $item['box']['y'],
                            'width' => $item['box']['width'],
                            'height' => $item['box']['height'],
                            'source' => 'manual',
                        ]);
                    }

                    // The seller is the signed-in user. upload_id is not fillable, so set it directly.
                    $listing = $request->user()->listings()->make([
                        'title' => $item['title'],
                        'description' => $item['description'],
                        'condition' => $item['condition'],
                        'price_centavos' => $item['price_centavos'],
                        'category_id' => $item['category_id'],
                    ]);
                    $listing->upload_id = $upload->id;
                    $listing->save();

                    $listing->images()->create(['path' => $cropPaths[$index], 'position' => 0]);
                }

                $locked->update(['publish_key' => $key, 'status' => 'published']);
            });
        } catch (Throwable $problem) {
            // Nothing was saved in the database, so remove the crops too.
            Storage::disk('supabase')->delete(array_values($cropPaths));

            throw $problem;
        }

        return ListingResource::collection($this->publishedListings($upload, $request->user()->id))
            ->response()
            ->setStatusCode(201);
    }

    // Cuts one box out of the photo and returns it as JPEG bytes.
    // The box is in fractions (0 to 1), so multiply by the photo's size in pixels.
    private function cropToJpeg(GdImage $photo, array $box): string
    {
        $photoWidth = imagesx($photo);
        $photoHeight = imagesy($photo);

        $x = (int) round($box['x'] * $photoWidth);
        $y = (int) round($box['y'] * $photoHeight);
        // At least 1 pixel, and never past the photo's edge.
        $width = max(1, min((int) round($box['width'] * $photoWidth), $photoWidth - $x));
        $height = max(1, min((int) round($box['height'] * $photoHeight), $photoHeight - $y));

        $crop = imagecrop($photo, ['x' => $x, 'y' => $y, 'width' => $width, 'height' => $height]);

        ob_start();
        imagejpeg($crop, null, 85);

        return ob_get_clean();
    }

    // The listings made from this upload, loaded the way ListingResource needs them.
    private function publishedListings(Upload $upload, int $viewerId)
    {
        return Listing::where('upload_id', $upload->id)
            ->with([
                'category',
                'images',
                'seller',
                'saves' => fn ($query) => $query->where('user_id', $viewerId),
            ])
            ->orderBy('id')
            ->get();
    }
}
