<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class SubscriptionPlan extends Model
{
    use HasUuid;

    protected $fillable = [
        'name', 'slug', 'description', 'price_monthly', 'price_yearly',
        'features', 'max_branches', 'max_users', 'max_menu_items',
        'is_active', 'sort_order',
    ];

    protected $casts = [
        'features' => 'array',
        'price_monthly' => 'decimal:2',
        'price_yearly' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function subscriptions() { return $this->hasMany(TenantSubscription::class, 'plan_id'); }
}
