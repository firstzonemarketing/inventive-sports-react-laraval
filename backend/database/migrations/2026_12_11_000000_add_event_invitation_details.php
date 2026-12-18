<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->string('venue')->nullable();
            $table->string('age_categories')->nullable();
            $table->text('eligibility')->nullable();
            $table->string('registration_fee')->nullable();
            $table->text('prizes')->nullable();
            $table->text('schedule')->nullable();
            $table->text('rules')->nullable();
            $table->string('registration_url', 2048)->nullable();
            $table->dateTime('registration_deadline')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->dropColumn(['venue', 'age_categories', 'eligibility', 'registration_fee', 'prizes',
                'schedule', 'rules', 'registration_url', 'registration_deadline']);
        });
    }
};
