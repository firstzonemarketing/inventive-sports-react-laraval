<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $previous = json_decode(file_get_contents(database_path('data/site-copy.json')), true, 512, JSON_THROW_ON_ERROR)['copy'];
        $copy = json_decode(file_get_contents(database_path('data/homepage-copy.json')), true, 512, JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($copy, $previous) {
            foreach ($copy as $key => $value) {
                if (isset($previous[$key])) {
                    DB::table('website_contents')->where('slug', $key)->where('value', $previous[$key])
                        ->update(['value' => $value, 'updated_at' => now()]);
                }
                DB::table('website_contents')->insertOrIgnore([
                    'slug' => $key, 'value' => $value, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        });
    }

    public function down(): void
    {
        // Keep editorial content and any subsequent admin revisions.
    }
};
