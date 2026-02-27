<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Promotion extends Model
{
    use HasUuid;

    protected $fillable = [
        'tenant_id', 'name', 'description', 'type', 'value',
        'min_order_amount', 'max_discount', 'coupon_code',
        'applicable_items', 'applicable_categories', 'applicable_order_types',
        'applicable_branches', 'time_slots', 'day_of_week',
        'starts_at', 'ends_at', 'usage_limit', 'usage_count', 'is_active',
    ];

    protected $casts = [
        'value' => 'decimal:2',
        'min_order_amount' => 'decimal:2',
        'max_discount' => 'decimal:2',
        'applicable_items' => 'array',
        'applicable_categories' => 'array',
        'applicable_order_types' => 'array',
        'applicable_branches' => 'array',
        'time_slots' => 'array',
        'day_of_week' => 'array',
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    public function isValid(): bool
    {
        if (!$this->is_active) return false;
        if ($this->ends_at && $this->ends_at->isPast()) return false;
        if ($this->usage_limit && $this->usage_count >= $this->usage_limit) return false;
        return true;
    }
}
