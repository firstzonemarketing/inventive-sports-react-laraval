<?php

use App\Services\SiteMedia;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $coach = ['kind' => 'coaches', 'title' => 'Yuvaraj'];
        if (DB::table('about_sections')->where($coach)->exists()) {
            return;
        }
        $photo = SiteMedia::resolveOriginal('/images/about/you.jpeg');
        if (!$photo) {
            throw new RuntimeException('Football coach portrait missing from media library.');
        }
        DB::table('about_sections')->insert($coach + [
            'subtitle' => 'Football', 'image_url' => $photo, 'display_order' => 60,
            'published' => true, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        // Keep the coach record and any subsequent CMS edits.
    }
};
