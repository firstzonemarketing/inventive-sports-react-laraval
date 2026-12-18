<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MediaAsset extends Model
{
    protected $fillable = ['path', 'filename', 'mime_type', 'size', 'width', 'height', 'sha256'];

    protected $appends = ['url'];

    public function getUrlAttribute(): string
    {
        return '/storage/'.$this->path;
    }
}
