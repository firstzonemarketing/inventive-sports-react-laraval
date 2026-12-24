<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

trait MarketplaceAdmin
{
    private function marketplaceRules(string $resource, array $slug, array $image, array $published): array
    {
        $named = ['display_order' => 'sometimes|integer|min:0|max:10000', 'name' => 'required|string|max:150', 'slug' => $slug];
        $listing = [...$named, 'description' => 'required|string|max:20000', 'image_url' => $image,
            'published' => $published, 'featured' => 'required|boolean'];
        $gallery = ['display_order' => 'sometimes|integer|min:0|max:10000', 'image_url' => array_merge(['required'], array_slice($image, 1)),
            'alt_text' => 'required|string|max:200'];

        return match ($resource) {
            'product-categories', 'event-categories' => $named,
            'products' => [...$listing, 'category_id' => 'required|integer|exists:product_categories,id',
                'price' => 'required|numeric|min:0|max:99999999.99|decimal:0,2',
                'stock' => 'required|integer|min:0|max:100000000'],
            'events' => [...$listing, 'category_id' => 'required|integer|exists:event_categories,id',
                'location' => 'required|string|max:255', 'starts_at' => 'required|date_format:Y-m-d\TH:i',
                'ends_at' => 'required|date_format:Y-m-d\TH:i|after:starts_at', 'registration_open' => 'required|boolean',
                'end_time_confirmed' => 'sometimes|boolean',
                'venue' => 'nullable|string|max:255', 'age_categories' => 'nullable|string|max:255',
                'eligibility' => 'nullable|string|max:4000', 'registration_fee' => 'nullable|string|max:255',
                'prizes' => 'nullable|string|max:4000', 'schedule' => 'nullable|string|max:10000',
                'rules' => 'nullable|string|max:10000', 'registration_url' => 'nullable|url:http,https|max:2048',
                'registration_deadline' => 'nullable|date_format:Y-m-d\TH:i|before_or_equal:starts_at'],
            'product-images' => [...$gallery, 'product_id' => 'required|integer|exists:products,id'],
            'event-images' => [...$gallery, 'event_id' => 'required|integer|exists:events,id'],
            'orders', 'event-registrations' => [
                'status' => 'required|in:New,Contacted,Confirmed,Completed,Cancelled',
                'admin_remarks' => 'nullable|string|max:3000',
            ],
            default => abort(405),
        };
    }

    private function marketplaceValues(string $resource, array $values): array
    {
        if ($resource === 'events') {
            foreach (['starts_at', 'ends_at', 'registration_deadline'] as $field) {
                if (empty($values[$field])) {
                    continue;
                }
                $values[$field] = \Illuminate\Support\Carbon::createFromFormat(
                    '!Y-m-d\TH:i', $values[$field], 'Asia/Kolkata'
                )->setTimezone(config('app.timezone'))->toDateTimeString();
            }
        }

        if (in_array($resource, ['products', 'product-images', 'events', 'event-images'], true)) {
            $url = $values['image_url'] ?? '';
            if (str_starts_with($url, '/storage/') &&
                (!preg_match('/\.(?:jpe?g|png|webp)$/i', $url) || !Storage::disk('public')->exists(substr($url, 9)))) {
                throw ValidationException::withMessages(['image_url' => 'Select a valid uploaded image.']);
            }
            if (str_starts_with($url, '/videos/')) {
                throw ValidationException::withMessages(['image_url' => 'Select an image.']);
            }
        }

        return $values;
    }

    private function marketplaceFormat($record, string $resource): void
    {
        if ($resource === 'orders') {
            $record->makeHidden('cart_key');
        }
        if (in_array($resource, ['orders', 'event-registrations'], true)) {
            $record->makeHidden('consent_at');
        }
        if ($resource === 'events') {
            foreach (['starts_at', 'ends_at', 'registration_deadline'] as $field) {
                if ($record->$field === null) {
                    continue;
                }
                $record->$field = \Illuminate\Support\Carbon::parse($record->$field)
                    ->setTimezone('Asia/Kolkata')->format('Y-m-d\TH:i');
            }
        }
    }

    public function orderItems(int $id)
    {
        return $this->out(Order::findOrFail($id)->items);
    }

    public function participantExport(Request $request)
    {
        $query = $this->filtered($request, 'event-registrations');
        if ($request->filled('event_id')) {
            $validated = $request->validate(['event_id' => 'required|integer|exists:events,id']);
            $query->where('event_id', $validated['event_id']);
        }
        $this->log($request, 'export', 'event-registrations', null);

        return response()->streamDownload(function () use ($query) {
            $output = fopen('php://output', 'w');
            $columns = ['event_id', 'full_name', 'email', 'contact_number', 'status', 'created_at'];
            fputcsv($output, $columns, ',', '"', '');
            foreach ($query->cursor() as $row) {
                fputcsv($output, array_map(function ($column) use ($row) {
                    $value = (string) $row->$column;
                    return preg_match('/^[=+\-@\t\r\n]/', ltrim($value, ' ')) ? "'".$value : $value;
                }, $columns), ',', '"', '');
            }
            fclose($output);
        }, 'event-registrations.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
