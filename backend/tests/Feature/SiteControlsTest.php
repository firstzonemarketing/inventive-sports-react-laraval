<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SiteControlsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_feature_flags_override_environment_defaults(): void
    {
        config(['inventive.shop_enabled' => false, 'inventive.school_programmes_enabled' => false]);
        $flags = ['shop_enabled' => true, 'school_programmes_enabled' => true];
        $this->patchJson('/api/admin/features', $flags)->assertUnauthorized();
        $this->getJson('/api/settings')->assertJsonPath('data.school_programmes_enabled', false);
        $this->getJson('/api/shop/categories')->assertNotFound();

        $admin = User::create([
            'name' => 'Admin', 'email' => 'admin@example.test', 'password' => 'old-password-123', 'role' => 'admin',
        ]);
        $this->actingAs($admin, 'web')->patchJson('/api/admin/features', $flags)->assertOk();
        $this->assertDatabaseHas('website_settings', ['key' => 'school_programmes_enabled', 'value' => '1']);
        $this->getJson('/api/settings')->assertJsonPath('data.school_programmes_enabled', true);
        $this->getJson('/api/shop/categories')->assertOk();
    }

    public function test_password_change_requires_current_password_and_hashes_replacement(): void
    {
        $admin = User::create([
            'name' => 'Admin', 'email' => 'admin@example.test', 'password' => 'old-password-123', 'role' => 'admin',
        ]);
        $payload = ['password' => 'new-password-456', 'password_confirmation' => 'new-password-456'];
        $this->actingAs($admin, 'web')->withHeader('Origin', 'http://localhost:5173')
            ->patchJson('/api/admin/password', $payload + ['current_password' => 'incorrect'])
            ->assertJsonValidationErrors('current_password');
        $this->patchJson('/api/admin/password', $payload + ['current_password' => 'old-password-123'])->assertOk();
        $this->assertTrue(Hash::check($payload['password'], $admin->fresh()->password));
    }
}
