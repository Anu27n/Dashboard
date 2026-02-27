<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Role extends Model
{
    use HasUuid;
    protected $fillable = ['tenant_id', 'name', 'guard_name'];
    public function permissions() { return $this->belongsToMany(Permission::class, 'role_has_permissions'); }
    public function users() { return $this->morphedByMany(User::class, 'model', 'model_has_roles'); }
}
