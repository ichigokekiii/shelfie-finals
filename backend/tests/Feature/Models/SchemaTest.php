<?php

use App\Models\Category;
use App\Models\Conversation;
use App\Models\DetectionCandidate;
use App\Models\Listing;
use App\Models\ListingImage;
use App\Models\Message;
use App\Models\PurchaseRequest;
use App\Models\Save;
use App\Models\Upload;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

it('saves a row from every factory', function (string $model) {
    $row = $model::factory()->create();

    $this->assertModelExists($row);
})->with([
    Category::class,
    Listing::class,
    ListingImage::class,
    Upload::class,
    DetectionCandidate::class,
    Save::class,
    Conversation::class,
    Message::class,
    PurchaseRequest::class,
]);

it('seeds the six categories once, even when run again', function () {
    $this->seed(CategorySeeder::class);
    $this->seed(CategorySeeder::class);

    expect(Category::orderBy('id')->pluck('name', 'slug')->all())->toBe([
        'clothes' => 'Clothes',
        'books' => 'Books',
        'gadgets' => 'Gadgets',
        'home' => 'Home',
        'school' => 'School',
        'decor' => 'Decor',
    ]);
});

it('seeds the categories from the database seeder', function () {
    config(['shelfie.admin.email' => 'admin@test', 'shelfie.admin.password' => 'test-only-password']);

    $this->seed();

    $this->assertDatabaseCount('categories', 6);
});

it('shows only available listings that are not hidden or deleted', function () {
    $shown = Listing::factory()->create();
    Listing::factory()->create(['status' => 'sold']);
    Listing::factory()->create(['is_hidden' => true]);
    Listing::factory()->create()->delete();

    expect(Listing::visible()->pluck('id')->all())->toBe([$shown->id]);
});

it('links a listing to its seller, category and images in position order', function () {
    $seller = User::factory()->create();
    $listing = Listing::factory()->for($seller, 'seller')->create();
    ListingImage::factory()->for($listing)->create(['position' => 1]);
    ListingImage::factory()->for($listing)->create(['position' => 0]);
    Save::factory()->for($seller)->for($listing)->create();

    expect($listing->seller->is($seller))->toBeTrue()
        ->and($listing->category)->toBeInstanceOf(Category::class)
        ->and($listing->images->pluck('position')->all())->toBe([0, 1])
        ->and($seller->listings()->count())->toBe(1)
        ->and($seller->saves()->count())->toBe(1);
});

it('gives a new listing its defaults and never mass assigns is_hidden', function () {
    $listing = new Listing(['title' => 'Kettle', 'is_hidden' => true]);

    expect($listing->status)->toBe('available')
        ->and($listing->is_hidden)->toBeFalse();
});

it('keeps conversations and requests readable after a listing is soft deleted', function () {
    $conversation = Conversation::factory()->create();
    $request = PurchaseRequest::factory()->for($conversation->listing)->create();

    $conversation->listing->delete();

    expect($conversation->fresh()->listing)->not->toBeNull()
        ->and($request->fresh()->listing)->not->toBeNull();
});

it('rejects saving the same listing twice', function () {
    $save = Save::factory()->create();

    Save::factory()->create($save->only('user_id', 'listing_id'));
})->throws(UniqueConstraintViolationException::class);

it('rejects a second conversation for the same buyer and listing', function () {
    $conversation = Conversation::factory()->create();

    Conversation::factory()->create($conversation->only('listing_id', 'buyer_id'));
})->throws(UniqueConstraintViolationException::class);

it('allows only one pending purchase request per buyer and listing', function () {
    $first = PurchaseRequest::factory()->create(['status' => 'cancelled']);
    $pair = $first->only('listing_id', 'buyer_id');
    PurchaseRequest::factory()->create($pair);

    expect(fn () => PurchaseRequest::factory()->create($pair))
        ->toThrow(UniqueConstraintViolationException::class);
});

it('stores photos in local folders when SHELFIE_STORAGE is local', function (string $disk) {
    // Check the driver first, so a wrong config can never write to Supabase.
    expect(config("filesystems.disks.$disk.driver"))->toBe('local');

    $path = 'schema-test-'.uniqid().'.txt';
    Storage::disk($disk)->put($path, 'photo');

    expect(Storage::disk($disk)->get($path))->toBe('photo');

    Storage::disk($disk)->delete($path);
})->with(['uploads', 'supabase']);

it('gives published photos a public URL and keeps uploads private', function () {
    expect(config('filesystems.disks.supabase.driver'))->toBe('local')
        ->and(Storage::disk('supabase')->url('a.jpg'))->toEndWith('/storage/listing-photos/a.jpg')
        ->and(config('filesystems.disks.uploads.root'))->not->toContain('app/public')
        ->and(config('filesystems.disks.uploads'))->not->toHaveKey('url');
});

it('indexes the columns the feed filters on', function (string $column) {
    expect(Schema::hasIndex('listings', [$column]))->toBeTrue();
})->with(['category_id', 'status']);
