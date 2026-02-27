<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class CustomerFeedback extends Model
{
    use HasUuid;
    protected $table = 'customer_feedback';
    protected $fillable = ['tenant_id','customer_id','order_id','branch_id','rating','comment','category_ratings'];
    protected $casts = ['category_ratings' => 'array'];
    public function customer() { return $this->belongsTo(Customer::class); }
    public function order() { return $this->belongsTo(Order::class); }
}
