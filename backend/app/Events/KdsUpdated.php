<?php

namespace App\Events;

use App\Models\KotToken;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class KdsUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public KotToken $kot) {}

    public function broadcastOn(): array
    {
        return [
            new Channel("branch.{$this->kot->branch_id}.kitchen"),
            new Channel("branch.{$this->kot->branch_id}.orders"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'kds.updated';
    }
}
