<?php

namespace App\Http\Controllers;

use App\Services\SiteMedia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SiteSectionController
{
    public function index(Request $request)
    {
        $sections = [];
        foreach (DB::table('site_sections')->get() as $row) {
            $items = json_decode($row->items, true);
            if (!$request->is('api/admin/*')) {
                $items = array_values(array_filter($items, fn ($item) => empty($item['hidden'])));
            }
            $sections[$row->name] = ['revision' => $row->revision, 'items' => $items];
        }
        return response()->json(['data' => (object) $sections])->header('Cache-Control', 'no-store');
    }

    public function update(Request $request, string $name)
    {
        $data = $request->validate([
            'revision' => 'required|integer|min:0',
            'items' => 'present|array|list|max:300',
            'items.*' => 'array:id,kind,title,body,url,media,alt,hidden,label',
            'items.*.id' => ['required','string','distinct','regex:/^[a-zA-Z0-9_-]{1,100}$/'],
            'items.*.kind' => 'required|in:slot,link,banner,text,copy,faqs',
            'items.*.title' => 'nullable|string|max:500',
            'items.*.label' => 'nullable|string|max:150',
            'items.*.body' => 'nullable|string|max:12000',
            'items.*.alt' => 'nullable|string|max:500',
            'items.*.hidden' => 'boolean',
            'items.*.media' => ['nullable','string','max:500','regex:~^/storage/[a-zA-Z0-9_./-]+$~D'],
            'items.*.url' => ['nullable','string','max:2048','regex:~^(?:/(?!/)|https://[a-zA-Z0-9]|#[a-zA-Z0-9_-])[^\s\\\\]*$~D'],
        ]);
        $items = $data['items'];
        $revision = (int) $data['revision'];
        DB::transaction(function () use ($items, $revision, $name) {
            foreach ($items as $i => $item) {
                if ($item['kind'] === 'link' && (empty($item['url']) || empty($item['title']))) {
                    throw ValidationException::withMessages(["items.$i" => 'Each menu link needs a label and destination.']);
                }
                if (str_starts_with($item['url'] ?? '', 'https://') && !filter_var($item['url'], FILTER_VALIDATE_URL)) {
                    throw ValidationException::withMessages(["items.$i.url" => 'Enter a valid HTTPS address.']);
                }
                $file = !empty($item['media']) ? SiteMedia::findUpload($item['media']) : null;
                if (!empty($item['media']) && (!$file || ($name === 'Pictures' && !str_starts_with($file->mime_type, 'image/')))) {
                    throw ValidationException::withMessages(["items.$i.media" => 'Select an existing library file.']);
                }
            }
            $values = ['revision' => $revision + 1, 'items' => json_encode($items, JSON_THROW_ON_ERROR)];
            $table = DB::table('site_sections');
            $saved = $revision
                ? $table->where('name', $name)->where('revision', $revision)->update($values)
                : $table->insertOrIgnore(['name' => $name] + $values);
            abort_unless($saved, 409, 'This section changed. Reload before saving again.');
        });
        return response()->json(['data' => ['revision' => $revision + 1, 'items' => $items]]);
    }
}
