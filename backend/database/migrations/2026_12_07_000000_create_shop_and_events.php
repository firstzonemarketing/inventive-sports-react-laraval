<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration {
    public function up(): void
    {
        foreach (['product_categories', 'event_categories'] as $table) {
            Schema::create($table, function (Blueprint $table) {
                $table->id();
                $table->string('name', 150);
                $table->string('slug', 150)->unique();
                $table->timestamps();
            });
        }

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('product_categories')->restrictOnDelete();
            $table->string('name', 150);
            $table->string('slug', 150)->unique();
            $table->text('description');
            $table->decimal('price', 10, 2);
            $table->unsignedInteger('stock');
            $table->string('image_url', 2048)->nullable();
            $table->boolean('published')->default(false)->index();
            $table->boolean('featured')->default(false);
            $table->timestamps();
        });

        Schema::create('product_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('image_url', 2048);
            $table->string('alt_text', 200);
            $table->timestamps();
        });

        Schema::create('shop_carts', function (Blueprint $table) {
            $table->string('key', 64)->primary();
            $table->timestamps();
        });

        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->string('cart_key', 64);
            $table->foreign('cart_key')->references('key')->on('shop_carts')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity');
            $table->timestamps();
            $table->unique(['cart_key', 'product_id']);
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->uuid('reference')->unique();
            $table->string('cart_key', 64)->unique();
            $table->string('full_name', 100);
            $table->string('email', 150);
            $table->string('status', 30)->default('New');
            $table->text('admin_remarks')->nullable();
            $table->timestamp('consent_at');
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('product_name', 150);
            $table->unsignedInteger('quantity');
            $table->decimal('price', 10, 2);
            $table->timestamps();
        });

        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('event_categories')->restrictOnDelete();
            $table->string('name', 150);
            $table->string('slug', 150)->unique();
            $table->text('description');
            $table->string('location', 255);
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->string('image_url', 2048)->nullable();
            $table->boolean('published')->default(false);
            $table->boolean('featured')->default(false);
            $table->boolean('registration_open')->default(false);
            $table->timestamps();
            $table->index(['published', 'starts_at']);
        });

        Schema::create('event_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->string('image_url', 2048);
            $table->string('alt_text', 200);
            $table->timestamps();
        });

        Schema::create('event_registrations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->restrictOnDelete();
            $table->string('full_name', 100);
            $table->string('email', 150);
            $table->string('contact_number', 25);
            $table->string('status', 30)->default('New');
            $table->text('admin_remarks')->nullable();
            $table->timestamp('consent_at');
            $table->timestamps();
            $table->unique(['event_id', 'email', 'full_name']);
        });
        $categories = [
            'product_categories' => ['Sports Equipment', 'Sports Accessories', 'Sportswear', 'Training Kits', 'Performing Arts Accessories'],
            'event_categories' => ['Sports Tournaments', 'Summer Camps', 'Training Workshops', 'School Events', 'Performing Arts Events'],
        ];
        foreach ($categories as $table => $names) {
            foreach ($names as $name) {
                DB::table($table)->insert(['name' => $name, 'slug' => Str::slug($name), 'created_at' => now(), 'updated_at' => now()]);
            }
        }
    }

    public function down(): void
    {
        foreach (['event_registrations', 'event_images', 'events', 'order_items', 'orders',
            'cart_items', 'shop_carts', 'product_images', 'products', 'event_categories', 'product_categories'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
