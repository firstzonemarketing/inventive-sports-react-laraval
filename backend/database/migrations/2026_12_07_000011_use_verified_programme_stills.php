<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('sports')->where('slug', 'chess')->whereIn('image_url', [
            '/images/chess-session.jpg',
            '/storage/media/hKwDiZDgfOklzVw4pAOIpVD80zVcFiANmNyk9Y9Z.png',
        ])->update(['image_url' => '/images/chess-training.webp', 'updated_at' => now()]);

        DB::table('sports')->where('slug', 'skating')->where('image_url', '/images/skating-group.jpg')
            ->update(['image_url' => '/images/skating-action.webp', 'updated_at' => now()]);
    }

    public function down(): void
    {
        foreach (['chess' => ['/images/chess-training.webp', '/images/chess-session.jpg'],
            'skating' => ['/images/skating-action.webp', '/images/skating-group.jpg']] as $slug => [$current, $previous]) {
            DB::table('sports')->where('slug', $slug)->where('image_url', $current)
                ->update(['image_url' => $previous, 'updated_at' => now()]);
        }
    }
};
