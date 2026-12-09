<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;

// Lane B owns this file. See handoff/API-CONTRACT.md.
class CategoryController extends Controller
{
    // GET /api/categories
    public function index()
    {
        return CategoryResource::collection(Category::orderBy('name')->get());
    }
}
