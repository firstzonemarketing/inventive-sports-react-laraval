<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('media_assets', function (Blueprint $table) {
            $table->id();
            $table->string('path')->unique();
            $table->string('filename');
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('size');
            $table->unsignedInteger('width')->nullable();
            $table->unsignedInteger('height')->nullable();
            $table->char('sha256', 64);
            $table->timestamps();
        });
        Schema::table('sports_categories', function (Blueprint $table) {
            $table->string('image_url', 2048)->nullable();
        });
    }

    public function down(): void
    {
        throw new LogicException('Media records and category associations are retained. Restore a backup to revert.');
    }
};
