<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Order;
use App\Models\Refund;
use App\Models\CashDrawerLog;
use App\Events\PaymentReceived;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Razorpay\Api\Api as RazorpayApi;

class PaymentService
{
    private ?RazorpayApi $razorpay = null;

    public function __construct()
    {
        if (config('services.razorpay.key') && config('services.razorpay.secret')) {
            $this->razorpay = new RazorpayApi(
                config('services.razorpay.key'),
                config('services.razorpay.secret')
            );
        }
    }

    /**
     * Record a payment for an order
     */
    public function recordPayment(Order $order, array $data): Payment
    {
        return DB::transaction(function () use ($order, $data) {
            $payment = Payment::create([
                'tenant_id' => $order->tenant_id,
                'order_id' => $order->id,
                'method' => $data['method'],
                'amount' => $data['amount'],
                'tip_amount' => $data['tip_amount'] ?? 0,
                'reference_number' => $data['reference_number'] ?? null,
                'razorpay_payment_id' => $data['razorpay_payment_id'] ?? null,
                'status' => 'completed',
                'notes' => $data['notes'] ?? null,
            ]);

            // Update order payment status
            $totalPaid = $order->payments()->where('status', 'completed')->sum('amount');

            if ($totalPaid >= (float) $order->grand_total) {
                $order->update(['payment_status' => 'paid']);
            } elseif ($totalPaid > 0) {
                $order->update(['payment_status' => 'partial']);
            }

            // Log cash transaction
            if ($data['method'] === 'cash') {
                CashDrawerLog::create([
                    'tenant_id' => $order->tenant_id,
                    'branch_id' => $order->branch_id,
                    'user_id' => Auth::id(),
                    'type' => 'sale',
                    'amount' => $data['amount'],
                ]);
            }

            event(new PaymentReceived($payment));

            return $payment;
        });
    }

    /**
     * Process split payments
     */
    public function processSplitPayment(Order $order, array $payments): array
    {
        $processed = [];

        foreach ($payments as $paymentData) {
            $processed[] = $this->recordPayment($order, $paymentData);
        }

        return $processed;
    }

    /**
     * Create Razorpay order for online payment
     */
    public function createRazorpayOrder(Order $order): array
    {
        if (!$this->razorpay) {
            throw new \RuntimeException('Razorpay not configured');
        }

        $rpOrder = $this->razorpay->order->create([
            'receipt' => $order->order_number,
            'amount' => (int) ($order->grand_total * 100), // In paise
            'currency' => 'INR',
            'notes' => [
                'order_id' => $order->id,
                'tenant_id' => $order->tenant_id,
            ],
        ]);

        return [
            'razorpay_order_id' => $rpOrder->id,
            'amount' => $rpOrder->amount,
            'currency' => $rpOrder->currency,
            'key' => config('services.razorpay.key'),
        ];
    }

    /**
     * Verify Razorpay payment
     */
    public function verifyRazorpayPayment(array $data): bool
    {
        if (!$this->razorpay) {
            throw new \RuntimeException('Razorpay not configured');
        }

        $attributes = [
            'razorpay_order_id' => $data['razorpay_order_id'],
            'razorpay_payment_id' => $data['razorpay_payment_id'],
            'razorpay_signature' => $data['razorpay_signature'],
        ];

        try {
            $this->razorpay->utility->verifyPaymentSignature($attributes);
            return true;
        } catch (\Exception $e) {
            return false;
        }
    }

    /**
     * Process refund
     */
    public function processRefund(Payment $payment, float $amount, string $reason): Refund
    {
        return DB::transaction(function () use ($payment, $amount, $reason) {
            $refund = Refund::create([
                'tenant_id' => $payment->tenant_id,
                'payment_id' => $payment->id,
                'order_id' => $payment->order_id,
                'amount' => $amount,
                'reason' => $reason,
                'processed_by' => Auth::id(),
                'status' => 'processed',
            ]);

            // Razorpay refund if applicable
            if ($payment->razorpay_payment_id && $this->razorpay) {
                try {
                    $rpRefund = $this->razorpay->refund->create([
                        'payment_id' => $payment->razorpay_payment_id,
                        'amount' => (int) ($amount * 100),
                    ]);
                    $refund->update(['razorpay_refund_id' => $rpRefund->id]);
                } catch (\Exception $e) {
                    $refund->update(['status' => 'failed']);
                    throw $e;
                }
            }

            // Update order payment status
            $payment->order->update(['payment_status' => 'refunded']);

            return $refund;
        });
    }

    /**
     * Generate Z Report (End of Day)
     */
    public function generateZReport(string $branchId, ?string $date = null): array
    {
        $date = $date ? \Carbon\Carbon::parse($date) : today();
        $tenantId = Auth::user()->tenant_id;

        $orders = Order::where('tenant_id', $tenantId)
            ->where('branch_id', $branchId)
            ->whereDate('created_at', $date)
            ->where('status', '!=', 'cancelled')
            ->get();

        $payments = Payment::where('tenant_id', $tenantId)
            ->whereHas('order', fn ($q) => $q->where('branch_id', $branchId))
            ->whereDate('created_at', $date)
            ->where('status', 'completed')
            ->get();

        return [
            'date' => $date->toDateString(),
            'branch_id' => $branchId,
            'total_orders' => $orders->count(),
            'total_sales' => $orders->sum('grand_total'),
            'total_tax' => $orders->sum('tax_amount'),
            'total_discounts' => $orders->sum('discount_amount'),
            'payment_breakdown' => [
                'cash' => $payments->where('method', 'cash')->sum('amount'),
                'upi' => $payments->where('method', 'upi')->sum('amount'),
                'card' => $payments->where('method', 'card')->sum('amount'),
                'online' => $payments->where('method', 'online')->sum('amount'),
                'wallet' => $payments->where('method', 'wallet')->sum('amount'),
            ],
            'total_tips' => $payments->sum('tip_amount'),
            'order_type_breakdown' => [
                'dine_in' => $orders->where('type', 'dine_in')->count(),
                'takeaway' => $orders->where('type', 'takeaway')->count(),
                'delivery' => $orders->where('type', 'delivery')->count(),
                'online' => $orders->where('type', 'online')->count(),
            ],
            'cancelled_orders' => Order::where('tenant_id', $tenantId)
                ->where('branch_id', $branchId)
                ->whereDate('created_at', $date)
                ->where('status', 'cancelled')
                ->count(),
        ];
    }
}
