<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;

class UserController extends Controller
{
    public function index(): View
    {
        $users = User::withCount('listings')->latest()->latest('id')->paginate(15);

        return view('admin.users.index', ['users' => $users]);
    }

    public function block(User $user): RedirectResponse
    {
        abort_if($user->isAdmin(), 403);

        // blocked_at is not fillable, so members cannot set it. forceFill() skips that guard.
        $user->forceFill(['blocked_at' => now()])->save();

        return back()->with('status', "Blocked {$user->name}.");
    }

    public function unblock(User $user): RedirectResponse
    {
        $user->forceFill(['blocked_at' => null])->save();

        return back()->with('status', "Unblocked {$user->name}.");
    }
}
