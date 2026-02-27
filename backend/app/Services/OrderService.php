<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\MenuItem;
use App\Models\Table;
use App\Models\KotToken;
use App\Events\OrderCreated;
use App\Events\OrderUpdated;
use App\Events\KotCreated;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;

class OrderService
{
    public function __construct(
        private InventoryService $inventoryService
    ) {}

    /**
     * Create a new order
     */
    public function createOrder(array $data): Order
    {
        return DB::transaction(function () use ($data) {
            $order = Order::create([
                'tenant_id' => Auth::user()->tenant_id,
                'branch_id' => $data['branch_id'],
                'order_number' => Order::generateOrderNumber($data['branch_id']),
                'type' => $data['type'] ?? 'dine_in',
                'status' => 'draft',
                'table_id' => $data['table_id'] ?? null,
                'customer_id' => $data['customer_id'] ?? null,
                'waiter_id' => $data['waiter_id'] ?? Auth::id(),
                'guest_count' => $data['guest_count'] ?? null,
                'notes' => $data['notes'] ?? null,
                'source' => $data['source'] ?? 'pos',
                'delivery_address' => $data['delivery_address'] ?? null,
            ]);

            // Add items if provided
            if (!empty($data['items'])) {
                foreach ($data['items'] as $itemData) {
                    $this->addItem($order, $itemData);
                }
                $order->recalculate();
            }

            // Mark table as occupied for dine-in
            if ($order->table_id && $order->type === 'dine_in') {
                $order->table->markOccupied($order->id);
            }

            event(new OrderCreated($order));

            return $order->fresh(['items', 'table', 'customer']);
        });
    }

    /**
     * Add an item to an order
     */
    public function addItem(Order $order, array $data): OrderItem
    {
        $menuItem = MenuItem::findOrFail($data['menu_item_id']);
        $variant = null;
        $unitPrice = (float) $menuItem->price;

        if (!empty($data['variant_id'])) {
            $variant = $menuItem->variants()->findOrFail($data['variant_id']);
            $unitPrice = (float) $variant->price;
        }

        // Add modifier prices
        $modifierTotal = 0;
        $modifierSnapshot = [];
        if (!empty($data['modifiers'])) {
            foreach ($data['modifiers'] as $mod) {
                $modifierTotal += (float) ($mod['price'] ?? 0);
                $modifierSnapshot[] = [
                    'id' => $mod['id'],
                    'name' => $mod['name'],
                    'price' => (float) ($mod['price'] ?? 0),
                ];
            }
        }

        $unitPrice += $modifierTotal;
        $quantity = $data['quantity'] ?? 1;
        $discountAmount = (float) ($data['discount_amount'] ?? 0);

        $calc = OrderItem::calculateItemTotal(
            $unitPrice,
            $quantity,
            (float) $menuItem->tax_rate,
            (bool) $menuItem->tax_inclusive,
            $discountAmount
        );

        $orderItem = $order->items()->create([
            'tenant_id' => $order->tenant_id,
            'menu_item_id' => $menuItem->id,
            'variant_id' => $variant?->id,
            'item_name' => $menuItem->name,
            'variant_name' => $variant?->name,
            'quantity' => $quantity,
            'unit_price' => $unitPrice,
            'tax_rate' => $menuItem->tax_rate,
            'tax_amount' => $calc['tax_amount'],
            'discount_amount' => $discountAmount,
            'total' => $calc['total'],
            'modifiers' => $modifierSnapshot ?: null,
            'notes' => $data['notes'] ?? null,
            'kitchen_section' => $menuItem->kitchen_section,
            'is_complimentary' => $data['is_complimentary'] ?? false,
        ]);

        return $orderItem;
    }

    /**
     * Update item quantity
     */
    public function updateItemQuantity(OrderItem $item, int $quantity): OrderItem
    {
        if ($quantity <= 0) {
            $item->delete();
            $item->order->recalculate();
            return $item;
        }

        $calc = OrderItem::calculateItemTotal(
            (float) $item->unit_price,
            $quantity,
            (float) $item->tax_rate,
            true,
            (float) $item->discount_amount
        );

        $item->update([
            'quantity' => $quantity,
            'tax_amount' => $calc['tax_amount'],
            'total' => $calc['total'],
        ]);

        $item->order->recalculate();
        return $item;
    }

    /**
     * Apply discount to order
     */
    public function applyDiscount(Order $order, string $type, float $value, ?string $reason = null): Order
    {
        $order->update([
            'discount_type' => $type,
            'discount_amount' => $value,
            'discount_reason' => $reason,
        ]);

        $order->recalculate();
        event(new OrderUpdated($order));

        return $order->fresh();
    }

