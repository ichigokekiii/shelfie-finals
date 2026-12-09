<?php

use App\Models\Conversation;
use App\Models\Listing;
use App\Models\ListingImage;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// Starting a conversation

it('starts a conversation with the first message', function () {
    $buyer = User::factory()->create();
    $seller = User::factory()->create(['location' => 'Manila']);
    $listing = Listing::factory()->for($seller, 'seller')->create(['title' => 'Camera', 'price_centavos' => 185000]);
    ListingImage::factory()->for($listing)->create(['path' => 'listings/camera.jpg', 'position' => 0]);

    $response = $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Still there?'])
        ->assertCreated();

    $conversation = Conversation::sole();
    expect($conversation)->listing_id->toBe($listing->id)->buyer_id->toBe($buyer->id);
    expect($conversation->messages()->sole())->sender_id->toBe($buyer->id)->body->toBe('Still there?');

    expect($response->json('data'))->toMatchArray([
        'id' => $conversation->id,
        'listing' => [
            'id' => $listing->id,
            'title' => 'Camera',
            'price_centavos' => 185000,
            'status' => 'available',
            'image_url' => Storage::disk('supabase')->url('listings/camera.jpg'),
        ],
        'other_user' => ['id' => $seller->id, 'name' => $seller->name, 'location' => 'Manila', 'avatar_url' => null],
    ]);
    expect($response->json('data.last_message.body'))->toBe('Still there?');
});

it('reuses the conversation for the same listing and buyer', function () {
    $buyer = User::factory()->create();
    $listing = Listing::factory()->create();

    $this->actingAs($buyer, 'web')->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hi'])->assertCreated();
    $response = $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hello again'])
        ->assertOk();

    expect(Conversation::count())->toBe(1);
    expect(Message::count())->toBe(2);
    expect($response->json('data.last_message.body'))->toBe('Hello again');
});

it('ignores a forged buyer or sender', function () {
    $buyer = User::factory()->create();
    $someoneElse = User::factory()->create();
    $listing = Listing::factory()->create();

    $this->actingAs($buyer, 'web')->postJson("/api/listings/{$listing->id}/conversations", [
        'body' => 'Hi',
        'buyer_id' => $someoneElse->id,
        'sender_id' => $someoneElse->id,
    ])->assertCreated();

    expect(Conversation::sole()->buyer_id)->toBe($buyer->id);
    expect(Message::sole()->sender_id)->toBe($buyer->id);
});

it('does not let the seller start a conversation on their own listing', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($listing->seller, 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hi'])
        ->assertForbidden();

    expect(Conversation::count())->toBe(0);
});

it('answers 404 when starting a conversation on a listing the public cannot see', function (array $state) {
    $listing = Listing::factory()->create($state);

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hi'])
        ->assertNotFound();
})->with([
    'sold' => [['status' => 'sold']],
    'hidden' => [['is_hidden' => true]],
]);

it('rejects a bad message with 422 and saves nothing', function (array $fields) {
    $listing = Listing::factory()->create();

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", $fields)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('body');

    expect(Conversation::count())->toBe(0);
})->with([
    'missing' => [[]],
    'only spaces' => [['body' => '   ']],
    'too long' => [['body' => str_repeat('a', 2001)]],
]);

// Inbox

it('lists my conversations as buyer and as seller, newest message first', function () {
    $me = User::factory()->create();
    $asBuyer = Conversation::factory()->for($me, 'buyer')->create(['updated_at' => now()->subHour()]);
    Message::factory()->for($asBuyer)->create(['body' => 'older']);
    $asSeller = Conversation::factory()->for(Listing::factory()->for($me, 'seller'))->create(['updated_at' => now()]);
    Message::factory()->for($asSeller)->create(['body' => 'first']);
    Message::factory()->for($asSeller)->create(['body' => 'newer']);
    Conversation::factory()->create();

    $response = $this->actingAs($me, 'web')->getJson('/api/conversations')->assertOk();

    expect(collect($response->json('data'))->pluck('id')->all())->toBe([$asSeller->id, $asBuyer->id]);
    $response->assertJsonPath('data.0.last_message.body', 'newer')
        ->assertJsonPath('data.0.other_user.id', $asSeller->buyer_id)
        ->assertJsonPath('data.1.other_user.id', $asBuyer->listing->user_id)
        ->assertJsonMissingPath('data.0.messages');
});

