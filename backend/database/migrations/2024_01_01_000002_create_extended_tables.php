<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // =========================================================
        // CUSTOMER & LOYALTY
        // =========================================================

        Schema::create('customers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('phone', 20);
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->date('birthday')->nullable();
            $table->date('anniversary')->nullable();
            $table->integer('loyalty_points')->default(0);
            $table->decimal('wallet_balance', 12, 2)->default(0);
            $table->integer('total_orders')->default(0);
            $table->decimal('total_spent', 12, 2)->default(0);
            $table->json('tags')->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['tenant_id', 'phone']);
            $table->index(['tenant_id', 'name']);
        });

        Schema::create('customer_wallet_transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('customer_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['credit', 'debit']);
            $table->decimal('amount', 12, 2);
            $table->decimal('balance_after', 12, 2);
            $table->string('description');
            $table->uuid('reference_id')->nullable();
            $table->string('reference_type')->nullable();
            $table->timestamps();
            $table->index(['customer_id', 'created_at']);
        });

        Schema::create('loyalty_rules', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->decimal('spend_amount', 10, 2)->default(100);
            $table->integer('points_earned')->default(1);
            $table->integer('points_per_redeem')->default(100); // 100 points = ₹X
            $table->decimal('redeem_value', 10, 2)->default(10);
            $table->integer('min_points_to_redeem')->default(100);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('customer_feedback', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUuid('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->tinyInteger('rating'); // 1-5
            $table->text('comment')->nullable();
            $table->json('category_ratings')->nullable(); // food, service, ambiance
            $table->timestamps();
            $table->index(['tenant_id', 'branch_id', 'created_at']);
        });

        // =========================================================
        // INVENTORY & RECIPE TABLES
        // =========================================================

        Schema::create('inventory_categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('inventory_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('category_id')->constrained('inventory_categories')->cascadeOnDelete();
            $table->string('name');
            $table->string('sku', 20)->nullable();
            $table->string('unit'); // kg, g, l, ml, pcs, etc.
            $table->decimal('current_stock', 12, 4)->default(0);
            $table->decimal('min_stock_level', 12, 4)->default(0);
            $table->decimal('cost_per_unit', 10, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->index(['tenant_id', 'is_active']);
            $table->unique(['tenant_id', 'sku']);
        });

        Schema::create('branch_inventory', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('inventory_item_id')->constrained()->cascadeOnDelete();
            $table->decimal('current_stock', 12, 4)->default(0);
            $table->decimal('min_stock_level', 12, 4)->default(0);
            $table->timestamps();
            $table->unique(['branch_id', 'inventory_item_id']);
        });

        Schema::create('recipes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('menu_item_id')->constrained()->cascadeOnDelete();
            $table->uuid('variant_id')->nullable();
            $table->string('name');
            $table->decimal('yield_quantity', 10, 4)->default(1);
            $table->string('yield_unit')->default('portion');
            $table->timestamps();
            $table->foreign('variant_id')->references('id')->on('menu_item_variants')->nullOnDelete();
            $table->index(['menu_item_id']);
        });

        Schema::create('recipe_ingredients', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('recipe_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('inventory_item_id')->constrained()->cascadeOnDelete();
            $table->decimal('quantity', 12, 4);
            $table->string('unit');
            $table->decimal('waste_percentage', 5, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('inventory_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('inventory_item_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['purchase', 'consumption', 'adjustment', 'wastage', 'transfer_in', 'transfer_out']);
            $table->decimal('quantity', 12, 4);
            $table->decimal('cost_per_unit', 10, 2)->nullable();
            $table->decimal('stock_before', 12, 4);
            $table->decimal('stock_after', 12, 4);
            $table->uuid('reference_id')->nullable();
            $table->string('reference_type')->nullable();
            $table->text('notes')->nullable();
            $table->foreignUuid('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['tenant_id', 'branch_id', 'created_at']);
            $table->index(['inventory_item_id', 'type']);
        });

        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->string('po_number', 20);
            $table->string('supplier_name');
            $table->string('supplier_contact')->nullable();
            $table->enum('status', ['draft', 'ordered', 'received', 'partial', 'cancelled'])->default('draft');
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamp('expected_date')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->foreignUuid('created_by')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['tenant_id', 'status']);
        });

        Schema::create('purchase_order_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('purchase_order_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('inventory_item_id')->constrained()->cascadeOnDelete();
            $table->decimal('ordered_quantity', 12, 4);
            $table->decimal('received_quantity', 12, 4)->default(0);
            $table->string('unit');
            $table->decimal('unit_price', 10, 2);
            $table->decimal('total', 10, 2);
            $table->timestamps();
        });

        // =========================================================
        // PROMOTIONS & PRICING
        // =========================================================

        Schema::create('promotions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->enum('type', ['percentage', 'flat', 'bogo', 'combo_deal', 'happy_hour']);
            $table->decimal('value', 10, 2)->nullable();
            $table->decimal('min_order_amount', 10, 2)->nullable();
            $table->decimal('max_discount', 10, 2)->nullable();
            $table->string('coupon_code')->nullable();
            $table->json('applicable_items')->nullable(); // Menu item IDs
            $table->json('applicable_categories')->nullable();
            $table->json('applicable_order_types')->nullable();
            $table->json('applicable_branches')->nullable();
            $table->json('time_slots')->nullable(); // For happy hour
            $table->json('day_of_week')->nullable();
            $table->timestamp('starts_at');
            $table->timestamp('ends_at')->nullable();
            $table->integer('usage_limit')->nullable();
            $table->integer('usage_count')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['tenant_id', 'is_active']);
        });

        Schema::create('scheduled_prices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('menu_item_id')->constrained()->cascadeOnDelete();
            $table->uuid('variant_id')->nullable();
            $table->decimal('price', 10, 2);
            $table->timestamp('effective_from');
            $table->timestamp('effective_until')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->foreign('variant_id')->references('id')->on('menu_item_variants')->nullOnDelete();
            $table->index(['menu_item_id', 'effective_from']);
        });

        // =========================================================
        // ONLINE ORDERING
        // =========================================================

        Schema::create('online_store_settings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->string('custom_domain')->nullable();
            $table->string('subdomain')->unique(); // tenant.ourplatform.com
            $table->json('theme_settings')->nullable();
            $table->json('delivery_zones')->nullable();
            $table->decimal('min_order_amount', 10, 2)->default(0);
            $table->decimal('delivery_charge', 10, 2)->default(0);
            $table->decimal('free_delivery_above', 10, 2)->nullable();
            $table->boolean('is_accepting_orders')->default(true);
            $table->json('operating_hours')->nullable();
            $table->timestamps();
            $table->unique(['tenant_id', 'branch_id']);
        });

        Schema::create('qr_codes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('table_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->string('code')->unique();
            $table->enum('type', ['table_order', 'payment', 'menu_view'])->default('table_order');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // =========================================================
        // GST & TAX TABLES
        // =========================================================

        Schema::create('tax_slabs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name'); // GST 5%, GST 12%, GST 18%, GST 28%
            $table->decimal('cgst', 5, 2);
            $table->decimal('sgst', 5, 2);
            $table->decimal('igst', 5, 2)->default(0);
            $table->decimal('cess', 5, 2)->default(0);
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // =========================================================
        // ROLES & PERMISSIONS (Spatie tables customized)
        // =========================================================

        Schema::create('roles', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('guard_name')->default('sanctum');
            $table->timestamps();
            $table->unique(['tenant_id', 'name', 'guard_name']);
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('guard_name')->default('sanctum');
            $table->string('group')->nullable();
            $table->timestamps();
            $table->unique(['name', 'guard_name']);
        });

        Schema::create('role_has_permissions', function (Blueprint $table) {
            $table->foreignUuid('permission_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('role_id')->constrained()->cascadeOnDelete();
            $table->primary(['permission_id', 'role_id']);
        });

        Schema::create('model_has_roles', function (Blueprint $table) {
            $table->foreignUuid('role_id')->constrained()->cascadeOnDelete();
            $table->uuidMorphs('model');
            $table->primary(['role_id', 'model_type', 'model_id']);
        });

        Schema::create('model_has_permissions', function (Blueprint $table) {
            $table->foreignUuid('permission_id')->constrained()->cascadeOnDelete();
            $table->uuidMorphs('model');
            $table->primary(['permission_id', 'model_type', 'model_id']);
        });

        // =========================================================
        // JOBS & QUEUE  
        // =========================================================

        Schema::create('jobs', function (Blueprint $table) {
            $table->id();
            $table->string('queue')->index();
            $table->longText('payload');
            $table->unsignedTinyInteger('attempts');
            $table->unsignedInteger('reserved_at')->nullable();
            $table->unsignedInteger('available_at');
            $table->unsignedInteger('created_at');
        });

        Schema::create('failed_jobs', function (Blueprint $table) {
            $table->id();
            $table->string('uuid')->unique();
            $table->text('connection');
            $table->text('queue');
            $table->longText('payload');
            $table->longText('exception');
            $table->timestamp('failed_at')->useCurrent();
        });

        Schema::create('cache', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->mediumText('value');
            $table->integer('expiration');
        });

        Schema::create('cache_locks', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->string('owner');
            $table->integer('expiration');
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        $tables = [
            'sessions', 'cache_locks', 'cache', 'failed_jobs', 'jobs',
            'model_has_permissions', 'model_has_roles', 'role_has_permissions',
            'permissions', 'roles', 'tax_slabs', 'qr_codes',
            'online_store_settings', 'scheduled_prices', 'promotions',
            'purchase_order_items', 'purchase_orders', 'inventory_logs',
            'recipe_ingredients', 'recipes', 'branch_inventory',
            'inventory_items', 'inventory_categories',
            'customer_feedback', 'loyalty_rules',
            'customer_wallet_transactions', 'customers',
        ];

        foreach ($tables as $t) {
            Schema::dropIfExists($t);
        }
    }
};
