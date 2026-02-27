<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class ModifierGroup extends Model
{
    use HasUuid, BelongsToTenant;

    protected $fillable = [
        'tenant_id', 'name', 'min_selections', 'max_selections',
        'is_required', 'is_active',
    ];

    protected $casts = ['is_required' => 'boolean', 'is_active' => 'boolean'];

    public function modifiers() { return $this->hasMany(Modifier::class, 'group_id'); }
    public function menuItems() { return $this->belongsToMany(MenuItem::class, 'menu_item_modifier_group'); }
}
