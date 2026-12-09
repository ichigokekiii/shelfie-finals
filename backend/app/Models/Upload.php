<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['path', 'status', 'publish_key'])]
class Upload extends Model
{
    use HasFactory;

    // The database has the same defaults. Listing them here means a new model has them
    // before it is reloaded.
    protected $attributes = [
        'status' => 'uploaded',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function candidates(): HasMany
    {
        return $this->hasMany(DetectionCandidate::class);
    }
}
