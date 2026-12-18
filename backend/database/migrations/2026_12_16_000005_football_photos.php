<?php

use App\Models\MediaAsset;
use App\Services\SiteMedia;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\{DB, Storage};

return new class extends Migration {
    public function up(): void
    {
        $photos = [
            1 => ['pexels-martin-bohac-138434526-10475536.webp', 'Children competing for the ball on a football pitch'],
            2 => ['pexels-nataly-leal-2152838285-32424859.webp', 'Footballers watching a high ball near the goal'],
            3 => ['pexels-franco-monsalvo-252430633-13241581.webp', 'A player controlling the ball during a match'],
        ];
        DB::transaction(function () use ($photos) {
            $disk = Storage::disk('public');
            foreach ($photos as $order => [$file, $title]) {
                $source = database_path("media/images/$file");
                $path = 'media/originals/'.substr(hash_file('sha256', $source), 0, 16).'/images/'.$file;
                if (!$disk->exists($path) && !$disk->put($path, file_get_contents($source))) {
                    throw new RuntimeException("Could not store $file");
                }
                $asset = MediaAsset::firstOrCreate(['path'=>$path], SiteMedia::metadata($path, $file));
                $rows = DB::table('gallery_images')->where('programme_slug', 'football');
                $fields = [
                    'title'=>$title, 'image_url'=>$asset->url, 'display_order'=>$order,
                    'photo_credit'=>null, 'photo_license'=>null, 'photo_source'=>null, 'updated_at'=>now(),
                ];
                if ($order === 1 && (clone $rows)->where('image_url','like','%/pexels-nn-ton-nn-271957085-26283685.webp')->update($fields)) {
                    continue;
                }
                if (!$rows->where('image_url', $asset->url)->exists()) {
                    DB::table('gallery_images')->insert($fields + [
                        'programme_slug'=>'football', 'category'=>'Outdoor Games', 'media_type'=>'image',
                        'published'=>true, 'show_on_about'=>false, 'created_at'=>now(),
                    ]);
                }
            }
        });
    }

    public function down(): void
    {
        throw new LogicException('Restore a backup to revert the football media assignments without losing CMS edits.');
    }
};
