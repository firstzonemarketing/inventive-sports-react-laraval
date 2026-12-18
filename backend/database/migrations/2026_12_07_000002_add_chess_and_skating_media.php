<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const GALLERY = [
        ['Skating group on the academy court', 'Outdoor Games', 'skating-group.jpg'],
        ['Chess player at a tournament', 'Indoor Games', 'chess-tournament.jpg'],
        ['Skating practice on the outdoor court', 'Outdoor Games', 'skating-court.jpg'],
        ['Players practising chess', 'Indoor Games', 'chess-practice.jpg'],
        ['Roller skating training session', 'Outdoor Games', 'skating-training.jpg'],
        ['Chess player at the board', 'Indoor Games', 'chess-board.jpg'],
        ['Speed skater on the track', 'Outdoor Games', 'skating-speed.jpg'],
    ];

    public function up(): void
    {
        DB::transaction(function () {
            foreach (self::GALLERY as $index => [$title, $category, $image]) {
                DB::table('gallery_images')->insert([
                    'title' => $title,
                    'category' => $category,
                    'image_url' => '/images/'.$image,
                    'published' => true,
                    'display_order' => $index + 1,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            DB::table('sports')->where('slug', 'skating')->whereNull('image_url')
                ->update(['image_url' => '/images/skating-group.jpg', 'updated_at' => now()]);
            DB::table('sports')->where('slug', 'chess')->where('image_url', '/images/academy-2.png')
                ->update(['image_url' => '/images/chess-tournament.jpg', 'updated_at' => now()]);
        });
    }

    public function down(): void
    {
        DB::transaction(function () {
            foreach (self::GALLERY as [$title, , $image]) {
                DB::table('gallery_images')->where('title', $title)->where('image_url', '/images/'.$image)->delete();
            }
            DB::table('sports')->where('slug', 'skating')->where('image_url', '/images/skating-group.jpg')
                ->update(['image_url' => null, 'updated_at' => now()]);
            DB::table('sports')->where('slug', 'chess')->where('image_url', '/images/chess-tournament.jpg')
                ->update(['image_url' => '/images/academy-2.png', 'updated_at' => now()]);
        });
    }
};
