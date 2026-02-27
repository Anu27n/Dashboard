<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class OnlineStoreSettings extends Model
{
    use HasUuid;
    protected $fillable = [
        'tenant_id','branch_id','custom_domain','subdomain','theme_settings',
        'delivery_zones','min_order_amount','delivery_charge','free_delivery_above',
        'is_accepting_orders','operating_hours',
    ];
    protected $casts = ['theme_settings'=>'array','delivery_zones'=>'array','operating_hours'=>'array','is_accepting_orders'=>'boolean','min_order_amount'=>'decimal:2','delivery_charge'=>'decimal:2','free_delivery_above'=>'decimal:2'];
    public function branch() { return $this->belongsTo(Branch::class); }
}
