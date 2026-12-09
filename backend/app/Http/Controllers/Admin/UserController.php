<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Contracts\View\View;

class UserController extends Controller
{
    public function index(): View
    {
        $users = User::withCount('listings')->latest()->latest('id')->paginate(15);

        return view('admin.users.index', ['users' => $users]);
    }
}
