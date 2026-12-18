<?php

namespace Tests\Integration;

use App\Models\MediaAsset;
use App\Models\User;
use App\Services\SiteMedia;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MariaDbMediaTest extends TestCase
{
    public function test_media_crud_and_public_associations_on_existing_mariadb(): void
    {
        if (getenv('INVENTIVE_MEDIA_INTEGRATION') !== '1') {
            $this->markTestSkipped('Opt in to the existing MariaDB integration test.');
        }
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $this->assertSame('inventive_sports', DB::connection()->getDatabaseName());
        $this->assertStringContainsStringIgnoringCase('MariaDB', DB::selectOne('select version() as version')->version);

        $paths = [];
        DB::beginTransaction();
        try {
            $this->getJson('/api/admin/media')->assertUnauthorized();
            $admin = User::create([
                'name' => 'Media integration test',
                'email' => Str::uuid().'@example.test',
                'password' => Str::random(30),
                'role' => 'admin',
            ]);
            Sanctum::actingAs($admin);
            $this->patchJson('/api/admin/features', ['shop_enabled' => true, 'school_programmes_enabled' => true])->assertOk();

            $image = $this->upload('images/academy-4.png');
            $paths[] = $image['path'];
            $video = $this->upload('videos/hero.mp4');
            $paths[] = $video['path'];
            $this->postJson('/api/admin/uploads', ['file' => UploadedFile::fake()->createWithContent('invalid.png', 'invalid')])
                ->assertUnprocessable();
            foreach ([$image, $video] as $media) {
                Storage::disk('public')->assertExists($media['path']);
                $this->getJson('/api/admin/media/'.$media['id'])->assertOk()->assertJsonPath('data.sha256', $media['sha256']);
            }

            foreach (SiteMedia::SLOTS as $key) {
                $id = DB::table('website_settings')->where('key', $key)->value('id');
                $this->patchJson('/api/admin/settings/'.$id, [
                    'key' => $key, 'value' => $key === 'hero_video' ? $video['url'] : $image['url'],
                ])->assertOk();
            }
            $this->getJson('/api/settings')->assertJsonPath('data.logo_url', $image['url'])
                ->assertJsonPath('data.hero_video', $video['url']);

            $slug = 'media-integration-'.Str::lower(Str::random(12));
            $ordered = ['display_order' => 0, 'published' => true, 'image_url' => $image['url']];
            $category = $this->postJson('/api/admin/sports/categories', $ordered + [
                'name' => 'Media category', 'slug' => $slug, 'description' => 'Media category',
            ])->assertCreated()->json('data.id');
            $this->postJson('/api/admin/sports', $ordered + [
                'name' => 'Media programme', 'slug' => $slug, 'description' => 'Media programme', 'category_id' => $category,
            ])->assertCreated();
            $this->getJson('/api/sports/categories')->assertJsonFragment(['id' => $category, 'image_url' => $image['url']]);
            $this->getJson('/api/sports/'.$slug)->assertJsonPath('data.image_url', $image['url']);

            foreach (['intro', 'leadership', 'coaches', 'partner'] as $kind) {
                $id = $this->postJson('/api/admin/about-sections', $ordered + [
                    'title' => 'Media test '.$kind, 'kind' => $kind,
                ])->assertCreated()->json('data.id');
                $route = $kind === 'partner' ? 'homepage-media' : 'about';
                $this->getJson('/api/'.$route)->assertJsonFragment(['id' => $id, 'image_url' => $image['url']]);
            }

            $galleryPayload = ['title' => 'Media test', 'category' => 'Events', 'published' => true, 'display_order' => 0];
            foreach (['image' => $image, 'video' => $video] as $kind => $media) {
                $id = $this->postJson('/api/admin/gallery', $galleryPayload + [
                    'image_url' => $media['url'], 'media_type' => $kind,
                ])->assertCreated()->json('data.id');
                $this->getJson('/api/gallery')->assertJsonFragment(['id' => $id, 'image_url' => $media['url']]);
            }

            $listing = ['name' => 'Media test', 'description' => 'Fixture', 'slug' => $slug,
                'published' => true, 'featured' => false, 'image_url' => $image['url']];
            foreach (['products' => 'product', 'events' => 'event'] as $resource => $singular) {
                $group = $this->postJson('/api/admin/'.$singular.'-categories', [
                    'name' => 'Media test', 'slug' => $slug,
                ])->assertCreated()->json('data.id');
                $extras = $resource === 'products'
                    ? ['stock' => 1, 'price' => 10]
                    : ['location' => 'Fixture', 'starts_at' => now()->addDay()->format('Y-m-d\TH:i'),
                        'ends_at' => now()->addDays(2)->format('Y-m-d\TH:i'), 'registration_open' => false];
                $listingId = $this->postJson('/api/admin/'.$resource, $listing + $extras + ['category_id' => $group])
                    ->assertCreated()->json('data.id');
                $this->postJson('/api/admin/'.$singular.'-images', [
                    $singular.'_id' => $listingId, 'image_url' => $image['url'], 'alt_text' => 'Media test',
                ])->assertCreated();
                $public = $resource === 'products' ? 'shop/products' : 'events';
                $this->getJson('/api/'.$public.'/'.$slug)->assertOk()->assertJsonPath('data.image_url', $image['url'])
                    ->assertJsonPath('data.images.0.image_url', $image['url']);
            }

            $imageRoute = '/api/admin/media/'.$image['id'];
            $this->patchJson($imageRoute, ['filename' => 'Renamed image'])->assertOk()->assertJsonPath('data.filename', 'Renamed image');
            $this->deleteJson($imageRoute)->assertConflict();
            $this->postJson($imageRoute.'/replacement', ['file' => $this->original('videos/hero.mp4')])->assertUnprocessable();
            $replacement = $this->postJson($imageRoute.'/replacement', ['file' => $this->original('images/academy-5.png')])
                ->assertOk()->json('data');
            $paths[] = $replacement['path'];
            $this->assertNotSame($image['url'], $replacement['url']);
            Storage::disk('public')->assertMissing($image['path']);
            Storage::disk('public')->assertExists($replacement['path']);
            $this->assertSame([], SiteMedia::references($image['url']));
            $this->assertCount(20, SiteMedia::references($replacement['url']));
            $this->getJson('/api/settings')->assertJsonPath('data.logo_url', $replacement['url']);

            $videoRoute = '/api/admin/media/'.$video['id'];
            $newVideo = $this->postJson($videoRoute.'/replacement', ['file' => $this->original('videos/hero.mp4')])
                ->assertOk()->json('data');
            $paths[] = $newVideo['path'];
            $this->getJson('/api/settings')->assertJsonPath('data.hero_video', $newVideo['url']);
            $this->getJson('/api/gallery')->assertJsonFragment(['image_url' => $newVideo['url'], 'media_type' => 'video']);
            $this->deleteJson($videoRoute)->assertConflict();

            $baselineImage = MediaAsset::where('path', 'like', '%/images/academy-4.png')->firstOrFail();
            $baselineVideo = MediaAsset::where('path', 'like', '%/videos/hero.mp4')->firstOrFail();
            SiteMedia::replaceReferences($replacement['url'], $baselineImage->url);
            SiteMedia::replaceReferences($newVideo['url'], $baselineVideo->url);
            foreach ([$image['id'] => $replacement['path'], $video['id'] => $newVideo['path']] as $id => $path) {
                $this->deleteJson('/api/admin/media/'.$id)->assertNoContent();
                $this->getJson('/api/admin/media/'.$id)->assertNotFound();
                Storage::disk('public')->assertMissing($path);
            }
        } finally {
            DB::rollBack();
            Storage::disk('public')->delete($paths);
        }
    }

    private function original(string $relative): UploadedFile
    {
        return new UploadedFile(database_path('media/'.$relative), basename($relative), null, null, true);
    }

    private function upload(string $relative): array
    {
        return $this->postJson('/api/admin/uploads', ['file' => $this->original($relative)])->assertCreated()->json('data');
    }
}
