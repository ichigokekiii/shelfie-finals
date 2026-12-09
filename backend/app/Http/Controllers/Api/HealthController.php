<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class HealthController extends Controller
{
    // "Invokable" controller: it has one job, so the route can name the class alone.
    public function __invoke(): JsonResponse
    {
        try {
            DB::select('select 1');
        } catch (Throwable) {
            // Log no details: connection errors can include the host and user name.
            Log::error('Health check: the database is not reachable.');

            return response()->json([
                'status' => 'error',
                'database' => false,
                'message' => 'The database is not reachable.',
            ], 503);
        }

        return response()->json(['status' => 'ok', 'database' => true]);
    }
}
