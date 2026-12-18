import api from './axios';

// ─── Auth ─────────────────────────────────────────
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.post('/auth/change-password', data),
};

// ─── Products ─────────────────────────────────────
export const productsAPI = {
  getById: (id, params) => api.get(`/products/${id}`, { params }),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  bulkDelete: (ids) => api.post('/products/bulk-delete', { ids }),
  calculatePrice: (data) => api.post('/products/calculate', data),
  getPricingPreview: (data) => api.post('/products/pricing-preview', data),
  updateStatus: (id, status) => api.patch(`/products/${id}/status`, { status }),
  getRecomputeStatus: () => api.get('/products/secret-recompute-publish-status'),
  startRecomputeAll: (passkey) => api.post('/products/secret-recompute-publish-all', { passkey }),
  resetRecomputeStatus: () => api.post('/products/secret-recompute-publish-reset'),
  restoreRecomputeBackup: (passkey) => api.post('/products/secret-recompute-restore-backup', { passkey }),
};

// ─── Users ────────────────────────────────────────
export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  updateMe: (data) => api.put('/users/me', data),
};

// ─── Notifications ────────────────────────────────
export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
  bulkDelete: (ids) => api.post('/notifications/bulk-delete', { ids }),
};

// ─── Upload ───────────────────────────────────────
export const uploadAPI = {
  getPresignedUrl: (data) => api.post('/upload/presigned-url', data),
  getFileBlob: (key) => api.get('/upload/file', { params: { key }, responseType: 'blob' }),
  getFileInfo: (data) => api.post('/upload/file-info', data),
};

// ─── Home Sections ────────────────────────────────
export const homeSectionsAPI = {
  delete: (id) => api.delete(`/home-sections/${id}`),
};

// ─── Storefront Frontend Designs ──────────────────
export const frontendsAPI = {
  getAll: (params) => api.get('/frontends', { params }),
  getById: (id) => api.get(`/frontends/${id}`),
  create: (data) => api.post('/frontends', data),
  update: (id, data) => api.put(`/frontends/${id}`, data),
  delete: (id) => api.delete(`/frontends/${id}`),
};

// ─── Theme management ─────────────────────────
export const themesAPI = {
  getAll: (params) => api.get('/themes', { params }),
  getById: (id) => api.get(`/themes/${id}`),
  create: (data) => api.post('/themes', data),
  update: (id, data) => api.put(`/themes/${id}`, data),
  publish: (id, data = {}) => api.post(`/themes/${id}/publish`, data),
  remove: (id) => api.delete(`/themes/${id}`),
  // Theme Media Mapping & Activation
  getMappingRecords: (themeId, params) => api.get(`/themes/${themeId}/media-mapping/records`, { params }),
  getMappingSummary: (themeId) => api.get(`/themes/${themeId}/media-mapping/summary`),
  saveMapping: (themeId, data) => api.put(`/themes/${themeId}/media-mappings`, data),
  activateTheme: (themeId) => api.post(`/themes/${themeId}/activate`),
  getLookup: () => api.get('/themes/lookup'),
};

// ─── Top Announcements ────────────────────────────
export const topAnnouncementsAPI = {
  getAll: (params) => api.get('/top-announcements', { params }),
  getSettings: () => api.get('/settings'),
  updateSettings: (data) => api.put('/settings', { topAnnouncement: data }),
  create: (data) => api.post('/top-announcements', data),
  update: (id, data) => api.put(`/top-announcements/${id}`, data),
  delete: (id) => api.delete(`/top-announcements/${id}`),
  toggleStatus: (id) => api.patch(`/top-announcements/${id}/toggle-status`),
  reorder: (items) => api.put('/top-announcements/reorder', { items }),
};

// ─── Diamonds ─────────────────────────────────────
export const diamondsAPI = {
  getAttributes: () => api.get('/diamonds/attributes'),
};

// ─── Blog Categories ──────────────────────────────
export const blogCategoriesAPI = {
  getAll: (params) => api.get('/blog-categories', { params }),
  getLookup: () => api.get('/blog-categories/lookup'),
  create: (data) => api.post('/blog-categories', data),
  bulkDelete: (ids) => api.post('/blog-categories/bulk-delete', { ids }),
  update: (id, data) => api.put(`/blog-categories/${id}`, data),
  delete: (id) => api.delete(`/blog-categories/${id}`),
};

