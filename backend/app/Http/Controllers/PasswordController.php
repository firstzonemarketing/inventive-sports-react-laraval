<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;

class PasswordController
{
    public function update(Request $request)
    {
        $values = $request->validate([
            'current_password' => ['required', 'current_password:web'],
            'password' => ['required', 'string', 'max:255', 'confirmed', 'different:current_password', Password::min(12)],
        ]);
        $user = $request->user();

        DB::transaction(function () use ($user, $values) {
            $user->forceFill(['password' => $values['password'], 'remember_token' => null])->save();
            DB::table('activity_logs')->insert([
                'user_id' => $user->id,
                'action' => 'update',
                'resource' => 'password',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });

        $request->session()->regenerate();

        return response()->json(['message' => 'Password updated.']);
    }
}
