import api from '../api/axios';

/**
 * Fetch the smallest missing positive order number (>= 1) for a given table/model
 * from the common backend endpoint `/api/common/next-order`.
 *
 * @param {string} table - Model or endpoint name (e.g. 'metal-purities', 'categories', 'banners').
 * @param {Record<string, unknown>} [params] - Optional scope filters (e.g. displayType, menuSectionId).
 * @param {number} [fallback=1] - Fallback order value if the API request fails.
 * @returns {Promise<number>}
 */
export async function fetchNextOrder(table, params = {}, fallback = 1) {
  const normalizedTable = String(table || '').replace(/^\/+/, '').trim();
  const safeFallback = Number.isInteger(Number(fallback)) && Number(fallback) >= 1 ? Number(fallback) : 1;

  if (!normalizedTable) {
    return safeFallback;
  }

  try {
    const cleanParams = { table: normalizedTable };
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        cleanParams[key] = value;
      }
    });

    const response = await api.get('/common/next-order', { params: cleanParams });
    const nextOrder = Number(response?.data?.data?.nextOrder);
    if (Number.isInteger(nextOrder) && nextOrder >= 1) {
      return nextOrder;
    }
    return safeFallback;
  } catch {
    return safeFallback;
  }
}

export default fetchNextOrder;
