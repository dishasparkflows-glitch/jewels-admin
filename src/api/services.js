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
  getAll: (params) => api.get('/products', { params }),
  getById: (id, params) => api.get(`/products/${id}`, { params }),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  bulkDelete: (ids) => api.post('/products/bulk-delete', { ids }),
  calculatePrice: (data) => api.post('/products/calculate', data),
  getPricingPreview: (data) => api.post('/products/pricing-preview', data),
  updateStatus: (id, status) => api.patch(`/products/${id}/status`, { status }),
  getAdminList: (params) => api.get('/products/admin-list', { params }),
  getRecomputeStatus: () => api.get('/products/secret-recompute-publish-status'),
  startRecomputeAll: (passkey) => api.post('/products/secret-recompute-publish-all', { passkey }),
  resetRecomputeStatus: () => api.post('/products/secret-recompute-publish-reset'),
  restoreRecomputeBackup: (passkey) => api.post('/products/secret-recompute-restore-backup', { passkey }),
};

// ─── Users ────────────────────────────────────────
export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  toggleStatus: (id) => api.patch(`/users/${id}/toggle-status`),
  getMe: () => api.get('/users/me'),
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
  delete: (key) => api.delete('/upload', { data: typeof key === 'object' ? key : { key } }),
};

// ─── Home Sections ────────────────────────────────
export const homeSectionsAPI = {
  getAll: (params) => api.get('/home-sections', { params }),
  getById: (id) => api.get(`/home-sections/${id}`),
  create: (data) => api.post('/home-sections', data),
  update: (id, data) => api.put(`/home-sections/${id}`, data),
  delete: (id) => api.delete(`/home-sections/${id}`),
  toggleStatus: (id) => api.patch(`/home-sections/${id}/toggle-status`),
  reorder: (items) => api.put('/home-sections/reorder', { items }),
  bulkDelete: (ids) => api.post('/home-sections/bulk-delete', { ids }),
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
  saveMedia: (themeId, data) => api.put(`/themes/${themeId}/media`, data),
};

// ─── Top Announcements ────────────────────────────
export const topAnnouncementsAPI = {
  getAll: (params) => api.get('/top-announcements', { params }),
  getById: (id) => api.get(`/top-announcements/${id}`),
  getSettings: () => api.get('/settings'),
  updateSettings: (data) => api.put('/settings', { topAnnouncement: data }),
  create: (data) => api.post('/top-announcements', data),
  update: (id, data) => api.put(`/top-announcements/${id}`, data),
  delete: (id) => api.delete(`/top-announcements/${id}`),
  toggleStatus: (id) => api.patch(`/top-announcements/${id}/toggle-status`),
  reorder: (items) => api.put('/top-announcements/reorder', { items }),
  getPublic: () => api.get('/top-announcements/public'),
};

// ─── Diamonds ─────────────────────────────────────
export const diamondsAPI = {
  getAll: (params) => api.get('/diamonds', { params }),
  getById: (id) => api.get(`/diamonds/${id}`),
  getBySku: (sku) => api.get(`/diamonds/sku/${sku}`),
  getAttributes: () => api.get('/diamonds/attributes'),
  getMasters: () => api.get('/diamonds/masters'),
  getLookup: (params) => api.get('/diamonds/lookup', { params }),
  create: (data) => api.post('/diamonds', data),
  bulkCreate: (items) => api.post('/diamonds/bulk', { items }),
  update: (id, data) => api.put(`/diamonds/${id}`, data),
  delete: (id) => api.delete(`/diamonds/${id}`),
};

// ─── Blog Categories ──────────────────────────────
export const blogCategoriesAPI = {
  getAll: (params) => api.get('/blog-categories', { params }),
  getLookup: () => api.get('/blog-categories/lookup'),
  getById: (id) => api.get(`/blog-categories/${id}`),
  getBySlug: (slug) => api.get(`/blog-categories/slug/${slug}`),
  create: (data) => api.post('/blog-categories', data),
  bulkDelete: (ids) => api.post('/blog-categories/bulk-delete', { ids }),
  update: (id, data) => api.put(`/blog-categories/${id}`, data),
  delete: (id) => api.delete(`/blog-categories/${id}`),
};

