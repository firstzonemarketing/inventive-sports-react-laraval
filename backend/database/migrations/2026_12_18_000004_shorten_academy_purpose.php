<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $statements = [
            'vision' => 'We want every child in India to have the chance to discover their strengths through sports and the performing arts.',
            'mission' => 'We coach children to sharpen their skills, work as a team and learn from setbacks.',
        ];

        foreach ($statements as $kind => $body) {
            DB::table('about_sections')->where('kind', $kind)->where('title', 'Our '.ucfirst($kind))
                ->update(['subtitle' => null, 'body' => $body, 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        // Preserve subsequent editorial changes.
    }
};
