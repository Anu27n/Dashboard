<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class InventoryLog extends Model
{
    use HasUuid;

    protected $fillable = [
        'tenant_id', 'branch_id', 'inventory_item_id', 'type',
        'quantity', 'cost_per_unit', 'stock_before', 'stock_after',
        'reference_id', 'reference_type', 'notes', 'created_by',
    ];

    protected $casts = [
        'quantity' => 'decimal:4',
        'cost_per_unit' => 'decimal:2',
        'stock_before' => 'decimal:4',
        'stock_after' => 'decimal:4',
    ];

    public function inventoryItem() { return $this->belongsTo(InventoryItem::class); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function createdBy() { return $this->belongsTo(User::class, 'created_by'); }
}
