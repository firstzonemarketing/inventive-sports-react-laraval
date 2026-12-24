<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('site_sections', function (Blueprint $table) {
            $table->string('name', 120)->primary();
            $table->unsignedInteger('revision');
            $table->longText('items');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_sections');
    }
};
