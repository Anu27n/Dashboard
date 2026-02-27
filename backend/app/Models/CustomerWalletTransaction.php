<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class CustomerWalletTransaction extends Model
{
    use HasUuid;
    protected $fillable = ['tenant_id','customer_id','type','amount','balance_after','description','reference_id','reference_type'];
    protected $casts = ['amount'=>'decimal:2','balance_after'=>'decimal:2'];
    public function customer() { return $this->belongsTo(Customer::class); }
}
