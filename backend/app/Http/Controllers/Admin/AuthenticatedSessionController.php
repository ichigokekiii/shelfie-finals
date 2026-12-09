<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Models\User;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;

class AuthenticatedSessionController extends Controller
{
    public function create(): View
    {
        return view('admin.login');
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $guard = Auth::guard('web');
        $error = __('auth.failed');

        // Laravel runs this callback after checking the password and before signing in.
        $authenticated = $guard->attemptWhen($request->validated(), function (User $user) use (&$error): bool {
            if ($user->isBlocked()) {
                $error = 'This account has been blocked.';

                return false;
            }

            if (Gate::forUser($user)->allows('admin')) {
                return true;
            }

            $error = 'This account cannot use the admin panel.';

            return false;
        });

        if (! $authenticated) {
            return back()->withErrors(['email' => $error])->onlyInput('email');
        }

        $request->session()->regenerate();

        return redirect()->intended(route('admin.dashboard'));
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login');
    }
}
