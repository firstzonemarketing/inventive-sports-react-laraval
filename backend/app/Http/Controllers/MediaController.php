<?php

namespace App\Http\Controllers;

use App\Models\MediaAsset;
use App\Services\SiteMedia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class MediaController
{
    public function index(Request $request)
    {
        $query = MediaAsset::query()->latest('id');
        $search = trim((string) $request->query('search'));
        if ($search !== '') {
            $query->where('filename', 'like', '%'.substr($search, 0, 100).'%');
        }
        $page = $query->paginate(20);

        return response()->json([
            'data' => $page->items(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage()],
        ]);
    }

    public function show(MediaAsset $media)
    {
        return response()->json(['data' => $media, 'references' => SiteMedia::references($media->url)]);
    }

    public function store(Request $request)
    {
        $metadata = $this->upload($request);
        try {
            $media = DB::transaction(function () use ($request, $metadata) {
                $media = MediaAsset::create($metadata);
                $this->log($request, $media, 'upload');
                return $media;
            });
        } catch (Throwable $error) {
            Storage::disk('public')->delete($metadata['path']);
            throw $error;
        }

        return response()->json(['data' => $media], 201);
    }

    public function update(Request $request, MediaAsset $media)
    {
        $values = $request->validate(['filename' => ['required', 'string', 'max:255']]);
        DB::transaction(function () use ($request, $media, $values) {
            $current = MediaAsset::lockForUpdate()->findOrFail($media->id);
            $current->update($values);
            $this->log($request, $current, 'update');
        });

        return $this->show($media->refresh());
    }

    public function replace(Request $request, MediaAsset $media)
    {
        $metadata = $this->upload($request);
        try {
            $oldPath = DB::transaction(function () use ($request, $media, $metadata) {
                $current = MediaAsset::lockForUpdate()->findOrFail($media->id);
                $before = $current->url;
                $oldPath = $current->path;
                if (str_starts_with($current->mime_type, 'video/') !== str_starts_with($metadata['mime_type'], 'video/')) {
                    throw ValidationException::withMessages(['file' => 'Choose a replacement of the same media type.']);
                }
                $current->update($metadata);
                SiteMedia::replaceReferences($before, $current->url);
                $this->log($request, $current, 'replace');
                return $oldPath;
            });
        } catch (Throwable $error) {
            Storage::disk('public')->delete($metadata['path']);
            throw $error;
        }

        $this->removeFile($oldPath);
        return $this->show($media->refresh());
    }

    public function destroy(Request $request, MediaAsset $media)
    {
        $path = DB::transaction(function () use ($request, $media) {
            $current = MediaAsset::lockForUpdate()->findOrFail($media->id);
            abort_if(SiteMedia::references($current->url), 409, 'This file is in use. Remove its assignments before deleting it.');
            $this->log($request, $current, 'delete');
            $current->delete();
            return $current->path;
        });

        $this->removeFile($path);
        return response()->noContent();
    }

    private function upload(Request $request): array
    {
        $request->validate([
            'file' => ['required', 'file', 'mimetypes:image/jpeg,image/png,image/webp,video/mp4', 'max:51200'],
        ]);
        $file = $request->file('file');
        if (str_starts_with($file->getMimeType(), 'image/')) {
            validator(['file' => $file], [
                'file' => ['image', 'max:8192', 'dimensions:max_width=6000,max_height=6000'],
            ])->validate();
        }

        $path = $file->store('media', 'public');
        try {
            return SiteMedia::metadata($path, mb_substr($file->getClientOriginalName(), 0, 255));
        } catch (Throwable $error) {
            Storage::disk('public')->delete($path);
            throw $error;
        }
    }

    private function removeFile(string $path): void
    {
        try {
            Storage::disk('public')->delete($path);
        } catch (Throwable $error) {
            report($error);
        }
    }

    private function log(Request $request, MediaAsset $media, string $action): void
    {
        DB::table('activity_logs')->insert([
            'user_id' => $request->user()->id,
            'action' => $action,
            'resource' => 'media',
            'record_id' => $media->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
