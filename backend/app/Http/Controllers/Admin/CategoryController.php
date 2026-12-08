<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Contracts\View\View;

class CategoryController extends Controller
{
    public function index(): View
    {
        // withCount adds a "listings_count" number without loading every listing.
        $categories = Category::withCount('listings')->orderBy('name')->paginate(15);

        return view('admin.categories.index', ['categories' => $categories]);
    }
}
