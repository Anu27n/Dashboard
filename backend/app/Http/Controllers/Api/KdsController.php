<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KotToken;
use App\Models\OrderItem;
use App\Events\KdsUpdated;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KdsController extends Controller
{
    /**
     * Get active KOT tokens for kitchen display
     */
    public function index(Request $request): JsonResponse
    {
        $tokens = KotToken::with(['order.table', 'order.waiter'])
            ->where('branch_id', $request->branch_id)
            ->whereIn('status', ['new', 'preparing'])
            ->when($request->section, fn ($q, $v) => $q->where('kitchen_section', $v))
            ->orderBy('created_at')
            ->get();

        return response()->json($tokens);
    }

    /**
     * Update KOT status
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:preparing,ready,served',
        ]);

        $kot = KotToken::findOrFail($id);
        $kot->update(['status' => $request->status]);

        // Update individual order items status
        $itemIds = collect($kot->items)->pluck('id');
        OrderItem::whereIn('id', $itemIds)->update(['status' => $request->status]);

        // Update order status if all KOTs are ready
        $order = $kot->order;
        $allKots = $order->kotTokens;

        if ($allKots->every(fn ($k) => $k->status === 'ready')) {
            $order->update(['status' => 'ready']);
        } elseif ($allKots->contains(fn ($k) => $k->status === 'preparing')) {
            $order->update(['status' => 'preparing']);
        }

        event(new KdsUpdated($kot));

        return response()->json($kot);
    }

    /**
     * Mark individual item as ready
     */
    public function markItemReady(Request $request, string $kotId, string $itemId): JsonResponse
    {
        $kot = KotToken::findOrFail($kotId);

        $orderItem = OrderItem::findOrFail($itemId);
        $orderItem->update(['status' => 'ready']);

        // Check if all items in KOT are ready
        $kotItemIds = collect($kot->items)->pluck('id');
        $allReady = OrderItem::whereIn('id', $kotItemIds)
            ->where('status', '!=', 'ready')
            ->doesntExist();

        if ($allReady) {
            $kot->update(['status' => 'ready']);
        }

        event(new KdsUpdated($kot));

        return response()->json(['item' => $orderItem, 'kot' => $kot->fresh()]);
    }

    /**
     * Get kitchen sections
     */
    public function sections(Request $request): JsonResponse
    {
        $sections = KotToken::where('branch_id', $request->branch_id)
            ->whereIn('status', ['new', 'preparing'])
            ->distinct()
            ->pluck('kitchen_section');

        return response()->json($sections);
    }
}
