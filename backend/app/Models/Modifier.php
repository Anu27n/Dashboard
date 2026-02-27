<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Modifier extends Model
{
    use HasUuid, BelongsToTenant;

    protected $fillable = ['tenant_id', 'group_id', 'name', 'price', 'is_active', 'sort_order'];
    protected $casts = ['price' => 'decimal:2', 'is_active' => 'boolean'];

    public function group() { return $this->belongsTo(ModifierGroup::class, 'group_id'); }
}