    /**
     * Place order — send to kitchen
     */
    public function placeOrder(Order $order): Order
    {
        $order->update([
            'status' => 'placed',
            'placed_at' => now(),
        ]);

        // Create KOT tokens grouped by kitchen section
        $this->generateKotTokens($order);

        // Send items to kitchen
        $order->items()
            ->where('kot_status', 'not_sent')
            ->update([
                'status' => 'sent_to_kitchen',
                'kot_status' => 'sent',
            ]);

        event(new OrderUpdated($order));

        return $order->fresh();
    }

    /**
     * Generate KOT tokens grouped by kitchen section
     */
    private function generateKotTokens(Order $order): void
    {
        $itemsBySection = $order->items()
            ->where('kot_status', 'not_sent')
            ->get()
            ->groupBy('kitchen_section');

        foreach ($itemsBySection as $section => $items) {
            $kot = KotToken::create([
                'tenant_id' => $order->tenant_id,
                'order_id' => $order->id,
                'branch_id' => $order->branch_id,
                'token_number' => KotToken::generateToken($order->branch_id),
                'kitchen_section' => $section ?: 'Main',
                'status' => 'new',
                'items' => $items->map(fn ($i) => [
                    'id' => $i->id,
                    'name' => $i->item_name,
                    'variant' => $i->variant_name,
                    'quantity' => $i->quantity,
                    'modifiers' => $i->modifiers,
                    'notes' => $i->notes,
                ])->toArray(),
            ]);

            event(new KotCreated($kot));
        }
    }

    /**
     * Hold an order
     */
    public function holdOrder(Order $order): Order
    {
        $order->update(['is_held' => true]);

        if ($order->table_id) {
            $order->table->markFree();
        }

        return $order;
    }

    /**
     * Resume a held order
     */
    public function resumeOrder(Order $order, ?string $tableId = null): Order
    {
        $order->update([
            'is_held' => false,
            'table_id' => $tableId ?? $order->table_id,
        ]);

        if ($order->table_id) {
            $order->table->markOccupied($order->id);
        }

        return $order;
    }

    /**
     * Transfer order to another table
     */
    public function transferTable(Order $order, string $newTableId): Order
    {
        $oldTable = $order->table;
        $newTable = Table::findOrFail($newTableId);

        DB::transaction(function () use ($order, $oldTable, $newTable) {
            if ($oldTable) {
                $oldTable->markFree();
            }

            $order->update(['table_id' => $newTable->id]);
            $newTable->markOccupied($order->id);
        });

        return $order->fresh(['table']);
    }

    /**
     * Merge two orders
     */
    public function mergeOrders(Order $sourceOrder, Order $targetOrder): Order
    {
        return DB::transaction(function () use ($sourceOrder, $targetOrder) {
            // Move all items from source to target
            $sourceOrder->items->each(function ($item) use ($targetOrder) {
                $item->update(['order_id' => $targetOrder->id]);
            });

            // Free source table
            if ($sourceOrder->table_id) {
                $sourceOrder->table->markFree();
            }

            // Cancel source order
            $sourceOrder->update([
                'status' => 'cancelled',
                'cancellation_reason' => 'Merged into order #' . $targetOrder->order_number,
                'cancelled_at' => now(),
            ]);

            $targetOrder->recalculate();

            return $targetOrder->fresh(['items']);
        });
    }

    /**
     * Split bill: create a new order with selected items
     */
    public function splitBill(Order $order, array $itemIds): Order
    {
        return DB::transaction(function () use ($order, $itemIds) {
            $splitOrder = Order::create([
                'tenant_id' => $order->tenant_id,
                'branch_id' => $order->branch_id,
                'order_number' => Order::generateOrderNumber($order->branch_id),
                'type' => $order->type,
                'status' => $order->status,
                'table_id' => $order->table_id,
                'customer_id' => $order->customer_id,
                'waiter_id' => $order->waiter_id,
                'source' => 'pos',
            ]);

            // Move selected items
            OrderItem::whereIn('id', $itemIds)
                ->where('order_id', $order->id)
                ->update(['order_id' => $splitOrder->id, 'tenant_id' => $order->tenant_id]);

            $order->recalculate();
            $splitOrder->recalculate();

            return $splitOrder->fresh(['items']);
        });
    }

    /**
     * Complete and process stock deduction
     */
    public function completeOrder(Order $order): Order
    {
        return DB::transaction(function () use ($order) {
            $order->markCompleted();
            $order->update(['payment_status' => 'paid']);

            // Auto-deduct inventory
            $this->inventoryService->deductForOrder($order);

            // Update customer stats
            if ($order->customer_id) {
                $order->customer->increment('total_orders');
                $order->customer->increment('total_spent', $order->grand_total);
            }

            return $order;
        });
    }
}
