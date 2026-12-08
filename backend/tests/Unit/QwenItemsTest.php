<?php

use App\Services\QwenVision;

$kettle = '[{"label":"kettle","box":[10,20,200,300]}]';

it('reads plain and fenced JSON', function (string $reply) {
    expect(QwenVision::parseItems($reply))
        ->toBe([['label' => 'kettle', 'box' => [10, 20, 200, 300]]]);
})->with([
    'plain' => [$kettle],
    'fenced with a language' => ["```json\n$kettle\n```"],
    'fenced without a language' => ["```\n$kettle\n```"],
]);

it('accepts an empty list', function () {
    expect(QwenVision::parseItems('[]'))->toBe([]);
});

it('rejects a reply it cannot trust', function (string $reply) {
    QwenVision::parseItems($reply);
})->with([
    'prose' => ['I can see a kettle.'],
    'a top-level object' => ['{"label":"kettle","box":[10,20,200,300]}'],
    'an empty object' => ['{}'],
    'a missing label' => ['[{"box":[10,20,200,300]}]'],
    'three coordinates' => ['[{"label":"kettle","box":[10,20,200]}]'],
    'a reversed box' => ['[{"label":"kettle","box":[200,20,10,300]}]'],
    'a decimal coordinate' => ['[{"label":"kettle","box":[10.5,20,200,300]}]'],
])->throws(RuntimeException::class);
