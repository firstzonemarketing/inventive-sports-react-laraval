<?php

namespace App\Http\Controllers;

use App\Models\CartItem;
use App\Models\Event;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MarketplaceController
{
    private function out($data, int $status = 200)
    {
        return response()->json(['data' => $data], $status);
    }

    public function categories(string $module)
    {
        $table = $module === 'shop' ? 'product_categories' : 'event_categories';
        $records = $module === 'shop' ? 'products' : 'events';

        return $this->out(DB::table($table)->select('id', 'name', 'slug')
            ->whereExists(fn ($query) => $query->selectRaw('1')->from($records)
                ->whereColumn("$records.category_id", "$table.id")->where("$records.published", true))
            ->orderBy('display_order')->orderBy('name')->get());
    }

    private function search(Builder $query, array $filters): Builder
    {
        return $query->where('published', true)
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->where(
                fn ($q) => $q->where('name', 'like', "%$search%")->orWhere('description', 'like', "%$search%")
            ))
            ->when($filters['category'] ?? null, fn ($q, $slug) => $q->whereHas(
                'category', fn ($q) => $q->where('slug', $slug)
            ))
            ->when($filters['featured'] ?? false, fn ($q) => $q->where('featured', true));
    }

    private function page(Builder $query, array $filters)
    {
        $page = $query->paginate($filters['per_page'] ?? 12);
        return response()->json([
            'data' => $page->items(),
            'meta' => ['last_page' => $page->lastPage(), 'current_page' => $page->currentPage()],
        ]);
    }

    public function products(Request $request)
    {
        $filters = $request->validate([
            'search' => 'nullable|string|max:100', 'category' => 'nullable|string|max:150',
            'featured' => 'boolean', 'min' => 'nullable|numeric|min:0', 'max' => 'nullable|numeric|min:0',
            'sort' => 'nullable|in:recommended,newest,price-asc,price-desc,name', 'page' => 'integer|min:1',
            'per_page' => 'integer|min:1|max:24',
        ]);
        $query = $this->search(Product::with('category'), $filters);
        foreach (['min' => '>=', 'max' => '<='] as $filter => $operator) {
            if (isset($filters[$filter])) {
                $query->where('price', $operator, $filters[$filter]);
            }
        }
        match ($filters['sort'] ?? 'recommended') {
            'price-asc' => $query->orderBy('price'),
            'price-desc' => $query->orderByDesc('price'),
            'name' => $query->orderBy('name'),
            'newest' => $query->orderByDesc('id'),
            default => $query->orderBy('display_order')->orderByDesc('id'),
        };

        return $this->page($query->orderBy('id'), $filters);
    }

    public function product(string $slug)
    {
        $product = Product::with(['category', 'images'])->where('published', true)
            ->where('slug', $slug)->firstOrFail();
        $product->setRelation('related', Product::where('published', true)
            ->where('category_id', $product->category_id)->whereKeyNot($product->id)->orderBy('display_order')->latest('id')->limit(3)->get());
        return $this->out($product);
    }

    public function events(Request $request)
    {
        $filters = $request->validate([
            'search' => 'nullable|string|max:100', 'category' => 'nullable|string|max:150',
            'featured' => 'boolean', 'period' => 'nullable|in:upcoming,past', 'page' => 'integer|min:1',
            'per_page' => 'integer|min:1|max:24',
        ]);
        $query = $this->search(Event::with('category'), $filters)->orderBy('display_order');
        if (($filters['period'] ?? 'upcoming') === 'past') {
            $query->with('images')->where('ends_at', '<=', now())->orderByDesc('starts_at');
        } else {
            $query->where('ends_at', '>', now())->orderBy('starts_at');
        }

        return $this->page($query->orderBy('id'), $filters);
    }

    public function event(string $slug)
    {
        return $this->out(Event::with(['category', 'images'])->where('published', true)
            ->where('slug', $slug)->firstOrFail());
    }

    public function register(Request $request, string $slug)
    {
        $data = $request->validate([
            'full_name' => 'required|string|min:2|max:100', 'email' => 'required|email|max:150',
            'contact_number' => ['required', 'regex:/^\+?[0-9\s()-]{7,25}$/'], 'consent' => 'accepted',
        ]);

        DB::transaction(function () use ($data, $slug) {
            $event = Event::where('published', true)->where('slug', $slug)->lockForUpdate()->firstOrFail();
            abort_unless($event->registration_available, 409, 'Registration is closed.');
            $event->registrations()->firstOrCreate([
                'email' => Str::lower($data['email']), 'full_name' => $data['full_name'],
            ], ['contact_number' => $data['contact_number'], 'consent_at' => now()]);
        });

        return $this->out(['message' => 'Registration received.'], 201);
    }

    private function cartKey(Request $request): string
    {
        $token = $request->header('X-Cart-Token');
        abort_unless(is_string($token) && Str::isUuid($token) && $token[14] === '4', 422, 'A valid cart token is required.');

        return hash('sha256', strtolower($token));
    }

    private function cartItems(string $key)
    {
        return CartItem::query()->where('cart_key', $key);
    }

    public function cart(Request $request)
    {
        $items = $this->cartItems($this->cartKey($request))->join('products', 'products.id', '=', 'cart_items.product_id')
            ->select('cart_items.product_id', 'cart_items.quantity', 'products.name', 'products.slug',
                'products.price', 'products.stock', 'products.published')->orderBy('products.name')->get()->map(function ($item) {
                if (!$item->published) {
                    $item->setAttribute('name', 'Unavailable product');
                    $item->setAttribute('slug', null);
                    $item->setAttribute('price', null);
                    $item->setAttribute('stock', 0);
                }
                return $item;
            });

        return $this->out($items);
    }

    private function lockCart(string $key): void
    {
        DB::table('shop_carts')->insertOrIgnore(['key' => $key, 'created_at' => now(), 'updated_at' => now()]);
        DB::table('shop_carts')->where('key', $key)->lockForUpdate()->first();
    }

    public function updateCart(Request $request, int $id)
    {
        $key = $this->cartKey($request);
        $data = $request->validate(['quantity' => 'required|integer|min:0|max:99']);
        DB::transaction(function () use ($key, $data, $id) {
            $this->lockCart($key);
            abort_if(Order::where('cart_key', $key)->exists(), 409, 'This cart has already been submitted.');
            $quantity = (int) $data['quantity'];
            if ($quantity === 0) {
                $this->cartItems($key)->where('product_id', $id)->delete();
                return;
            }

            $product = Product::where('published', true)->lockForUpdate()->findOrFail($id);
            abort_if($quantity > $product->stock, 409, 'The requested quantity is unavailable.');
            CartItem::query()->upsert(
                [['cart_key' => $key, 'product_id' => $id, 'quantity' => $quantity, 'created_at' => now(), 'updated_at' => now()]],
                ['cart_key', 'product_id'], ['quantity', 'updated_at']
            );
        }, 3);

        return $this->cart($request);
    }

    public function enquire(Request $request)
    {
        $key = $this->cartKey($request);
        $data = $request->validate([
            'full_name' => 'required|string|min:2|max:100', 'email' => 'required|email|max:150', 'consent' => 'accepted',
        ]);

        $order = DB::transaction(function () use ($data, $key) {
            $this->lockCart($key);
            $items = $this->cartItems($key)->orderBy('product_id')->get();
            $existing = Order::where('cart_key', $key)->first();
            if ($existing) {
                return $existing;
            }
            abort_if($items->isEmpty(), 422, 'Add an available product to your cart first.');
            $products = Product::where('published', true)->whereKey($items->pluck('product_id')->all())
                ->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            foreach ($items as $item) {
                $product = $products->get($item->product_id);
                abort_if(!$product || $item->quantity > $product->stock, 409, 'Update your cart to reflect current availability.');
            }
            $order = Order::create([
                'reference' => Str::uuid()->toString(), 'cart_key' => $key, 'full_name' => $data['full_name'],
                'email' => $data['email'], 'consent_at' => now(),
            ]);
            foreach ($items as $item) {
                $product = $products->get($item->product_id);
                $order->items()->create([
                    'product_id' => $product->id, 'product_name' => $product->name,
                    'quantity' => $item->quantity, 'price' => $product->price,
                ]);
            }
            $this->cartItems($key)->delete();

            return $order;
        }, 3);

        return $this->out(['reference' => $order->reference], 201);
    }
}
