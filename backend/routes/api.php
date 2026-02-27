<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\MenuController;
use App\Http\Controllers\Api\KdsController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\TableController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\InventoryController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// ── Public Auth Routes ─────────────────────────────
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/pin-login', [AuthController::class, 'pinLogin']);
});

// ── Protected Routes ───────────────────────────────
Route::middleware(['auth:sanctum', 'tenant.active'])->group(function () {

    // Auth
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    // ── Menu ───────────────────────────────────────
    Route::prefix('menu')->group(function () {
        Route::get('/pos', [MenuController::class, 'posMenu']);
        Route::get('/search', [MenuController::class, 'search']);

        Route::get('/categories', [MenuController::class, 'categories']);
        Route::post('/categories', [MenuController::class, 'storeCategory']);
        Route::put('/categories/{id}', [MenuController::class, 'updateCategory']);
        Route::delete('/categories/{id}', [MenuController::class, 'deleteCategory']);

        Route::get('/items', [MenuController::class, 'items']);
        Route::post('/items', [MenuController::class, 'storeItem']);
        Route::put('/items/{id}', [MenuController::class, 'updateItem']);
        Route::delete('/items/{id}', [MenuController::class, 'deleteItem']);
        Route::patch('/items/{id}/toggle-availability', [MenuController::class, 'toggleAvailability']);
    });

    // ── Orders ─────────────────────────────────────
    Route::prefix('orders')->group(function () {
        Route::get('/', [OrderController::class, 'index']);
        Route::post('/', [OrderController::class, 'store']);
        Route::get('/held', [OrderController::class, 'held']);
        Route::get('/{id}', [OrderController::class, 'show']);
        Route::post('/{id}/items', [OrderController::class, 'addItems']);
        Route::put('/{orderId}/items/{itemId}', [OrderController::class, 'updateItem']);
        Route::delete('/{orderId}/items/{itemId}', [OrderController::class, 'removeItem']);
        Route::post('/{id}/discount', [OrderController::class, 'applyDiscount']);
        Route::post('/{id}/place', [OrderController::class, 'place']);
        Route::post('/{id}/hold', [OrderController::class, 'hold']);
        Route::post('/{id}/resume', [OrderController::class, 'resume']);
        Route::post('/{id}/transfer-table', [OrderController::class, 'transferTable']);
        Route::post('/{id}/merge', [OrderController::class, 'merge']);
        Route::post('/{id}/split-bill', [OrderController::class, 'splitBill']);
        Route::post('/{id}/complete', [OrderController::class, 'complete']);
        Route::post('/{id}/cancel', [OrderController::class, 'cancel']);
    });

    // ── Payments ───────────────────────────────────
    Route::prefix('payments')->group(function () {
        Route::post('/orders/{orderId}', [PaymentController::class, 'store']);
        Route::post('/orders/{orderId}/split', [PaymentController::class, 'splitPayment']);
        Route::post('/orders/{orderId}/razorpay', [PaymentController::class, 'createRazorpayOrder']);
        Route::post('/orders/{orderId}/razorpay/verify', [PaymentController::class, 'verifyRazorpay']);
        Route::post('/{paymentId}/refund', [PaymentController::class, 'refund']);
        Route::get('/z-report', [PaymentController::class, 'zReport']);
    });

    // ── Tables & Floors ────────────────────────────
    Route::prefix('tables')->group(function () {
        Route::get('/layout', [TableController::class, 'floorLayout']);
        Route::get('/status-summary', [TableController::class, 'statusSummary']);
        Route::post('/merge', [TableController::class, 'mergeTables']);

        Route::post('/floors', [TableController::class, 'storeFloor']);
        Route::put('/floors/{id}', [TableController::class, 'updateFloor']);

        Route::post('/', [TableController::class, 'storeTable']);
        Route::put('/{id}', [TableController::class, 'updateTable']);
        Route::patch('/{id}/status', [TableController::class, 'updateTableStatus']);
    });

    // ── Kitchen Display System ─────────────────────
    Route::prefix('kds')->group(function () {
        Route::get('/', [KdsController::class, 'index']);
        Route::get('/sections', [KdsController::class, 'sections']);
        Route::patch('/{id}/status', [KdsController::class, 'updateStatus']);
        Route::patch('/{kotId}/items/{itemId}/ready', [KdsController::class, 'markItemReady']);
    });

    // ── Customers ──────────────────────────────────
    Route::prefix('customers')->group(function () {
        Route::get('/', [CustomerController::class, 'index']);
        Route::get('/lookup', [CustomerController::class, 'lookup']);
        Route::post('/', [CustomerController::class, 'store']);
        Route::get('/{id}', [CustomerController::class, 'show']);
        Route::put('/{id}', [CustomerController::class, 'update']);
        Route::get('/{id}/orders', [CustomerController::class, 'orderHistory']);
    });

    // ── Inventory ──────────────────────────────────
    Route::prefix('inventory')->group(function () {
        Route::get('/', [InventoryController::class, 'index']);
        Route::post('/', [InventoryController::class, 'store']);
        Route::put('/{id}', [InventoryController::class, 'update']);
        Route::post('/{id}/adjust', [InventoryController::class, 'adjustStock']);
        Route::post('/{id}/wastage', [InventoryController::class, 'recordWastage']);
        Route::get('/low-stock', [InventoryController::class, 'lowStock']);
        Route::get('/valuation', [InventoryController::class, 'stockValuation']);
        Route::get('/{id}/logs', [InventoryController::class, 'stockLogs']);
        Route::get('/categories', [InventoryController::class, 'categories']);
        Route::post('/categories', [InventoryController::class, 'storeCategory']);
    });

    // ── Reports ────────────────────────────────────
    Route::prefix('reports')->group(function () {
        Route::get('/daily-summary', [ReportController::class, 'dailySummary']);
        Route::get('/sales', [ReportController::class, 'salesReport']);
        Route::get('/top-selling', [ReportController::class, 'topSellingItems']);
        Route::get('/payments', [ReportController::class, 'paymentBreakdown']);
        Route::get('/tax-summary', [ReportController::class, 'taxSummary']);
        Route::get('/hourly-heatmap', [ReportController::class, 'hourlyHeatmap']);
        Route::get('/cashier-performance', [ReportController::class, 'cashierPerformance']);
    });

    // ── External Order Webhook (Zomato/Swiggy) ────
    Route::post('/external/orders', function (\Illuminate\Http\Request $request) {
        // Webhook endpoint for external order aggregators
        // Validate API key in header
        $request->validate([
            'source' => 'required|string',
            'external_order_id' => 'required|string',
            'items' => 'required|array',
        ]);

        // Queue the order processing
        dispatch(function () use ($request) {
            // Map external items to internal menu items and create order
        })->onQueue('external-orders');

        return response()->json(['message' => 'Order received', 'status' => 'queued'], 202);
    });
});
