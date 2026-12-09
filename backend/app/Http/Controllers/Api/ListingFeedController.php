<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListingFeedRequest;
use App\Http\Resources\ListingResource;
use App\Models\Listing;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class ListingFeedController extends Controller
{
    // GET /api/listings?q=&category=&condition=&min_price=&max_price=&sort=
    public function index(ListingFeedRequest $request)
    {
        // Guests have no ID, so the saves list stays empty for them.
        $viewerId = $request->user('sanctum')?->id;

        // visible() keeps only available listings that are not hidden.
        // Soft-deleted listings are left out automatically.
        $query = Listing::visible()->with([
            'category',
            'images',
            'seller',
            'saves' => fn ($saves) => $saves->where('user_id', $viewerId),
        ]);

        if ($request->filled('q')) {
            // % and _ are wildcards in LIKE. A backslash in front makes them match themselves.
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower($request->input('q')));
            $search = '%'.$escaped.'%';

            // Grouped in one where() so "title OR description" does not undo the other filters.
            // whereLike() cannot add an ESCAPE clause, so this uses whereRaw. It works on
            // both PostgreSQL and SQLite.
            $query->where(function ($where) use ($search) {
                $where->whereRaw("lower(title) like ? escape '\\'", [$search])
                    ->orWhereRaw("lower(description) like ? escape '\\'", [$search]);
            });
        }

        if ($request->filled('category')) {
            $query->whereHas('category', fn ($category) => $category->where('slug', $request->input('category')));
        }

        if ($request->filled('condition')) {
            $query->where('condition', $request->input('condition'));
        }

        if ($request->filled('min_price')) {
            $query->where('price_centavos', '>=', $request->integer('min_price'));
        }

        if ($request->filled('max_price')) {
            $query->where('price_centavos', '<=', $request->integer('max_price'));
        }

        // The ID is a tie breaker so listings created in the same second keep a stable order.
        match ($request->input('sort', 'newest')) {
            'cheapest' => $query->orderBy('price_centavos')->orderBy('id'),
            'priciest' => $query->orderByDesc('price_centavos')->orderBy('id'),
            default => $query->orderByDesc('created_at')->orderByDesc('id'),
        };

        // withQueryString() keeps the filters in the "next page" links.
        return ListingResource::collection($query->paginate(24)->withQueryString());
    }
}
