<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $groups = [
            'achievement' => ['Students' => 15000, 'Athletes Trained' => 500, 'Pro Coaches' => 45, 'Schools' => 25, 'Champions' => 150],
            'partner' => array_flip([
                'EuroSchool', 'Chrysalis High', 'Candor International School', 'Smrti Academy', 'Delhi World Foundation',
                'ACTS Secondary School', 'Universal Chess Academy', 'Kidzee', 'Koshys Group of Institutions', 'Basil Woods Nature School',
            ]),
        ];

        foreach ($groups as $kind => $entries) {
            foreach ($entries as $title => $value) {
                DB::table('about_sections')->insert([
                    'kind' => $kind,
                    'title' => $title,
                    'subtitle' => $kind === 'achievement' ? (string) $value : null,
                    'image_url' => $kind === 'partner' ? '/images/partners/Client-'.($value + 1).'.png' : null,
                    'display_order' => $kind === 'partner' ? $value : array_search($title, array_keys($entries), true),
                    'published' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        // Keep administrator edits on rollback.
    }
};
