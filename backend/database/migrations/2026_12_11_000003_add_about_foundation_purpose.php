<?php

use App\Services\SiteMedia;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const PURPOSE = 'Students are encouraged to practise with purpose, respond to feedback and recognise progress. Each programme gives them a way to build habits they can carry into other activities.';
    private const PREVIOUS_CLOSING = 'Discover your abilities, develop your skills and grow with Inventive Sports & Performing Arts.';
    private const CLOSING = 'Discover new interests, develop meaningful skills and build confidence through sports and performing arts.';

    public function up(): void
    {
        if (!DB::table('about_sections')->where('kind', 'timeline')->where('title', 'The Purpose')->exists()) {
            DB::table('about_sections')->insert([
                'kind' => 'timeline',
                'title' => 'The Purpose',
                'body' => self::PURPOSE,
                'image_url' => SiteMedia::resolveOriginal('/images/academy-5.png'),
                'display_order' => 30,
                'published' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        DB::table('about_sections')->where('kind', 'cta')->where('body', self::PREVIOUS_CLOSING)
            ->update(['body' => self::CLOSING, 'updated_at' => now()]);
    }

    public function down(): void
    {
        DB::table('about_sections')->where('kind', 'timeline')->where('title', 'The Purpose')
            ->where('body', self::PURPOSE)->delete();
        DB::table('about_sections')->where('kind', 'cta')->where('body', self::CLOSING)
            ->update(['body' => self::PREVIOUS_CLOSING, 'updated_at' => now()]);
    }
};
