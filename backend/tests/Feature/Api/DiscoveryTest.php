<?php

use App\Models\Category;
use App\Models\Listing;
use App\Models\Save;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// The IDs in the "data" list of a JSON response, in order.
function feedIds($response): array
{
    return collect($response->json('data'))->pluck('id')->all();
}

// Categories

it('lists every category by name', function () {
    Category::factory()->create(['name' => 'Gadgets', 'slug' => 'gadgets']);
    Category::factory()->create(['name' => 'Books', 'slug' => 'books']);

    $this->getJson('/api/categories')
        ->assertOk()
        ->assertExactJson(['data' => [
            ['id' => Category::where('slug', 'books')->value('id'), 'name' => 'Books', 'slug' => 'books'],
            ['id' => Category::where('slug', 'gadgets')->value('id'), 'name' => 'Gadgets', 'slug' => 'gadgets'],
        ]]);
});

// Feed

it('shows only available listings that are not hidden or deleted', function () {
    $available = Listing::factory()->create();
    Listing::factory()->create(['status' => 'sold']);
    Listing::factory()->create(['is_hidden' => true]);
    Listing::factory()->create()->delete();

    expect(feedIds($this->getJson('/api/listings')->assertOk()))->toBe([$available->id]);
});

it('sorts the feed newest first by default', function () {
    $old = Listing::factory()->create(['created_at' => now()->subDay()]);
    $new = Listing::factory()->create(['created_at' => now()]);

    expect(feedIds($this->getJson('/api/listings')))->toBe([$new->id, $old->id]);
});

it('sorts the feed by price', function () {
    $mid = Listing::factory()->create(['price_centavos' => 2000]);
    $low = Listing::factory()->create(['price_centavos' => 1000]);
    $high = Listing::factory()->create(['price_centavos' => 3000]);

    expect(feedIds($this->getJson('/api/listings?sort=cheapest')))->toBe([$low->id, $mid->id, $high->id]);
    expect(feedIds($this->getJson('/api/listings?sort=priciest')))->toBe([$high->id, $mid->id, $low->id]);
});

it('searches the title and description', function () {
    $byTitle = Listing::factory()->create(['title' => 'Olympus camera', 'description' => 'Works']);
    $byDescription = Listing::factory()->create(['title' => 'Old thing', 'description' => 'A film CAMERA bag']);
    Listing::factory()->create(['title' => 'Kettle', 'description' => 'Boils water']);

    expect(feedIds($this->getJson('/api/listings?q=camera')))
        ->toEqualCanonicalizing([$byTitle->id, $byDescription->id]);
});

it('matches % and _ in the search literally', function () {
    $percent = Listing::factory()->create(['title' => '100% cotton shirt', 'description' => 'Soft']);
    $underscore = Listing::factory()->create(['title' => 'snake_case poster', 'description' => 'Print']);
    Listing::factory()->create(['title' => '100 cotton shirt', 'description' => 'Soft']);
    Listing::factory()->create(['title' => 'snakeXcase poster', 'description' => 'Print']);

    expect(feedIds($this->getJson('/api/listings?q='.urlencode('100%'))))->toBe([$percent->id]);
    expect(feedIds($this->getJson('/api/listings?q=snake_case')))->toBe([$underscore->id]);
    expect(feedIds($this->getJson('/api/listings?q='.urlencode('%'))))->toBe([$percent->id]);
});

it('rejects a max price below the min price', function () {
    $this->getJson('/api/listings?min_price=5000&max_price=1000')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('max_price');

    $this->getJson('/api/listings?min_price=1000&max_price=1000')->assertOk();
});

it('loads a full page of 24 listings with a bounded number of queries', function () {
    Listing::factory()->count(24)->create();

    DB::enableQueryLog();
    $response = $this->getJson('/api/listings')->assertOk()->assertJsonCount(24, 'data');
    $count = count(DB::getQueryLog());
    DB::disableQueryLog();

    // count + listings + one query per eager-loaded relationship, never one per listing.
    expect($count)->toBeLessThanOrEqual(8);
});

it('filters by category slug', function () {
    $books = Category::factory()->create(['slug' => 'books']);
    $book = Listing::factory()->for($books)->create();
    Listing::factory()->create();

    expect(feedIds($this->getJson('/api/listings?category=books')))->toBe([$book->id]);
});

it('filters by condition', function () {
    $new = Listing::factory()->create(['condition' => 'new']);
    Listing::factory()->create(['condition' => 'fair']);

    expect(feedIds($this->getJson('/api/listings?condition=new')))->toBe([$new->id]);
});

it('filters by price range in centavos', function () {
    Listing::factory()->create(['price_centavos' => 500]);
    $inRange = Listing::factory()->create(['price_centavos' => 1500]);
    Listing::factory()->create(['price_centavos' => 2500]);

    expect(feedIds($this->getJson('/api/listings?min_price=1000&max_price=2000')))->toBe([$inRange->id]);
});

it('pages the feed 24 at a time', function () {
    Listing::factory()->count(25)->create();

    $this->getJson('/api/listings')
        ->assertOk()
        ->assertJsonCount(24, 'data')
        ->assertJsonPath('meta.per_page', 24)
        ->assertJsonPath('meta.total', 25);
});

it('rejects bad feed filters with 422', function (string $query, string $field) {
    $this->getJson("/api/listings?$query")->assertUnprocessable()->assertJsonValidationErrors($field);
})->with([
    ['sort=random', 'sort'],
    ['condition=broken', 'condition'],
    ['category=no-such-category', 'category'],
    ['min_price=-1', 'min_price'],
    ['max_price=abc', 'max_price'],
]);

it('marks listings the signed-in member saved', function () {
    $member = User::factory()->create();
    $saved = Listing::factory()->create();
    Save::factory()->for($member)->for($saved)->create();
    Listing::factory()->create();

    $data = collect($this->actingAs($member, 'web')->getJson('/api/listings')->json('data'));

    expect($data->firstWhere('id', $saved->id)['is_saved'])->toBeTrue();
    expect($data->where('is_saved', true))->toHaveCount(1);
});

// Public profile

it('shows a public profile with only available listings', function () {
    $seller = User::factory()->create(['location' => 'Manila']);
    $available = Listing::factory()->for($seller, 'seller')->create();
    Listing::factory()->for($seller, 'seller')->create(['status' => 'sold']);
    Listing::factory()->for($seller, 'seller')->create(['is_hidden' => true]);
    Listing::factory()->create();

    $response = $this->getJson("/api/users/{$seller->id}")->assertOk();

    expect($response->json('data'))->toBe([
        'id' => $seller->id,
        'name' => $seller->name,
        'location' => 'Manila',
        'avatar_url' => null,
    ]);
    expect(collect($response->json('listings'))->pluck('id')->all())->toBe([$available->id]);
});

it('never shows an email or role on a public profile', function () {
    $seller = User::factory()->create();
    Listing::factory()->for($seller, 'seller')->create();

    $body = $this->getJson("/api/users/{$seller->id}")->assertOk()->getContent();

    expect($body)->not->toContain($seller->email)->not->toContain('"role"');
});

it('answers 404 for a missing user', function () {
    $this->getJson('/api/users/999999')->assertNotFound();
});
