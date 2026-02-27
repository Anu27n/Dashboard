<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Recipe extends Model
{
    use HasUuid;
    protected $fillable = ['tenant_id', 'menu_item_id', 'variant_id', 'name', 'yield_quantity', 'yield_unit'];
    public function menuItem() { return $this->belongsTo(MenuItem::class); }
    public function ingredients() { return $this->hasMany(RecipeIngredient::class); }
}
