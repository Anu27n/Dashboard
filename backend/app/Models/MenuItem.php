<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MenuItem extends Model
{
    use HasUuid, BelongsToTenant, SoftDeletes;

    protected $fillable = [
        'tenant_id', 'category_id', 'name', 'slug', 'sku',
        'description', 'image', 'price', 'cost_price',
        'food_type', 'tax_rate', 'tax_inclusive', 'tax_category',
        'is_available', 'is_active', 'is_combo', 'preparation_time',
        'kitchen_section', 'sort_order', 'tags',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'cost_price' => 'decimal:2',
        'tax_rate' => 'decimal:2',
        'tax_inclusive' => 'boolean',
        'is_available' => 'boolean',
        'is_active' => 'boolean',
        'is_combo' => 'boolean',
        'tags' => 'array',
    ];

    // ── Relationships ──────────────────────────────

    public function category()
    {
        return $this->belongsTo(MenuCategory::class, 'category_id');
    }

    public function variants()
    {
        return $this->hasMany(MenuItemVariant::class);
    }

    public function modifierGroups()
    {
        return $this->belongsToMany(ModifierGroup::class, 'menu_item_modifier_group');
    }

    public function comboItems()
    {
        return $this->hasMany(ComboItem::class, 'combo_id');
    }

    public function recipes()
    {
        return $this->hasMany(Recipe::class);
    }

    public function branchPrices()
    {
        return $this->hasMany(BranchMenuPrice::class);
    }

    // ── Helpers ────────────────────────────────────

    public function getPriceForBranch(string $branchId): float
    {
        $override = $this->branchPrices()
            ->where('branch_id', $branchId)
            ->whereNull('variant_id')
            ->first();

        return $override ? (float) $override->price : (float) $this->price;
    }

    public function calculateTax(float $price): array
    {
        $rate = (float) $this->tax_rate;

        if ($this->tax_inclusive) {
            $taxAmount = $price - ($price / (1 + $rate / 100));
            $basePrice = $price - $taxAmount;
        } else {
            $taxAmount = $price * ($rate / 100);
            $basePrice = $price;
        }

        return [
            'base_price' => round($basePrice, 2),
            'tax_amount' => round($taxAmount, 2),
            'tax_rate' => $rate,
        ];
    }

    public function getMarginAttribute(): ?float
    {
        if (!$this->cost_price || $this->cost_price == 0) return null;
        return round((($this->price - $this->cost_price) / $this->price) * 100, 2);
    }
}
