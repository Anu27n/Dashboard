<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class TaxSlab extends Model
{
    use HasUuid;
    protected $fillable = ['tenant_id', 'name', 'cgst', 'sgst', 'igst', 'cess', 'is_default', 'is_active'];
    protected $casts = ['cgst'=>'decimal:2','sgst'=>'decimal:2','igst'=>'decimal:2','cess'=>'decimal:2','is_default'=>'boolean','is_active'=>'boolean'];
    public function getTotalRateAttribute(): float { return (float)$this->cgst + (float)$this->sgst + (float)$this->cess; }
}
