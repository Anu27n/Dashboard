<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Permission extends Model
{
    use HasUuid;
    protected $fillable = ['name', 'guard_name', 'group'];
    public function roles() { return $this->belongsToMany(Role::class, 'role_has_permissions'); }
}
