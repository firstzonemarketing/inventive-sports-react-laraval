<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MarketplaceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['inventive.shop_enabled' => true]);
    }

    public function test_shop_can_be_paused_without_disabling_events(): void
    {
        config(['inventive.shop_enabled' => false]);

        $this->getJson('/api/settings')->assertOk()->assertJsonPath('data.shop_enabled', false);
        $this->getJson('/api/shop/products')->assertNotFound();
        $this->postJson('/api/shop/enquiries', [])->assertNotFound();
        $this->admin();
        $this->getJson('/api/admin/orders')->assertNotFound();
        $this->getJson('/api/events')->assertOk();
    }

    private function admin(): void
    {
        Sanctum::actingAs(User::create([
            'name' => 'Test Admin', 'email' => 'market-admin@example.test',
            'password' => 'test-marketplace-123', 'role' => 'admin',
        ]));
    }

    public function test_catalogue_filters_and_enquiry_persist_server_prices(): void
    {
        $this->admin();
        $payload = [
            'name' => 'Test racquet', 'slug' => 'test-racquet', 'description' => 'Fixture',
            'category_id' => DB::table('product_categories')->value('id'), 'published' => false,
            'featured' => true, 'price' => '49.95', 'stock' => 3,
        ];
        $id = $this->postJson('/api/admin/products', $payload)->assertCreated()->json('data.id');
        $this->getJson('/api/shop/products/test-racquet')->assertNotFound();
        $this->patchJson("/api/admin/products/$id", [...$payload, 'published' => true])->assertOk();
        $this->postJson('/api/admin/product-images', [
            'product_id' => $id, 'image_url' => '/images/academy-4.png', 'alt_text' => 'Fixture image',
        ])->assertCreated();
        $this->getJson('/api/shop/products/test-racquet')->assertOk()->assertJsonCount(1, 'data.images');
        $this->getJson('/api/shop/products?search=racquet&min=40&max=50&featured=1&sort=price-asc')
            ->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/shop/products?min=50')->assertOk()->assertJsonCount(0, 'data');

        $cart = ['X-Cart-Token' => Str::uuid()->toString()];
        $this->putJson("/api/shop/cart/$id", ['quantity' => 4], $cart)->assertConflict();
        $this->putJson("/api/shop/cart/$id", ['quantity' => 2], $cart)->assertOk()
            ->assertJsonPath('data.0.quantity', 2);
        $this->getJson('/api/shop/cart', ['X-Cart-Token' => Str::uuid()->toString()])
            ->assertOk()->assertJsonCount(0, 'data');
        $contact = ['full_name' => 'Test Buyer', 'email' => 'buyer@example.test', 'consent' => true, 'price' => 1];
        $reference = $this->postJson('/api/shop/enquiries', $contact, $cart)->assertCreated()->json('data.reference');
        $this->postJson('/api/shop/enquiries', $contact, $cart)->assertCreated()->assertJsonPath('data.reference', $reference);
        $this->getJson('/api/shop/cart', $cart)->assertOk()->assertJsonCount(0, 'data');
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseHas('order_items', ['product_id' => $id, 'price' => 49.95, 'quantity' => 2]);
        $this->assertSame(3, Product::findOrFail($id)->stock);
        $order = $this->getJson('/api/admin/orders')->assertOk()->assertJsonMissingPath('data.0.cart_key')->json('data.0.id');
        $this->getJson("/api/admin/orders/$order/items")->assertOk()->assertJsonPath('data.0.product_name', 'Test racquet');
        $this->deleteJson("/api/admin/products/$id")->assertOk();
        $this->assertDatabaseHas('order_items', ['product_id' => null, 'product_name' => 'Test racquet']);
    }

    public function test_event_publication_registration_status_and_export(): void
    {
        $this->admin();
        $start = now('Asia/Kolkata')->addDay();
        $payload = [
            'name' => 'Test workshop', 'slug' => 'test-workshop', 'description' => 'Fixture',
            'category_id' => DB::table('event_categories')->value('id'), 'location' => 'Test venue',
            'starts_at' => $start->format('Y-m-d\TH:i'), 'ends_at' => $start->copy()->addHour()->format('Y-m-d\TH:i'),
            'published' => true, 'featured' => true, 'registration_open' => false,
        ];
        $id = $this->postJson('/api/admin/events', $payload)->assertCreated()
            ->assertJsonPath('data.starts_at', $payload['starts_at'])->json('data.id');
        $this->getJson('/api/events?period=upcoming&featured=1')->assertOk()->assertJsonCount(1, 'data');
        $contact = ['full_name' => '=Test Participant', 'email' => 'participant@example.test',
            'contact_number' => '+91 9876543210', 'consent' => true];
        $route = '/api/events/test-workshop/registrations';
        $this->postJson($route, $contact)->assertConflict();
        $this->patchJson("/api/admin/events/$id", [...$payload, 'registration_open' => true])->assertOk();
        $this->getJson('/api/events/test-workshop')->assertOk()->assertJsonPath('data.registration_available', true);
        $this->postJson($route, $contact)->assertCreated();
        $this->postJson($route, $contact)->assertCreated();
        $this->assertDatabaseCount('event_registrations', 1);
        $deadline = now('Asia/Kolkata')->subMinute()->format('Y-m-d\TH:i');
        $this->patchJson("/api/admin/events/$id", [...$payload, 'registration_open' => true,
            'registration_deadline' => $deadline, 'registration_fee' => 'INR 400',
            'registration_url' => 'https://example.test/register', 'rules' => 'Standard tournament rules'])
            ->assertOk()->assertJsonPath('data.registration_deadline', $deadline);
        $this->getJson('/api/events/test-workshop')->assertOk()
            ->assertJsonPath('data.registration_available', false)
            ->assertJsonPath('data.registration_fee', 'INR 400')
            ->assertJsonPath('data.registration_url', 'https://example.test/register');
        $this->postJson($route, $contact)->assertConflict();
        $registration = DB::table('event_registrations')->value('id');
        $this->patchJson("/api/admin/event-registrations/$registration", ['status' => 'Confirmed'])->assertOk();
        $response = $this->get("/api/admin/event-registrations/export?event_id=$id")->assertOk();
        $this->assertStringContainsString("'=Test Participant", $response->streamedContent());
        $past = now('Asia/Kolkata')->subDay();
        $this->patchJson("/api/admin/events/$id", [...$payload, 'registration_open' => true,
            'starts_at' => $past->format('Y-m-d\TH:i'),
            'ends_at' => $past->copy()->addHour()->format('Y-m-d\TH:i')])->assertOk();
        $this->postJson('/api/admin/event-images', [
            'event_id' => $id, 'image_url' => '/images/academy-4.png', 'alt_text' => 'Fixture gallery',
        ])->assertCreated();
        $this->getJson('/api/events?period=past')->assertOk()->assertJsonCount(1, 'data.0.images')
            ->assertJsonPath('data.0.registration_available', false);
        $this->assertTrue(Event::findOrFail($id)->registration_open);
        $this->postJson($route, $contact)->assertConflict();
    }

    public function test_image_uploads_use_authenticated_media_storage(): void
    {
        Storage::fake('public');
        $this->admin();
        $image = UploadedFile::fake()->createWithContent('cover.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nDkAAAAASUVORK5CYII='
        ));
        $url = $this->postJson('/api/admin/uploads', ['file' => $image])->assertCreated()->json('data.url');
        Storage::disk('public')->assertExists(substr($url, 9));
        $payload = ['name' => 'Test product image', 'slug' => 'test-product-image', 'description' => 'Fixture',
            'category_id' => DB::table('product_categories')->value('id'), 'price' => 30, 'stock' => 0,
            'published' => false, 'featured' => false, 'image_url' => $url];
        $this->postJson('/api/admin/products', $payload)->assertCreated()->assertJsonPath('data.image_url', $url);
        $this->postJson('/api/admin/products', [...$payload, 'slug' => 'missing-image', 'image_url' => '/storage/missing.png'])
            ->assertUnprocessable()->assertJsonValidationErrors('image_url');
        $this->postJson('/api/admin/uploads', [
            'file' => UploadedFile::fake()->createWithContent('fake.png', 'plain text'),
        ])->assertUnprocessable()->assertJsonValidationErrors('file');
    }

    public function test_marketplace_admin_endpoints_require_role(): void
    {
        $this->getJson('/api/admin/orders')->assertUnauthorized();
        $this->getJson('/api/admin/event-registrations/export')->assertUnauthorized();
        Sanctum::actingAs(User::create([
            'name' => 'Test Staff', 'email' => 'staff-market@example.test',
            'password' => 'test-marketplace-123', 'role' => 'employee',
        ]));
        $this->getJson('/api/admin/event-registrations')->assertForbidden();
        $this->postJson('/api/admin/products', [])->assertForbidden();
    }
}
