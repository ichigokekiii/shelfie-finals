<?php

use App\Models\Conversation;
use App\Models\Listing;
use App\Models\ListingImage;
use App\Models\Message;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withHeader('Origin', 'http://localhost:5173');
});

// Conversations

it('starts a conversation with a first message', function () {
    $listing = Listing::factory()->create();
    $buyer = User::factory()->create();
    ListingImage::factory()->create(['listing_id' => $listing->id]);

    $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Still there?'])
        ->assertCreated()
        ->assertJsonPath('data.listing.id', $listing->id)
        ->assertJsonPath('data.other_user.id', $listing->user_id)
        ->assertJsonPath('data.last_message.body', 'Still there?')
        ->assertJsonPath('data.messages.0.body', 'Still there?')
        ->assertJsonPath('data.messages.0.is_mine', true)
        ->assertJsonMissingPath('data.other_user.email');

    expect(Conversation::count())->toBe(1)->and(Message::count())->toBe(1);
});

it('reuses the existing conversation and adds the new message', function () {
    $listing = Listing::factory()->create();
    $buyer = User::factory()->create();
    $conversation = Conversation::factory()->create(['listing_id' => $listing->id, 'buyer_id' => $buyer->id]);

    $this->actingAs($buyer, 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Second try'])
        ->assertOk()
        ->assertJsonPath('data.id', $conversation->id)
        ->assertJsonPath('data.last_message.body', 'Second try');

    expect(Conversation::count())->toBe(1)->and($conversation->messages()->count())->toBe(1);
});

it('stores the text exactly as typed', function () {
    $listing = Listing::factory()->create();

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => '<b>Hi</b> & bye'])
        ->assertCreated()
        ->assertJsonPath('data.last_message.body', '<b>Hi</b> & bye');
});

it('refuses a seller who messages their own listing', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($listing->seller, 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hello me'])
        ->assertForbidden();

    expect(Conversation::count())->toBe(0);
});

it('answers 404 when the listing is not visible', function (array $state) {
    $listing = Listing::factory()->create($state);

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hello'])
        ->assertNotFound();
})->with([
    'sold' => [['status' => 'sold']],
    'hidden' => [['is_hidden' => true]],
]);

it('answers 404 when the listing is deleted', function () {
    $listing = Listing::factory()->create();
    $listing->delete();

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hello'])
        ->assertNotFound();
});

it('answers 422 to a missing, blank or too long first message', function (mixed $body) {
    $listing = Listing::factory()->create();

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson("/api/listings/{$listing->id}/conversations", ['body' => $body])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('body');
})->with([null, '', '   ', 'tooLong' => fn () => str_repeat('a', 2001)]);

it('answers 401 to a guest', function () {
    $listing = Listing::factory()->create();

    $this->postJson("/api/listings/{$listing->id}/conversations", ['body' => 'Hi'])->assertUnauthorized();
    $this->getJson('/api/conversations')->assertUnauthorized();
    $this->getJson('/api/conversations/'.Conversation::factory()->create()->id)->assertUnauthorized();
});

// Inbox

it('lists my conversations as buyer and as seller, newest message first', function () {
    $me = User::factory()->create();
    $asBuyer = Conversation::factory()->create(['buyer_id' => $me->id]);
    $asSeller = Conversation::factory()->create([
        'listing_id' => Listing::factory()->create(['user_id' => $me->id])->id,
    ]);
    $someoneElses = Conversation::factory()->create();

    Message::factory()->create(['conversation_id' => $asBuyer->id, 'created_at' => Carbon::parse('2026-12-09 09:00')]);
    Message::factory()->create(['conversation_id' => $asSeller->id, 'created_at' => Carbon::parse('2026-12-09 10:00')]);
    Message::factory()->create(['conversation_id' => $someoneElses->id]);

    $response = $this->actingAs($me, 'web')->getJson('/api/conversations')->assertOk();

    expect(collect($response->json('data'))->pluck('id')->all())->toBe([$asSeller->id, $asBuyer->id]);
    $response->assertJsonPath('data.0.other_user.id', $asSeller->buyer_id)
        ->assertJsonPath('data.1.other_user.id', $asBuyer->listing->user_id)
        ->assertJsonMissingPath('data.0.messages');
});

