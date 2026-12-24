<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\SiteMedia;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SiteSectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_publishing_order_access_validation_and_conflicts(): void
    {
        $url = '/api/admin/site-sections/Navigation';
        $items = [
            ['id'=>'contact','kind'=>'link','title'=>'Talk to us','url'=>'/contact'],
            ['id'=>'sports','kind'=>'slot','title'=>'Activities'],
        ];
        $payload = ['revision'=>0, 'items'=>$items];
        $this->putJson($url, $payload)->assertUnauthorized();
        $admin = User::create(['name'=>'Editor','email'=>'editor@example.test','password'=>'long-test-pass','role'=>'admin']);
        $this->actingAs($admin, 'web')->putJson($url,$payload)->assertOk();
        $this->putJson($url,$payload)->assertConflict();
        $this->getJson('/api/site-sections')->assertJsonPath('data.Navigation.items', $items);
        $this->putJson($url,['revision'=>1,'items'=>array_reverse($items)])->assertOk();
        $this->getJson('/api/site-sections')->assertJsonPath('data.Navigation.items.0.id','sports');
        foreach (['javascript:alert(1)','//example.com','/\\example.com'] as $bad) {
            $items[0]['url']=$bad;
            $this->putJson($url,['revision'=>2,'items'=>$items])->assertUnprocessable();
        }
        $items[0]['url']='/contact';
        $items[0]['hidden']=true;
        $this->putJson($url,['revision'=>2,'items'=>$items])->assertOk();
        $this->getJson('/api/site-sections')->assertJsonCount(1,'data.Navigation.items');
        $this->getJson('/api/admin/site-sections')->assertJsonCount(2,'data.Navigation.items');
        $this->putJson($url,['revision'=>3,'items'=>[]])->assertOk();
        $this->getJson('/api/site-sections')->assertJsonPath('data.Navigation.items',[]);
    }

    public function test_section_media_references_follow_replacement(): void
    {
        $before='/storage/media/test.jpg';
        $after='/storage/media/next.jpg';
        \DB::table('site_sections')->insert(['name'=>'Home','revision'=>1,
            'items'=>json_encode([['id'=>'sample','kind'=>'banner','media'=>$before]])]);
        $this->assertNotEmpty(SiteMedia::references($before));
        SiteMedia::replaceReferences($before,$after);
        $this->assertEmpty(SiteMedia::references($before));
        $this->getJson('/api/site-sections')->assertJsonPath('data.Home.items.0.media',$after)
            ->assertJsonPath('data.Home.revision',2);
    }
}