// ─── Blogs ────────────────────────────────────────
export const blogsAPI = {
  getAll: (params) => api.get('/blogs', { params }),
  getById: (id) => api.get(`/blogs/${id}`),
  getBySlug: (slug) => api.get(`/blogs/slug/${slug}`),
  getRecent: (limit = 4) => api.get(`/blogs/recent?limit=${limit}`),
  create: (data) => api.post('/blogs', data),
  bulkDelete: (ids) => api.post('/blogs/bulk-delete', { ids }),
  update: (id, data) => api.put(`/blogs/${id}`, data),
  delete: (id) => api.delete(`/blogs/${id}`),
};

// ─── Banners & Sections ───────────────────────────
export const bannersAPI = {
  getAll: (params) => api.get('/banners', { params }),
  getLookup: (params) => api.get('/banners/lookup', { params }),
  getThemeLookup: (params) => api.get('/banners/lookup', { params }),
  getById: (id) => api.get(`/banners/${id}`),
  create: (data) => api.post('/banners', data),
  update: (id, data) => api.put(`/banners/${id}`, data),
  delete: (id) => api.delete(`/banners/${id}`),
  getCounts: () => api.get('/banners/counts'),
  getThemesLookup: () => api.get('/themes/lookup'),
  getThemeImages: (params) => api.get('/gallery', { params }),
};

// ─── Featured (Celebrate & Gifts) ─────────────────
export const featuredAPI = {
  getAll: (params) => api.get('/featured', { params }),
  getLookup: (params) => api.get('/featured/lookup', { params }),
  getThemeLookup: (params) => api.get('/featured/lookup', { params: { theme: true, ...params } }),
  getById: (id) => api.get(`/featured/${id}`),
  create: (data) => api.post('/featured', data),
  update: (id, data) => api.put(`/featured/${id}`, data),
  delete: (id) => api.delete(`/featured/${id}`),
  bulkDelete: (ids) => api.post('/featured/bulk-delete', { ids }),
};

// ─── Categories ───────────────────────────────────
export const categoriesAPI = {
  getAll: (params) => api.get('/categories', { params }),
  getLookup: (params) => api.get('/categories/lookup', { params }),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
  bulkDelete: (ids) => api.post('/categories/bulk-delete', { ids }),
};

// ─── Settings ─────────────────────────────────────
export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
};

// ─── Product Groups (Ornate ERP) ──────────────────
export const productGroupsAPI = {
  getAll: (params) => api.get('/product-groups', { params }),
  getSummary: (params) => api.get('/product-groups/summary', { params }),
  getTabCounts: () => api.get('/product-groups/tab-counts'),
  getById: (id) => api.get(`/product-groups/${id}`),
  create: (data) => api.post('/product-groups', data),
  update: (id, data) => api.patch(`/product-groups/${id}`, data),
  delete: (id) => api.delete(`/product-groups/${id}`),
  removeProduct: (groupId, productId) => api.delete(`/product-groups/${groupId}/products/${productId}`),
};

// ─── Static Pages ─────────────────────────────────
export const staticPagesAPI = {
  getAll: (params) => api.get('/content-pages', { params }),
  getById: (id) => api.get(`/content-pages/${id}`),
  getBySlug: (slug) => api.get(`/content-pages/slug/${slug}`),
  create: (data) => api.post('/content-pages', data),
  bulkDelete: (ids) => api.post('/content-pages/bulk-delete', { ids }),
  update: (id, data) => api.put(`/content-pages/${id}`, data),
  delete: (id) => api.delete(`/content-pages/${id}`),
};

// ─── Stores ───────────────────────────────────────
export const storesAPI = {
  getAll: (params) => api.get('/stores', { params }),
  getLookup: (params) => api.get('/stores/lookup', { params }),
  getStates: (params) => api.get('/stores/states', { params }),
  getById: (id) => api.get(`/stores/${id}`),
  getBySlug: (slug) => api.get(`/stores/slug/${slug}`),
  create: (data) => api.post('/stores', data),
  bulkDelete: (ids) => api.post('/stores/bulk-delete', { ids }),
  update: (id, data) => api.put(`/stores/${id}`, data),
  toggleStatus: (id) => api.patch(`/stores/${id}/status`),
  delete: (id) => api.delete(`/stores/${id}`),
};


