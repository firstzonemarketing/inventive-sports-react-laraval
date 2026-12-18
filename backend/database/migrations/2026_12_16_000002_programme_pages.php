<?php

use App\Models\MediaAsset;
use App\Services\SiteMedia;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\{DB, Schema, Storage};

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasColumn('gallery_images', 'programme_slug')) {
            Schema::table('gallery_images', function (Blueprint $table) {
                $table->string('programme_slug', 60)->nullable()->index();
                $table->string('photo_credit')->nullable();
                $table->string('photo_source', 500)->nullable();
                $table->string('photo_license')->nullable();
            });
        }
        $read = fn ($name) => json_decode(file_get_contents(database_path("data/$name.json")), true, 512, JSON_THROW_ON_ERROR);
        $timestamps = ['created_at' => now(), 'updated_at' => now()];
        foreach ($read('programme-pages') as $slug => $fields) {
            foreach ($fields as $key => $value) {
                DB::table('website_contents')->insertOrIgnore([
                    'slug' => "programme_{$slug}_{$key}", 'value' => $value,
                ] + $timestamps);
            }
        }
        $disk = Storage::disk('public');
        foreach ($read('programme-photos') as $order => $photo) {
            $file = $photo['file'];
            $src = database_path("media/images/$file");
            $path = 'media/originals/'.substr(hash_file('sha256', $src), 0, 16)."/images/$file";
            if (!$disk->exists($path)) {
                $disk->put($path, file_get_contents($src));
            }
            $asset = MediaAsset::firstOrCreate(['path' => $path], SiteMedia::metadata($path, $file));
            DB::table('gallery_images')->insertOrIgnore([
                'programme_slug' => $photo['slug'], 'title' => $photo['title'],
                'category' => in_array($photo['slug'], ['music','dance','theatre']) ? 'Performing Arts' : 'Training Sessions',
                'image_url' => $asset->url, 'display_order' => $order,
                'photo_credit' => $photo['credit'], 'photo_source' => $photo['source'],
                'photo_license' => $photo['license'], 'media_type' => 'image',
                'show_on_about' => false, 'published' => true,
            ] + $timestamps);
        }
    }

    public function down(): void
    {
        throw new LogicException('Retain programme content, photo credits and media. Restore a backup to revert.');
    }
};
