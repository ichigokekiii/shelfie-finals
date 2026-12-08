<?php

namespace Database\Factories;

use App\Models\DetectionCandidate;
use App\Models\Upload;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DetectionCandidate>
 */
class DetectionCandidateFactory extends Factory
{
    public function definition(): array
    {
        return [
            'upload_id' => Upload::factory(),
            'label' => fake()->word(),
            'x' => 0.1,
            'y' => 0.2,
            'width' => 0.3,
            'height' => 0.4,
            'source' => 'qwen',
        ];
    }
}
