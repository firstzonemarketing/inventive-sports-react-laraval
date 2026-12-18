<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const COPY = [
        'chess_intro' => 'Develop concentration, strategic thinking and confident decision-making through structured chess training at Inventive Sports & Performing Arts.',
        'chess_overview' => 'Patience starts with a pause. What did the last move change? By tracing threats and testing possible replies, students break a difficult position into smaller problems and use logic to decide which move to play.',
        'chess_feedback' => 'A coach and player can replay a turning point together. What did the player see? Which reply came as a surprise? A specific observation, like missing a check, gives the student something concrete to practise in the next game.',
        'chess_beyond' => 'The same pause helps in a classroom. Read the whole question, separate what you know from what you need to find out, then check your answer. In everyday decisions, try imagining the consequences of two choices before committing to one.',
        'chess_age' => 'Share the student’s age and playing experience with the academy when you enquire. The team can confirm a suitable group.',
    ];

    public function up(): void
    {
        foreach (self::COPY as $slug => $value) {
            DB::table('website_contents')->insertOrIgnore([
                'slug' => $slug, 'value' => $value, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        foreach (self::COPY as $slug => $value) {
            DB::table('website_contents')->where(compact('slug', 'value'))->delete();
        }
    }
};
