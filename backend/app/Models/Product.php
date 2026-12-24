<?php

namespace App\Models;

class Product extends Record
{
    protected function casts(): array
    {
        return [...parent::casts(), 'featured' => 'boolean', 'price' => 'decimal:2', 'stock' => 'integer'];
    }

    public function category()
    {
        return $this->belongsTo(ProductCategory::class, 'category_id');
    }

    public function images()
    {
        return $this->hasMany(ProductImage::class)->orderBy('display_order')->orderBy('id');
    }
}
