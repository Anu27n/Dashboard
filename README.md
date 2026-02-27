# RestaurantOS — Multi-Tenant Restaurant POS & Management SaaS

A complete, production-grade restaurant management platform built with **Laravel 11** (API) + **Next.js 14** (Frontend).

---

## Tech Stack

| Layer       | Technology                                         |
|-------------|---------------------------------------------------|
| Backend     | Laravel 11, PHP 8.2+, Sanctum Auth                |
| Frontend    | Next.js 14, React 18, TypeScript, Tailwind CSS    |
| Database    | MySQL 8.0                                          |
| Cache/Queue | Redis 7                                            |
| Real-time   | Pusher + Laravel Echo (WebSocket)                  |
| Payments    | Razorpay                                           |
| Deployment  | Docker Compose                                     |

---

## Features

### Core POS
- Mobile-first billing interface (<150ms interactions)
- Dine-in / Takeaway / Delivery / Self-pickup
- Category-wise item grid with search
- Modifier groups, variants, combo meals
- Hold / Resume / Transfer / Merge orders
- Split bill (equal, custom, by-item)
- PIN-based quick login for staff

### Kitchen Display System (KDS)
- Real-time order cards via WebSocket
- Per-item ready marking with bump-bar
- Urgency timers (5 / 10 / 15 min thresholds)
- Sound alerts for new orders
- Filter by order type

### Table Management
- Floor-wise table layout
- Color-coded status (Free / Occupied / Reserved / Dirty)
- Live order info on occupied tables
- Table transfer & merge

### Inventory & Recipes
- Bill of Material (BOM) auto-deduction
- Stock adjustment with audit trail
- Low stock alerts with reorder levels
- Wastage tracking

### Payments & Financial
- Multi-payment method (Cash, Card, UPI, Wallet)
- Razorpay online payment integration
- Cash drawer tracking (open/close)
- Z-Report generation
- Refund management

### Reports & Analytics
- Daily summary with trend arrows
- Sales by order type breakdown
- Top selling items
- Payment method breakdown
- GST tax summary (CGST/SGST)
- Hourly sales heatmap
- Cashier performance

### Multi-Tenant SaaS
- Column-level tenant isolation (automatic scoping)
- Subscription plans with feature gating
- Multi-branch support with branch-specific pricing
- Role-Based Access Control (Owner, Manager, Cashier, Waiter, Chef)

### CRM
- Customer lookup by phone
- Loyalty points system
- Digital wallet
- Order history per customer
- Feedback collection

---

## Project Structure

```
Dashboard/
├── docker-compose.yml          # Full-stack orchestration
├── .env.example                # Environment template
│
├── backend/                    # Laravel 11 API
│   ├── Dockerfile
│   ├── composer.json
│   ├── app/
│   │   ├── Models/             # 25+ Eloquent models
│   │   ├── Services/           # OrderService, PaymentService, InventoryService, ReportService
│   │   ├── Http/Controllers/   # 9 API controllers
│   │   ├── Events/             # OrderCreated, KdsUpdated, etc.
│   │   ├── Traits/             # BelongsToTenant, HasUuid
│   │   └── Http/Middleware/    # EnsureTenantActive, CheckPermission, LogActivity
│   ├── database/migrations/    # 2 migration files (~60 tables)
│   ├── routes/api.php          # Complete REST API routes
│   └── docker/                 # nginx, supervisor, php configs
│
└── frontend/                   # Next.js 14 (App Router)
    ├── Dockerfile
    ├── package.json
    ├── src/
    │   ├── app/
    │   │   ├── pos/            # POS billing interface
    │   │   ├── dashboard/      # Live stats & charts
    │   │   ├── kds/            # Kitchen display system
    │   │   ├── orders/         # Order history & details
    │   │   ├── tables/         # Floor-wise table layout
    │   │   ├── inventory/      # Stock management
    │   │   ├── customers/      # CRM
    │   │   ├── reports/        # Sales & tax reports
    │   │   ├── settings/       # Profile, printer, notifications
    │   │   └── login/          # Email + PIN login
    │   ├── components/         # Navigation, AppShell
    │   └── lib/                # API client, Zustand stores, utils
    └── tailwind.config.js
```

---

## Quick Start (Docker)

```bash
# 1. Clone and configure
cd Dashboard
cp .env.example .env
# Edit .env with your Pusher / Razorpay keys

# 2. Start all services
docker-compose up -d --build

# 3. Run migrations & seed
docker exec restaurantos-backend php artisan migrate --force
docker exec restaurantos-backend php artisan key:generate
docker exec restaurantos-backend php artisan db:seed  # if seeders exist

# 4. Access
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000/api
```

---

## Local Development

### Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve    # http://localhost:8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
```

---

## API Authentication

All API endpoints (except login/register) require a Bearer token via Laravel Sanctum:

```
Authorization: Bearer <token>
```

Two login flows:
- **Email/Password** → `POST /api/auth/login`
- **PIN** → `POST /api/auth/pin-login`

---

## Key Design Decisions

1. **Multi-tenancy**: Column-level (`tenant_id`) with automatic global scopes — simpler than DB-per-tenant, scales horizontally
2. **UUID Primary Keys**: All models use UUIDs — no sequential ID exposure, safe for multi-tenant
3. **Service Pattern**: Business logic in services, controllers stay thin
4. **Mobile-First UI**: All pages designed for touch-first (POS tablets), responsive up to desktop
5. **Real-Time**: Pusher WebSocket events for KDS live updates, new order alerts, dashboard refresh
6. **INR Currency**: Formatted consistently with ₹ symbol, restaurant paise rounding

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `APP_KEY` | Laravel encryption key |
| `DB_*` | MySQL connection details |
| `REDIS_HOST` | Redis host |
| `PUSHER_*` | Pusher WebSocket credentials |
| `RAZORPAY_*` | Razorpay payment gateway keys |
| `NEXT_PUBLIC_API_URL` | Backend API URL for frontend |

---

## License

Proprietary — Built for Anubhav's restaurant management platform.
