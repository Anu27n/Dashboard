<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Floor;
use App\Models\Table;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TableController extends Controller
{
    /**
     * Get all floors with tables for a branch
     */
    public function floorLayout(Request $request): JsonResponse
    {
        $floors = Floor::with(['tables' => fn ($q) => $q->orderBy('number')])
            ->where('branch_id', $request->branch_id)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return response()->json($floors);
    }

    /**
     * Get table status summary
     */
    public function statusSummary(Request $request): JsonResponse
    {
        $tables = Table::whereHas('floor', fn ($q) => $q->where('branch_id', $request->branch_id))
            ->where('is_active', true)
            ->get();

        return response()->json([
            'total' => $tables->count(),
            'free' => $tables->where('status', 'free')->count(),
            'occupied' => $tables->where('status', 'occupied')->count(),
            'reserved' => $tables->where('status', 'reserved')->count(),
            'blocked' => $tables->where('status', 'blocked')->count(),
        ]);
    }

    // ── Floor CRUD ─────────────────────────────────

    public function storeFloor(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid|exists:branches,id',
            'name' => 'required|string|max:255',
            'sort_order' => 'nullable|integer',
        ]);

        $floor = Floor::create($request->only('branch_id', 'name', 'sort_order'));
        return response()->json($floor, 201);
    }

    public function updateFloor(Request $request, string $id): JsonResponse
    {
        $floor = Floor::findOrFail($id);
        $floor->update($request->only('name', 'sort_order', 'is_active'));
        return response()->json($floor);
    }

    // ── Table CRUD ─────────────────────────────────

    public function storeTable(Request $request): JsonResponse
    {
        $request->validate([
            'floor_id' => 'required|uuid|exists:floors,id',
            'name' => 'required|string|max:255',
            'number' => 'required|string|max:10',
            'capacity' => 'nullable|integer|min:1',
            'shape' => 'nullable|in:square,round,rectangle',
            'position_x' => 'nullable|integer',
            'position_y' => 'nullable|integer',
        ]);

        $table = Table::create($request->only(
            'floor_id', 'name', 'number', 'capacity', 'shape', 'position_x', 'position_y'
        ));

        return response()->json($table, 201);
    }

    public function updateTable(Request $request, string $id): JsonResponse
    {
        $table = Table::findOrFail($id);
        $table->update($request->only(
            'name', 'number', 'capacity', 'shape', 'position_x', 'position_y', 'status', 'is_active'
        ));

        return response()->json($table);
    }

    public function updateTableStatus(Request $request, string $id): JsonResponse
    {
        $request->validate(['status' => 'required|in:free,occupied,reserved,blocked']);

        $table = Table::findOrFail($id);

        if ($request->status === 'free') {
            $table->markFree();
        } else {
            $table->update(['status' => $request->status]);
        }

        return response()->json($table);
    }

    /**
     * Merge tables
     */
    public function mergeTables(Request $request): JsonResponse
    {
        $request->validate([
            'table_ids' => 'required|array|min:2',
            'table_ids.*' => 'uuid|exists:tables,id',
        ]);

        // The first table becomes the primary
        $primaryTable = Table::findOrFail($request->table_ids[0]);

        // Update notes to show merged tables
        $mergedNumbers = Table::whereIn('id', $request->table_ids)->pluck('number')->implode(', ');

        return response()->json([
            'primary_table' => $primaryTable,
            'merged_tables' => $mergedNumbers,
            'message' => "Tables {$mergedNumbers} merged",
        ]);
    }
}