// ─── VTO Masters ──────────────────────────────────
export const vtoMastersAPI = {
  getAll: (params) => api.get('/vto-masters', { params }),
  getLookup: (params) => api.get('/vto-masters/lookup', { params }),
  getById: (id) => api.get(`/vto-masters/${id}`),
  getByBodyPart: (bodyPart) => api.get(`/vto-masters/part/${bodyPart}`),
  create: (data) => api.post('/vto-masters', data),
  update: (id, data) => api.put(`/vto-masters/${id}`, data),
  delete: (id) => api.delete(`/vto-masters/${id}`),
};

// --- Media & Theme Gallery -------------------------
export const galleryAPI = {
  getLookup: (params, config = {}) => api.get('/gallery/lookup', { params, ...config }),
  getAll: (params, config = {}) => api.get('/gallery', { params, ...config }),
  getOne: (id) => api.get('/gallery/' + id),
  create: (data) => api.post('/gallery', data),
  uploadAssign: (data) => api.post('/gallery/upload-assign', data),
  update: (id, data) => api.put('/gallery/' + id, data),
  toggleStatus: (id) => api.patch('/gallery/' + id + '/status'),
  getThemes: () => api.get('/themes/lookup'),
  getBanners: (params) => api.get('/gallery/banners', { params }),
  getFeatureds: (params) => api.get('/gallery/featured', { params }),
  deleteItem: (id, params) => api.delete('/gallery/' + id, { params }),
};

// ─── Currencies ───────────────────────────────────
export const currenciesAPI = {
  getAll: (params) => api.get('/currencies', { params }),
  getById: (id) => api.get(`/currencies/${id}`),
  getByCode: (code) => api.get(`/currencies/code/${code}`),
  create: (data) => api.post('/currencies', data),
  bulkDelete: (ids) => api.post('/currencies/bulk-delete', { ids }),
  update: (id, data) => api.put(`/currencies/${id}`, data),
  delete: (id) => api.delete(`/currencies/${id}`),
  syncLiveRates: () => api.post('/currencies/sync-rates'),
  syncOneRate: (id) => api.post(`/currencies/${id}/sync`),
};

// ─── Logistics (Shiprocket) ───────────────────────
export const logisticsAPI = {
  getCourierRates: (orderId) => api.get(`/logistics/rates/${orderId}`),
  createShipment: (orderId, data) => api.post(`/logistics/create-shipment/${orderId}`, data),
  assignAwb: (orderId, data) => api.post(`/logistics/assign-awb/${orderId}`, data),
  getLabel: (orderId) => api.get(`/logistics/label/${orderId}`),
  getManifest: (orderId) => api.get(`/logistics/manifest/${orderId}`),
  trackOrder: (orderId) => api.get(`/logistics/track/${orderId}`),
  cancelShipment: (orderId) => api.post('/logistics/cancel', { orderId }),
  createReturnShipment: (returnId, data) => api.post(`/logistics/create-return-shipment/${returnId}`, data),
  getReturnLabel: (returnId) => api.get(`/logistics/return-label/${returnId}`),
  trackReturn: (returnId) => api.get(`/logistics/track-return/${returnId}`),
};

// ─── Analytics ────────────────────────────────────
export const analyticsAPI = {
  getOverview: (params) => api.get('/analytics/overview', { params }),
  getDashboard: (params) => api.get('/analytics/dashboard', { params }),
  getDashboardSales: (params) => api.get('/analytics/dashboard-sales', { params }),
  getAddToCartReport: (params) => api.get('/analytics/products/add-to-cart', { params }),
  getWishlistReport: (params) => api.get('/analytics/products/wishlist', { params }),
  getViewsReport: (params) => api.get('/analytics/products/views', { params }),
  getStatus: () => api.get('/analytics/status'),
  getHealth: () => api.get('/analytics/health'),
};

// ─── Dashboard ────────────────────────────────────
export const dashboardAPI = {
  getCounts: () => api.get('/dashboard/stats'),
  getSales: () => api.get('/dashboard/sales'),
  getTopSellingProducts: (params) => api.get('/dashboard/top-selling-products', { params }),
  getRecentOrders: (params) => api.get('/dashboard/recent-orders', { params }),
  getSections: (params) => api.get('/dashboard/sections', { params }),
};

// ─── Metal Colors ─────────────────────────────────
export const metalColorsAPI = {
  getLookup: () => api.get('/metal-colors/lookup'),
  getAll: (params) => api.get('/metal-colors', { params }),
};

