<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const LEGACY = [
        ['Football', 2, null], ['Basketball', 5, '/images/academy-4.png'],
        ['Cricket', 8, null], ['Chess', 11, '/images/academy-2.png'], ['Swimming', 14, null],
    ];

    private const GALLERY = [
        ['Students with trophies and medals', 'Events', 1],
        ['Chess tournament group photo', 'Indoor Games', 2],
        ['Players on an outdoor basketball court', 'Outdoor Games', 4],
        ['Students displaying their artwork', 'Events', 5],
        ['Outdoor group activities', 'Events', 6],
    ];

    public function up(): void
    {
        DB::transaction(function () {
            foreach (self::LEGACY as [$name, $frame, $replacement]) {
                $oldUrl = "/images/frame-$frame.jpg";
                DB::table('sports')->where('name', $name)->where('image_url', $oldUrl)
                    ->update(['image_url' => $replacement, 'updated_at' => now()]);
                DB::table('gallery_images')->where('title', "$name — video still")->where('image_url', $oldUrl)->delete();
            }

            foreach (self::GALLERY as $order => [$title, $category, $photo]) {
                $url = "/images/academy-$photo.png";
                if (!DB::table('gallery_images')->where('image_url', $url)->exists()) {
                    DB::table('gallery_images')->insert([
                        'title' => $title, 'category' => $category, 'image_url' => $url,
                        'display_order' => $order, 'published' => true, 'created_at' => now(), 'updated_at' => now(),
                    ]);
                }
            }
        });
    }

    public function down(): void
    {
        // Media moved out of the application. Do not restore retired image links on rollback.
    }
};
