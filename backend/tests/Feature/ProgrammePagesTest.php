<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProgrammePagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_programmes_and_bookings(): void
    {
        $this->seed();
        $copy = $this->getJson('/api/content/all')->assertOk()->json('data');
        foreach (['badminton','football','basketball','cricket','skating','dance','music','theatre'] as $index => $slug) {
            $sport = $this->getJson("/api/sports/$slug")->assertOk()->json('data');
            $this->assertNotEmpty($sport['photos']);
            $this->assertNotEmpty($copy["programme_{$slug}_headline"]);
            $email = "$slug@example.org";
            $this->withServerVariables(['REMOTE_ADDR' => "192.0.2.".($index+1)])->postJson('/api/demo-bookings', [
                'sport_id' => $sport['id'], 'full_name' => 'Test Student', 'school_name' => 'Test School',
                'contact_number' => "987654321$index", 'email' => $email, 'consent' => true,
            ])->assertCreated();
            $this->assertDatabaseHas('demo_bookings', ['email' => $email, 'sport_id' => $sport['id']]);
        }
    }

    public function test_admin_can_change_copy_and_gallery_visibility(): void
    {
        $this->seed();
        Sanctum::actingAs(User::create(['name'=>'Admin','email'=>'editor@example.org','password'=>'local-test-only','role'=>'admin']));
        $slug = 'programme_music_headline';
        $id = DB::table('website_contents')->where('slug',$slug)->value('id');
        $this->patchJson("/api/admin/content/$id", ['slug'=>$slug,'value'=>'A new phrase'])->assertOk();
        $this->getJson('/api/content/all')->assertJsonPath("data.$slug", 'A new phrase');
        $photo = $this->getJson('/api/sports/music')->json('data.photos.0');
        $this->getJson('/api/gallery')->assertJsonMissing(['image_url'=>$photo['image_url']]);
        $replacement = $this->getJson('/api/sports/music')->json('data.photos.1');
        foreach (['image_url','title','photo_source','photo_license','photo_credit'] as $field) {
            $photo[$field] = $replacement[$field];
        }
        $this->patchJson('/api/admin/gallery/'.$photo['id'], $photo)->assertOk();
        $this->getJson('/api/sports/music')->assertJsonPath('data.photos.0.image_url', $replacement['image_url']);
        $photo['published'] = false;
        $this->patchJson('/api/admin/gallery/'.$photo['id'], $photo)->assertOk();
        $this->getJson('/api/sports/music')->assertJsonCount(1,'data.photos')->assertJsonPath('data.photos.0.id', $replacement['id']);
    }
}
