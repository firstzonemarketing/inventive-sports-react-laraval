<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class ShopEnabled
{
    public function handle(Request $request, Closure $next)
    {
        abort_unless(\App\Http\Controllers\FeatureController::flags()['shop_enabled'], 404);

        return $next($request);
    }
}
