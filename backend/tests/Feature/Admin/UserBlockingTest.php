<?php

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
    $this->admin = User::factory()->admin()->create();
});

/** Tests reuse one app. Reset what a real server would start fresh on each request. */
function startNewRequest(): void
{
    Auth::forgetGuards();
    // "auth:sanctum" changes the default guard, and the test app remembers that.
    Auth::shouldUse('web');
}

/** blocked_at is not fillable, so the factory cannot set it through create(). */
function blockUser(User $user): User
{
    $user->forceFill(['blocked_at' => now()])->save();

    return $user;
}

it('blocks a member and unblocks them again', function () {
    $member = User::factory()->create(['name' => 'Ben']);

    $this->actingAs($this->admin)->from('/admin/users')->patch("/admin/users/{$member->id}/block")
        ->assertRedirect('/admin/users')
        ->assertSessionHas('status', 'Blocked Ben.');

    expect($member->refresh()->isBlocked())->toBeTrue();

    $this->actingAs($this->admin)->from('/admin/users')->patch("/admin/users/{$member->id}/unblock")
        ->assertRedirect('/admin/users')
        ->assertSessionHas('status', 'Unblocked Ben.');

    expect($member->refresh()->blocked_at)->toBeNull();
});

it('refuses to block an admin', function () {
    $other = User::factory()->admin()->create();

    $this->actingAs($this->admin)->patch("/admin/users/{$other->id}/block")->assertForbidden();

    expect($other->refresh()->isBlocked())->toBeFalse();
});

it('cannot be mass assigned', function () {
    $member = User::factory()->create();

    $member->fill(['blocked_at' => now()]);

    expect($member->isBlocked())->toBeFalse();
});

it('shows each status and offers Block or Unblock to member rows only', function () {
    $active = User::factory()->create(['name' => 'Ben']);
    $blocked = blockUser(User::factory()->create(['name' => 'Cara']));

    $this->actingAs($this->admin)->get('/admin/users')
        ->assertSee(['Status', 'Actions', 'Active', 'Blocked'])
        ->assertSee('action="'.route('admin.users.block', $active).'"', false)
        ->assertSee('action="'.route('admin.users.unblock', $blocked).'"', false)
        ->assertDontSee('action="'.route('admin.users.block', $blocked).'"', false)
        ->assertDontSee('action="'.route('admin.users.unblock', $active).'"', false)
        ->assertDontSee('action="'.route('admin.users.block', $this->admin).'"', false)
        ->assertDontSee('action="'.route('admin.users.unblock', $this->admin).'"', false)
        ->assertSee([
            'Block<span class="sr-only"> Ben</span>',
            'Unblock<span class="sr-only"> Cara</span>',
        ], false)
        ->assertSee("confirm('Block Ben?')", false);
});

it('keeps a hostile name from breaking out of the confirm dialog', function () {
    $b = chr(92); // a backslash
    User::factory()->create(['name' => '\'"<script>alert(1)</script>']);

    $this->actingAs($this->admin)->get('/admin/users')
        ->assertDontSee('<script>alert(1)', false)
        ->assertSee("confirm('Block {$b}u0027{$b}u0022{$b}u003Cscript", false);
});

it('marks the listings of a blocked seller', function () {
    $listing = Listing::factory()->create();

    $this->actingAs($this->admin)->get('/admin/listings')->assertDontSee('Seller blocked');

    blockUser($listing->seller);

    $this->actingAs($this->admin)->get('/admin/listings')->assertSee('Seller blocked');
});

it('hides a blocked seller\'s listings from the public until unblocked', function () {
    $listing = Listing::factory()->create();

    blockUser($listing->seller);
    expect(Listing::visible()->count())->toBe(0);

    $this->actingAs($this->admin)->patch("/admin/users/{$listing->user_id}/unblock");
    expect(Listing::visible()->count())->toBe(1);
});

