<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customers = Customer::query()
            ->when($request->search, function ($q, $v) {
                $q->where('name', 'like', "%{$v}%")
                    ->orWhere('phone', 'like', "%{$v}%")
                    ->orWhere('email', 'like', "%{$v}%");
            })
            ->orderBy('name')
            ->paginate($request->per_page ?? 20);

        return response()->json($customers);
    }

    public function show(string $id): JsonResponse
    {
        $customer = Customer::with(['orders' => fn ($q) => $q->latest()->limit(10)])
            ->findOrFail($id);

        return response()->json($customer);
    }

    /**
     * Phone-based quick lookup (for POS)
     */
    public function lookup(Request $request): JsonResponse
    {
        $request->validate(['phone' => 'required|string']);

        $customer = Customer::where('phone', $request->phone)->first();

        return response()->json($customer);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email',
            'address' => 'nullable|string',
            'birthday' => 'nullable|date',
            'anniversary' => 'nullable|date',
        ]);

        $customer = Customer::create($request->only(
            'name', 'phone', 'email', 'address', 'birthday', 'anniversary', 'notes', 'tags'
        ));

        return response()->json($customer, 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $customer = Customer::findOrFail($id);
        $customer->update($request->only(
            'name', 'phone', 'email', 'address', 'birthday', 'anniversary', 'notes', 'tags'
        ));

        return response()->json($customer);
    }

    /**
     * Customer order history
     */
    public function orderHistory(string $id): JsonResponse
    {
        $orders = Customer::findOrFail($id)
            ->orders()
            ->with('items')
            ->latest()
            ->paginate(20);

        return response()->json($orders);
    }
}
