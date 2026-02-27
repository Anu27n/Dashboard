<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    use HasUuid, BelongsToTenant;

    protected $fillable = [
        'tenant_id', 'order_id', 'menu_item_id', 'variant_id',
        'item_name', 'variant_name', 'quantity', 'unit_price',
        'tax_rate', 'tax_amount', 'discount_amount', 'total',
        'modifiers', 'notes', 'status', 'kot_status',
        'kitchen_section', 'is_complimentary',
    ];

    protected $casts = [
        'unit_price' => 'decimal:2',
        'tax_rate' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'total' => 'decimal:2',
        'modifiers' => 'array',
        'is_complimentary' => 'boolean',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function menuItem()
    {
        return $this->belongsTo(MenuItem::class);
    }

    public function variant()
    {
        return $this->belongsTo(MenuItemVariant::class, 'variant_id');
    }

    /**
     * Calculate totals for this item
     */
    public static function calculateItemTotal(
        float $unitPrice,
        int $quantity,
        float $taxRate,
        bool $taxInclusive,
        float $discountAmount = 0
    ): array {
        $lineTotal = $unitPrice * $quantity;

        if ($taxInclusive) {
            $taxAmount = $lineTotal - ($lineTotal / (1 + $taxRate / 100));
        } else {
            $taxAmount = $lineTotal * ($taxRate / 100);
            $lineTotal += $taxAmount;
        }

        $total = $lineTotal - $discountAmount;

        return [
            'tax_amount' => round($taxAmount, 2),
            'total' => round(max(0, $total), 2),
        ];
    }
}
