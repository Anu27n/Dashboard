<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class InventoryCategory extends Model
{
    use HasUuid;
    protected $fillable = ['tenant_id', 'name', 'is_active'];
    protected $casts = ['is_active' => 'boolean'];
    public function items() { return $this->hasMany(InventoryItem::class, 'category_id'); }
}
