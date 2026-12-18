<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        $content = json_decode(file_get_contents(database_path('data/site-copy.json')), true, 512, JSON_THROW_ON_ERROR);
        $previousAbout = json_decode(file_get_contents(database_path('data/about.json')), true, 512, JSON_THROW_ON_ERROR);
        Schema::table('gallery_images', fn (Blueprint $table) => $table->string('media_type', 12)->default('image'));

        DB::transaction(function () use ($content, $previousAbout) {
            $copy = $content['copy'];
            foreach ($content['sports'] as $slug => [$description, $methodology, $benefits, $skills, $faq]) {
                $copy["programme_{$slug}_skills"] = $skills;
                $copy["programme_{$slug}_faq"] = $faq;
                foreach ([
                    'description' => ["Explore $slug through guided practice and skills development.", $description],
                    'methodology' => ['Guided practice and progressive skill development. Contact the academy for session details.', $methodology],
                    'benefits' => ['Develop confidence, consistency and a positive approach to learning.', $benefits],
                ] as $field => [$old, $new]) {
                    DB::table('sports')->where('slug', $slug)->where($field, $old)
                        ->update([$field => $new, 'updated_at' => now()]);
                }
            }
            foreach ($copy as $slug => $value) {
                DB::table('website_contents')->insertOrIgnore([
                    'slug' => $slug, 'value' => $value, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            foreach ($previousAbout as $row) {
                $body = $content['about'][$row['title']] ?? null;
                if ($body && $row['body']) {
                    DB::table('about_sections')->where('kind', $row['kind'])->where('title', $row['title'])
                        ->where('body', $row['body'])->update(['body' => $body, 'updated_at' => now()]);
                }
            }
            DB::table('website_settings')->where('key', 'instagram')->where(fn ($q) => $q->whereNull('value')->orWhere('value', ''))
                ->update(['value' => 'https://www.instagram.com/inventive.sports/', 'updated_at' => now()]);
            foreach ([
                '/images/chess-practice.jpg' => 'Training Sessions',
                '/images/skating-court.jpg' => 'Training Sessions',
                '/images/chess-board.jpg' => 'Training Sessions',
                '/images/academy-2.png' => 'Tournaments',
                '/images/academy-5.png' => 'Academy Events',
                '/images/academy-6.png' => 'Academy Events',
                '/images/academy-1.png' => 'Student Achievements',
            ] as $url => $category) {
                DB::table('gallery_images')->where('image_url', $url)
                    ->whereIn('category', ['Events', 'Indoor Games', 'Outdoor Games'])
                    ->update(['category' => $category, 'updated_at' => now()]);
            }
            if (!DB::table('testimonials')->where('name', 'Stefanie Ali')->exists()) {
                DB::table('testimonials')->insert([
                    'name' => 'Stefanie Ali', 'role' => 'Parent',
                    'quote' => 'My daughter had a wonderful time at the Academy! Coaches made her feel welcome and truly fostered a love for focused strategy.',
                    'published' => true, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('gallery_images', fn (Blueprint $table) => $table->dropColumn('media_type'));
    }
};
