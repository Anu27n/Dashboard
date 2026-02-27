<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class KotToken extends Model
{
    use HasUuid, BelongsToTenant;

    protected $fillable = [
        'tenant_id', 'order_id', 'branch_id', 'token_number',
        'kitchen_section', 'status', 'items', 'printed_at',
    ];

    protected $casts = [
        'items' => 'array',
        'printed_at' => 'datetime',
    ];

    public function order() { return $this->belongsTo(Order::class); }
    public function branch() { return $this->belongsTo(Branch::class); }

    public static function generateToken(string $branchId): string
    {
        $count = static::where('branch_id', $branchId)
            ->whereDate('created_at', today())
            ->count() + 1;
        return 'K' . str_pad($count, 3, '0', STR_PAD_LEFT);
    }
}
