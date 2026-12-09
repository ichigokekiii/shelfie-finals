<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Listing>
 */
class ListingFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'category_id' => Category::factory(),
            'title' => fake()->words(3, true),
            'description' => fake()->sentence(),
            'condition' => fake()->randomElement(['new', 'like_new', 'good', 'fair']),
            'price_centavos' => fake()->numberBetween(5000, 500000),
            'status' => 'available',
            'is_hidden' => false,
        ];
    }
}