// ─── Gemstone Types ───────────────────────────────
export const gemstoneTypesAPI = {
  getAll: (params) => api.get('/gemstone-types', { params }),
  getLookup: (params) => api.get('/gemstone-types/lookup', { params }),
  getById: (id) => api.get(`/gemstone-types/${id}`),
};

// ─── Gemstone Shapes ──────────────────────────────
export const gemstoneShapesAPI = {
  getAll: (params) => api.get('/gemstone-shapes', { params }),
  getLookup: (params) => api.get('/gemstone-shapes/lookup', { params }),
  getById: (id) => api.get(`/gemstone-shapes/${id}`),
};

// ─── Website Owners & Module Permissions ──────────
export const ownersAPI = {
  getAll: (params) => api.get('/owners', { params }),
  getById: (id) => api.get(`/owners/${id}`),
  getLookup: () => api.get('/owners/lookup'),
  getModules: () => api.get('/owners/modules'),
  getAccess: (params) => api.get('/owners/access', { params }),
  create: (data) => api.post('/owners', data),
  update: (id, data) => api.put(`/owners/${id}`, data),
  getSeedPreview: (id) => api.get(`/owners/${id}/seed-preview`),
  seedData: (id, collections) => api.post(`/owners/${id}/seed-data`, { collections }),
  delete: (id) => api.delete(`/owners/${id}`),
  bulkDelete: (ids) => api.post('/owners/bulk-delete', { ids }),
};

// ─── Database Modules ─────────────────────────────
export const modulesAPI = {
  getAll: (params) => api.get('/modules', { params }),
  getLookup: (params) => api.get('/modules/lookup', { params }),
  sync: () => api.post('/modules/sync'),
  updateStatus: (id, status) => api.patch(`/modules/${id}/status`, { status }),
};

// ─── Newsletter Subscribers ───────────────────────
export const newsletterAPI = {
  getAll: (params) => api.get('/newsletter', { params }),
  getStats: () => api.get('/newsletter/stats'),
  exportCsv: (params) => api.get('/newsletter/export', { params, responseType: 'blob' }),
  getById: (id) => api.get(`/newsletter/${id}`),
  subscribe: (data) => api.post('/newsletter/subscribe', data),
  update: (id, data) => api.put(`/newsletter/${id}`, data),
  delete: (id) => api.delete(`/newsletter/${id}`),
  bulkDelete: (ids) => api.post('/newsletter/bulk-delete', { ids }),
};

// ─── Seasonal Effects Presets ──────────────────────
export const seasonalEffectsAPI = {
  getAll: (params) => api.get('/seasonal-effects', { params }),
  getLookup: (params) => api.get('/seasonal-effects/lookup', { params }),
  getById: (id) => api.get(`/seasonal-effects/${id}`),
  create: (data) => api.post('/seasonal-effects', data),
  update: (id, data) => api.put(`/seasonal-effects/${id}`, data),
  toggleStatus: (id) => api.patch(`/seasonal-effects/${id}/toggle-status`),
  delete: (id) => api.delete(`/seasonal-effects/${id}`),
  bulkDelete: (ids) => api.post('/seasonal-effects/bulk-delete', { ids }),
};

// ─── Featured In (Press / Publication Logos) ──────
export const featuredInAPI = {
  getAll: (params) => api.get('/featured-in', { params }),
  getLookup: (params) => api.get('/featured-in/lookup', { params }),
  getById: (id) => api.get(`/featured-in/${id}`),
  create: (data) => api.post('/featured-in', data),
  update: (id, data) => api.put(`/featured-in/${id}`, data),
  toggleStatus: (id) => api.patch(`/featured-in/${id}/toggle-status`),
  delete: (id) => api.delete(`/featured-in/${id}`),
  bulkDelete: (ids) => api.post('/featured-in/bulk-delete', { ids }),
};

// ─── Happy Clients (Client Gallery Photos) ────────
export const happyClientsAPI = {
  getAll: (params) => api.get('/happy-clients', { params }),
  getLookup: (params) => api.get('/happy-clients/lookup', { params }),
  getById: (id) => api.get(`/happy-clients/${id}`),
  create: (data) => api.post('/happy-clients', data),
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


