<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PublishUploadRequest;
use App\Http\Requests\StoreUploadRequest;
use App\Http\Resources\ListingResource;
use App\Http\Resources\UploadResource;
use App\Models\Listing;
use App\Models\Upload;
use App\Services\PhotoOrientation;
use App\Services\QwenVision;
use GdImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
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

        // A published upload is finished. Never overwrite its status.
        abort_if($upload->status === 'published', 409, 'This photo was already published.');

        // QwenVision reads a file path, and the photo may live in Supabase,
        // so copy it to a temporary file first.
        $tempPath = tempnam(sys_get_temp_dir(), 'shelfie-');

        try {
            file_put_contents($tempPath, Storage::disk('uploads')->get($upload->path));
            $items = app(QwenVision::class)->detect($tempPath);
        } catch (Throwable $problem) {
            // Qwen or the storage failed or timed out. Hand-drawn boxes are kept, so the seller can still publish.
            report($problem);
            $upload->update(['status' => 'detection_failed']);

            return response()->json(['message' => 'Item detection failed. Try again or draw the boxes yourself.'], 502);
        } finally {
            // Runs on success and failure alike.
            @unlink($tempPath);
        }

        DB::transaction(function () use ($upload, $items) {
            // Lock the row, so a publish that finishes at the same moment is not overwritten.
            $locked = Upload::whereKey($upload->id)->lockForUpdate()->first();
            abort_if($locked->status === 'published', 409, 'This photo was already published.');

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
            return $this->replay($upload, $request->user()->id);
        }

        if ($upload->status === 'published') {
            abort(409, 'This photo was already published.');
        }

        if (Upload::where('publish_key', $key)->where('id', '!=', $upload->id)->exists()) {
            abort(409, 'This Idempotency-Key was already used for another photo.');
        }

        $bytes = Storage::disk('uploads')->get($upload->path);
        // The @ hides GD's warning about bytes that are not an image. We answer 422 instead.
        $photo = @imagecreatefromstring($bytes);
        abort_if($photo === false, 422, 'The photo could not be read.');

        // Boxes are drawn on the upright photo, so turn a sideways phone photo upright first.
        $photo = PhotoOrientation::apply($photo, PhotoOrientation::read($bytes));

        $items = $request->validated('items');

        // Check every box before anything is saved, so a bad box never leaves crops behind.
        $pixelBoxes = [];
        foreach ($items as $index => $item) {
            $pixelBoxes[$index] = $this->pixelBox($photo, $item['box']);

            if ($pixelBoxes[$index] === null) {
                throw ValidationException::withMessages(["items.$index.box" => 'The box is too small to crop.']);
            }
        }

        $cropPaths = [];
        $replayed = false;

        try {
            // Save one cropped photo per item. They go on the public "supabase" disk.
            foreach ($items as $index => $item) {
                $jpeg = $this->cropToJpeg($photo, $pixelBoxes[$index]);

                if ($jpeg === null) {
                    throw ValidationException::withMessages(["items.$index.box" => 'The box could not be cropped.']);
                }

                $cropPaths[$index] = 'listings/'.Str::uuid().'.jpg';
                Storage::disk('supabase')->put($cropPaths[$index], $jpeg);
            }

            DB::transaction(function () use ($request, $upload, $items, $cropPaths, $key, &$replayed) {
                // Lock the upload row, so two requests at the same moment cannot both publish it.
                $locked = Upload::whereKey($upload->id)->lockForUpdate()->first();

                if ($locked->status === 'published') {
                    // The same key means a twin request just finished: replay it. Another key is a conflict.
                    abort_unless($locked->publish_key === $key, 409, 'This photo was already published.');
                    $replayed = true;

                    return;
                }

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

        if ($replayed) {
            // The twin request already made the listings. Drop the crops this one saved.
            Storage::disk('supabase')->delete(array_values($cropPaths));

            return $this->replay($upload, $request->user()->id);
        }

        return ListingResource::collection($this->publishedListings($upload, $request->user()->id))
            ->response()
            ->setStatusCode(201);
    }

    // The listings an earlier identical request made, with 200 instead of 201.
    private function replay(Upload $upload, int $viewerId)
    {
        return ListingResource::collection($this->publishedListings($upload, $viewerId));
    }

    // Turns a box in fractions (0 to 1) into whole pixels, never past the photo's edge.
    // Returns null when the box has no pixels left after rounding.
    private function pixelBox(GdImage $photo, array $box): ?array
    {
        $photoWidth = imagesx($photo);
        $photoHeight = imagesy($photo);

        $x = min((int) round($box['x'] * $photoWidth), $photoWidth - 1);
        $y = min((int) round($box['y'] * $photoHeight), $photoHeight - 1);
        $width = min((int) round($box['width'] * $photoWidth), $photoWidth - $x);
        $height = min((int) round($box['height'] * $photoHeight), $photoHeight - $y);

        if ($width < 1 || $height < 1) {
            return null;
        }

        return ['x' => $x, 'y' => $y, 'width' => $width, 'height' => $height];
    }

    // Copies one pixel box onto a white canvas and returns JPEG bytes.
    // JPEG has no transparency, so a PNG's see-through parts become white, not black.
    private function cropToJpeg(GdImage $photo, array $pixels): ?string
    {
        $canvas = imagecreatetruecolor($pixels['width'], $pixels['height']);

        if ($canvas === false) {
            return null;
        }

        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopy($canvas, $photo, 0, 0, $pixels['x'], $pixels['y'], $pixels['width'], $pixels['height']);

        ob_start();
        imagejpeg($canvas, null, 85);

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
