<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Contracts\View\View;

class ApiDocsController extends Controller
{
    public function index(): View
    {
        return view('admin.api-docs.index', [
            'routes' => $this->listingRoutes(),
            'errorCases' => $this->errorCases(),
        ]);
    }

    // The error bodies are the same for every route. 401 and 403 are copied from handoff/API-CONTRACT.md.
    // The contract only gives a generic body for 404, so it is shown as is. The 422 message is an example.
    private function errorCases(): array
    {
        return [
            ['status' => 401, 'meaning' => 'Not signed in', 'body' => ['message' => 'Unauthenticated.']],
            ['status' => 403, 'meaning' => 'Signed in but not allowed (for example not the owner)', 'body' => ['message' => 'This action is unauthorized.']],
            ['status' => 404, 'meaning' => 'Missing, or hidden, sold, deleted or its seller is blocked, unless you are the owner', 'body' => ['message' => '...']],
            ['status' => 422, 'meaning' => 'Invalid input', 'body' => ['message' => 'The title field is required.', 'errors' => ['title' => ['The title field is required.']]]],
        ];
    }

    // Written by hand from handoff/API-CONTRACT.md. Update both together.
    private function listingRoutes(): array
    {
        $listing = [
            'id' => 10,
            'title' => 'Olympus Trip camera',
            'description' => 'Works, light wear.',
            'condition' => 'good',
            'price_centavos' => 185000,
            'status' => 'available',
            'category' => ['id' => 3, 'name' => 'Gadgets', 'slug' => 'gadgets'],
            'images' => [['url' => 'https://...', 'position' => 0]],
            'seller' => ['id' => 1, 'name' => 'Ana', 'location' => 'Manila', 'avatar_url' => null],
            'is_owner' => false,
            'is_saved' => false,
            'created_at' => '2026-12-09T09:00:00Z',
        ];

        // A paginated list also has Laravel's "links" and "meta".
        $page = [
            'data' => [$listing],
            'links' => ['first' => '...', 'last' => '...', 'prev' => null, 'next' => null],
            'meta' => ['current_page' => 1, 'per_page' => 24, 'total' => 1],
        ];

        return [
            [
                'method' => 'GET',
                'path' => '/api/listings',
                'summary' => 'Browse listings, newest first, 24 per page.',
                'auth' => 'Anyone',
                'errors' => '422',
                'request' => 'GET /api/listings?q=camera&category=gadgets&condition=good&min_price=50000&max_price=200000&page=1',
                'status' => '200 OK',
                'response' => $page,
            ],
            [
                'method' => 'GET',
                'path' => '/api/listings/{listing}',
                'summary' => 'Show one listing.',
                'auth' => 'Anyone',
                'errors' => '404 when missing, hidden, sold, deleted or its seller is blocked, except for its owner',
                'request' => 'GET /api/listings/10',
                'status' => '200 OK',
                'response' => ['data' => $listing],
            ],
            [
                'method' => 'POST',
                'path' => '/api/listings',
                'summary' => 'Create a listing with one photo.',
                'auth' => 'Member',
                'errors' => '401, 422',
                'request' => "POST /api/listings (multipart/form-data)\ntitle=Olympus Trip camera\ndescription=Works, light wear.\ncondition=good\nprice_centavos=185000\ncategory_id=3\nphoto=@camera.jpg",
                'status' => '201 Created',
                'response' => ['data' => [...$listing, 'is_owner' => true]],
            ],
            [
                'method' => 'PATCH',
                'path' => '/api/listings/{listing}',
                'summary' => 'Change any listing field, or its status. To send a photo, use POST with _method=PATCH.',
                'auth' => 'Owner',
                'errors' => '401, 403, 404, 422',
                'request' => "PATCH /api/listings/10\n{\"status\": \"sold\"}",
                'status' => '200 OK',
                'response' => ['data' => [...$listing, 'status' => 'sold', 'is_owner' => true]],
            ],
            [
                'method' => 'DELETE',
                'path' => '/api/listings/{listing}',
                'summary' => 'Delete a listing.',
                'auth' => 'Owner',
                'errors' => '401, 403, 404',
                'request' => 'DELETE /api/listings/10',
                'status' => '204 No Content',
                'response' => null,
            ],
            [
                'method' => 'GET',
                'path' => '/api/me/listings',
                'summary' => 'Your own listings, including sold ones.',
                'auth' => 'Member',
                'errors' => '401',
                'request' => 'GET /api/me/listings?page=1',
                'status' => '200 OK',
                'response' => $page,
            ],
        ];
    }
}
