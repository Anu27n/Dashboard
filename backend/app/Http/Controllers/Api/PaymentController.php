<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PaymentService;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private PaymentService $paymentService) {}

    /**
     * Record payment for an order
     */
    public function store(Request $request, string $orderId): JsonResponse
    {
        $request->validate([
            'method' => 'required|in:cash,upi,card,online,wallet,other',
            'amount' => 'required|numeric|min:0.01',
            'tip_amount' => 'nullable|numeric|min:0',
            'reference_number' => 'nullable|string',
        ]);

        $order = Order::findOrFail($orderId);
        $payment = $this->paymentService->recordPayment($order, $request->all());

        return response()->json($payment, 201);
    }

    /**
     * Split payment
     */
    public function splitPayment(Request $request, string $orderId): JsonResponse
    {
        $request->validate([
            'payments' => 'required|array|min:2',
            'payments.*.method' => 'required|in:cash,upi,card,online,wallet,other',
            'payments.*.amount' => 'required|numeric|min:0.01',
        ]);

        $order = Order::findOrFail($orderId);
        $payments = $this->paymentService->processSplitPayment($order, $request->payments);

        return response()->json($payments);
    }

    /**
     * Create Razorpay order
     */
    public function createRazorpayOrder(string $orderId): JsonResponse
    {
        $order = Order::findOrFail($orderId);
        $rpOrder = $this->paymentService->createRazorpayOrder($order);

        return response()->json($rpOrder);
    }

    /**
     * Verify Razorpay payment
     */
    public function verifyRazorpay(Request $request, string $orderId): JsonResponse
    {
        $request->validate([
            'razorpay_order_id' => 'required|string',
            'razorpay_payment_id' => 'required|string',
            'razorpay_signature' => 'required|string',
        ]);

        $verified = $this->paymentService->verifyRazorpayPayment($request->all());

        if (!$verified) {
            return response()->json(['message' => 'Payment verification failed'], 400);
        }

        $order = Order::findOrFail($orderId);
        $payment = $this->paymentService->recordPayment($order, [
            'method' => 'online',
            'amount' => $order->grand_total,
            'razorpay_payment_id' => $request->razorpay_payment_id,
        ]);

        return response()->json($payment);
    }

    /**
     * Process refund
     */
    public function refund(Request $request, string $paymentId): JsonResponse
    {
        $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'reason' => 'required|string',
        ]);

        $payment = Payment::findOrFail($paymentId);
        $refund = $this->paymentService->processRefund($payment, $request->amount, $request->reason);

        return response()->json($refund);
    }

    /**
     * Z Report (End of Day)
     */
    public function zReport(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'date' => 'nullable|date',
        ]);

        $report = $this->paymentService->generateZReport($request->branch_id, $request->date);

        return response()->json($report);
    }
}
