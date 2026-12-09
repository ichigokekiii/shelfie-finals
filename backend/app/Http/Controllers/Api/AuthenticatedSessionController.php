<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthenticatedSessionController extends Controller
{
    public function store(LoginRequest $request): UserResource
    {
        abort_unless($request->hasSession(), 419);

        $guard = Auth::guard('web');

        $error = __('auth.failed');

        // Laravel runs this callback after checking the password and before signing in.
        $authenticated = $guard->attemptWhen($request->validated(), function (User $user) use (&$error): bool {
            if (! $user->isBlocked()) {
                return true;
            }

            $error = 'This account has been blocked.';

            return false;
        });

        if (! $authenticated) {
            throw ValidationException::withMessages(['email' => $error]);
        }

        $request->session()->regenerate();

        return new UserResource($guard->user());
    }

    public function destroy(Request $request): Response
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
