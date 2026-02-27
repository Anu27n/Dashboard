<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\MenuItemVariant;
use App\Models\ModifierGroup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MenuController extends Controller
{
    /**
     * Full menu for POS (cached, optimized)
     */
    public function posMenu(Request $request): JsonResponse
    {
        $branchId = $request->branch_id;

        $categories = MenuCategory::with([
            'items' => function ($q) use ($branchId) {
                $q->where('is_active', true)
                    ->where('is_available', true)
                    ->with(['variants' => fn ($v) => $v->where('is_active', true)])
                    ->with(['modifierGroups.modifiers' => fn ($m) => $m->where('is_active', true)])
                    ->when($branchId, function ($q) use ($branchId) {
                        $q->with(['branchPrices' => fn ($bp) => $bp->where('branch_id', $branchId)]);
                    })
                    ->orderBy('sort_order');
            }
        ])
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return response()->json($categories);
    }

    // ── Categories ─────────────────────────────────

    public function categories(): JsonResponse
    {
        return response()->json(
            MenuCategory::withCount('items')
                ->orderBy('sort_order')
                ->get()
        );
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|uuid|exists:menu_categories,id',
            'image' => 'nullable|string',
            'description' => 'nullable|string',
            'sort_order' => 'nullable|integer',
        ]);

        $category = MenuCategory::create([
            ...$request->only('name', 'parent_id', 'image', 'description', 'sort_order'),
            'slug' => Str::slug($request->name),
        ]);

        return response()->json($category, 201);
    }

    public function updateCategory(Request $request, string $id): JsonResponse
    {
        $category = MenuCategory::findOrFail($id);
        $category->update($request->only('name', 'parent_id', 'image', 'description', 'sort_order', 'is_active'));

        return response()->json($category);
    }

    public function deleteCategory(string $id): JsonResponse
    {
        MenuCategory::findOrFail($id)->delete();
        return response()->json(['message' => 'Deleted']);
    }

    // ── Menu Items ─────────────────────────────────

    public function items(Request $request): JsonResponse
    {
        $items = MenuItem::with(['category', 'variants', 'modifierGroups.modifiers'])
            ->when($request->category_id, fn ($q, $v) => $q->where('category_id', $v))
            ->when($request->search, fn ($q, $v) => $q->where('name', 'like', "%{$v}%"))
            ->when($request->food_type, fn ($q, $v) => $q->where('food_type', $v))
            ->when($request->kitchen_section, fn ($q, $v) => $q->where('kitchen_section', $v))
            ->orderBy('sort_order')
            ->paginate($request->per_page ?? 50);

        return response()->json($items);
    }

    public function storeItem(Request $request): JsonResponse
    {
        $request->validate([
            'category_id' => 'required|uuid|exists:menu_categories,id',
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'food_type' => 'required|in:veg,non_veg,egg,vegan',
            'tax_rate' => 'nullable|numeric|min:0',
            'kitchen_section' => 'nullable|string',
            'variants' => 'nullable|array',
            'variants.*.name' => 'required|string',
            'variants.*.price' => 'required|numeric|min:0',
            'modifier_group_ids' => 'nullable|array',
        ]);

        $item = MenuItem::create([
            ...$request->only([
                'category_id', 'name', 'sku', 'description', 'image', 'price',
                'cost_price', 'food_type', 'tax_rate', 'tax_inclusive', 'tax_category',
                'preparation_time', 'kitchen_section', 'sort_order', 'tags',
            ]),
            'slug' => Str::slug($request->name),
        ]);

        // Create variants
        if ($request->variants) {
            foreach ($request->variants as $variant) {
                $item->variants()->create([
                    'tenant_id' => $item->tenant_id,
                    'name' => $variant['name'],
                    'price' => $variant['price'],
                    'cost_price' => $variant['cost_price'] ?? null,
                    'sku' => $variant['sku'] ?? null,
                ]);
            }
        }

        // Attach modifier groups
        if ($request->modifier_group_ids) {
            $item->modifierGroups()->sync($request->modifier_group_ids);
        }

        return response()->json($item->load('variants', 'modifierGroups'), 201);
    }

    public function updateItem(Request $request, string $id): JsonResponse
    {
        $item = MenuItem::findOrFail($id);
        $item->update($request->only([
            'category_id', 'name', 'sku', 'description', 'image', 'price',
            'cost_price', 'food_type', 'tax_rate', 'tax_inclusive', 'tax_category',
            'is_available', 'is_active', 'preparation_time', 'kitchen_section',
            'sort_order', 'tags',
        ]));

        if ($request->has('modifier_group_ids')) {
            $item->modifierGroups()->sync($request->modifier_group_ids);
        }

        return response()->json($item->load('variants', 'modifierGroups'));
    }

    public function deleteItem(string $id): JsonResponse
    {
        MenuItem::findOrFail($id)->delete();
        return response()->json(['message' => 'Deleted']);
    }

    public function toggleAvailability(string $id): JsonResponse
    {
        $item = MenuItem::findOrFail($id);
        $item->update(['is_available' => !$item->is_available]);

        return response()->json($item);
    }

    // ── Search (fast for POS) ──────────────────────

    public function search(Request $request): JsonResponse
    {
        $request->validate(['q' => 'required|string|min:1']);

        $items = MenuItem::where('is_active', true)
            ->where('is_available', true)
            ->where(function ($q) use ($request) {
                $q->where('name', 'like', "%{$request->q}%")
                    ->orWhere('sku', 'like', "%{$request->q}%");
            })
            ->with('variants')
            ->limit(20)
            ->get();

        return response()->json($items);
    }
}
