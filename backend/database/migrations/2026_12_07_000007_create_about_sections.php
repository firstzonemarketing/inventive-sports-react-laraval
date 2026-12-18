<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        $rows = json_decode(file_get_contents(database_path('data/about.json')), true, 512, JSON_THROW_ON_ERROR);
        Schema::create('about_sections', function (Blueprint $table) {
            $table->id();
            $table->string('kind', 32);
            $table->string('title', 200);
            $table->string('subtitle', 200)->nullable();
            $table->text('body')->nullable();
            $table->string('image_url', 2048)->nullable();
            $table->unsignedInteger('display_order')->default(0);
            $table->boolean('published')->default(false);
            $table->timestamps();
            $table->index(['kind', 'published', 'display_order']);
        });
        foreach ($rows as &$row) {
            $row['created_at'] = $row['updated_at'] = now();
        }
        unset($row);
        DB::table('about_sections')->insert($rows);

        Schema::table('gallery_images', function (Blueprint $table) {
            $table->boolean('show_on_about')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('gallery_images', fn (Blueprint $table) => $table->dropColumn('show_on_about'));
        Schema::dropIfExists('about_sections');
    }
};
