<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('about_sections')
            ->where('kind', 'partner')
            ->where('title', 'Universal Chess Academy')
            ->where('published', true)
            ->update(['published' => false, 'updated_at' => now()]);
    }

    public function down(): void
    {
        // Preserve the administrator's current publication settings.
    }
};