// ─── Blogs ────────────────────────────────────────
export const blogsAPI = {
  getAll: (params) => api.get('/blogs', { params }),
  getById: (id) => api.get(`/blogs/${id}`),
  create: (data) => api.post('/blogs', data),
  bulkDelete: (ids) => api.post('/blogs/bulk-delete', { ids }),
  update: (id, data) => api.put(`/blogs/${id}`, data),
  delete: (id) => api.delete(`/blogs/${id}`),
};

// ─── Banners & Sections ───────────────────────────
export const bannersAPI = {
  getCounts: () => api.get('/banners/counts'),
};

// ─── Featured (Celebrate & Gifts) ─────────────────
export const featuredAPI = {
  delete: (id) => api.delete(`/featured/${id}`),
  bulkDelete: (ids) => api.post('/featured/bulk-delete', { ids }),
};

// ─── Categories ───────────────────────────────────
export const categoriesAPI = {
  getById: (id) => api.get(`/categories/${id}`),
  update: (id, data) => api.put(`/categories/${id}`, data),
};

// ─── Settings ─────────────────────────────────────
export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
  unlockCredentials: (data) => api.post('/settings/credentials/unlock', data),
  updateCredentials: (data) => api.put('/settings/credentials', data),
};

// ─── Product Groups (Ornate ERP) ──────────────────
export const productGroupsAPI = {
  getSummary: (params) => api.get('/product-groups/summary', { params }),
  delete: (id) => api.delete(`/product-groups/${id}`),
  removeProduct: (groupId, productId) => api.delete(`/product-groups/${groupId}/products/${productId}`),
};

// ─── Static Pages ─────────────────────────────────
export const staticPagesAPI = {
  getAll: (params) => api.get('/content-pages', { params }),
  create: (data) => api.post('/content-pages', data),
  bulkDelete: (ids) => api.post('/content-pages/bulk-delete', { ids }),
  update: (id, data) => api.put(`/content-pages/${id}`, data),
  delete: (id) => api.delete(`/content-pages/${id}`),
};

// ─── Stores ───────────────────────────────────────
export const storesAPI = {
  getAll: (params) => api.get('/stores', { params }),
  create: (data) => api.post('/stores', data),
  bulkDelete: (ids) => api.post('/stores/bulk-delete', { ids }),
  update: (id, data) => api.put(`/stores/${id}`, data),
  toggleStatus: (id) => api.patch(`/stores/${id}/status`),
  delete: (id) => api.delete(`/stores/${id}`),
};


// ─── VTO Masters ──────────────────────────────────
export const vtoMastersAPI = {
  getLookup: (params) => api.get('/vto-masters/lookup', { params }),
};

// --- Media & Theme Gallery -------------------------
export const galleryAPI = {
  getLookup: (params, config = {}) => api.get('/gallery/lookup', { params, ...config }),
  getAll: (params, config = {}) => api.get('/gallery', { params, ...config }),
  create: (data) => api.post('/gallery', data),
  uploadAssign: (data) => api.post('/gallery/upload-assign', data),
  update: (id, data) => api.put('/gallery/' + id, data),
  toggleStatus: (id) => api.patch('/gallery/' + id + '/status'),
  getBanners: (params) => api.get('/gallery/banners', { params }),
  getFeatureds: (params) => api.get('/gallery/featured', { params }),
  deleteItem: (id, params) => api.delete('/gallery/' + id, { params }),
};

// ─── Currencies ───────────────────────────────────
export const currenciesAPI = {
  bulkDelete: (ids) => api.post('/currencies/bulk-delete', { ids }),
  delete: (id) => api.delete(`/currencies/${id}`),
};

// ─── Logistics (Shiprocket) ───────────────────────
export const logisticsAPI = {
  getCourierRates: (orderId) => api.get(`/logistics/rates/${orderId}`, { params: { _t: Date.now() } }),
  createShipment: (orderId, data) => api.post(`/logistics/create-shipment/${orderId}`, data),
  trackOrder: (orderId) => api.get(`/logistics/track/${orderId}`),
};

// ─── Analytics ────────────────────────────────────
export const analyticsAPI = {
  getOverview: (params) => api.get('/analytics/overview', { params }),
  getDashboardSales: (params) => api.get('/analytics/dashboard-sales', { params }),
  getAddToCartReport: (params) => api.get('/analytics/products/add-to-cart', { params }),
  getWishlistReport: (params) => api.get('/analytics/products/wishlist', { params }),
  getViewsReport: (params) => api.get('/analytics/products/views', { params }),
};

// ─── Dashboard ────────────────────────────────────
export const dashboardAPI = {
  getCounts: () => api.get('/dashboard/stats'),
  getTopSellingProducts: (params) => api.get('/dashboard/top-selling-products', { params }),
  getRecentOrders: (params) => api.get('/dashboard/recent-orders', { params }),
};

