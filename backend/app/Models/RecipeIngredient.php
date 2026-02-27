<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class RecipeIngredient extends Model
{
    use HasUuid;
    protected $fillable = ['recipe_id', 'inventory_item_id', 'quantity', 'unit', 'waste_percentage'];
    protected $casts = ['quantity' => 'decimal:4', 'waste_percentage' => 'decimal:2'];
    public function recipe() { return $this->belongsTo(Recipe::class); }
    public function inventoryItem() { return $this->belongsTo(InventoryItem::class); }
}
