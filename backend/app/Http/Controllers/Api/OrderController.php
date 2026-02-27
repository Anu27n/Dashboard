<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(private OrderService $orderService) {}

    /**
     * List orders with filters
     */
    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['items', 'table', 'customer', 'waiter', 'payments'])
            ->when($request->branch_id, fn ($q, $v) => $q->where('branch_id', $v))
            ->when($request->status, fn ($q, $v) => $q->where('status', $v))
            ->when($request->type, fn ($q, $v) => $q->where('type', $v))
            ->when($request->payment_status, fn ($q, $v) => $q->where('payment_status', $v))
            ->when($request->date, fn ($q, $v) => $q->whereDate('created_at', $v))
            ->when($request->from && $request->to, fn ($q) => $q->whereBetween('created_at', [$request->from, $request->to]))
            ->when($request->search, fn ($q, $v) => $q->where('order_number', 'like', "%{$v}%"))
            ->when($request->is_held, fn ($q) => $q->where('is_held', true))
            ->latest();

        $orders = $request->per_page
            ? $query->paginate($request->per_page)
            : $query->limit(50)->get();

        return response()->json($orders);
    }

    /**
     * Get single order
     */
    public function show(string $id): JsonResponse
    {
        $order = Order::with(['items.menuItem', 'table', 'customer', 'waiter', 'cashier', 'payments', 'kotTokens'])
            ->findOrFail($id);

        return response()->json($order);
    }

    /**
     * Create order
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid|exists:branches,id',
            'type' => 'required|in:dine_in,takeaway,delivery,self_pickup,qr_order,online',
            'table_id' => 'nullable|uuid|exists:tables,id',
            'customer_id' => 'nullable|uuid|exists:customers,id',
            'items' => 'nullable|array',
            'items.*.menu_item_id' => 'required|uuid|exists:menu_items,id',
            'items.*.variant_id' => 'nullable|uuid',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.modifiers' => 'nullable|array',
            'items.*.notes' => 'nullable|string',
            'notes' => 'nullable|string',
            'guest_count' => 'nullable|integer|min:1',
        ]);

        $order = $this->orderService->createOrder($request->all());

        return response()->json($order, 201);
    }

    /**
     * Add items to existing order
     */
    public function addItems(Request $request, string $id): JsonResponse
    {
        $order = Order::findOrFail($id);

        $request->validate([
            'items' => 'required|array|min:1',
            'items.*.menu_item_id' => 'required|uuid|exists:menu_items,id',
            'items.*.variant_id' => 'nullable|uuid',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.modifiers' => 'nullable|array',
            'items.*.notes' => 'nullable|string',
        ]);

        foreach ($request->items as $itemData) {
            $this->orderService->addItem($order, $itemData);
        }

        $order->recalculate();

        return response()->json($order->fresh(['items']));
    }

    /**
     * Update item quantity
     */
    public function updateItem(Request $request, string $orderId, string $itemId): JsonResponse
    {
        $order = Order::findOrFail($orderId);
        $item = $order->items()->findOrFail($itemId);

        $request->validate(['quantity' => 'required|integer|min:0']);

        $item = $this->orderService->updateItemQuantity($item, $request->quantity);

        return response()->json($order->fresh(['items']));
    }

    /**
     * Remove item from order
     */
    public function removeItem(string $orderId, string $itemId): JsonResponse
    {
        $order = Order::findOrFail($orderId);
        $order->items()->findOrFail($itemId)->delete();
        $order->recalculate();

        return response()->json($order->fresh(['items']));
    }

    /**
     * Apply discount
     */
    public function applyDiscount(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'type' => 'required|in:percentage,flat',
            'value' => 'required|numeric|min:0',
            'reason' => 'nullable|string',
        ]);

        $order = Order::findOrFail($id);
        $order = $this->orderService->applyDiscount($order, $request->type, $request->value, $request->reason);

        return response()->json($order);
    }

    /**
     * Place order (send to kitchen)
     */
    public function place(string $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $order = $this->orderService->placeOrder($order);

        return response()->json($order);
    }

    /**
     * Hold order
     */
    public function hold(string $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $order = $this->orderService->holdOrder($order);

        return response()->json($order);
    }

    /**
     * Resume held order
     */
    public function resume(Request $request, string $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $order = $this->orderService->resumeOrder($order, $request->table_id);

        return response()->json($order);
    }

    /**
     * Transfer to another table
     */
    public function transferTable(Request $request, string $id): JsonResponse
    {
        $request->validate(['table_id' => 'required|uuid|exists:tables,id']);

        $order = Order::findOrFail($id);
        $order = $this->orderService->transferTable($order, $request->table_id);

        return response()->json($order);
    }

    /**
     * Merge orders
     */
    public function merge(Request $request, string $id): JsonResponse
    {
        $request->validate(['source_order_id' => 'required|uuid|exists:orders,id']);

        $targetOrder = Order::findOrFail($id);
        $sourceOrder = Order::findOrFail($request->source_order_id);
        $result = $this->orderService->mergeOrders($sourceOrder, $targetOrder);

        return response()->json($result);
    }

    /**
     * Split bill
     */
    public function splitBill(Request $request, string $id): JsonResponse
    {
        $request->validate(['item_ids' => 'required|array|min:1']);

        $order = Order::findOrFail($id);
        $newOrder = $this->orderService->splitBill($order, $request->item_ids);

        return response()->json([
            'original_order' => $order->fresh(['items']),
            'new_order' => $newOrder,
        ]);
    }

    /**
     * Complete order
     */
    public function complete(string $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        $order = $this->orderService->completeOrder($order);

        return response()->json($order);
    }

    /**
     * Cancel order
     */
    public function cancel(Request $request, string $id): JsonResponse
    {
        $request->validate(['reason' => 'required|string']);

        $order = Order::findOrFail($id);
        $order->markCancelled($request->reason);

        return response()->json($order);
    }

    /**
     * Get held orders
     */
    public function held(Request $request): JsonResponse
    {
        $orders = Order::with(['items', 'table'])
            ->where('is_held', true)
            ->when($request->branch_id, fn ($q, $v) => $q->where('branch_id', $v))
            ->latest()
            ->get();

        return response()->json($orders);
    }
}
