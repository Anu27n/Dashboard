<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class ReportService
{
    private string $tenantId;

    public function __construct()
    {
        $this->tenantId = Auth::user()->tenant_id ?? '';
    }

    /**
     * Daily sales summary
     */
    public function dailySummary(string $branchId, ?string $date = null): array
    {
        $date = $date ? Carbon::parse($date) : today();

        $orders = Order::where('tenant_id', $this->tenantId)
            ->where('branch_id', $branchId)
            ->whereDate('created_at', $date)
            ->where('status', '!=', 'cancelled')
            ->get();

        return [
            'date' => $date->toDateString(),
            'total_orders' => $orders->count(),
            'total_revenue' => round($orders->sum('grand_total'), 2),
            'total_tax' => round($orders->sum('tax_amount'), 2),
            'total_discount' => round($orders->sum('discount_amount'), 2),
            'avg_order_value' => $orders->count() > 0
                ? round($orders->sum('grand_total') / $orders->count(), 2)
                : 0,
            'by_order_type' => $orders->groupBy('type')
                ->map(fn ($g) => [
                    'count' => $g->count(),
                    'revenue' => round($g->sum('grand_total'), 2),
                ])->toArray(),
        ];
    }

    /**
     * Sales report for a date range
     */
    public function salesReport(string $branchId, string $from, string $to): array
    {
        $orders = Order::where('tenant_id', $this->tenantId)
            ->where('branch_id', $branchId)
            ->whereBetween('created_at', [Carbon::parse($from)->startOfDay(), Carbon::parse($to)->endOfDay()])
            ->where('status', '!=', 'cancelled')
            ->get();

        $dailyBreakdown = $orders->groupBy(fn ($o) => $o->created_at->toDateString())
            ->map(fn ($dayOrders) => [
                'orders' => $dayOrders->count(),
                'revenue' => round($dayOrders->sum('grand_total'), 2),
            ])->toArray();

        return [
            'from' => $from,
            'to' => $to,
            'total_orders' => $orders->count(),
            'total_revenue' => round($orders->sum('grand_total'), 2),
            'total_tax' => round($orders->sum('tax_amount'), 2),
            'avg_order_value' => $orders->count() > 0
                ? round($orders->avg('grand_total'), 2) : 0,
            'daily_breakdown' => $dailyBreakdown,
        ];
    }

    /**
     * Top selling items
     */
    public function topSellingItems(string $branchId, string $from, string $to, int $limit = 20): array
    {
        return OrderItem::where('order_items.tenant_id', $this->tenantId)
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.branch_id', $branchId)
            ->where('orders.status', '!=', 'cancelled')
            ->where('order_items.status', '!=', 'cancelled')
            ->whereBetween('orders.created_at', [Carbon::parse($from)->startOfDay(), Carbon::parse($to)->endOfDay()])
            ->select(
                'order_items.menu_item_id',
                'order_items.item_name',
                DB::raw('SUM(order_items.quantity) as total_quantity'),
                DB::raw('SUM(order_items.total) as total_revenue'),
                DB::raw('COUNT(DISTINCT orders.id) as order_count')
            )
            ->groupBy('order_items.menu_item_id', 'order_items.item_name')
            ->orderByDesc('total_quantity')
            ->limit($limit)
            ->get()
            ->toArray();
    }

    /**
     * Payment breakdown
     */
    public function paymentBreakdown(string $branchId, string $from, string $to): array
    {
        return Payment::where('payments.tenant_id', $this->tenantId)
            ->join('orders', 'orders.id', '=', 'payments.order_id')
            ->where('orders.branch_id', $branchId)
            ->where('payments.status', 'completed')
            ->whereBetween('payments.created_at', [Carbon::parse($from)->startOfDay(), Carbon::parse($to)->endOfDay()])
            ->select(
                'payments.method',
                DB::raw('COUNT(*) as count'),
                DB::raw('SUM(payments.amount) as total')
            )
            ->groupBy('payments.method')
            ->get()
            ->toArray();
    }

    /**
     * Tax summary report (GST)
     */
    public function taxSummary(string $branchId, string $from, string $to): array
    {
        $items = OrderItem::where('order_items.tenant_id', $this->tenantId)
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.branch_id', $branchId)
            ->where('orders.status', '!=', 'cancelled')
            ->whereBetween('orders.created_at', [Carbon::parse($from)->startOfDay(), Carbon::parse($to)->endOfDay()])
            ->select(
                'order_items.tax_rate',
                DB::raw('SUM(order_items.total - order_items.tax_amount) as taxable_amount'),
                DB::raw('SUM(order_items.tax_amount) as tax_amount'),
                DB::raw('SUM(order_items.total) as total_with_tax')
            )
            ->groupBy('order_items.tax_rate')
            ->get();

        return $items->map(fn ($row) => [
            'tax_rate' => $row->tax_rate . '%',
            'cgst_rate' => ($row->tax_rate / 2) . '%',
            'sgst_rate' => ($row->tax_rate / 2) . '%',
            'taxable_amount' => round($row->taxable_amount, 2),
            'cgst_amount' => round($row->tax_amount / 2, 2),
            'sgst_amount' => round($row->tax_amount / 2, 2),
            'total_tax' => round($row->tax_amount, 2),
            'total_with_tax' => round($row->total_with_tax, 2),
        ])->toArray();
    }

    /**
     * Hourly sales heatmap
     */
    public function hourlyHeatmap(string $branchId, string $from, string $to): array
    {
        return Order::where('tenant_id', $this->tenantId)
            ->where('branch_id', $branchId)
            ->where('status', '!=', 'cancelled')
            ->whereBetween('created_at', [Carbon::parse($from)->startOfDay(), Carbon::parse($to)->endOfDay()])
            ->select(
                DB::raw('HOUR(created_at) as hour'),
                DB::raw('DAYOFWEEK(created_at) as day_of_week'),
                DB::raw('COUNT(*) as order_count'),
                DB::raw('SUM(grand_total) as revenue')
            )
            ->groupBy('hour', 'day_of_week')
            ->orderBy('day_of_week')
            ->orderBy('hour')
            ->get()
            ->toArray();
    }

    /**
     * Cashier performance
     */
    public function cashierPerformance(string $branchId, string $from, string $to): array
    {
        return Order::where('tenant_id', $this->tenantId)
            ->where('branch_id', $branchId)
            ->where('status', 'completed')
            ->whereBetween('created_at', [Carbon::parse($from)->startOfDay(), Carbon::parse($to)->endOfDay()])
            ->whereNotNull('cashier_id')
            ->join('users', 'users.id', '=', 'orders.cashier_id')
            ->select(
                'orders.cashier_id',
                'users.name as cashier_name',
                DB::raw('COUNT(*) as orders_processed'),
                DB::raw('SUM(orders.grand_total) as total_collected'),
                DB::raw('AVG(orders.grand_total) as avg_order_value')
            )
            ->groupBy('orders.cashier_id', 'users.name')
            ->get()
            ->toArray();
    }
}
