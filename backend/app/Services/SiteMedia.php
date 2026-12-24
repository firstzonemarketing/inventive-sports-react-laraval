<?php

namespace App\Services;

use App\Models\MediaAsset;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class SiteMedia
{
    public const SLOTS = [
        'logo_url', 'favicon_url', 'apple_touch_icon', 'hero_video', 'hero_poster', 'home_welcome_image',
        'home_skating_image', 'home_chess_image', 'school_programmes_image', 'fallback_image',
    ];

    public const IMAGE_TABLES = [
        'sports_categories', 'sports', 'about_sections', 'gallery_images', 'products',
        'product_images', 'events', 'event_images',
    ];

    public static function references(string $url): array
    {
        $references = [];
        $slots = DB::table('website_settings')->whereIn('key', self::SLOTS)->where('value', $url)->pluck('key');
        foreach ($slots as $slot) {
            $references[] = ['table' => 'website_settings', 'key' => $slot];
        }
        foreach (self::IMAGE_TABLES as $table) {
            foreach (DB::table($table)->where('image_url', $url)->pluck('id') as $id) {
                $references[] = ['table' => $table, 'id' => $id];
            }
        }
        if (!\Illuminate\Support\Facades\Schema::hasTable('site_sections')) return $references;
        foreach (DB::table('site_sections')->get() as $section) {
            if (in_array($url, array_column(json_decode($section->items, true), 'media'), true)) {
                $references[] = ['table' => 'site_sections', 'key' => $section->name];
            }
        }
        return $references;
    }

    public static function replaceReferences(string $before, string $after): void
    {
        foreach (\Illuminate\Support\Facades\Schema::hasTable('site_sections') ? DB::table('site_sections')->lockForUpdate()->get() : [] as $section) {
            $items = json_decode($section->items, true);
            if (!in_array($before, array_column($items, 'media'), true)) continue;
            foreach ($items as $i => $item) {
                if (($item['media'] ?? null) === $before) $items[$i]['media'] = $after;
            }
            DB::table('site_sections')->where('name', $section->name)->update([
                'items' => json_encode($items), 'revision' => $section->revision + 1,
            ]);
        }
        DB::table('website_settings')->whereIn('key', self::SLOTS)->where('value', $before)
            ->update(['value' => $after, 'updated_at' => now()]);
        foreach (self::IMAGE_TABLES as $table) {
            DB::table($table)->where('image_url', $before)->update(['image_url' => $after, 'updated_at' => now()]);
        }
    }

    public static function metadata(string $path, string $filename): array
    {
        $absolute = Storage::disk('public')->path($path);
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($absolute);
        $dimensions = str_starts_with($mime, 'image/') ? getimagesize($absolute) : false;

        return [
            'path' => $path,
            'filename' => $filename,
            'mime_type' => $mime,
            'size' => filesize($absolute),
            'width' => $dimensions[0] ?? null,
            'height' => $dimensions[1] ?? null,
            'sha256' => hash_file('sha256', $absolute),
        ];
    }

    public static function resolveOriginal(string $url): ?string
    {
        if (!preg_match('~^/(?:images|videos)/[a-zA-Z0-9_./-]+$~', $url) || str_contains($url, '..')) {
            return null;
        }
        $original = database_path('media'.$url);
        if (!is_file($original)) {
            return null;
        }
        $path = 'media/originals/'.substr(hash_file('sha256', $original), 0, 16).$url;

        return MediaAsset::where('path', $path)->exists() ? '/storage/'.$path : null;
    }

    public static function findUpload(string $url): ?MediaAsset
    {
        if (!str_starts_with($url, '/storage/')) {
            return null;
        }

        return MediaAsset::where('path', substr($url, 9))->lockForUpdate()->first();
    }
}
