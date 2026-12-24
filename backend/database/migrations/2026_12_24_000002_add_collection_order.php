<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    private const TABLES = [
        'testimonials','products','product_categories','product_images',
        'events','event_categories','event_images',
    ];

    public function up(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, fn (Blueprint $schema) => $schema->unsignedInteger('display_order')->default(0));
        }
    }

    public function down(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, fn (Blueprint $schema) => $schema->dropColumn('display_order'));
        }
    }
};
