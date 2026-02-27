<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class BranchMenuPrice extends Model
{
    use HasUuid;

    protected $fillable = ['branch_id', 'menu_item_id', 'variant_id', 'price', 'is_available'];
    protected $casts = ['price' => 'decimal:2', 'is_available' => 'boolean'];

    public function branch() { return $this->belongsTo(Branch::class); }
    public function menuItem() { return $this->belongsTo(MenuItem::class); }
}
