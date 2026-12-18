<?php

namespace App\Http\Controllers;

use App\Models\Record;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FeatureController
{
    public const KEYS = ['shop_enabled', 'school_programmes_enabled'];

    public static function flags(): array
    {
        $saved = (new Record)->forTable('website_settings')->newQuery()
            ->whereIn('key', self::KEYS)->pluck('value', 'key');

        $flags = [];
        foreach (self::KEYS as $key) {
            $flags[$key] = filter_var($saved[$key] ?? config("inventive.$key"), FILTER_VALIDATE_BOOLEAN);
        }

        return $flags;
    }

    public function update(Request $request)
    {
        $flags = $request->validate(array_fill_keys(self::KEYS, 'required|boolean'));

        DB::transaction(function () use ($request, $flags) {
            foreach ($flags as $key => $enabled) {
                (new Record)->forTable('website_settings')->newQuery()
                    ->updateOrCreate(['key' => $key], ['value' => $enabled ? '1' : '0']);
            }

            DB::table('activity_logs')->insert([
                'user_id' => $request->user()->id,
                'action' => 'update',
                'resource' => 'features',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });

        return response()->json(['data' => self::flags()]);
    }
}
