<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class CashDrawerLog extends Model
{
    use HasUuid;
    protected $fillable = ['tenant_id','branch_id','user_id','type','amount','expected_amount','actual_amount','difference','notes'];
    protected $casts = ['amount'=>'decimal:2','expected_amount'=>'decimal:2','actual_amount'=>'decimal:2','difference'=>'decimal:2'];
    public function branch() { return $this->belongsTo(Branch::class); }
    public function user() { return $this->belongsTo(User::class); }
}
