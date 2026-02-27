<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __construct(private ReportService $reportService) {}

    public function dailySummary(Request $request): JsonResponse
    {
        $request->validate(['branch_id' => 'required|uuid']);
        return response()->json(
            $this->reportService->dailySummary($request->branch_id, $request->date)
        );
    }

    public function salesReport(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'from' => 'required|date',
            'to' => 'required|date|after_or_equal:from',
        ]);

        return response()->json(
            $this->reportService->salesReport($request->branch_id, $request->from, $request->to)
        );
    }

    public function topSellingItems(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'from' => 'required|date',
            'to' => 'required|date',
        ]);

        return response()->json(
            $this->reportService->topSellingItems($request->branch_id, $request->from, $request->to, $request->limit ?? 20)
        );
    }

    public function paymentBreakdown(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'from' => 'required|date',
            'to' => 'required|date',
        ]);

        return response()->json(
            $this->reportService->paymentBreakdown($request->branch_id, $request->from, $request->to)
        );
    }

    public function taxSummary(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'from' => 'required|date',
            'to' => 'required|date',
        ]);

        return response()->json(
            $this->reportService->taxSummary($request->branch_id, $request->from, $request->to)
        );
    }

    public function hourlyHeatmap(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'from' => 'required|date',
            'to' => 'required|date',
        ]);

        return response()->json(
            $this->reportService->hourlyHeatmap($request->branch_id, $request->from, $request->to)
        );
    }

    public function cashierPerformance(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|uuid',
            'from' => 'required|date',
            'to' => 'required|date',
        ]);

        return response()->json(
            $this->reportService->cashierPerformance($request->branch_id, $request->from, $request->to)
        );
    }
}
