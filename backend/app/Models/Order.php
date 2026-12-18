<?php

namespace App\Models;

class Order extends Record
{
    protected $hidden = ['cart_key'];

    public function items()
    {
        return $this->hasMany(OrderItem::class)->orderBy('id');
    }
}
