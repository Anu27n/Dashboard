<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user || !$user->tenant) {
            return response()->json(['message' => 'Tenant not found'], 403);
        }

        if (!$user->tenant->isActive()) {
            return response()->json([
                'message' => 'Your subscription is inactive. Please renew to continue.',
                'status' => $user->tenant->status,
            ], 403);
        }

        return $next($request);
    }
}
