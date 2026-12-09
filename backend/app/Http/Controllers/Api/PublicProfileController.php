<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ListingResource;
use App\Http\Resources\PublicUserResource;
use App\Models\User;
use Illuminate\Http\Request;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class PublicProfileController extends Controller
{
    // GET /api/users/{user}?page=
    // Returns {"data": PublicUser, "listings": [Listing]}. PublicUserResource never has the email or role.
    public function show(Request $request, User $user)
    {
        $viewerId = $request->user('sanctum')?->id;

        $listings = $user->listings()
            ->visible()
            ->with([
                'category',
                'images',
                'seller',
                'saves' => fn ($saves) => $saves->where('user_id', $viewerId),
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(24);

        return (new PublicUserResource($user))
            ->additional(['listings' => ListingResource::collection($listings)]);
    }
}
