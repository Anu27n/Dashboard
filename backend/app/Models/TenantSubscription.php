<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class TenantSubscription extends Model
{
    use HasUuid;

    protected $fillable = [
        'tenant_id', 'plan_id', 'status', 'billing_cycle',
        'starts_at', 'ends_at', 'cancelled_at', 'razorpay_subscription_id',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public function tenant() { return $this->belongsTo(Tenant::class); }
    public function plan() { return $this->belongsTo(SubscriptionPlan::class, 'plan_id'); }
}
