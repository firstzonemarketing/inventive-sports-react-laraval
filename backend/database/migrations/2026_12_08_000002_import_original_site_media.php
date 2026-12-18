<?php

use App\Models\MediaAsset;
use App\Services\SiteMedia;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

return new class extends Migration {
    public function up(): void
    {
        $source = database_path('media');
        $files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($source, FilesystemIterator::SKIP_DOTS));
        $disk = Storage::disk('public');
        $imported = [];

        foreach ($files as $file) {
            if (!$file->isFile()) {
                continue;
            }
            $relative = str_replace('\\', '/', substr($file->getPathname(), strlen($source) + 1));
            $hash = hash_file('sha256', $file->getPathname());
            $path = 'media/originals/'.substr($hash, 0, 16).'/'.$relative;
            if (!$disk->exists($path) || hash_file('sha256', $disk->path($path)) !== $hash) {
                $stream = fopen($file->getPathname(), 'rb');
                try {
                    $disk->put($path, $stream);
                } finally {
                    if (is_resource($stream)) {
                        fclose($stream);
                    }
                }
            }
            $imported['/'.$relative] = SiteMedia::metadata($path, $file->getFilename());
        }

        $slots = json_decode(file_get_contents(database_path('data/media-slots.json')), true, 512, JSON_THROW_ON_ERROR);
        DB::transaction(function () use ($disk, $imported, $slots) {
            foreach ($imported as $original => $metadata) {
                $asset = MediaAsset::firstOrCreate(['path' => $metadata['path']], $metadata);
                SiteMedia::replaceReferences($original, $asset->url);
            }

            foreach ($disk->files('media') as $path) {
                MediaAsset::firstOrCreate(['path' => $path], SiteMedia::metadata($path, basename($path)));
            }

            foreach ($slots as $key => $original) {
                $url = '/storage/'.$imported[$original]['path'];
                $row = DB::table('website_settings')->where('key', $key);
                if (!$row->exists()) {
                    DB::table('website_settings')->insert(['key' => $key, 'value' => $url, 'created_at' => now(), 'updated_at' => now()]);
                } elseif (blank($row->value('value'))) {
                    $row->update(['value' => $url, 'updated_at' => now()]);
                }
            }
        });
    }

    public function down(): void
    {
        throw new LogicException('Imported media and references are retained. Restore a backup to revert.');
    }
};
