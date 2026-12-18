<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        $feedback = json_decode(file_get_contents(database_path('data/parent-feedback.json')), true, 512, JSON_THROW_ON_ERROR);
        Schema::table('testimonials', function (Blueprint $table) {
            $table->unsignedTinyInteger('rating')->nullable();
            $table->string('source_url', 2048)->nullable();
        });

        DB::transaction(function () use ($feedback) {
            foreach ($feedback['reviews'] as $review) {
                if (!DB::table('testimonials')->where('name', $review['name'])->where('quote', $review['quote'])->exists()) {
                    DB::table('testimonials')->insert([
                        ...$review, 'published' => true, 'created_at' => now(), 'updated_at' => now(),
                    ]);
                }
            }
        });
    }

    public function down(): void
    {
        Schema::table('testimonials', fn (Blueprint $table) => $table->dropColumn(['rating', 'source_url']));
    }
};
