import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// ═══════════════════════════════════════════════════
// API Endpoint Functions
// ═══════════════════════════════════════════════════

// ── Auth ─────────────────────────────────────────
export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  pinLogin: (data: { pin: string; tenant_id: string }) => api.post('/auth/pin-login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

// ── Menu ─────────────────────────────────────────
export const menuApi = {
  getPosMenu: (branchId?: string) => api.get('/menu/pos', { params: { branch_id: branchId } }),
  search: (q: string) => api.get('/menu/search', { params: { q } }),
  getCategories: () => api.get('/menu/categories'),
  createCategory: (data: any) => api.post('/menu/categories', data),
  updateCategory: (id: string, data: any) => api.put(`/menu/categories/${id}`, data),
  deleteCategory: (id: string) => api.delete(`/menu/categories/${id}`),
  getItems: (params?: any) => api.get('/menu/items', { params }),
  createItem: (data: any) => api.post('/menu/items', data),
  updateItem: (id: string, data: any) => api.put(`/menu/items/${id}`, data),
  deleteItem: (id: string) => api.delete(`/menu/items/${id}`),
  toggleAvailability: (id: string) => api.patch(`/menu/items/${id}/toggle-availability`),
};

// ── Orders ───────────────────────────────────────
export const orderApi = {
  list: (params?: any) => api.get('/orders', { params }),
  get: (id: string) => api.get(`/orders/${id}`),
  create: (data: any) => api.post('/orders', data),
  addItems: (id: string, items: any[]) => api.post(`/orders/${id}/items`, { items }),
  updateItem: (orderId: string, itemId: string, data: any) => api.put(`/orders/${orderId}/items/${itemId}`, data),
  removeItem: (orderId: string, itemId: string) => api.delete(`/orders/${orderId}/items/${itemId}`),
  applyDiscount: (id: string, data: any) => api.post(`/orders/${id}/discount`, data),
  place: (id: string) => api.post(`/orders/${id}/place`),
  hold: (id: string) => api.post(`/orders/${id}/hold`),
  resume: (id: string, tableId?: string) => api.post(`/orders/${id}/resume`, { table_id: tableId }),
  transferTable: (id: string, tableId: string) => api.post(`/orders/${id}/transfer-table`, { table_id: tableId }),
  merge: (targetId: string, sourceId: string) => api.post(`/orders/${targetId}/merge`, { source_order_id: sourceId }),
  splitBill: (id: string, itemIds: string[]) => api.post(`/orders/${id}/split-bill`, { item_ids: itemIds }),
  complete: (id: string) => api.post(`/orders/${id}/complete`),
  cancel: (id: string, reason: string) => api.post(`/orders/${id}/cancel`, { reason }),
  held: (branchId?: string) => api.get('/orders/held', { params: { branch_id: branchId } }),
};

// ── Payments ─────────────────────────────────────
export const paymentApi = {
  record: (orderId: string, data: any) => api.post(`/payments/orders/${orderId}`, data),
  splitPayment: (orderId: string, payments: any[]) => api.post(`/payments/orders/${orderId}/split`, { payments }),
  createRazorpay: (orderId: string) => api.post(`/payments/orders/${orderId}/razorpay`),
  verifyRazorpay: (orderId: string, data: any) => api.post(`/payments/orders/${orderId}/razorpay/verify`, data),
  refund: (paymentId: string, data: any) => api.post(`/payments/${paymentId}/refund`, data),
  zReport: (branchId: string, date?: string) => api.get('/payments/z-report', { params: { branch_id: branchId, date } }),
};

// ── Tables ───────────────────────────────────────
export const tableApi = {
  getLayout: (branchId: string) => api.get('/tables/layout', { params: { branch_id: branchId } }),
  statusSummary: (branchId: string) => api.get('/tables/status-summary', { params: { branch_id: branchId } }),
  createFloor: (data: any) => api.post('/tables/floors', data),
  createTable: (data: any) => api.post('/tables', data),
  updateTable: (id: string, data: any) => api.put(`/tables/${id}`, data),
  updateStatus: (id: string, status: string) => api.patch(`/tables/${id}/status`, { status }),
  merge: (tableIds: string[]) => api.post('/tables/merge', { table_ids: tableIds }),
};

// ── KDS ──────────────────────────────────────────
export const kdsApi = {
  getTokens: (branchId: string, section?: string) => api.get('/kds', { params: { branch_id: branchId, section } }),
  getSections: (branchId: string) => api.get('/kds/sections', { params: { branch_id: branchId } }),
  updateStatus: (id: string, status: string) => api.patch(`/kds/${id}/status`, { status }),
  markItemReady: (kotId: string, itemId: string) => api.patch(`/kds/${kotId}/items/${itemId}/ready`),
};

// ── Customers ────────────────────────────────────
export const customerApi = {
  list: (params?: any) => api.get('/customers', { params }),
  lookup: (phone: string) => api.get('/customers/lookup', { params: { phone } }),
  get: (id: string) => api.get(`/customers/${id}`),
  create: (data: any) => api.post('/customers', data),
  update: (id: string, data: any) => api.put(`/customers/${id}`, data),
  orderHistory: (id: string) => api.get(`/customers/${id}/orders`),
};

// ── Inventory ────────────────────────────────────
export const inventoryApi = {
  list: (params?: any) => api.get('/inventory', { params }),
  create: (data: any) => api.post('/inventory', data),
  update: (id: string, data: any) => api.put(`/inventory/${id}`, data),
  adjustStock: (id: string, data: any) => api.post(`/inventory/${id}/adjust`, data),
  recordWastage: (id: string, data: any) => api.post(`/inventory/${id}/wastage`, data),
  lowStock: (branchId?: string) => api.get('/inventory/low-stock', { params: { branch_id: branchId } }),
  valuation: () => api.get('/inventory/valuation'),
  logs: (id: string, params?: any) => api.get(`/inventory/${id}/logs`, { params }),
  categories: () => api.get('/inventory/categories'),
  createCategory: (name: string) => api.post('/inventory/categories', { name }),
};

// ── Reports ──────────────────────────────────────
export const reportApi = {
  dailySummary: (branchId: string, date?: string) => api.get('/reports/daily-summary', { params: { branch_id: branchId, date } }),
  sales: (branchId: string, from: string, to: string) => api.get('/reports/sales', { params: { branch_id: branchId, from, to } }),
  topSelling: (branchId: string, from: string, to: string) => api.get('/reports/top-selling', { params: { branch_id: branchId, from, to } }),
  payments: (branchId: string, from: string, to: string) => api.get('/reports/payments', { params: { branch_id: branchId, from, to } }),
  taxSummary: (branchId: string, from: string, to: string) => api.get('/reports/tax-summary', { params: { branch_id: branchId, from, to } }),
  hourlyHeatmap: (branchId: string, from: string, to: string) => api.get('/reports/hourly-heatmap', { params: { branch_id: branchId, from, to } }),
  cashierPerformance: (branchId: string, from: string, to: string) => api.get('/reports/cashier-performance', { params: { branch_id: branchId, from, to } }),
};

// ── Staff ────────────────────────────────────────
export const staffApi = {
  list: (params?: any) => api.get('/staff', { params }),
  get: (id: string) => api.get(`/staff/${id}`),
  create: (data: any) => api.post('/staff', data),
  update: (id: string, data: any) => api.put(`/staff/${id}`, data),
  delete: (id: string) => api.delete(`/staff/${id}`),
  toggleActive: (id: string) => api.patch(`/staff/${id}/toggle-active`),
  resetPin: (id: string, pin: string) => api.patch(`/staff/${id}/reset-pin`, { pin }),
  roles: () => api.get('/staff/roles'),
  updateRole: (id: string, data: any) => api.put(`/staff/roles/${id}`, data),
  activityLog: (params?: any) => api.get('/staff/activity-log', { params }),
};

// ── Promotions ───────────────────────────────────
export const promotionApi = {
  list: (params?: any) => api.get('/promotions', { params }),
  create: (data: any) => api.post('/promotions', data),
  update: (id: string, data: any) => api.put(`/promotions/${id}`, data),
  delete: (id: string) => api.delete(`/promotions/${id}`),
  toggleActive: (id: string) => api.patch(`/promotions/${id}/toggle-active`),
  happyHours: () => api.get('/promotions/happy-hours'),
  createHappyHour: (data: any) => api.post('/promotions/happy-hours', data),
  combos: () => api.get('/promotions/combos'),
  createCombo: (data: any) => api.post('/promotions/combos', data),
  updateCombo: (id: string, data: any) => api.put(`/promotions/combos/${id}`, data),
  deleteCombo: (id: string) => api.delete(`/promotions/combos/${id}`),
};

// ── Online Ordering ──────────────────────────────
export const onlineOrderApi = {
  getMenu: (tenantSlug: string) => api.get(`/online/${tenantSlug}/menu`),
  createOrder: (tenantSlug: string, data: any) => api.post(`/online/${tenantSlug}/orders`, data),
  trackOrder: (tenantSlug: string, orderId: string) => api.get(`/online/${tenantSlug}/orders/${orderId}`),
  sendOtp: (phone: string) => api.post('/online/otp/send', { phone }),
  verifyOtp: (phone: string, otp: string) => api.post('/online/otp/verify', { phone, otp }),
  getStoreSettings: (tenantSlug: string) => api.get(`/online/${tenantSlug}/settings`),
};

// ── SaaS Admin (Super Admin) ─────────────────────
export const adminApi = {
  tenants: (params?: any) => api.get('/admin/tenants', { params }),
  getTenant: (id: string) => api.get(`/admin/tenants/${id}`),
  createTenant: (data: any) => api.post('/admin/tenants', data),
  updateTenant: (id: string, data: any) => api.put(`/admin/tenants/${id}`, data),
  suspendTenant: (id: string) => api.post(`/admin/tenants/${id}/suspend`),
  activateTenant: (id: string) => api.post(`/admin/tenants/${id}/activate`),
  plans: () => api.get('/admin/plans'),
  updatePlan: (id: string, data: any) => api.put(`/admin/plans/${id}`, data),
  billing: (params?: any) => api.get('/admin/billing', { params }),
  platformStats: () => api.get('/admin/stats'),
  featureFlags: () => api.get('/admin/feature-flags'),
  updateFeatureFlag: (key: string, enabled: boolean) => api.patch(`/admin/feature-flags/${key}`, { enabled }),
};

// ── Settings ─────────────────────────────────────
export const settingsApi = {
  get: () => api.get('/settings'),
  update: (data: any) => api.put('/settings', data),
  paymentConfig: () => api.get('/settings/payment'),
  updatePaymentConfig: (data: any) => api.put('/settings/payment', data),
  taxConfig: () => api.get('/settings/tax'),
  updateTaxConfig: (data: any) => api.put('/settings/tax', data),
  printerConfig: () => api.get('/settings/printer'),
  updatePrinterConfig: (data: any) => api.put('/settings/printer', data),
};
