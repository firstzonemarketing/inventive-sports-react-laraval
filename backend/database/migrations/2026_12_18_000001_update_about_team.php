<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::transaction(function () {
            DB::table('about_sections')->where('kind', 'leadership')
                ->where('subtitle', 'Board Advisor')
                ->update(['subtitle' => 'Board of Advisor', 'updated_at' => now()]);

            DB::table('about_sections')->where('kind', 'leadership')
                ->where('title', 'Yuvaraj')->delete();

            $team = DB::table('website_contents')->where('slug', 'team');
            $before = $team->value('value');
            if ($before !== null) {
                $lines = preg_split('/\R/u', $before);
                $lines = array_filter($lines, fn ($line) => !preg_match('/^\s*Yuvaraj\b/iu', $line));
                $after = str_replace('Board Advisor', 'Board of Advisor', implode("\n", $lines));
                if ($after !== $before) {
                    $team->update(['value' => $after, 'updated_at' => now()]);
                }
            }
        });
    }

    public function down(): void
    {
        throw new LogicException('Restore a backup to recover removed team profiles.');
    }
};
