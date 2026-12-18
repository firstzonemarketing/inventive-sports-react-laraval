<?php

use App\Models\MediaAsset;
use App\Services\SiteMedia;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\{DB, Storage};

return new class extends Migration {
    private const PHOTOS = [
        'basketball' => [
            ['pexels-rdne-8337493.webp', 'Players watching a jump shot on an outdoor basketball court'],
            ['april-walker-jM0sC7ttmRE-unsplash.webp', 'Youth basketball players defending an indoor possession'],
            ['ashwin-vaswani-ViJe3T1m5KE-unsplash.webp', 'A basketball in flight on a palm-lined court at sunset'],
        ],
        'football' => [
            ['pexels-mytho-38838943.webp', 'Players in blue contesting the ball on grass'],
            ['pexels-nn-ton-nn-271957085-26283685.webp', 'Young footballers training in red shirts and green bibs'],
        ],
    ];

    public function up(): void
    {
        $disk = Storage::disk('public');
        DB::transaction(function () use ($disk) {
            foreach (self::PHOTOS as $slug => $photos) {
                foreach ($photos as $order => [$file, $title]) {
                    $source = database_path('media/images/'.$file);
                    $path = 'media/originals/'.substr(hash_file('sha256', $source), 0, 16).'/images/'.$file;
                    if (!$disk->exists($path) && !$disk->put($path, file_get_contents($source))) {
                        throw new RuntimeException("Unable to store $file");
                    }
                    $asset = MediaAsset::firstOrCreate(['path'=>$path], SiteMedia::metadata($path, $file));
                    $rows = DB::table('gallery_images')->where('programme_slug', $slug);
                    $fields = [
                        'title'=>$title, 'image_url'=>$asset->url, 'display_order'=>$order,
                        'photo_credit'=>null, 'photo_license'=>null, 'photo_source'=>null,
                        'updated_at'=>now(),
                    ];
                    if ($order === 0 && (clone $rows)->where('image_url', 'like', "%/$slug-study.jpg")->update($fields)) {
                        continue;
                    }
                    if (!$rows->where('image_url', $asset->url)->exists()) {
                        DB::table('gallery_images')->insert($fields + [
                            'programme_slug'=>$slug, 'category'=>'Training Sessions', 'published'=>true,
                            'show_on_about'=>false, 'media_type'=>'image', 'created_at'=>now(),
                        ]);
                    }
                }
            }
        });
    }

    public function down(): void
    {
        throw new LogicException('Retain uploaded media and CMS edits. Restore a backup to revert.');
    }
};
