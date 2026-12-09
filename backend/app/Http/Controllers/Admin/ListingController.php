<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use Illuminate\Contracts\View\View;

class ListingController extends Controller
{
    public function index(): View
    {
        // with() loads all sellers and categories up front, not one query per row.
        $listings = Listing::with(['seller', 'category'])->latest()->latest('id')->paginate(15);

        return view('admin.listings.index', ['listings' => $listings]);
    }
}
