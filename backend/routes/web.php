<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json(['service' => 'Inventive Sports API']));

Route::get('/site-share-image', function () {
    $url = DB::table('website_settings')->where('key', 'logo_url')->value('value');
    abort_unless(filled($url), 404);

    if (str_starts_with($url, 'https://')) {
        return redirect()->away($url)->header('Cache-Control', 'no-store');
    }

    abort_unless(str_starts_with($url, '/storage/'), 404);
    $media = \App\Models\MediaAsset::where('path', substr($url, 9))->firstOrFail();
    $disk = \Illuminate\Support\Facades\Storage::disk('public');
    abort_unless(str_starts_with($media->mime_type, 'image/') && $disk->exists($media->path), 404);

    return response()->file($disk->path($media->path), [
        'Content-Type' => $media->mime_type,
        'Cache-Control' => 'no-store',
    ]);
});

Route::get('/sitemap.xml', function () {
    $origin = rtrim(config('inventive.site_url'), '/');
    $paths = ['/', '/about', '/gallery', '/events', '/contact', '/book-demo',
        '/privacy-policy', '/terms-and-conditions'];
    if (\App\Http\Controllers\FeatureController::flags()['school_programmes_enabled']) {
        $paths[] = '/school-programmes';
    }
    $categoryPaths = ['indoor-games' => '/sports/indoor', 'outdoor-games' => '/sports/outdoor',
        'performing-arts' => '/sports/performing-arts'];
    $categories = DB::table('sports_categories')->where('published', true)->pluck('slug', 'id');
    foreach ($categories as $slug) {
        $paths[] = $categoryPaths[$slug] ?? '/category/'.rawurlencode($slug);
    }
    foreach (DB::table('sports')->where('published', true)->whereIn('category_id', $categories->keys())->pluck('slug') as $slug) {
        $paths[] = '/sports/'.rawurlencode($slug);
    }
    foreach (DB::table('events')->where('published', true)->pluck('slug') as $slug) {
        $paths[] = '/events/'.rawurlencode($slug);
    }
    if (\App\Http\Controllers\FeatureController::flags()['shop_enabled']) {
        $paths[] = '/shop';
        foreach (DB::table('products')->where('published', true)->pluck('slug') as $slug) {
            $paths[] = '/shop/'.rawurlencode($slug);
        }
    }

    $xml = new XMLWriter();
    $xml->openMemory();
    $xml->startDocument('1.0', 'UTF-8');
    $xml->startElement('urlset');
    $xml->writeAttribute('xmlns', 'http://www.sitemaps.org/schemas/sitemap/0.9');
    foreach (array_unique($paths) as $path) {
        $xml->startElement('url');
        $xml->writeElement('loc', $origin.$path);
        $xml->endElement();
    }
    $xml->endDocument();

    return response($xml->outputMemory(), 200)->header('Content-Type', 'application/xml; charset=UTF-8');
});
