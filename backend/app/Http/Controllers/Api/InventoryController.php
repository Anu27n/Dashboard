<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryItem;
use App\Models\InventoryCategory;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function __construct(private InventoryService $inventoryService) {}

    public function index(Request $request): JsonResponse
    {
        $items = InventoryItem::with('category')
            ->when($request->category_id, fn ($q, $v) => $q->where('category_id', $v))
            ->when($request->low_stock, fn ($q) => $q->whereColumn('current_stock', '<=', 'min_stock_level'))
            ->when($request->search, fn ($q, $v) => $q->where('name', 'like', "%{$v}%"))
            ->orderBy('name')
            ->paginate($request->per_page ?? 50);

        return response()->json($items);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'category_id' => 'required|uuid|exists:inventory_categories,id',
            'name' => 'required|string|max:255',
            'unit' => 'required|string|max:20',
            'min_stock_level' => 'nullable|numeric|min:0',
            'cost_per_unit' => 'nullable|numeric|min:0',
        ]);

        $item = InventoryItem::create($request->only(
            'category_id', 'name', 'sku', 'unit', 'current_stock', 'min_stock_level', 'cost_per_unit'
        ));

        return response()->json($item, 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $item = InventoryItem::findOrFail($id);
        $item->update($request->only('category_id', 'name', 'sku', 'unit', 'min_stock_level', 'cost_per_unit', 'is_active'));

        return response()->json($item);
    }

    public function adjustStock(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'new_quantity' => 'required|numeric|min:0',
            'reason' => 'required|string',
        ]);

        $item = $this->inventoryService->adjustStock($id, $request->branch_id, $request->new_quantity, $request->reason);

        return response()->json($item);
    }

    public function recordWastage(Request $request, string $id): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'quantity' => 'required|numeric|min:0.01',
            'reason' => 'required|string',
        ]);

        $this->inventoryService->recordWastage($id, $request->branch_id, $request->quantity, $request->reason);

        return response()->json(['message' => 'Wastage recorded']);
    }

    public function lowStock(Request $request): JsonResponse
    {
        $items = $this->inventoryService->getLowStockItems($request->branch_id);
        return response()->json($items);
    }

    public function stockValuation(): JsonResponse
    {
        return response()->json($this->inventoryService->getStockValuation());
    }

    public function stockLogs(Request $request, string $id): JsonResponse
    {
        $logs = InventoryItem::findOrFail($id)
            ->logs()
            ->with('createdBy')
            ->when($request->type, fn ($q, $v) => $q->where('type', $v))
            ->latest()
            ->paginate(50);

        return response()->json($logs);
    }

    // ── Categories ─────────────────────────────────

    public function categories(): JsonResponse
    {
        return response()->json(InventoryCategory::withCount('items')->get());
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $request->validate(['name' => 'required|string|max:255']);
        $cat = InventoryCategory::create(['tenant_id' => auth()->user()->tenant_id, 'name' => $request->name]);
        return response()->json($cat, 201);
    }
}
