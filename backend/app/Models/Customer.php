<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Customer extends Model
{
    use HasUuid, BelongsToTenant, SoftDeletes;

    protected $fillable = [
        'tenant_id', 'name', 'phone', 'email', 'address',
        'birthday', 'anniversary', 'loyalty_points', 'wallet_balance',
        'total_orders', 'total_spent', 'tags', 'notes', 'is_active',
    ];

    protected $casts = [
        'birthday' => 'date',
        'anniversary' => 'date',
        'wallet_balance' => 'decimal:2',
        'total_spent' => 'decimal:2',
        'tags' => 'array',
        'is_active' => 'boolean',
    ];

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function walletTransactions()
    {
        return $this->hasMany(CustomerWalletTransaction::class);
    }

    public function feedback()
    {
        return $this->hasMany(CustomerFeedback::class);
    }

    public function addLoyaltyPoints(int $points): void
    {
        $this->increment('loyalty_points', $points);
    }

    public function redeemPoints(int $points): bool
    {
        if ($this->loyalty_points < $points) return false;
        $this->decrement('loyalty_points', $points);
        return true;
    }

    public function creditWallet(float $amount, string $description, ?string $refId = null): void
    {
        $this->increment('wallet_balance', $amount);

        $this->walletTransactions()->create([
            'tenant_id' => $this->tenant_id,
            'type' => 'credit',
            'amount' => $amount,
            'balance_after' => $this->wallet_balance,
            'description' => $description,
            'reference_id' => $refId,
        ]);
    }
}
