<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AboutTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_page_content_and_sitemap_follow_publication(): void
    {
        $this->seed();
        $this->getJson('/api/content/all')->assertOk()
            ->assertJsonPath('data.programme_chess_skills', 'Piece movement and board vision; calculation and tactics; opening principles; endgames and game review');
        $this->getJson('/api/sports/chess')->assertOk()->assertJsonPath(
            'data.description',
            'Chess gives players time to think ahead, recognise threats and weigh alternatives. A position can change with one move, so each exercise asks students to explain the idea behind their choice.'
        );
        $this->getJson('/api/settings')->assertJsonPath('data.instagram', 'https://www.instagram.com/inventive.sports/');
        $this->get('/sitemap.xml')->assertOk()->assertSee('/sports/indoor', false)
            ->assertSee('/sports/chess', false)->assertDontSee('/shop<', false);
        DB::table('sports')->where('slug', 'chess')->update(['published' => false]);
        $this->get('/sitemap.xml')->assertDontSee('/sports/chess', false);
    }

    public function test_school_programmes_flag_controls_public_settings_and_sitemap(): void
    {
        config(['inventive.school_programmes_enabled' => false]);
        $this->getJson('/api/settings')->assertOk()->assertJsonPath('data.school_programmes_enabled', false);
        $this->get('/sitemap.xml')->assertOk()->assertDontSee('/school-programmes', false);

        config(['inventive.school_programmes_enabled' => true]);
        $this->getJson('/api/settings')->assertOk()->assertJsonPath('data.school_programmes_enabled', true);
        $this->get('/sitemap.xml')->assertOk()->assertSee('/school-programmes', false);
    }

    public function test_about_content_obeys_publication_and_order(): void
    {
        $this->getJson('/api/about')->assertOk()->assertJsonFragment(['title' => 'Our Vision']);
        $this->getJson('/api/admin/about-sections')->assertUnauthorized();

        Sanctum::actingAs(User::create([
            'name' => 'Editor', 'email' => 'editor@example.test',
            'password' => 'test-about-passphrase', 'role' => 'admin',
        ]));
        $coach = [
            'kind' => 'coaches', 'title' => 'Test coach', 'subtitle' => 'Test specialisation',
            'body' => 'Test profile', 'image_url' => '/images/about/binoy.jpeg',
            'display_order' => 0, 'published' => false,
        ];
        $draft = $this->postJson('/api/admin/about-sections', $coach)->assertCreated()->json('data.id');
        $this->getJson('/api/about')->assertJsonMissing(['id' => $draft]);
        $this->patchJson("/api/admin/about-sections/$draft", [...$coach, 'published' => true])->assertOk();
        $this->getJson('/api/about')->assertJsonPath('data.0.id', $draft);
        $this->getJson('/api/admin/about-sections?kind=coaches')->assertJsonPath('data.0.id', $draft);
        $this->postJson('/api/admin/about-sections', [...$coach, 'kind' => 'unsupported'])->assertUnprocessable();
        $this->deleteJson("/api/admin/about-sections/$draft")->assertOk();
        $this->getJson('/api/about')->assertJsonMissing(['id' => $draft]);

        $gallery = DB::table('gallery_images')->where('published', true)->first();
        $this->patchJson("/api/admin/gallery/$gallery->id", [
            'title' => $gallery->title, 'category' => $gallery->category, 'image_url' => $gallery->image_url,
            'display_order' => $gallery->display_order, 'published' => true, 'show_on_about' => false,
        ])->assertOk();
        $this->getJson('/api/gallery')->assertJsonFragment(['id' => $gallery->id, 'show_on_about' => false]);
    }
}
