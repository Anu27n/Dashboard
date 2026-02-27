<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Table extends Model
{
    use HasUuid, BelongsToTenant;

    protected $fillable = [
        'tenant_id', 'floor_id', 'name', 'number', 'capacity',
        'shape', 'position_x', 'position_y', 'status',
        'current_order_id', 'occupied_at', 'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'occupied_at' => 'datetime',
    ];

    public function floor()
    {
        return $this->belongsTo(Floor::class);
    }

    public function currentOrder()
    {
        return $this->belongsTo(Order::class, 'current_order_id');
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    // ── Status Helpers ─────────────────────────────

    public function markOccupied(string $orderId): void
    {
        $this->update([
            'status' => 'occupied',
            'current_order_id' => $orderId,
            'occupied_at' => now(),
        ]);
    }

    public function markFree(): void
    {
        $this->update([
            'status' => 'free',
            'current_order_id' => null,
            'occupied_at' => null,
        ]);
    }

    public function getOccupiedDurationAttribute(): ?int
    {
        if (!$this->occupied_at) return null;
        return $this->occupied_at->diffInMinutes(now());
    }
}
