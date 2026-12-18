<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::transaction(function () {
            DB::table('sports')->where('slug', 'chess')->where('image_url', '/images/chess-tournament.jpg')
                ->update(['image_url' => '/images/chess-board.jpg', 'updated_at' => now()]);

            DB::table('gallery_images')->where('title', 'Chess player at a tournament')
                ->where('image_url', '/images/chess-tournament.jpg')->delete();
        });
    }

    public function down(): void
    {
        // The previous photo was intentionally retired from public use.
    }
};
