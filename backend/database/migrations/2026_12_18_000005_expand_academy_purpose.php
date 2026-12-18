<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $statements = [
            'vision' => 'We envision an India where every child can explore sports and the performing arts. On the field or on stage, children discover their strengths, gain confidence and find a passion they can pursue for life.',
            'mission' => 'We offer every student personalised coaching in sports and the performing arts. With regular practice and feedback, students sharpen their skills, learn to work as a team and grow from setbacks.',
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
