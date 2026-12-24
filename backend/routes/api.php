<?php
use Illuminate\Support\Facades\Route;use App\Http\Controllers\{PublicController,AdminController,AuthController};
use App\Http\Controllers\MarketplaceController;

Route::middleware(\App\Http\Middleware\ShopEnabled::class)->group(function () {
Route::get('/shop/categories', fn (MarketplaceController $controller) => $controller->categories('shop'));
Route::get('/shop/products', [MarketplaceController::class, 'products']);
Route::get('/shop/products/{slug}', [MarketplaceController::class, 'product']);
Route::middleware('throttle:enquiries')->group(function () {
    Route::post('/shop/enquiries', [MarketplaceController::class, 'enquire']);
});
Route::middleware('throttle:60,1')->group(function () {
    Route::get('/shop/cart', [MarketplaceController::class, 'cart']);
    Route::put('/shop/cart/{id}', [MarketplaceController::class, 'updateCart'])->whereNumber('id');
});

});

Route::get('/events/categories', fn (MarketplaceController $controller) => $controller->categories('events'));
Route::get('/events', [MarketplaceController::class, 'events']);
Route::get('/events/{slug}', [MarketplaceController::class, 'event']);
Route::post('/events/{slug}/registrations', [MarketplaceController::class, 'register'])->middleware('throttle:enquiries');

Route::get('/site-sections', [\App\Http\Controllers\SiteSectionController::class, 'index']);
Route::get('/homepage-media', [PublicController::class, 'homepageMedia']);
Route::get('/about', [PublicController::class, 'about']);
Route::get('/sports/categories',[PublicController::class,'categories']);Route::get('/sports',[PublicController::class,'sports']);Route::get('/sports/{slug}',[PublicController::class,'sport']);Route::get('/gallery',[PublicController::class,'gallery']);Route::get('/faqs',[PublicController::class,'faqs']);Route::get('/testimonials',[PublicController::class,'testimonials']);Route::get('/content/{slug}',[PublicController::class,'content']);Route::get('/settings',[PublicController::class,'settings']);
Route::post('/{kind}',[PublicController::class,'enquiry'])->whereIn('kind',['demo-bookings','contact-enquiries','school-enquiries'])->middleware('throttle:enquiries');
// Sanctum stateful API middleware supplies the cookie session and CSRF validation.
Route::prefix('admin')->group(function(){Route::post('/login',[AuthController::class,'login'])->middleware('throttle:login');Route::middleware(['auth:sanctum','admin'])->group(function(){Route::patch('/features', [\App\Http\Controllers\FeatureController::class, 'update']);
Route::get('/site-sections', [\App\Http\Controllers\SiteSectionController::class, 'index']);
Route::put('/site-sections/{name}', [\App\Http\Controllers\SiteSectionController::class, 'update'])->where('name', '[A-Za-z][A-Za-z0-9_-]{0,119}');
Route::patch('/password', [\App\Http\Controllers\PasswordController::class, 'update'])->middleware('throttle:login');
Route::get('/me',[AuthController::class,'me']);Route::post('/logout',[AuthController::class,'logout']);Route::get('/dashboard',[AdminController::class,'dashboard']);Route::get('/demo-bookings/export',[AdminController::class,'export']);Route::post('/uploads',[\App\Http\Controllers\MediaController::class,'store']);
Route::get('/media', [\App\Http\Controllers\MediaController::class, 'index']);
Route::get('/media/{media}', [\App\Http\Controllers\MediaController::class, 'show'])->whereNumber('media');
Route::patch('/media/{media}', [\App\Http\Controllers\MediaController::class, 'update'])->whereNumber('media');
Route::post('/media/{media}/replacement', [\App\Http\Controllers\MediaController::class, 'replace'])->whereNumber('media');
Route::delete('/media/{media}', [\App\Http\Controllers\MediaController::class, 'destroy'])->whereNumber('media');
Route::get('/orders/{id}/items',[AdminController::class,'orderItems'])->whereNumber('id')->middleware(\App\Http\Middleware\ShopEnabled::class);
Route::get('/event-registrations/export',[AdminController::class,'participantExport']);
$resources=['about-sections','product-categories','products','product-images','orders','event-categories','events','event-images','event-registrations','demo-bookings','contact-enquiries','school-enquiries','sports/categories','sports','gallery','faqs','testimonials','content','settings','activity-logs'];
foreach($resources as $resource){
$middleware=in_array($resource,['product-categories','products','product-images','orders'],true)?[\App\Http\Middleware\ShopEnabled::class]:[];
Route::middleware($middleware)->group(function () use ($resource) { Route::get('/'.$resource,fn(\Illuminate\Http\Request $r,AdminController $c)=>$c->index($r,$resource));Route::post('/'.$resource,fn(\Illuminate\Http\Request $r,AdminController $c)=>$c->store($r,$resource));Route::get('/'.$resource.'/{id}',fn(AdminController $c,int $id)=>$c->show($resource,$id))->whereNumber('id');Route::patch('/'.$resource.'/{id}',fn(\Illuminate\Http\Request $r,AdminController $c,int $id)=>$c->update($r,$resource,$id))->whereNumber('id');Route::delete('/'.$resource.'/{id}',fn(\Illuminate\Http\Request $r,AdminController $c,int $id)=>$c->destroy($r,$resource,$id))->whereNumber('id'); }); }
});});
