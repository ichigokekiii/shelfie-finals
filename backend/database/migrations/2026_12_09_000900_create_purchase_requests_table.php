<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('purchase_requests', function (Blueprint $table) {
            $table->id();
            // A listing with history is soft deleted, so the database refuses to remove its row.
            $table->foreignId('listing_id')->constrained()->restrictOnDelete();
            $table->foreignId('buyer_id')->constrained('users')->cascadeOnDelete();
            $table->string('status')->default('pending');
            $table->timestamps();
        });

        // A "partial" unique index only checks some rows: a buyer may have one pending
        // request per listing, but any number of declined or cancelled ones.
        DB::statement("create unique index purchase_requests_one_pending on purchase_requests (listing_id, buyer_id) where status = 'pending'");
    }

    public function down(): void
    {
        Schema::dropIfExists('purchase_requests');
    }
};
