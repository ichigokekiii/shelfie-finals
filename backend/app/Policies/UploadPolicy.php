<?php

namespace App\Policies;

use App\Models\Upload;
use App\Models\User;

// An upload holds a private room photo, so only the seller who sent it may use it.
// Returning false gives a 403.
class UploadPolicy
{
    public function view(User $user, Upload $upload): bool
    {
        return $user->id === $upload->user_id;
    }

    // Detect and publish change the upload.
    public function update(User $user, Upload $upload): bool
    {
        return $user->id === $upload->user_id;
    }
}
