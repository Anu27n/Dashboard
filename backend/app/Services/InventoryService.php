<?php

namespace App\Services;

use App\Models\InventoryItem;
use App\Models\InventoryLog;
use App\Models\Order;
use App\Models\Recipe;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class InventoryService
{
    /**
     * Auto-deduct stock based on order items & recipes (BOM)
     */
    public function deductForOrder(Order $order): void
    {
        $order->load('items.menuItem.recipes.ingredients');

        foreach ($order->items as $item) {
            if ($item->status === 'cancelled') continue;

            $recipes = Recipe::where('menu_item_id', $item->menu_item_id)
                ->when($item->variant_id, fn ($q) => $q->where('variant_id', $item->variant_id))
                ->with('ingredients.inventoryItem')
                ->get();

            foreach ($recipes as $recipe) {
                foreach ($recipe->ingredients as $ingredient) {
                    $qty = $ingredient->quantity * $item->quantity;
                    $wasteMultiplier = 1 + ($ingredient->waste_percentage / 100);
                    $totalQty = $qty * $wasteMultiplier;

                    $ingredient->inventoryItem->deductStock(
                        $order->branch_id,
                        $totalQty,
                        'consumption',
                        $order->id,
                        Order::class,
                        Auth::id()
                    );
                }
            }
        }
    }

    /**
     * Manual stock adjustment
     */
    public function adjustStock(
        string $inventoryItemId,
        string $branchId,
        float $newQuantity,
        string $reason,
    ): InventoryItem {
        $item = InventoryItem::findOrFail($inventoryItemId);
        $oldStock = (float) $item->current_stock;

        $item->update(['current_stock' => $newQuantity]);

        InventoryLog::create([
            'tenant_id' => $item->tenant_id,
            'branch_id' => $branchId,
            'inventory_item_id' => $item->id,
            'type' => 'adjustment',
            'quantity' => $newQuantity - $oldStock,
            'stock_before' => $oldStock,
            'stock_after' => $newQuantity,
            'notes' => $reason,
            'created_by' => Auth::id(),
        ]);

        return $item;
    }

    /**
     * Record wastage
     */
    public function recordWastage(
        string $inventoryItemId,
        string $branchId,
        float $quantity,
        string $reason,
    ): void {
        $item = InventoryItem::findOrFail($inventoryItemId);

        $item->deductStock(
            $branchId,
            $quantity,
            'wastage',
            null,
            null,
            Auth::id()
        );

        // The log is already created inside deductStock
    }

    /**
     * Get low stock items
     */
    public function getLowStockItems(?string $branchId = null): \Illuminate\Database\Eloquent\Collection
    {
        return InventoryItem::where('is_active', true)
            ->whereColumn('current_stock', '<=', 'min_stock_level')
            ->when($branchId, function ($q) use ($branchId) {
                $q->whereHas('branches', fn ($bq) => $bq->where('branches.id', $branchId));
            })
            ->orderBy('current_stock')
            ->get();
    }

    /**
     * Stock valuation report
     */
    public function getStockValuation(): array
    {
        $items = InventoryItem::where('is_active', true)->get();

        $totalValue = 0;
        $report = [];

        foreach ($items as $item) {
            $value = (float)$item->current_stock * (float)$item->cost_per_unit;
            $totalValue += $value;

            $report[] = [
                'id' => $item->id,
                'name' => $item->name,
                'sku' => $item->sku,
                'unit' => $item->unit,
                'current_stock' => $item->current_stock,
                'cost_per_unit' => $item->cost_per_unit,
                'total_value' => round($value, 2),
                'is_low_stock' => $item->isLowStock(),
            ];
        }

        return [
            'items' => $report,
            'total_value' => round($totalValue, 2),
            'total_items' => count($report),
            'low_stock_count' => collect($report)->where('is_low_stock', true)->count(),
        ];
    }
}
