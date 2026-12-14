import axios from 'axios';
import { getAdminPageSize } from '../utils/adminPagination';
import { clearRequestCache } from '../utils/requestCache';

const API_BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach token, optional tenant context & default pagination limit
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const activeTenantId = sessionStorage.getItem('previewTenantId') || import.meta.env.VITE_TENANT_ID;
    if (activeTenantId) {
      config.headers['x-tenant-id'] = activeTenantId;
    }

    // Default pagination limit to admin's selected size if page is set without limit
    if (config.method?.toLowerCase() === 'get') {
      const adminLimit = getAdminPageSize(10);
      if (config.params && config.params.page !== undefined && config.params.limit === undefined) {
        config.params.limit = adminLimit;
      }
      if (typeof config.url === 'string') {
        const hasPage = /[?&]page=\d+/.test(config.url);
        const hasLimit = /[?&]limit=\d+/.test(config.url);
        if (hasPage && !hasLimit) {
          const sep = config.url.includes('?') ? '&' : '?';
          config.url = `${config.url}${sep}limit=${adminLimit}`;
        }
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Auto-invalidate shared lookup & settings caches whenever mutations succeed
const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);
const invalidateLookupCachesForUrl = (rawUrl = '') => {
  const url = String(rawUrl).toLowerCase();
  if (url.includes('/categories')) {
    clearRequestCache('lookup:categories');
  }
  if (url.includes('/menu-sections') || url.includes('/menu-items')) {
    clearRequestCache('lookup:menu');
    clearRequestCache('lookup:categories');
  }
  if (url.includes('/diamond-')) {
    clearRequestCache('lookup:diamonds-masters');
    clearRequestCache('lookup:diamonds-attributes');
  }
  if (url.includes('/metal-') || url.includes('/gemstone-')) {
    clearRequestCache('lookup:diamonds-attributes');
  }
  if (url.includes('/sizes')) {
    clearRequestCache('lookup:sizes');
  }
  if (url.includes('/themes')) {
    clearRequestCache('lookup:themes');
  }
  if (url.includes('/vto-masters')) {
    clearRequestCache('lookup:vto-masters');
  }
  if (url.includes('/seasonal-effects')) {
    clearRequestCache('lookup:seasonal-effects');
  }
  if (url.includes('/center-diamond-prices')) {
    clearRequestCache('lookup:center-diamond-prices');
  }
  if (url.includes('/products')) {
    clearRequestCache('lookup:products');
  }
  if (url.includes('/settings')) {
    clearRequestCache('settings:');
  }
};

// Response interceptor - handle auth errors & cache invalidation
api.interceptors.response.use(
  (response) => {
    const method = response.config?.method?.toLowerCase();
    if (method && MUTATING_METHODS.has(method)) {
      invalidateLookupCachesForUrl(response.config?.url);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Do NOT trigger hard redirect / reload if calling auth endpoints or if already on an auth page
      const isAuthUrl =
        error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register') ||
        error.config?.url?.includes('/auth/forgot-password') ||
        error.config?.url?.includes('/auth/reset-password');
      const isAuthPage =
        window.location.pathname === '/login' ||
        window.location.pathname === '/forgot-password' ||
        window.location.pathname === '/reset-password';

      if (!isAuthUrl && !isAuthPage) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
