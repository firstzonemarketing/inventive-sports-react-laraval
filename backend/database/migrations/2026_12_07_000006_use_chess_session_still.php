<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('sports')->where('slug', 'chess')->where('image_url', '/images/chess-academy-poster.png')
            ->update(['image_url' => '/images/chess-session.jpg', 'updated_at' => now()]);
    }

    public function down(): void
    {
        DB::table('sports')->where('slug', 'chess')->where('image_url', '/images/chess-session.jpg')
            ->update(['image_url' => '/images/chess-academy-poster.png', 'updated_at' => now()]);
    }
};
