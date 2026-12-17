import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { IoClose, IoRefreshOutline, IoCubeOutline, IoSearchOutline, IoGridOutline, IoListOutline, IoEyeOutline, IoChevronBack, IoChevronForward, IoCheckmark, IoAlertCircleOutline } from 'react-icons/io5';
import Dropdown from './Dropdown';
import Modal from './Modal';
import Pagination from './Pagination';
import { useAdminPageSize, PAGE_SIZE_OPTIONS } from '../../utils/adminPagination';
import api from '../../api/axios';
import { money } from '../../utils/formatters';
const valueOrDash = (value) => value == null || value === '' ? '—' : String(value);
const weight = (value) => value == null || value === '' ? '—' : `${value} g`;
// Only use image URLs supplied with the product; never substitute catalog photos.
const imagesFor = (product) => [...new Set([product.imageUrl, product.image, ...(Array.isArray(product.images) ? product.images : [])]
  .map((image) => typeof image === 'string' ? image : image?.url)
  .filter((url) => typeof url === 'string' && /^(https?:\/\/|\/(?!\/))/.test(url)))];
function ProductPhoto({ url, name, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  if (!url || failed) return null;
  return <img src={url} alt={name || ''} loading="lazy" onError={() => setFailed(true)} className={className} />;
}

export default function OrnateSyncModal({ isOpen, onClose, onSyncComplete }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectionFilter, setSelectionFilter] = useState('all');
  const [view, setView] = useState('grid');
  const [sort, setSort] = useState('erp');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize(10);
  const [detailId, setDetailId] = useState(null);
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true); setError(''); setCategories([]); setSelected(new Set());
    setQuery(''); setSelectedCategory(''); setPage(1); setDetailId(null); setSelectionFilter('all');
    const load = async () => {
      try {
        const response = await api.get('/ornate/categories', { timeout: 60000 });
        const data = response.data?.data || response.data || {};
        if (response.data?.success === false) throw new Error(response.data.message || 'Could not load ERP products');
        if (!active) return;
        const items = Array.isArray(data.categories) ? data.categories : [];
        setCategories(items);
        setSelected(new Set());
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || err.message || 'Could not load ERP products');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [isOpen, retry]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const escape = (event) => { if (event.key === 'Escape' && !syncing && !detailId) onClose?.(); };
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('keydown', escape);
      const otherModals = document.querySelectorAll('[role="dialog"], [aria-modal="true"]');
      if (otherModals.length <= 1) {
        document.body.style.overflow = '';
      }
    };
  }, [isOpen, syncing, detailId, onClose]);

  const products = useMemo(() => {
    const unique = new Map();
    categories.forEach((c) => (c.products || []).forEach((p, index) => {
      const id = p.uniqueLabelID == null || p.uniqueLabelID === '' ? '' : String(p.uniqueLabelID);
      const key = id || `${c.name}-${index}`;
      if (!unique.has(key)) unique.set(key, { ...p, groupName: p.groupName || c.name, id, key });
    }));
    return [...unique.values()];
  }, [categories]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const result = products.filter((p) =>
      (!selectedCategory || String(p.groupName || '').trim().toLowerCase() === selectedCategory.trim().toLowerCase()) &&
      (selectionFilter === 'all' || (selectionFilter === 'selected' ? selected.has(p.id) : !selected.has(p.id))) &&
      (!term || [p.itemName, p.groupName, p.barcodeNo, p.labelNo, p.uniqueLabelID, p.metalName, p.carat].some((v) => String(v ?? '').toLowerCase().includes(term)))
    );
    if (sort === 'name') result.sort((a, b) => String(a.itemName || '').localeCompare(String(b.itemName || '')));
    if (sort === 'priceAsc') result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sort === 'priceDesc') result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    return result;
  }, [products, query, selectedCategory, selectionFilter, selected, sort]);

  useEffect(() => setPage(1), [query, selectedCategory, selectionFilter, sort, pageSize]);

  const handleSelectCategory = (catName) => {
    // Strictly single selection: if clicked again, toggle back to all; otherwise switch to the single selected category
    const isAlreadySelected = Boolean(catName) && selectedCategory.trim().toLowerCase() === String(catName).trim().toLowerCase();
    const nextCat = isAlreadySelected ? '' : catName;
    setSelectedCategory(nextCat);
    setPage(1);
  };

  const allFilteredSelected = filtered.length > 0 && filtered.every((p) => p.id && selected.has(p.id));
  const handleToggleAllFiltered = () => {
    if (syncing || !filtered.length) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filtered.forEach((p) => { if (p.id) next.delete(p.id); });
      } else {
        filtered.forEach((p) => { if (p.id) next.add(p.id); });
      }
      return next;
    });
  };

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const detail = products.find((p) => p.key === detailId);
  const photos = detail ? imagesFor(detail) : [];
  const toggle = (id) => { if (!id || syncing) return; setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; }); };
  const openDetails = (product) => { setDetailId(product.key); setImageIndex(0); };
  const sync = async () => {
    if (!selected.size || syncing) return;
    setSyncing(true);
    toast.loading(`Syncing ${selected.size} products...`, { id: 'ornate-modal-sync' });
    try {
      const response = await api.post('/ornate/sync-labels', { productIds: [...selected] }, { timeout: 180000 });
      if (response.data?.success === false) throw new Error(response.data.message || 'Sync failed');
      toast.success(response.data?.message || 'Selected products synced', { id: 'ornate-modal-sync' });
      onSyncComplete?.(); onClose?.();
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Sync failed', { id: 'ornate-modal-sync' }); }
    finally { setSyncing(false); }
  };
  if (!isOpen) return null;

  return (
    <>
      {createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => !syncing && onClose?.()} />
          <section role="dialog" aria-modal="true" aria-labelledby="ornate-sync-title" className="relative w-full max-w-[1250px] max-h-[92dvh] flex flex-col rounded-[22px] bg-white shadow-2xl overflow-hidden">
      <header className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 sm:px-6 py-4 shrink-0 bg-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#f4ece0] text-[#8b6f4e] flex items-center justify-center shrink-0">
            <IoCubeOutline size={20} />
          </div>
          <div className="min-w-0">
            <h2 id="ornate-sync-title" className="text-base sm:text-lg font-bold text-stone-900 leading-tight">
              Sync Products from Ornate ERP
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 truncate">
              Select products to import in bulk, or click the eye icon to inspect ERP details.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          aria-label="Close sync dialog"
          disabled={syncing}
          onClick={onClose}
        >
          <IoClose size={20} />
        </button>
      </header>
      <div className="px-4 sm:px-6 py-3.5 border-b border-stone-100 space-y-3 shrink-0 bg-stone-50/40">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-8">
            <IoSearchOutline className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" size={16} />
            <input
              aria-label="Search ERP products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product name, label, barcode, metal, category..."
              className="h-10 w-full rounded-xl border border-stone-200 pl-9 pr-3 text-xs bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 transition-all"
            />
          </div>
          <div className="sm:col-span-4">
            <Dropdown
              className="w-full"
              size="sm"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'erp', label: 'Sort: ERP order' },
                { value: 'name', label: 'Sort: Name (A–Z)' },
                { value: 'priceAsc', label: 'Price: Low to high' },
                { value: 'priceDesc', label: 'Price: High to low' },
              ]}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div role="group" aria-label="Filter by categories" className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mr-1">Categories</span>
            <button
              type="button"
              aria-pressed={!selectedCategory}
              onClick={() => handleSelectCategory('')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 border text-xs font-semibold transition-all cursor-pointer ${
                !selectedCategory
                  ? 'bg-[#8b6f4e] border-[#8b6f4e] text-white shadow-2xs'
                  : 'bg-white border-stone-200/90 text-stone-700 hover:bg-stone-50'
              }`}
            >
              <span>All</span>
              <span
                className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md min-w-[18px] text-center ${
                  !selectedCategory ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
                }`}
              >
                {products.length}
              </span>
            </button>
            {categories.map((item) => {
              const active = selectedCategory.trim().toLowerCase() === item.name.trim().toLowerCase();
              const catCount = item.count ?? item.products?.length ?? 0;
              return (
                <button
                  type="button"
                  key={item.name}
                  aria-pressed={active}
                  onClick={() => handleSelectCategory(item.name)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 border text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#8b6f4e] border-[#8b6f4e] text-white shadow-2xs'
                      : 'bg-white border-stone-200/90 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <span>{item.name}</span>
                  <span
                    className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md min-w-[18px] text-center ${
                      active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {catCount}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <Dropdown
              className="w-[145px]"
              size="sm"
              value={selectionFilter}
              onChange={setSelectionFilter}
              options={[
                { value: 'all', label: 'All selections' },
                { value: 'selected', label: 'Selected' },
                { value: 'unselected', label: 'Unselected' },
              ]}
            />
            <div className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-0.5">
              {[['grid', IoGridOutline], ['list', IoListOutline]].map(([mode, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  aria-label={`${mode} view`}
                  aria-pressed={view === mode}
                  onClick={() => setView(mode)}
                  className={`rounded-lg p-2 transition-colors cursor-pointer ${
                    view === mode ? 'bg-[#8b6f4e] text-white shadow-2xs' : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className={`flex-1 min-h-0 relative ${syncing ? 'overflow-hidden' : 'overflow-y-auto'}`}>
        {syncing && (
          <div className="absolute inset-0 z-30 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center p-8 text-center animate-fadeIn">
            <div className="w-16 h-16 rounded-2xl bg-[#f4ece0] text-[#8b6f4e] flex items-center justify-center mb-4 shadow-sm">
              <IoRefreshOutline className="w-8 h-8 animate-spin" />
            </div>
            <h3 className="text-[17px] font-bold text-stone-900">
              Syncing {selected.size} {selected.size === 1 ? 'Product' : 'Products'} from Ornate ERP...
            </h3>
            <p className="mt-1.5 text-[13px] text-stone-500 max-w-md">
              Please wait while products are being imported, grouped, and saved to your catalog.
            </p>
            <div className="mt-5 w-52 h-1.5 bg-stone-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#8b6f4e] rounded-full animate-pulse w-3/4" />
            </div>
          </div>
        )}
        {loading ? (
          <div className="p-20 text-center text-stone-500">
            <IoRefreshOutline size={30} className="animate-spin mx-auto mb-3" />
            Loading products from Ornate ERP...
          </div>
        ) : error ? (
          <div className="p-6 sm:p-10 flex items-center justify-center">
            <div
              role="alert"
              className="w-full max-w-xl rounded-2xl border border-rose-200 bg-rose-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <IoAlertCircleOutline size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-rose-900">
                    Unable to Load Ornate ERP Products
                  </p>
                  <p className="mt-1 text-xs sm:text-[13px] font-medium text-rose-700 leading-relaxed">
                    {error}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                onClick={() => setRetry((n) => n + 1)}
              >
                <IoRefreshOutline size={14} />
                <span>Retry</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6 min-w-0">
            <Pagination
              currentPage={currentPage}
              totalPages={pageCount}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(1);
              }}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              itemLabel="products"
              className="border border-stone-200/90 rounded-xl mb-4 shadow-2xs"
              leftContent={
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-stone-900">
                    Products ({filtered.length})
                    {selectedCategory && (
                      <span className="ml-1 text-xs font-normal text-stone-500">
                        in <strong className="text-stone-800">{selectedCategory}</strong>
                      </span>
                    )}
                  </span>
                  {filtered.length > 0 && (
                    <span className="text-xs text-stone-400">
                      ({(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)})
                    </span>
                  )}
                </div>
              }
              action={
                filtered.length > 0 ? (
                  <button
                    type="button"
                    className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer shadow-2xs ${
                      allFilteredSelected
                        ? 'bg-[#faf5ee] border-[#b8946c] text-[#8b6f4e] hover:bg-[#f3ece0]'
                        : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50 hover:border-stone-300'
                    }`}
                    disabled={syncing || !filtered.length}
                    onClick={handleToggleAllFiltered}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                        allFilteredSelected
                          ? 'bg-[#8b6f4e] border-[#8b6f4e] text-white'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      {allFilteredSelected && <IoCheckmark className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <span>
                      {allFilteredSelected
                        ? `Deselect all ${filtered.length} results`
                        : `Select all ${filtered.length} results`}
                    </span>
                  </button>
                ) : null
              }
            />
            {!visible.length && <p className="py-16 text-center text-stone-500">No products match these filters.</p>}
            <div className={view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5' : 'space-y-2.5'}>
              {visible.map((product) => {
                const image = imagesFor(product)[0];
                const isSelected = selected.has(product.id);
                return (
                  <article
                    key={product.key}
                    className={`group rounded-2xl border transition-all overflow-hidden ${
                      isSelected
                        ? 'border-[#8b6f4e] bg-[#faf6f0]/80 shadow-xs ring-1 ring-[#8b6f4e]/15'
                        : 'border-stone-200/90 bg-white hover:border-[#b8946c]/70 hover:shadow-sm'
                    } ${detailId === product.key ? 'ring-2 ring-[#8b6f4e]/35' : ''}`}
                  >
                    {view === 'grid' ? (
                      <div className="p-3.5 flex flex-col h-full">
                        {/* Card Header: Checkbox + Price + Inspect */}
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              aria-label={`Select ${product.itemName || product.labelNo}`}
                              checked={isSelected}
                              disabled={syncing || !product.id}
                              onChange={() => toggle(product.id)}
                              className="sr-only"
                            />
                            <span
                              className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center transition-colors ${
                                isSelected
                                  ? 'bg-[#8b6f4e] border-[#8b6f4e] text-white shadow-2xs'
                                  : 'border-stone-300 bg-white group-hover:border-[#8b6f4e]/60'
                              }`}
                            >
                              {isSelected && <IoCheckmark className="w-3.5 h-3.5 stroke-[2.5]" />}
                            </span>
                          </label>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-sm font-bold text-stone-900 tabular-nums">
                              {money(product.price)}
                            </span>
                            <button
                              type="button"
                              aria-label={`View ${product.itemName || 'product'} details`}
                              onClick={() => openDetails(product)}
                              title="Inspect ERP details"
                              className="p-1.5 rounded-lg text-[#8b6f4e] hover:bg-[#f4ece0] transition-colors cursor-pointer"
                            >
                              <IoEyeOutline size={16} />
                            </button>
                          </div>
                        </div>

                        {image && (
                          <ProductPhoto
                            url={image}
                            name={product.itemName}
                            className="w-full h-[120px] object-contain rounded-xl bg-stone-50 mt-2.5 border border-stone-100"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => toggle(product.id)}
                          className="text-left min-w-0 flex-1 w-full pt-2.5 flex flex-col justify-between cursor-pointer"
                        >
                          <div>
                            <h3 className="text-[13px] font-bold text-stone-900 leading-snug line-clamp-2">
                              {product.itemName || 'Unnamed ERP product'}
                            </h3>
                            <p className="text-[11px] text-stone-500 mt-1 font-mono truncate">
                              Label: <span className="text-stone-700 font-semibold">{valueOrDash(product.labelNo)}</span>
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {[product.metalName, product.carat].filter(Boolean).map((tag, index) => (
                                <span
                                  key={index}
                                  className="rounded-md bg-[#f4ece0]/90 text-[#785e40] border border-[#e6d6c0]/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-stone-100/90 space-y-1 text-[11px] text-stone-500 w-full">
                            <div className="flex items-center justify-between gap-2">
                              <span>Gross: <strong className="text-stone-700 font-semibold">{weight(product.grossWt)}</strong></span>
                              <span>Net: <strong className="text-stone-700 font-semibold">{weight(product.netWt)}</strong></span>
                            </div>
                            <p className="font-mono text-[10.5px] text-stone-400 truncate">
                              Barcode: <span className="text-stone-600">{valueOrDash(product.barcodeNo)}</span>
                            </p>
                          </div>
                        </button>
                      </div>
                    ) : (
                      <div className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center gap-3.5">
                        <label className="inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            aria-label={`Select ${product.itemName || product.labelNo}`}
                            checked={isSelected}
                            disabled={syncing || !product.id}
                            onChange={() => toggle(product.id)}
                            className="sr-only"
                          />
                          <span
                            className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'bg-[#8b6f4e] border-[#8b6f4e] text-white shadow-2xs'
                                : 'border-stone-300 bg-white group-hover:border-[#8b6f4e]/60'
                            }`}
                          >
                            {isSelected && <IoCheckmark className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </span>
                        </label>
                        {image && (
                          <ProductPhoto
                            url={image}
                            name={product.itemName}
                            className="w-12 h-12 object-contain rounded-xl bg-stone-50 border border-stone-100 shrink-0"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => toggle(product.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[13px] font-bold text-stone-900 truncate">
                              {product.itemName || 'Unnamed ERP product'}
                            </h3>
                            {[product.metalName, product.carat].filter(Boolean).map((tag, index) => (
                              <span
                                key={index}
                                className="rounded-md bg-[#f4ece0]/90 text-[#785e40] border border-[#e6d6c0]/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 mt-1 text-[11px] text-stone-500">
                            <span className="font-mono">Label: <strong className="text-stone-700">{valueOrDash(product.labelNo)}</strong></span>
                            <span>Gross: <strong className="text-stone-700">{weight(product.grossWt)}</strong> · Net: <strong className="text-stone-700">{weight(product.netWt)}</strong></span>
                            <span className="font-mono">Barcode: {valueOrDash(product.barcodeNo)}</span>
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                          <span className="text-sm font-bold text-stone-900 whitespace-nowrap tabular-nums">
                            {money(product.price)}
                          </span>
                          <button
                            type="button"
                            aria-label={`View ${product.itemName || 'product'} details`}
                            onClick={() => openDetails(product)}
                            title="Inspect ERP details"
                            className="p-1.5 rounded-lg text-[#8b6f4e] hover:bg-[#f4ece0] transition-colors cursor-pointer"
                          >
                            <IoEyeOutline size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            {filtered.length > 0 && (
              <div className="mt-5 rounded-xl border border-stone-200/90 overflow-hidden shadow-2xs">
                <Pagination
                  currentPage={currentPage}
                  totalPages={pageCount}
                  totalItems={filtered.length}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  onPageSizeChange={(newSize) => {
                    setPageSize(newSize);
                    setPage(1);
                  }}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                  itemLabel="products"
                  className="border-t-0"
                />
              </div>
            )}
          </div>
        )}
      </div>
      <footer className="px-4 sm:px-6 py-3.5 border-t border-stone-200/90 shrink-0 bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-stone-600">
          <span>
            <strong className="text-stone-900 font-bold">{selected.size}</strong> of{' '}
            <strong className="text-stone-900 font-bold">{products.length}</strong> products selected
          </span>
          {selectedCategory && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[11px]">
              Category: <strong className="text-stone-800">{selectedCategory}</strong>
            </span>
          )}
          {selected.size > 0 && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => setSelected(new Set())}
              className="px-2.5 py-1 rounded-lg border border-red-200/80 bg-red-50/70 text-red-600 hover:bg-red-100/70 text-[11px] font-semibold transition-colors disabled:opacity-40 cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-600 hover:bg-stone-50 disabled:opacity-40 transition-colors cursor-pointer"
            disabled={syncing}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || !!error || syncing || !selected.size}
            onClick={sync}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <IoRefreshOutline size={15} className={syncing ? 'animate-spin' : ''} />
            <span>{syncing ? 'Syncing...' : `Sync Selected (${selected.size} Products)`}</span>
          </button>
        </div>
      </footer>
          </section>
        </div>,
        document.body
      )}
      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetailId(null)}
        title="Product details"
        subtitle={detail?.groupName || undefined}
        maxWidth="max-w-lg"
      >
        {detail && (
          <div>
            {photos.length > 0 && (
              <div className="mb-4 rounded-xl bg-stone-50 p-3 border border-stone-100">
                <ProductPhoto url={photos[imageIndex]} name={detail.itemName} className="w-full max-h-[240px] object-contain rounded-lg" />
                {photos.length > 1 && (
                  <div className="flex justify-between items-center mt-2 text-xs text-stone-600">
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={() => setImageIndex((imageIndex + photos.length - 1) % photos.length)}
                      className="p-1.5 rounded-lg hover:bg-stone-200/70 cursor-pointer"
                    >
                      <IoChevronBack />
                    </button>
                    <span>{imageIndex + 1} / {photos.length}</span>
                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={() => setImageIndex((imageIndex + 1) % photos.length)}
                      className="p-1.5 rounded-lg hover:bg-stone-200/70 cursor-pointer"
                    >
                      <IoChevronForward />
                    </button>
                  </div>
                )}
              </div>
            )}
            <h4 className="text-[16px] font-bold text-stone-900 leading-relaxed mb-4">
              {detail.itemName || 'Unnamed ERP product'}
            </h4>
            <dl className="rounded-xl border border-stone-200 bg-white overflow-hidden text-[12px]">
              {[
                ['Category', detail.groupName],
                ['Metal', detail.metalName],
                ['Carat / purity code', detail.carat],
                ['ERP unique label ID', detail.uniqueLabelID],
                ['Label number', detail.labelNo],
                ['Barcode', detail.barcodeNo],
                ['Gross weight', weight(detail.grossWt)],
                ['Net weight', weight(detail.netWt)],
                ['Price', money(detail.price)],
                ['Stock', detail.inStock == null ? null : Number(detail.inStock) === 1 ? 'In stock' : 'Out of stock'],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-3 p-3 border-b last:border-0 border-stone-100">
                  <dt className="text-stone-500">{label}</dt>
                  <dd className="font-medium text-stone-900 break-words">{valueOrDash(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Modal>
    </>
  );
}
