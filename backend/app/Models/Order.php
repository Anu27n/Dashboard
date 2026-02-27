<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Order extends Model
{
    use HasUuid, BelongsToTenant, SoftDeletes;

    protected $fillable = [
        'tenant_id', 'branch_id', 'order_number', 'type', 'status',
        'payment_status', 'table_id', 'customer_id', 'waiter_id', 'cashier_id',
        'subtotal', 'tax_amount', 'discount_amount', 'discount_type',
        'discount_reason', 'delivery_charge', 'packing_charge',
        'total', 'round_off', 'grand_total', 'notes', 'source',
        'external_order_id', 'delivery_address', 'guest_count', 'is_held',
        'placed_at', 'completed_at', 'cancelled_at', 'cancellation_reason',
    ];

    protected $casts = [
        'delivery_address' => 'array',
        'subtotal' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'delivery_charge' => 'decimal:2',
        'packing_charge' => 'decimal:2',
        'total' => 'decimal:2',
        'round_off' => 'decimal:2',
        'grand_total' => 'decimal:2',
        'is_held' => 'boolean',
        'placed_at' => 'datetime',
        'completed_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    // ── Relationships ──────────────────────────────

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function table()
    {
        return $this->belongsTo(Table::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function waiter()
    {
        return $this->belongsTo(User::class, 'waiter_id');
    }

    public function cashier()
    {
        return $this->belongsTo(User::class, 'cashier_id');
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function kotTokens()
    {
        return $this->hasMany(KotToken::class);
    }

    // ── Order Calculations ─────────────────────────

    public function recalculate(): void
    {
        $items = $this->items()->get();

        $subtotal = $items->sum('total');
        $taxAmount = $items->sum('tax_amount');

        $discountAmount = 0;
        if ($this->discount_type === 'percentage' && $this->discount_amount > 0) {
            $discountAmount = ($subtotal * $this->discount_amount) / 100;
        } elseif ($this->discount_type === 'flat') {
            $discountAmount = (float) $this->discount_amount;
        }

        $total = $subtotal - $discountAmount + (float)$this->delivery_charge + (float)$this->packing_charge;
        $roundOff = round($total) - $total;
        $grandTotal = round($total);

        $this->update([
            'subtotal' => $subtotal,
            'tax_amount' => $taxAmount,
            'total' => $total,
            'round_off' => $roundOff,
            'grand_total' => $grandTotal,
        ]);
    }

    public function getTotalPaidAttribute(): float
    {
        return $this->payments()
            ->where('status', 'completed')
            ->sum('amount');
    }

    public function getBalanceDueAttribute(): float
    {
        return max(0, (float)$this->grand_total - $this->total_paid);
    }

    // ── Status Helpers ─────────────────────────────

    public static function generateOrderNumber(string $branchId): string
    {
        $today = now()->format('ymd');
        $count = static::where('branch_id', $branchId)
            ->whereDate('created_at', today())
            ->count() + 1;

        return $today . '-' . str_pad($count, 4, '0', STR_PAD_LEFT);
    }

    public function markCompleted(): void
    {
        $this->update([
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        if ($this->table_id) {
            $this->table?->markFree();
        }
    }

    public function markCancelled(string $reason): void
    {
        $this->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'cancellation_reason' => $reason,
        ]);

        if ($this->table_id) {
            $this->table?->markFree();
        }
    }
}
