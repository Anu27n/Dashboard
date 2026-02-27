<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Refund extends Model
{
    use HasUuid;

    protected $fillable = [
        'tenant_id', 'payment_id', 'order_id', 'amount',
        'reason', 'razorpay_refund_id', 'status', 'processed_by',
    ];

    protected $casts = ['amount' => 'decimal:2'];

    public function payment() { return $this->belongsTo(Payment::class); }
    public function order() { return $this->belongsTo(Order::class); }
    public function processor() { return $this->belongsTo(User::class, 'processed_by'); }
}
