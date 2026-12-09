<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use Illuminate\Support\Facades\Storage;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class ProfileController extends Controller
{
    // PATCH /api/me/profile (the browser sends POST with _method=PATCH)
    public function update(UpdateProfileRequest $request)
    {
        $user = $request->user();

        // Set each field by hand: location and avatar_path are not mass assignable,
        // and only fields the browser actually sent are changed.
        if ($request->has('name')) {
            $user->name = $request->validated('name');
        }

        if ($request->has('location')) {
            $user->location = $request->validated('location');
        }

        $oldAvatar = null;

        if ($request->hasFile('avatar')) {
            $oldAvatar = $user->avatar_path;
            // store() picks a random file name inside the avatars folder.
            $user->avatar_path = $request->file('avatar')->store('avatars', 'supabase');
        }

        $user->save();

        // Delete the old file only after the new path is saved.
        if ($oldAvatar !== null) {
            Storage::disk('supabase')->delete($oldAvatar);
        }

        return new UserResource($user);
    }
}