it('still lists a conversation whose listing was soft deleted', function () {
    $conversation = Conversation::factory()->create();
    Message::factory()->create(['conversation_id' => $conversation->id]);
    $conversation->listing->delete();

    $this->actingAs($conversation->buyer, 'web')
        ->getJson('/api/conversations')
        ->assertOk()
        ->assertJsonCount(1, 'data');

    $this->actingAs($conversation->listing->seller, 'web')
        ->getJson('/api/conversations')
        ->assertJsonCount(1, 'data');
});

it('loads the inbox with a fixed number of queries', function () {
    $me = User::factory()->create();
    foreach (range(1, 5) as $i) {
        $conversation = Conversation::factory()->create(['buyer_id' => $me->id]);
        Message::factory()->create(['conversation_id' => $conversation->id]);
    }

    $this->actingAs($me, 'web');
    DB::enableQueryLog();
    $this->getJson('/api/conversations')->assertOk()->assertJsonCount(5, 'data');

    expect(count(DB::getQueryLog()))->toBeLessThan(12);
});

// One conversation

it('shows a conversation with its messages oldest first and is_mine', function () {
    $conversation = Conversation::factory()->create();
    $seller = $conversation->listing->seller;
    Message::factory()->create([
        'conversation_id' => $conversation->id, 'sender_id' => $seller->id,
        'body' => 'second', 'created_at' => Carbon::parse('2026-12-09 10:00'),
    ]);
    Message::factory()->create([
        'conversation_id' => $conversation->id, 'sender_id' => $conversation->buyer_id,
        'body' => 'first', 'created_at' => Carbon::parse('2026-12-09 09:00'),
    ]);

    $this->actingAs($seller, 'web')
        ->getJson("/api/conversations/{$conversation->id}")
        ->assertOk()
        ->assertJsonPath('data.other_user.id', $conversation->buyer_id)
        ->assertJsonPath('data.last_message.body', 'second')
        ->assertJsonPath('data.messages.0.body', 'first')
        ->assertJsonPath('data.messages.0.is_mine', false)
        ->assertJsonPath('data.messages.1.body', 'second')
        ->assertJsonPath('data.messages.1.is_mine', true);
});

it('lets a third member neither read nor write a conversation', function () {
    $conversation = Conversation::factory()->create();
    $stranger = User::factory()->create();

    $this->actingAs($stranger, 'web')->getJson("/api/conversations/{$conversation->id}")->assertForbidden();
    $this->actingAs($stranger, 'web')
        ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => 'Hi'])
        ->assertForbidden();

    expect(Message::count())->toBe(0);
});

it('answers 404 to a conversation that does not exist', function () {
    $this->actingAs(User::factory()->create(), 'web')->getJson('/api/conversations/999')->assertNotFound();
});

// Messages

it('lets the buyer and the seller post messages', function () {
    $conversation = Conversation::factory()->create();

    foreach ([$conversation->buyer, $conversation->listing->seller] as $member) {
        $this->actingAs($member, 'web')
            ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => 'Hello there'])
            ->assertCreated()
            ->assertJsonPath('data.body', 'Hello there')
            ->assertJsonPath('data.is_mine', true);
    }

    expect($conversation->messages()->count())->toBe(2);
    expect($conversation->messages()->first()->sender_id)->toBe($conversation->buyer_id);
});

it('accepts a message of exactly 2000 characters', function () {
    $conversation = Conversation::factory()->create();

    $this->actingAs($conversation->buyer, 'web')
        ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => str_repeat('a', 2000)])
        ->assertCreated();
});

it('answers 422 to a missing, blank or too long message', function (mixed $body) {
    $conversation = Conversation::factory()->create();

    $this->actingAs($conversation->buyer, 'web')
        ->postJson("/api/conversations/{$conversation->id}/messages", ['body' => $body])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('body');
})->with([null, '', '   ', 'tooLong' => fn () => str_repeat('a', 2001)]);

it('answers 401 to a guest posting a message', function () {
    $conversation = Conversation::factory()->create();

    $this->postJson("/api/conversations/{$conversation->id}/messages", ['body' => 'Hi'])->assertUnauthorized();
});

it('answers 429 after 60 messages in a minute', function () {
    $conversation = Conversation::factory()->create();
    $this->actingAs($conversation->buyer, 'web');

    foreach (range(1, 60) as $ignored) {
        $this->postJson("/api/conversations/{$conversation->id}/messages", ['body' => 'Hi'])->assertCreated();
    }

    $this->postJson("/api/conversations/{$conversation->id}/messages", ['body' => 'Hi'])
        ->assertStatus(429)
        ->assertJsonStructure(['message']);
});
