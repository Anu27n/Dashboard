<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // =========================================================
        // TENANT & AUTH TABLES
        // =========================================================

        Schema::create('tenants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('domain')->nullable()->unique();
            $table->string('logo')->nullable();
            $table->string('email');
            $table->string('phone', 20)->nullable();
            $table->text('address')->nullable();
            $table->string('city')->nullable();
            $table->string('state')->nullable();
            $table->string('country')->default('India');
            $table->string('pincode', 10)->nullable();
            $table->string('gstin', 20)->nullable();
            $table->string('fssai_number', 20)->nullable();
            $table->string('currency', 3)->default('INR');
            $table->string('timezone')->default('Asia/Kolkata');
            $table->json('settings')->nullable();
            $table->enum('status', ['active', 'inactive', 'suspended', 'trial'])->default('trial');
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->decimal('price_monthly', 10, 2);
            $table->decimal('price_yearly', 10, 2);
            $table->json('features');
            $table->integer('max_branches')->default(1);
            $table->integer('max_users')->default(5);
            $table->integer('max_menu_items')->default(100);
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('tenant_subscriptions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('plan_id')->constrained('subscription_plans')->cascadeOnDelete();
            $table->enum('status', ['active', 'cancelled', 'expired', 'past_due'])->default('active');
            $table->enum('billing_cycle', ['monthly', 'yearly'])->default('monthly');
            $table->timestamp('starts_at');
            $table->timestamp('ends_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('razorpay_subscription_id')->nullable();
            $table->timestamps();
            $table->index(['tenant_id', 'status']);
        });

        Schema::create('users', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('email');
            $table->string('phone', 20)->nullable();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->string('avatar')->nullable();
            $table->string('pin', 10)->nullable(); // Quick login PIN for POS
            $table->boolean('is_active')->default(true);
            $table->timestamp('last_login_at')->nullable();
            $table->string('last_login_ip')->nullable();
            $table->rememberToken();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['tenant_id', 'email']);
            $table->index(['tenant_id', 'is_active']);
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action');
            $table->string('entity_type')->nullable();
            $table->uuid('entity_id')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->string('ip_address')->nullable();
            $table->string('user_agent')->nullable();
            $table->timestamp('created_at');
            $table->index(['tenant_id', 'created_at']);
            $table->index(['entity_type', 'entity_id']);
        });

        // =========================================================
        // BRANCH & LOCATION TABLES
        // =========================================================

        Schema::create('branches', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('code', 10)->nullable();
            $table->text('address')->nullable();
            $table->string('city')->nullable();
            $table->string('phone', 20)->nullable();
            $table->string('email')->nullable();
            $table->string('gstin', 20)->nullable();
            $table->json('operating_hours')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['tenant_id', 'code']);
            $table->index(['tenant_id', 'is_active']);
        });

        Schema::create('branch_user', function (Blueprint $table) {
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->primary(['branch_id', 'user_id']);
        });

        // =========================================================
        // FLOOR & TABLE MANAGEMENT
        // =========================================================

        Schema::create('floors', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['branch_id', 'is_active']);
        });

        Schema::create('tables', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('floor_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('number', 10);
            $table->integer('capacity')->default(4);
            $table->enum('shape', ['square', 'round', 'rectangle'])->default('square');
            $table->integer('position_x')->default(0);
            $table->integer('position_y')->default(0);
            $table->enum('status', ['free', 'occupied', 'reserved', 'blocked'])->default('free');
            $table->uuid('current_order_id')->nullable();
            $table->timestamp('occupied_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['floor_id', 'status']);
            $table->index(['tenant_id', 'status']);
        });

        // =========================================================
        // MENU & CATEGORY TABLES
        // =========================================================

        Schema::create('menu_categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('parent_id')->nullable();
            $table->string('name');
            $table->string('slug');
            $table->string('image')->nullable();
            $table->text('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->foreign('parent_id')->references('id')->on('menu_categories')->nullOnDelete();
            $table->index(['tenant_id', 'is_active']);
        });

        Schema::create('menu_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('category_id')->constrained('menu_categories')->cascadeOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->string('sku', 20)->nullable();
            $table->text('description')->nullable();
            $table->string('image')->nullable();
            $table->decimal('price', 10, 2);
            $table->decimal('cost_price', 10, 2)->nullable();
            $table->enum('food_type', ['veg', 'non_veg', 'egg', 'vegan'])->default('veg');
            $table->decimal('tax_rate', 5, 2)->default(5.00); // GST %
            $table->boolean('tax_inclusive')->default(true);
            $table->string('tax_category')->nullable(); // For different GST slabs
            $table->boolean('is_available')->default(true);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_combo')->default(false);
            $table->integer('preparation_time')->nullable(); // minutes
            $table->string('kitchen_section')->nullable(); // Main/Bar/Dessert
            $table->integer('sort_order')->default(0);
            $table->json('tags')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['tenant_id', 'category_id', 'is_active']);
            $table->index(['tenant_id', 'is_available']);
            $table->index(['tenant_id', 'kitchen_section']);
        });

        Schema::create('menu_item_variants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('menu_item_id')->constrained()->cascadeOnDelete();
            $table->string('name'); // Half, Full, Small, Medium, Large
            $table->string('sku', 20)->nullable();
            $table->decimal('price', 10, 2);
            $table->decimal('cost_price', 10, 2)->nullable();
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
            $table->index(['menu_item_id', 'is_active']);
        });

        Schema::create('modifier_groups', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name'); // e.g., Toppings, Spice Level, Add-ons
            $table->integer('min_selections')->default(0);
            $table->integer('max_selections')->default(0); // 0 = unlimited
            $table->boolean('is_required')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('modifiers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('group_id')->constrained('modifier_groups')->cascadeOnDelete();
            $table->string('name');
            $table->decimal('price', 10, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('menu_item_modifier_group', function (Blueprint $table) {
            $table->foreignUuid('menu_item_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('modifier_group_id')->constrained()->cascadeOnDelete();
            $table->primary(['menu_item_id', 'modifier_group_id']);
        });

        // Combo items
        Schema::create('combo_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('combo_id')->constrained('menu_items')->cascadeOnDelete();
            $table->foreignUuid('menu_item_id')->constrained()->cascadeOnDelete();
            $table->integer('quantity')->default(1);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        // Branch-level pricing overrides
        Schema::create('branch_menu_prices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('menu_item_id')->constrained()->cascadeOnDelete();
            $table->uuid('variant_id')->nullable();
            $table->decimal('price', 10, 2);
            $table->boolean('is_available')->default(true);
            $table->timestamps();
            $table->unique(['branch_id', 'menu_item_id', 'variant_id']);
            $table->foreign('variant_id')->references('id')->on('menu_item_variants')->nullOnDelete();
        });

        // =========================================================
        // ORDER TABLES
        // =========================================================

        Schema::create('orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->string('order_number', 20);
            $table->enum('type', ['dine_in', 'takeaway', 'delivery', 'self_pickup', 'qr_order', 'online'])->default('dine_in');
            $table->enum('status', ['draft', 'placed', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled'])->default('draft');
            $table->enum('payment_status', ['pending', 'partial', 'paid', 'refunded'])->default('pending');
            $table->foreignUuid('table_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUuid('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignUuid('waiter_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUuid('cashier_id')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('tax_amount', 12, 2)->default(0);
            $table->decimal('discount_amount', 12, 2)->default(0);
            $table->string('discount_type')->nullable(); // percentage, flat
            $table->string('discount_reason')->nullable();
            $table->decimal('delivery_charge', 10, 2)->default(0);
            $table->decimal('packing_charge', 10, 2)->default(0);
            $table->decimal('total', 12, 2)->default(0);
            $table->decimal('round_off', 5, 2)->default(0);
            $table->decimal('grand_total', 12, 2)->default(0);
            $table->text('notes')->nullable();
            $table->string('source')->default('pos'); // pos, online, zomato, swiggy
            $table->string('external_order_id')->nullable();
            $table->json('delivery_address')->nullable();
            $table->integer('guest_count')->nullable();
            $table->boolean('is_held')->default(false);
            $table->timestamp('placed_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancellation_reason')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['tenant_id', 'branch_id', 'status']);
            $table->index(['tenant_id', 'created_at']);
            $table->index(['tenant_id', 'order_number']);
            $table->index(['table_id', 'status']);
            $table->index(['tenant_id', 'payment_status']);
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('order_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('menu_item_id')->constrained()->cascadeOnDelete();
            $table->uuid('variant_id')->nullable();
            $table->string('item_name'); // Snapshot
            $table->string('variant_name')->nullable();
            $table->integer('quantity');
            $table->decimal('unit_price', 10, 2);
            $table->decimal('tax_rate', 5, 2)->default(0);
            $table->decimal('tax_amount', 10, 2)->default(0);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('total', 10, 2);
            $table->json('modifiers')->nullable(); // Snapshot of selected modifiers
            $table->text('notes')->nullable();
            $table->enum('status', ['pending', 'sent_to_kitchen', 'preparing', 'ready', 'served', 'cancelled'])->default('pending');
            $table->enum('kot_status', ['not_sent', 'sent', 'printed'])->default('not_sent');
            $table->string('kitchen_section')->nullable();
            $table->boolean('is_complimentary')->default(false);
            $table->timestamps();
            $table->foreign('variant_id')->references('id')->on('menu_item_variants')->nullOnDelete();
            $table->index(['order_id', 'status']);
            $table->index(['tenant_id', 'kitchen_section', 'status']);
        });

        Schema::create('kot_tokens', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('order_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->string('token_number', 10);
            $table->string('kitchen_section')->nullable();
            $table->enum('status', ['new', 'preparing', 'ready', 'served'])->default('new');
            $table->json('items'); // Snapshot of items in this KOT
            $table->timestamp('printed_at')->nullable();
            $table->timestamps();
            $table->index(['tenant_id', 'branch_id', 'status']);
        });

        // =========================================================
        // PAYMENT TABLES
        // =========================================================

        Schema::create('payments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('order_id')->constrained()->cascadeOnDelete();
            $table->enum('method', ['cash', 'upi', 'card', 'online', 'wallet', 'other'])->default('cash');
            $table->decimal('amount', 12, 2);
            $table->decimal('tip_amount', 10, 2)->default(0);
            $table->string('reference_number')->nullable();
            $table->string('razorpay_payment_id')->nullable();
            $table->enum('status', ['pending', 'completed', 'failed', 'refunded'])->default('completed');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['order_id', 'status']);
            $table->index(['tenant_id', 'created_at']);
            $table->index(['tenant_id', 'method']);
        });

        Schema::create('refunds', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('payment_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('order_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('reason');
            $table->string('razorpay_refund_id')->nullable();
            $table->enum('status', ['pending', 'processed', 'failed'])->default('pending');
            $table->foreignUuid('processed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cash_drawer_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['open', 'close', 'cash_in', 'cash_out', 'sale'])->default('sale');
            $table->decimal('amount', 12, 2);
            $table->decimal('expected_amount', 12, 2)->nullable();
            $table->decimal('actual_amount', 12, 2)->nullable();
            $table->decimal('difference', 12, 2)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['tenant_id', 'branch_id', 'created_at']);
        });
    }

    public function down(): void
    {
        $tables = [
            'cash_drawer_logs', 'refunds', 'payments', 'kot_tokens',
            'order_items', 'orders', 'branch_menu_prices', 'combo_items',
            'menu_item_modifier_group', 'modifiers', 'modifier_groups',
            'menu_item_variants', 'menu_items', 'menu_categories',
            'tables', 'floors', 'branch_user', 'branches',
            'activity_logs', 'personal_access_tokens', 'password_reset_tokens',
            'users', 'tenant_subscriptions', 'subscription_plans', 'tenants',
        ];

        foreach ($tables as $t) {
            Schema::dropIfExists($t);
        }
    }
};
