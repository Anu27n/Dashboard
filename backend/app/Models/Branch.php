<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Branch extends Model
{
    use HasUuid, BelongsToTenant, SoftDeletes;

    protected $fillable = [
        'tenant_id', 'name', 'code', 'address', 'city',
        'phone', 'email', 'gstin', 'operating_hours', 'is_active',
    ];

    protected $casts = [
        'operating_hours' => 'array',
        'is_active' => 'boolean',
    ];

    public function users()
    {
        return $this->belongsToMany(User::class, 'branch_user');
    }

    public function floors()
    {
        return $this->hasMany(Floor::class);
    }

    public function tables()
    {
        return $this->hasManyThrough(Table::class, Floor::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function inventoryItems()
    {
        return $this->belongsToMany(InventoryItem::class, 'branch_inventory')
            ->withPivot('current_stock', 'min_stock_level')
            ->withTimestamps();
    }

    public function onlineStoreSettings()
    {
        return $this->hasOne(OnlineStoreSettings::class);
    }
}
