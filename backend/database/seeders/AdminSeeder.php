<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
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

        $admin = User::firstOrNew(['email' => $email]);

        if ($admin->exists && ! $admin->isAdmin()) {
            throw new RuntimeException('The configured admin email already belongs to a member.');
        }

        $admin->name = 'Shelfie Admin';
        $admin->password = $password;
        $admin->role = 'admin';
        $admin->save();
    }
}
