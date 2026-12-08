<?php

namespace Database\Seeders;

use App\Models\User;
use App\Rules\BcryptPassword;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use RuntimeException;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = Str::lower(trim((string) config('shelfie.admin.email')));
        $password = (string) config('shelfie.admin.password');

        if ($email === '' || $password === '') {
            throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.');
        }

        $errors = Validator::make(
            ['email' => $email, 'password' => $password],
            ['email' => ['required', 'email'], 'password' => ['required', new BcryptPassword]],
        )->errors();

        if ($errors->has('email')) {
            throw new RuntimeException('Set a valid ADMIN_EMAIL in backend/.env.');
        }

        if ($errors->has('password')) {
            throw new RuntimeException('Set a non-blank ADMIN_PASSWORD in backend/.env with at most 72 bytes and no null bytes.');
        }

        $admin = User::firstOrNew(['email' => $email]);

        if ($admin->exists && ! $admin->isAdmin()) {
            throw new RuntimeException('The configured admin email already belongs to a member.');
        }

        $admin->name = 'Shelfie Admin';
        $admin->password = Hash::make($password);
        $admin->role = 'admin';
        $admin->save();
    }
}
