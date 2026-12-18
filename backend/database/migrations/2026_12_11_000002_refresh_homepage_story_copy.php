<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const COPY = [
        'home_welcome_detail' => "Families can begin with a free demo and talk to the academy about a child's interests, previous experience and what they would like to develop.",
        'home_experience' => 'Children discover new techniques, understand their purpose and learn through guided demonstrations.',
        'home_experience_detail' => 'Students develop physical coordination, concentration and confidence by working on one skill at a time.',
        'home_experience_growth' => 'Children learn to respond to feedback, work with others, overcome setbacks and recognise their progress. Creative practice gives them room to try different ideas and explain their choices.',
        'home_parents_coaching' => 'Coaches demonstrate skills, break them into manageable parts and provide constructive feedback to support children at different learning stages.',
        'home_parents_structure' => "Structured practice helps children understand what they are learning and why. Feedback helps families understand their child's development.",
        'home_parents_confidence' => 'Progress can be a controlled skating stop, a better decision in a game or the confidence to perform in front of others.',
        'plan_personal' => "Understand the child's interests, experience and what they want to develop.",
        'plan_scheduling' => 'Discuss a suitable starting point and what an introductory training session involves.',
        'plan_progress' => 'Recognise improvements, discuss feedback and continue developing skills.',
    ];

    private function previousCopy(): array
    {
        return json_decode(file_get_contents(database_path('data/homepage-copy.json')), true, 512, JSON_THROW_ON_ERROR);
    }

    public function up(): void
    {
        $previous = $this->previousCopy();
        foreach (self::COPY as $slug => $value) {
            if (isset($previous[$slug])) {
                DB::table('website_contents')->where('slug', $slug)->where('value', $previous[$slug])
                    ->update(['value' => $value, 'updated_at' => now()]);
            }
            DB::table('website_contents')->insertOrIgnore([
                'slug' => $slug, 'value' => $value, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        $previous = $this->previousCopy();
        foreach (self::COPY as $slug => $value) {
            $row = DB::table('website_contents')->where('slug', $slug)->where('value', $value);
            if (isset($previous[$slug])) {
                $row->update(['value' => $previous[$slug], 'updated_at' => now()]);
            } else {
                $row->delete();
            }
        }
    }
};