it('moves a conversation to the top when a message is sent', function () {
    $me = User::factory()->create();
    $first = Conversation::factory()->for($me, 'buyer')->create(['updated_at' => now()->subDay()]);
    $second = Conversation::factory()->for($me, 'buyer')->create(['updated_at' => now()->subHour()]);

    $this->actingAs($me, 'web')->postJson("/api/conversations/{$first->id}/messages", ['body' => 'Bump'])->assertCreated();

    $ids = collect($this->actingAs($me, 'web')->getJson('/api/conversations')->json('data'))->pluck('id')->all();
    expect($ids)->toBe([$first->id, $second->id]);
});

// One conversation

it('shows a conversation with its messages oldest first', function () {
    $conversation = Conversation::factory()->create();
    $seller = $conversation->listing->seller;
    $first = Message::factory()->for($conversation)->create(['sender_id' => $conversation->buyer_id, 'body' => 'Hi']);
    $second = Message::factory()->for($conversation)->create(['sender_id' => $seller->id, 'body' => 'Hello']);

    $this->actingAs($seller, 'web')
        ->getJson("/api/conversations/{$conversation->id}")
        ->assertOk()
        ->assertJsonPath('data.other_user.id', $conversation->buyer_id)
        ->assertJsonPath('data.last_message.body', 'Hello')
        ->assertJsonPath('data.messages', [
            ['id' => $first->id, 'body' => 'Hi', 'is_mine' => false, 'created_at' => $first->created_at->toIso8601ZuluString()],
            ['id' => $second->id, 'body' => 'Hello', 'is_mine' => true, 'created_at' => $second->created_at->toIso8601ZuluString()],
        ]);
});

it('lets the buyer and the seller open the conversation', function () {
    $conversation = Conversation::factory()->create();

    $this->actingAs($conversation->buyer, 'web')->getJson("/api/conversations/{$conversation->id}")->assertOk();
    $this->actingAs($conversation->listing->seller, 'web')->getJson("/api/conversations/{$conversation->id}")->assertOk();
});

it('still opens a conversation after the listing is sold or deleted', function () {
    $conversation = Conversation::factory()->create();
    $conversation->listing->update(['status' => 'sold']);
    $conversation->listing->delete();

    $this->actingAs($conversation->buyer, 'web')
        ->getJson("/api/conversations/{$conversation->id}")
        ->assertOk()
        ->assertJsonPath('data.listing.status', 'sold');
});

it('answers 403 to a third member', function () {
    $conversation = Conversation::factory()->create();
    $outsider = User::factory()->create();

    $this->actingAs($outsider, 'web')->getJson("/api/conversations/{$conversation->id}")->assertForbidden();
    $this->actingAs($outsider, 'web')
        ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => 'Hi'])
        ->assertForbidden();

    expect(Message::count())->toBe(0);
});

it('answers 404 for a missing conversation', function () {
    $this->actingAs(User::factory()->create(), 'web')->getJson('/api/conversations/999999')->assertNotFound();
});

// Sending a message

it('sends a message as the buyer or the seller', function () {
    $conversation = Conversation::factory()->create();
    $seller = $conversation->listing->seller;

    $this->actingAs($seller, 'web')
        ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => 'Yes, still here.'])
        ->assertCreated()
        ->assertJsonPath('data.body', 'Yes, still here.')
        ->assertJsonPath('data.is_mine', true);

    expect(Message::sole())->sender_id->toBe($seller->id)->conversation_id->toBe($conversation->id);
});

it('rejects a message over 2000 characters', function () {
    $conversation = Conversation::factory()->create();

    $this->actingAs($conversation->buyer, 'web')
        ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => str_repeat('a', 2001)])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('body');

    $this->actingAs($conversation->buyer, 'web')
        ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => str_repeat('a', 2000)])
        ->assertCreated();
});

it('answers 401 to a guest', function (string $method, string $url) {
    $conversation = Conversation::factory()->create();
    $url = str_replace(['{listing}', '{conversation}'], [$conversation->listing_id, $conversation->id], $url);

    $this->json($method, $url, ['body' => 'Hi'])->assertUnauthorized();
})->with([
    ['POST', '/api/listings/{listing}/conversations'],
    ['GET', '/api/conversations'],
    ['GET', '/api/conversations/{conversation}'],
    ['POST', '/api/conversations/{conversation}/messages'],
]);