// ─── Tenants & Module Permissions ──────────────────
export const tenantsAPI = {
  getAll: (params) => api.get('/tenants', { params }),
  getModules: () => api.get('/tenants/modules'),
  getAccess: (params) => api.get('/tenants/access', { params }),
  create: (data) => api.post('/tenants', data),
  update: (id, data) => api.put(`/tenants/${id}`, data),
  getSeedPreview: (id) => api.get(`/tenants/${id}/seed-preview`),
  seedData: (id, collections) => api.post(`/tenants/${id}/seed-data`, { collections }),
  delete: (id) => api.delete(`/tenants/${id}`),
  bulkDelete: (ids) => api.post('/tenants/bulk-delete', { ids }),
};

// ─── Database Modules ─────────────────────────────
export const modulesAPI = {
  getLookup: (params) => api.get('/modules/lookup', { params }),
};

// ─── Newsletter Subscribers ───────────────────────
export const newsletterAPI = {
  getAll: (params) => api.get('/newsletter', { params }),
  getStats: () => api.get('/newsletter/stats'),
  exportCsv: (params) => api.get('/newsletter/export', { params, responseType: 'blob' }),
  subscribe: (data) => api.post('/newsletter/subscribe', data),
  update: (id, data) => api.put(`/newsletter/${id}`, data),
  delete: (id) => api.delete(`/newsletter/${id}`),
  bulkDelete: (ids) => api.post('/newsletter/bulk-delete', { ids }),
};

// ─── Seasonal Effects Presets ──────────────────────
export const seasonalEffectsAPI = {
  getAll: (params) => api.get('/seasonal-effects', { params }),
  getLookup: (params) => api.get('/seasonal-effects/lookup', { params }),
  create: (data) => api.post('/seasonal-effects', data),
  update: (id, data) => api.put(`/seasonal-effects/${id}`, data),
  toggleStatus: (id) => api.patch(`/seasonal-effects/${id}/toggle-status`),
  delete: (id) => api.delete(`/seasonal-effects/${id}`),
  bulkDelete: (ids) => api.post('/seasonal-effects/bulk-delete', { ids }),
};

// ─── Featured In (Press / Publication Logos) ──────
export const featuredInAPI = {
  getAll: (params) => api.get('/featured-in', { params }),
  create: (data) => api.post('/featured-in', data),
  update: (id, data) => api.put(`/featured-in/${id}`, data),
  toggleStatus: (id) => api.patch(`/featured-in/${id}/toggle-status`),
  delete: (id) => api.delete(`/featured-in/${id}`),
  bulkDelete: (ids) => api.post('/featured-in/bulk-delete', { ids }),
};

// ─── Happy Clients (Client Gallery Photos) ────────
export const happyClientsAPI = {
  getAll: (params) => api.get('/happy-clients', { params }),
  bulkCreate: (items) => api.post('/happy-clients/bulk', { items }),
  update: (id, data) => api.put(`/happy-clients/${id}`, data),
  toggleStatus: (id) => api.patch(`/happy-clients/${id}/toggle-status`),
  reorder: (items) => api.put('/happy-clients/reorder', { items }),
  delete: (id) => api.delete(`/happy-clients/${id}`),
  bulkDelete: (ids) => api.post('/happy-clients/bulk-delete', { ids }),
};

// ─── Ornate ERP ─────────────────────────────────────────
export const ornateAPI = {
  applyMarkupPrices: (data) => api.post('/ornate/apply-markup', data, { timeout: 120000 }),
};

// ─── Orders ───────────────────────────────────────
export const ordersAPI = {
  getLookup: (params) => api.get('/orders/lookup', { params }),
  getById: (id) => api.get(`/orders/${id}`),
};

// ─── Invoices ───────────────────────────────────────────
export const invoicesAPI = {
  getDefaults: () => api.get('/invoices/defaults'),
  getAll: (params) => api.get('/invoices', { params }),
  getById: (id) => api.get(`/invoices/${id}`),
  create: (data) => api.post('/invoices', data),
  update: (id, data) => api.put(`/invoices/${id}`, data),
  updateStatus: (id, status) => api.patch(`/invoices/${id}/status`, { status }),
  delete: (id) => api.delete(`/invoices/${id}`),
  bulkDelete: (ids) => api.post('/invoices/bulk-delete', { ids }),
  downloadPdf: (id) => api.get(`/invoices/${id}/pdf`, { responseType: 'blob' }),
};


