<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private function practiceCopy(): array
    {
        return json_decode(file_get_contents(database_path('data/programme-practice.json')), true, 512, JSON_THROW_ON_ERROR);
    }

    public function up(): void
    {
        $now = now();
        $rows = [];
        foreach ($this->practiceCopy() as $slug => $value) {
            $rows[] = ['slug' => $slug, 'value' => $value, 'created_at' => $now, 'updated_at' => $now];
        }
        DB::table('website_contents')->insertOrIgnore($rows);
    }

    public function down(): void
    {
        foreach ($this->practiceCopy() as $slug => $value) {
            DB::table('website_contents')->where('slug', $slug)->where('value', $value)->delete();
        }
    }
};
