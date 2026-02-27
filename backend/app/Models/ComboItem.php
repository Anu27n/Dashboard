<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class ComboItem extends Model { use HasUuid; protected $fillable = ['tenant_id','combo_id','menu_item_id','quantity','sort_order']; public function combo() { return $this->belongsTo(MenuItem::class,'combo_id'); } public function menuItem() { return $this->belongsTo(MenuItem::class); } }
