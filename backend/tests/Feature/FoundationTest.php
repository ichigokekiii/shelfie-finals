<?php

use Illuminate\Support\Facades\DB;

it('uses an in-memory SQLite database and reports a working database', function () {
    // Safety first: tests must never touch the real Supabase database.
    expect(DB::connection()->getDriverName())->toBe('sqlite');
    expect(config('database.connections.sqlite.database'))->toBe(':memory:');
    expect(config('database.connections.sqlite.url'))->toBeEmpty();

    $this->getJson('/api/health')->assertOk()
        ->assertExactJson(['status' => 'ok', 'database' => true]);
});

it('answers 503 when the database cannot be reached', function () {
    config(['database.connections.sqlite.database' => '/missing/shelfie.sqlite']);
    DB::purge('sqlite'); // Forget the open connection so Laravel reconnects.

    $this->getJson('/api/health')->assertStatus(503)->assertExactJson([
        'status' => 'error',
        'database' => false,
        'message' => 'The database is not reachable.',
    ]);
});

it('requires SSL for the Postgres connection', function () {
    expect(config('database.connections.pgsql.sslmode'))->toBe('require');
});

it('gives up on a silent database before the page gives up', function () {
    // The page waits 10 seconds, so the database connection must fail sooner.
    expect(config('database.connections.pgsql.options')[PDO::ATTR_TIMEOUT])->toBe(5);
});

it('points each Supabase disk at its own bucket', function (string $disk, string $bucket) {
    expect(config("filesystems.disks.$disk.driver"))->toBe('s3');
    expect(config("filesystems.disks.$disk.bucket"))->toBe($bucket);
    expect(config("filesystems.disks.$disk.use_path_style_endpoint"))->toBeTrue();
    expect(config("filesystems.disks.$disk.throw"))->toBeTrue();
})->with([
    'private room photos' => ['uploads', 'uploads'],
    'public item photos' => ['supabase', 'listing-photos'],
]);

it('gives only the public disk a public address', function () {
    expect(config('filesystems.disks.supabase'))->toHaveKey('url');
    expect(config('filesystems.disks.uploads'))->not->toHaveKey('url');
});
