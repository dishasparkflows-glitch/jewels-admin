import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  HiOutlineX,
  HiOutlineSearch,
  HiOutlineCheck,
  HiOutlineSparkles,
} from 'react-icons/hi';
import {
  IoDiamondOutline,
  IoCubeOutline,
  IoLayersOutline,
} from 'react-icons/io5';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Dropdown from './Dropdown';
import useCategoryLookup from '../../hooks/useCategoryLookup';
import {
  getCachedData,
  setCachedData,
  clearRequestCache,
  isAbortError,
} from '../../utils/requestCache';

const PRODUCT_PICKER_TABS = [
  { id: 'gold', label: 'Gold Jewelry', icon: IoDiamondOutline, badge: 'GOLD' },
  { id: 'silver', label: 'Silver Jewelry', icon: IoCubeOutline, badge: 'SILVER' },
  { id: 'ornate', label: 'Ornate Products', icon: HiOutlineSparkles, badge: 'ORNATE' },
  { id: 'all', label: 'All Products', icon: IoLayersOutline, badge: 'ALL' },
];

export default function ProductPickerModal({
  isOpen = false,
  onClose,
  onApply,
  initialSelected = [],
  defaultTab = 'gold',
  statusFilter = 'approved',
  excludeIds = [],
  title = 'Select Products',
  subtitle = 'Search and select products across pages. Selections stay saved when navigating pages.',
}) {
  const [pickerTab, setPickerTab] = useState(defaultTab || 'gold'); // 'gold' | 'silver' | 'ornate' | 'all'
  const [pickerCategory, setPickerCategory] = useState('all');
  const [pickerSearch, setPickerSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pickerPage, setPickerPage] = useState(1);
  const [pickerLimit, setPickerLimit] = useState(25);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerRefreshing, setPickerRefreshing] = useState(false);
  const [pickerProducts, setPickerProducts] = useState([]);
  const [pickerPagination, setPickerPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalDocs: 0,
    limit: 25,
  });

  const { categoryOptions, loading: categoryLookupLoading } = useCategoryLookup({ enabled: isOpen });
  const pickerCategoryOptions = useMemo(
    () => [{ value: 'all', label: 'All Categories' }, ...(Array.isArray(categoryOptions) ? categoryOptions : [])],
    [categoryOptions]
  );

  // Map of productId -> full product object across tabs and pages
  const [tempSelectedMap, setTempSelectedMap] = useState(new Map());

  const abortControllerRef = useRef(null);
  const prefetchControllersRef = useRef(new Map());
  const hasLoadedOnceRef = useRef(false);
  const prefetchedSessionRef = useRef(false);

  const buildCacheKey = useCallback(
    (type, page, limit, searchStr = '', categoryId = 'all') =>
      `picker:s=${statusFilter || 'approved'}:t=${type || 'all'}:c=${categoryId || 'all'}:p=${page}:l=${limit}:q=${String(searchStr || '').trim()}`,
    [statusFilter]
  );

  const excludeIdSet = useMemo(
    () => new Set((excludeIds || []).map((id) => String(id))),
    [excludeIds]
  );

  // Initialize selected products map & reset state when modal opens
  useEffect(() => {
    if (!isOpen) {
      abortControllerRef.current?.abort();
      prefetchControllersRef.current.forEach((ctrl) => ctrl.abort());
      prefetchControllersRef.current.clear();
      hasLoadedOnceRef.current = false;
      prefetchedSessionRef.current = false;
      return;
    }

    clearRequestCache('picker:');
    const newMap = new Map();
    (initialSelected || []).forEach((item) => {
      if (!item) return;
      const id = typeof item === 'object' ? String(item._id || item.id || item.productId || '') : String(item);
      if (id) {
        newMap.set(id, typeof item === 'object' ? item : { _id: id, id });
      }
    });

    setTempSelectedMap(newMap);
    setPickerSearch('');
    setDebouncedSearch('');
    setPickerCategory('all');
    setPickerPage(1);
    setPickerTab(defaultTab || 'gold');
    hasLoadedOnceRef.current = false;
    prefetchedSessionRef.current = false;
  }, [isOpen, initialSelected, defaultTab]);

  // Debounce search text only; tab/page/limit changes remain immediate
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(pickerSearch);
    }, pickerSearch ? 250 : 0);
    return () => clearTimeout(timer);
  }, [pickerSearch]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const enrichSelectedMap = useCallback((items) => {
    if (!Array.isArray(items) || items.length === 0) return;
    setTempSelectedMap((prevMap) => {
      let updated = false;
      const next = new Map(prevMap);
      items.forEach((item) => {
        const key = String(item._id || item.id);
        if (next.has(key)) {
          const existing = next.get(key);
          if (!existing.title || !existing.thumbnail || !existing.productType || existing.isOrnate === undefined) {
            next.set(key, { ...existing, ...item });
            updated = true;
          }
        }
      });
      return updated ? next : prevMap;
    });
  }, []);

  const requestLookup = useCallback(
    async (page, type, searchStr, limit, signal, categoryId = 'all') => {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(limit));
      params.append('status', statusFilter || 'approved');
      params.append('primaryOnly', 'true');
      if (type && type !== 'all') {
        params.append('productType', type);
      }
      if (categoryId && categoryId !== 'all') {
        params.append('category', categoryId);
      }
      if (searchStr && searchStr.trim()) {
        params.append('search', searchStr.trim());
      }
      const res = await api.get(`/products/lookup?${params.toString()}`, { signal });
      const items = Array.isArray(res.data?.data) ? res.data.data : [];
      const pagination = res.data?.pagination || {
        currentPage: page,
        totalPages: 1,
        totalDocs: items.length,
        limit,
      };
      return { items, pagination };
    },
    [statusFilter]
  );

  // Quietly warm up uncached sibling tabs in memory so switching tabs feels instantaneous
  const prefetchTab = useCallback(
    async (tabId, limit = pickerLimit, categoryId = pickerCategory) => {
      if (!isOpen) return;
      const key = buildCacheKey(tabId, 1, limit, '', categoryId);
      if (getCachedData(key, 60_000) || prefetchControllersRef.current.has(key)) return;

      const controller = new AbortController();
      prefetchControllersRef.current.set(key, controller);
      try {
        const result = await requestLookup(1, tabId, '', limit, controller.signal, categoryId);
        if (!controller.signal.aborted) {
          setCachedData(key, result);
          enrichSelectedMap(result.items);
        }
      } catch {
        // Ignore background prefetch errors
      } finally {
        prefetchControllersRef.current.delete(key);
      }
    },
    [isOpen, pickerLimit, pickerCategory, buildCacheKey, requestLookup, enrichSelectedMap]
  );

  // Fetch products from API with AbortController + SWR cache
  const fetchPickerProducts = useCallback(
    async (
      page = pickerPage,
      type = pickerTab,
      searchStr = debouncedSearch,
      limit = pickerLimit,
      categoryId = pickerCategory
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const key = buildCacheKey(type, page, limit, searchStr, categoryId);
      const cached = getCachedData(key, 60_000);

      if (cached) {
        setPickerProducts(cached.items);
        setPickerPagination(cached.pagination);
        setPickerPage(page);
        hasLoadedOnceRef.current = true;
        setPickerLoading(false);
        setPickerRefreshing(false);
        enrichSelectedMap(cached.items);
      } else if (!hasLoadedOnceRef.current) {
        setPickerLoading(true);
        setPickerRefreshing(false);
      } else {
        setPickerRefreshing(true);
        setPickerLoading(false);
      }

      try {
        const result = await requestLookup(page, type, searchStr, limit, controller.signal, categoryId);
        if (controller.signal.aborted) return;

        setCachedData(key, result);
        setPickerProducts(result.items);
        setPickerPagination(result.pagination);
        setPickerPage(page);
        hasLoadedOnceRef.current = true;
        enrichSelectedMap(result.items);

        // Prefetch other tabs once after first visible load finishes
        if (!prefetchedSessionRef.current && !searchStr && categoryId === 'all') {
          prefetchedSessionRef.current = true;
          PRODUCT_PICKER_TABS.forEach((t) => {
            if (t.id !== type) prefetchTab(t.id, limit, categoryId);
          });
        }
      } catch (err) {
        if (isAbortError(err)) return;
        console.error('Failed to load products for picker:', err);
        if (!cached) {
          toast.error('Failed to load catalog products');
        }
      } finally {
        if (!controller.signal.aborted) {
          setPickerLoading(false);
          setPickerRefreshing(false);
        }
      }
    },
    [
      pickerPage,
      pickerTab,
      debouncedSearch,
      pickerLimit,
      pickerCategory,
      buildCacheKey,
      requestLookup,
      enrichSelectedMap,
      prefetchTab,
    ]
  );

  useEffect(() => {
    if (!isOpen) return;
    fetchPickerProducts(pickerPage, pickerTab, debouncedSearch, pickerLimit, pickerCategory);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [isOpen, pickerTab, pickerCategory, debouncedSearch, pickerPage, pickerLimit, fetchPickerProducts]);

  // Toggle single product selection
  const handleToggleProduct = (product) => {
    const key = String(product._id || product.id);
    if (excludeIdSet.has(key)) return;
    setTempSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.set(key, product);
      }
      return next;
    });
  };

  // Toggle select all on current page
  const selectablePageProducts = useMemo(
    () => pickerProducts.filter((p) => !excludeIdSet.has(String(p._id || p.id))),
    [pickerProducts, excludeIdSet]
  );

  const isAllPageSelected = useMemo(() => {
    if (!selectablePageProducts.length) return false;
    return selectablePageProducts.every((p) => tempSelectedMap.has(String(p._id || p.id)));
  }, [selectablePageProducts, tempSelectedMap]);

  const handleToggleSelectAllPage = () => {
    setTempSelectedMap((prev) => {
      const next = new Map(prev);
      if (isAllPageSelected) {
        selectablePageProducts.forEach((p) => next.delete(String(p._id || p.id)));
      } else {
        selectablePageProducts.forEach((p) => next.set(String(p._id || p.id), p));
      }
      return next;
    });
  };

  const handleApply = () => {
    const selectedList = Array.from(tempSelectedMap.values());
    if (onApply) {
      onApply(selectedList);
    }
    if (onClose) {
      onClose();
    }
  };

  const getProductTabType = useCallback((prod) => {
    if (!prod || typeof prod !== 'object') return '';
    if (
      prod.isOrnate === true ||
      (prod.ornate && (prod.ornate.tagNo || prod.ornate.itemCode || prod.ornate.barcode))
    ) {
      return 'ornate';
    }
    const type = String(prod.productType || prod.type || '').toLowerCase();
    if (type === 'gold') return 'gold';
    if (type === 'silver') return 'silver';
    if (type === 'ornate') return 'ornate';
    return '';
  }, []);

  const tabSelectedCounts = useMemo(() => {
    const counts = { gold: 0, silver: 0, ornate: 0, all: tempSelectedMap.size };
    tempSelectedMap.forEach((prod) => {
      const tabType = getProductTabType(prod);
      if (tabType && counts[tabType] !== undefined) {
        counts[tabType] += 1;
      }
    });
    return counts;
  }, [tempSelectedMap, getProductTabType]);

  const getProductBadgeLabel = (prod) => {
    const tabType = getProductTabType(prod);
    if (tabType === 'gold') return 'GOLD';
    if (tabType === 'silver') return 'SILVER';
    if (tabType === 'ornate') return 'ORNATE';
    return (prod.category?.name || 'JEWELRY').toUpperCase();
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100050] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs animate-fadeIn overflow-y-auto cursor-pointer"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-stone-200 shadow-2xl w-full max-w-5xl overflow-hidden my-auto h-[90dvh] sm:h-[85vh] max-h-[820px] flex flex-col cursor-default relative z-[100051] animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Picker Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-white shrink-0">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight font-playfair">
                {title}
              </h3>
              <span
                style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white shadow-2xs"
              >
                {tempSelectedMap.size} Selected
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-stone-200 text-stone-400 hover:text-stone-700 hover:bg-stone-50 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            aria-label="Close product picker"
          >
            <HiOutlineX className="w-4 h-4 stroke-2" />
          </button>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-stone-100 bg-stone-50/50 space-y-3 shrink-0">
          {/* Category Tabs + Category Filter Dropdown */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {PRODUCT_PICKER_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = pickerTab === tab.id;
                const count = tabSelectedCounts[tab.id] || 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onMouseEnter={() => prefetchTab(tab.id)}
                    onClick={() => {
                      setPickerTab(tab.id);
                      setPickerPage(1);
                    }}
                    style={isActive ? { backgroundColor: 'var(--theme-primary, #8b6f4e)', borderColor: 'var(--theme-primary, #8b6f4e)' } : {}}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'text-white shadow-xs'
                        : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    <Icon
                      className="w-3.5 h-3.5"
                      style={{ color: isActive ? '#ffffff' : 'var(--theme-primary, #8b6f4e)' }}
                    />
                    <span>{tab.label}</span>
                    <span
                      className={`ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold leading-none ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : count > 0
                          ? 'bg-[#faf5ee] text-[#8b6f4e] border border-[#e8d8c0]'
                          : 'bg-stone-100 text-stone-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="w-full lg:w-56 shrink-0">
              <Dropdown
                value={pickerCategory}
                onChange={(val) => {
                  setPickerCategory(val || 'all');
                  setPickerPage(1);
                }}
                options={pickerCategoryOptions}
                placeholder={categoryLookupLoading ? 'Loading categories...' : 'All Categories'}
                searchable
                searchPlaceholder="Search category..."
                size="sm"
                portal={true}
                menuClassName="z-[100100]"
                buttonClassName="w-full h-[34px] px-3 text-xs font-semibold rounded-xl bg-white border-stone-200 shadow-2xs"
              />
            </div>
          </div>

          {/* Search, Select All Page, and Show Limit */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <HiOutlineSearch className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => {
                  setPickerSearch(e.target.value);
                  setPickerPage(1);
                }}
                placeholder="Search Jewelry by title or SKU..."
                className="w-full text-xs bg-white border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-stone-900 focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-1 focus:ring-[var(--theme-primary,#8b6f4e)]/30 shadow-2xs"
              />
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end shrink-0">
              <button
                type="button"
                onClick={handleToggleSelectAllPage}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
                  isAllPageSelected
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <HiOutlineCheck className={`w-3.5 h-3.5 ${isAllPageSelected ? 'text-emerald-600' : 'text-stone-400'}`} />
                <span>{isAllPageSelected ? 'Deselect All' : 'Select All'}</span>
              </button>

              <div className="flex items-center gap-1.5 text-xs text-stone-500">
                <span className="text-[11px] font-bold text-stone-400 uppercase">SHOW</span>
                <Dropdown
                  value={pickerLimit}
                  onChange={(val) => {
                    setPickerLimit(Number(val));
                    setPickerPage(1);
                  }}
                  options={[
                    { value: 10, label: '10' },
                    { value: 25, label: '25' },
                    { value: 50, label: '50' },
                    { value: 100, label: '100' },
                  ]}
                  placeholder={String(pickerLimit)}
                  size="sm"
                  portal={true}
                  className="w-20"
                  menuClassName="z-[100100]"
                  buttonClassName="h-8 px-2.5 text-xs font-semibold rounded-xl bg-white border-stone-200 shadow-2xs min-w-[64px]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Product Grid Area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-stone-50/20 scrollbar-thin relative">
          {pickerRefreshing && (
            <div className="sticky top-0 left-0 right-0 z-20 -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-3 sm:mb-5 h-0.5 bg-stone-200/70 overflow-hidden">
              <div
                style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                className="h-full w-1/3 rounded-full animate-pulse"
              />
            </div>
          )}

          {pickerLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="p-2.5 rounded-2xl bg-white border border-stone-200/80 animate-pulse space-y-2">
                  <div className="flex justify-between">
                    <div className="w-4 h-4 rounded-full bg-stone-100" />
                    <div className="w-10 h-3 rounded bg-stone-100" />
                  </div>
                  <div className="h-28 rounded-xl bg-stone-100" />
                  <div className="h-3 rounded bg-stone-100 w-4/5" />
                  <div className="h-3.5 rounded bg-stone-200/80 w-1/2" />
                  <div className="h-2.5 rounded bg-stone-100 w-2/3" />
                </div>
              ))}
            </div>
          ) : pickerProducts.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center py-12">
              <IoDiamondOutline className="w-10 h-10 text-stone-300 mb-2" />
              <h4 className="text-sm font-bold text-stone-800">No products found</h4>
              <p className="text-xs text-stone-500 mt-1">
                Try adjusting your search query or selecting a different jewelry category.
              </p>
            </div>
          ) : (
            <div
              className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 transition-opacity duration-150 ${
                pickerRefreshing ? 'opacity-60 pointer-events-none' : 'opacity-100'
              }`}
            >
              {pickerProducts.map((prod) => {
                const prodId = String(prod._id || prod.id);
                const isExcluded = excludeIdSet.has(prodId);
                const isSelected = !isExcluded && tempSelectedMap.has(prodId);
                const badge = getProductBadgeLabel(prod);
                const thumb =
                  prod.thumbnail ||
                  prod.colorImages?.[0]?.images?.[0]?.url ||
                  prod.images?.[0]?.url ||
                  prod.image?.url;
                const price = Number(
                  prod.price || prod.salePrice || prod.pricing?.sellingPrice || 0
                );

                return (
                  <div
                    key={prod._id || prod.id}
                    onClick={() => handleToggleProduct(prod)}
                    style={isSelected ? { borderColor: 'var(--theme-primary, #8b6f4e)' } : {}}
                    className={`relative flex flex-col p-2.5 rounded-2xl bg-white border transition-all select-none group shadow-2xs ${
                      isExcluded
                        ? 'opacity-55 cursor-not-allowed border-stone-200 bg-stone-50/50'
                        : isSelected
                        ? 'cursor-pointer ring-2 ring-[var(--theme-primary,#8b6f4e)]/30 bg-[#faf6f0]'
                        : 'cursor-pointer border-stone-200 hover:border-stone-300 hover:shadow-xs'
                    }`}
                  >
                    {/* Top card row: Checkbox and Category Badge */}
                    <div className="flex items-center justify-between mb-1">
                      {isExcluded ? (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-stone-200 text-stone-600">
                          In Group
                        </span>
                      ) : (
                        <div
                          style={isSelected ? { backgroundColor: 'var(--theme-primary, #8b6f4e)', borderColor: 'var(--theme-primary, #8b6f4e)' } : {}}
                          className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {isSelected && <HiOutlineCheck className="w-3 h-3 stroke-2" />}
                        </div>
                      )}
                      <span
                        style={{ color: 'var(--theme-primary, #8b6f4e)' }}
                        className="text-[9px] font-bold tracking-wider uppercase"
                      >
                        {badge}
                      </span>
                    </div>

                    {/* Product Image */}
                    <div className="h-28 flex items-center justify-center p-1.5 my-1 overflow-hidden">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={prod.title}
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <IoDiamondOutline className="w-8 h-8 text-stone-300" />
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="mt-auto pt-1">
                      <h5
                        className="text-[11px] font-semibold text-stone-800 line-clamp-2 leading-tight"
                        title={prod.title}
                      >
                        {prod.title}
                      </h5>
                      <p className="text-xs font-bold text-stone-900 mt-1">
                        ₹{price.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-stone-400 font-mono mt-0.5 truncate">
                        SKU: {prod.sku || 'N/A'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-3 border-t border-stone-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
          <span className="text-xs text-stone-500 font-medium">
            Showing {pickerProducts.length > 0 ? (pickerPage - 1) * pickerLimit + 1 : 0} to{' '}
            {Math.min(pickerPage * pickerLimit, pickerPagination.totalDocs || pickerProducts.length)} of{' '}
            {pickerPagination.totalDocs || pickerProducts.length} pieces
          </span>

          {pickerPagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pickerPage <= 1}
                onClick={() => setPickerPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-30 flex items-center justify-center text-xs cursor-pointer shadow-2xs"
              >
                &lt;
              </button>
              {Array.from({ length: Math.min(5, pickerPagination.totalPages) }, (_, i) => {
                let pageNum = i + 1;
                if (pickerPagination.totalPages > 5 && pickerPage > 3) {
                  pageNum = pickerPage - 2 + i;
                  if (pageNum > pickerPagination.totalPages) {
                    pageNum = pickerPagination.totalPages - 4 + i;
                  }
                }
                const isCurrent = pageNum === pickerPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPickerPage(pageNum)}
                    style={isCurrent ? { backgroundColor: 'var(--theme-primary, #8b6f4e)' } : {}}
                    className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? 'text-white shadow-2xs'
                        : 'border border-stone-200 text-stone-700 hover:bg-stone-50 shadow-2xs'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={pickerPage >= pickerPagination.totalPages}
                onClick={() => setPickerPage((p) => p + 1)}
                className="w-7 h-7 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-30 flex items-center justify-center text-xs cursor-pointer shadow-2xs"
              >
                &gt;
              </button>
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-stone-200 bg-stone-50/70 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <span className="text-xs font-semibold text-stone-700">
            <strong className="text-stone-900">SELECTED ({tempSelectedMap.size}):</strong>{' '}
            <span className="text-stone-500 font-normal">
              {tempSelectedMap.size === 0
                ? 'No products chosen yet'
                : `${tempSelectedMap.size} product${tempSelectedMap.size > 1 ? 's' : ''} chosen across tabs`}
            </span>
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-stone-200 text-stone-700 bg-white rounded-xl text-xs font-semibold hover:bg-stone-50 cursor-pointer shadow-2xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-5 py-2 hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-opacity cursor-pointer"
            >
              Apply Selection ({tempSelectedMap.size})
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