dataset('login attempts', [
    'right password' => ['password', 'This account has been blocked.'],
    // A wrong password must not reveal that the account is blocked.
    'wrong password' => ['wrong-password', 'These credentials do not match our records.'],
]);

it('refuses a blocked member at the API login', function (string $password, string $message) {
    $member = blockUser(User::factory()->create());

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', ['email' => $member->email, 'password' => $password])
        ->assertJsonValidationErrors(['email' => $message]);

    $this->assertGuest('web');
})->with('login attempts');

it('refuses a blocked member at the admin login', function (string $password, string $message) {
    $member = blockUser(User::factory()->create());

    $this->post('/admin/login', ['email' => $member->email, 'password' => $password])
        ->assertSessionHasErrors(['email' => $message]);

    $this->assertGuest('web');
})->with('login attempts');

it('signs out a member who is blocked while signed in to the API', function () {
    $member = User::factory()->create();
    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', ['email' => $member->email, 'password' => 'password'])
        ->assertOk();

    startNewRequest();
    $this->getJson('/api/user')->assertOk();

    blockUser($member);
    startNewRequest();

    $this->getJson('/api/user')->assertUnauthorized();
    $this->assertGuest('web');

    // The session itself is gone, so unblocking does not bring the sign-in back.
    $member->forceFill(['blocked_at' => null])->save();
    startNewRequest();
    $this->getJson('/api/user')->assertUnauthorized();
});

it('ends an idle member session on block, so unblocking does not restore it', function () {
    config(['session.driver' => 'database']);
    // The test app also remembers the session it loaded, so drop that with the guards.
    $freshRequest = function (): void {
        startNewRequest();
        app('session')->forgetDrivers();
        app()->forgetInstance('session.store');
    };
    $member = User::factory()->create();
    $other = User::factory()->create();
    DB::table('sessions')->insert(['id' => 'other-session', 'user_id' => $other->id, 'payload' => '', 'last_activity' => time()]);

    $cookie = $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', ['email' => $member->email, 'password' => 'password'])
        ->assertOk()
        ->getCookie(config('session.cookie'), false)
        ->getValue();
    // The cookie goes on member requests only, never on the admin's.
    $memberGetsUser = function () use ($cookie, $freshRequest) {
        $freshRequest();

        return $this->call('GET', '/api/user', [], [config('session.cookie') => $cookie], [], $this->transformHeadersToServerVars(['Accept' => 'application/json']));
    };

    $memberGetsUser->call($this)->assertOk();

    foreach (['block', 'unblock'] as $action) {
        $freshRequest();
        $this->actingAs($this->admin)->patch("/admin/users/{$member->id}/{$action}")->assertRedirect();
    }

    $memberGetsUser->call($this)->assertUnauthorized();
    $this->assertDatabaseHas('sessions', ['id' => 'other-session', 'user_id' => $other->id]);
});

it('signs out a blocked member on the web pages', function () {
    $member = User::factory()->create();
    Auth::guard('web')->login($member);
    blockUser($member);
    Auth::forgetGuards();

    // A signed-in member would get 403 here. A guest is sent to the login page.
    $this->get('/admin')->assertRedirect('/admin/login');
    $this->assertGuest('web');
});

it('still serves public pages to a blocked member', function (string $url) {
    $this->actingAs(blockUser(User::factory()->create()), 'web')
        ->withHeader('Origin', 'http://localhost:5173')
        ->get($url)
        ->assertOk();

    $this->assertGuest('web');
})->with(['/api/health', '/admin/login']);

dataset('user actions', ['block', 'unblock']);

it('sends a guest to the admin login', function (string $action) {
    $member = User::factory()->create();

    $this->patch("/admin/users/{$member->id}/{$action}")->assertRedirect('/admin/login');
})->with('user actions');

it('forbids a member', function (string $action) {
    $target = User::factory()->create();

    $this->actingAs(User::factory()->create())
        ->patch("/admin/users/{$target->id}/{$action}")
        ->assertForbidden();
})->with('user actions');
