<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\CategoryRequest;
use App\Models\Category;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function index(): View
    {
        // withCount adds a count column without loading every listing. Soft-deleted
        // listings are left out unless we ask for them with onlyTrashed().
        $categories = Category::withCount([
            'listings',
            'listings as deleted_listings_count' => fn ($query) => $query->onlyTrashed(),
        ])->orderBy('name')->paginate(15);

        return view('admin.categories.index', ['categories' => $categories]);
    }

    public function store(CategoryRequest $request): RedirectResponse
    {
        $category = Category::create($request->validated());

        return to_route('admin.categories.index')->with('status', "Added {$category->name}.");
    }

    public function edit(Category $category): View
    {
        return view('admin.categories.edit', ['category' => $category]);
    }

    public function update(CategoryRequest $request, Category $category): RedirectResponse
    {
        $category->update($request->validated());

        return to_route('admin.categories.index')->with('status', "Saved {$category->name}.");
    }

    public function destroy(Category $category): RedirectResponse
    {
        // A soft-deleted listing is still in the database and still points at its category.
        $count = $category->listings()->withTrashed()->count();

        if ($count > 0) {
            $listings = $count.' '.Str::plural('listing', $count);

            return back()->with('error', "{$category->name} still has {$listings}, so it cannot be deleted.");
        }

        $category->delete();

        return back()->with('status', "Deleted {$category->name}.");
    }
}
