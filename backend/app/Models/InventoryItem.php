<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class InventoryItem extends Model
{
    use HasUuid, BelongsToTenant, SoftDeletes;

    protected $fillable = [
        'tenant_id', 'category_id', 'name', 'sku', 'unit',
        'current_stock', 'min_stock_level', 'cost_per_unit', 'is_active',
    ];

    protected $casts = [
        'current_stock' => 'decimal:4',
        'min_stock_level' => 'decimal:4',
        'cost_per_unit' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function category()
    {
        return $this->belongsTo(InventoryCategory::class, 'category_id');
    }

    public function logs()
    {
        return $this->hasMany(InventoryLog::class);
    }

    public function branches()
    {
        return $this->belongsToMany(Branch::class, 'branch_inventory')
            ->withPivot('current_stock', 'min_stock_level')
            ->withTimestamps();
    }

    public function recipeIngredients()
    {
        return $this->hasMany(RecipeIngredient::class);
    }

    public function isLowStock(): bool
    {
        return $this->current_stock <= $this->min_stock_level;
    }

    public function deductStock(
        string $branchId,
        float $quantity,
        string $type = 'consumption',
        ?string $refId = null,
        ?string $refType = null,
        ?string $userId = null
    ): void {
        $stockBefore = $this->current_stock;
        $this->decrement('current_stock', $quantity);

        InventoryLog::create([
            'tenant_id' => $this->tenant_id,
            'branch_id' => $branchId,
            'inventory_item_id' => $this->id,
            'type' => $type,
            'quantity' => -$quantity,
            'stock_before' => $stockBefore,
            'stock_after' => $this->current_stock,
            'reference_id' => $refId,
            'reference_type' => $refType,
            'created_by' => $userId,
        ]);
    }

    public function addStock(
        string $branchId,
        float $quantity,
        float $costPerUnit,
        string $type = 'purchase',
        ?string $notes = null,
        ?string $userId = null
    ): void {
        $stockBefore = $this->current_stock;
        $this->increment('current_stock', $quantity);
        $this->update(['cost_per_unit' => $costPerUnit]);

        InventoryLog::create([
            'tenant_id' => $this->tenant_id,
            'branch_id' => $branchId,
            'inventory_item_id' => $this->id,
            'type' => $type,
            'quantity' => $quantity,
            'cost_per_unit' => $costPerUnit,
            'stock_before' => $stockBefore,
            'stock_after' => $this->current_stock,
            'notes' => $notes,
            'created_by' => $userId,
        ]);
    }
}
