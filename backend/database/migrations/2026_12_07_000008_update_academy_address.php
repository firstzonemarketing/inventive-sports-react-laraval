<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const ADDRESS = 'Inventive Sports & Performing Arts, Kammanahalli Main Road, Bengaluru, Karnataka 560084';

    public function up(): void
    {
        DB::transaction(function () {
            DB::table('website_settings')->where('key', 'address')
                ->update(['value' => self::ADDRESS, 'updated_at' => now()]);
            DB::table('faqs')->where('question', 'Where is the academy?')
                ->where('answer', 'Kammanahalli, Bangalore.')
                ->update(['answer' => self::ADDRESS, 'updated_at' => now()]);
            DB::table('about_sections')->where('kind', 'facilities')->where('subtitle', 'Kammanahalli, Bangalore')
                ->update(['subtitle' => null, 'updated_at' => now()]);
        });
    }

    public function down(): void
    {
        // Keep the confirmed address when rolling back other application changes.
    }
};
