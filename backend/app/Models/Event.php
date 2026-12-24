<?php

namespace App\Models;

class Event extends Record
{
    protected $appends = ['registration_available'];

    protected function casts(): array
    {
        return [...parent::casts(), 'featured' => 'boolean', 'registration_open' => 'boolean',
            'starts_at' => 'datetime', 'ends_at' => 'datetime', 'registration_deadline' => 'datetime',
            'end_time_confirmed' => 'boolean'];
    }

    public function getRegistrationAvailableAttribute(): bool
    {
        return $this->published && $this->registration_open && $this->starts_at->isFuture()
            && ($this->registration_deadline === null || $this->registration_deadline->isFuture());
    }

    public function category()
    {
        return $this->belongsTo(EventCategory::class, 'category_id');
    }

    public function images()
    {
        return $this->hasMany(EventImage::class)->orderBy('display_order')->orderBy('id');
    }

    public function registrations()
    {
        return $this->hasMany(EventRegistration::class);
    }
}
