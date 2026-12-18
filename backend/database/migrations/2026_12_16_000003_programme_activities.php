<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private function content(): array
    {
        return json_decode(file_get_contents(database_path('data/programme-activities.json')), true, 512, JSON_THROW_ON_ERROR);
    }

    public function up(): void
    {
        foreach ($this->content() as $slug => $value) {
            DB::table('website_contents')->insertOrIgnore(compact('slug','value') + ['created_at'=>now(),'updated_at'=>now()]);
        }
    }

    public function down(): void
    {
        foreach ($this->content() as $slug => $value) {
            DB::table('website_contents')->where(compact('slug','value'))->delete();
        }
    }
};
