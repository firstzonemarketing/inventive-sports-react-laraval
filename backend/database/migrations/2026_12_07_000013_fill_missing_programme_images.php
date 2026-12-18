<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const IMAGES = [
        'badminton' => '/images/badminton-programme.webp',
        'music' => '/images/music-programme.webp',
        'theatre' => '/images/theatre-programme.webp',
        'dance' => '/images/dance-programme.webp',
    ];

    public function up(): void
    {
        foreach (self::IMAGES as $slug => $image) {
            DB::table('sports')->where('slug', $slug)->whereNull('image_url')
                ->update(['image_url' => $image, 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        foreach (self::IMAGES as $slug => $image) {
            DB::table('sports')->where('slug', $slug)->where('image_url', $image)
                ->update(['image_url' => null, 'updated_at' => now()]);
        }
    }
};
