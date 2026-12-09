<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable(['category_id', 'title', 'description', 'condition', 'price_centavos', 'status'])]
class Listing extends Model
{
    use HasFactory, SoftDeletes;

    // The database has the same defaults. Listing them here means a new model has them
    // before it is reloaded.
    protected $attributes = [
        'status' => 'available',
        'is_hidden' => false,
    ];

    protected function casts(): array
    {
        return [
            'price_centavos' => 'integer',
            'is_hidden' => 'boolean',
        ];
    }

    // A "scope" is a reusable filter: Listing::visible() keeps only what the public may see.
    public function scopeVisible(Builder $query): void
    {
        // whereHas() keeps only listings whose related seller matches the condition.
        $query->where('status', 'available')
            ->where('is_hidden', false)
            ->whereHas('seller', fn ($query) => $query->whereNull('blocked_at'));
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ListingImage::class)->orderBy('position');
    }

    public function saves(): HasMany
    {
        return $this->hasMany(Save::class);
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }

    public function purchaseRequests(): HasMany
    {
        return $this->hasMany(PurchaseRequest::class);
    }
}
