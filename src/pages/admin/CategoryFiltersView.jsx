import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  HiOutlineChevronDown,
  HiOutlineCheck,
  HiOutlineChevronUp,
  HiOutlinePencilAlt,
  HiOutlineX,
  HiOutlineSearch,
  HiOutlineChevronRight,
  HiOutlineFilter,
  HiOutlinePlus,
} from 'react-icons/hi';
import api from '../../api/axios';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import ModuleHeader from '../../components/common/ModuleHeader';
import { DeleteActionButton } from '../../components/common/RowActions';
import { SrNoBadge } from '../../components/common/TableSrNo';

const isPriceRangeFilter = (flt) =>
  flt?.type === 'range' || flt?.filterId === 'price-range' || flt?.key === 'price';

const formatPriceRangePreview = (min, max) => {
  const hasMin = min !== '' && min !== null && min !== undefined;
  const hasMax = max !== '' && max !== null && max !== undefined;
  const fmt = (val) => `₹${Number(val).toLocaleString('en-IN')}`;
  if (!hasMin && hasMax) return `Below ${fmt(max)}`;
  if (hasMin && !hasMax) return `Above ${fmt(min)}`;
  if (hasMin && hasMax) return `${fmt(min)} - ${fmt(max)}`;
  return 'Enter min or max';
};

export default function CategoryFiltersView() {
  const [filters, setFilters] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState(null);
  const [filterSearch, setFilterSearch] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Master filter title inline editing
  const [editingFilterTitle, setEditingFilterTitle] = useState(false);
  const [tempFilterTitle, setTempFilterTitle] = useState('');
  const [savingFilterTitle, setSavingFilterTitle] = useState(false);

  // Category custom title inline editing
  const [editTitleId, setEditTitleId] = useState(null);
  const [tempTitle, setTempTitle] = useState('');

  // Price range presets state + quick-add bar
  const [priceRangesDraft, setPriceRangesDraft] = useState([]);
  const [savedPriceRangesSnapshot, setSavedPriceRangesSnapshot] = useState('[]');
  const [quickRange, setQuickRange] = useState({ label: '', min: '', max: '' });
  const [savingPriceRanges, setSavingPriceRanges] = useState(false);
  const [activeRangeTab, setActiveRangeTab] = useState('ranges'); // 'ranges' | 'categories'

  // Sync draft price ranges whenever selectedFilter changes
  useEffect(() => {
    if (isPriceRangeFilter(selectedFilter)) {
      const list = Array.isArray(selectedFilter.priceRanges) ? selectedFilter.priceRanges : [];
      const normalized = list.map((r) => ({
        _id: r._id,
        label: r.label || '',
        min: r.min === null || r.min === undefined ? '' : String(r.min),
        max: r.max === null || r.max === undefined ? '' : String(r.max),
      }));
      setPriceRangesDraft(normalized);
      setSavedPriceRangesSnapshot(JSON.stringify(normalized));
    } else {
      setPriceRangesDraft([]);
      setSavedPriceRangesSnapshot('[]');
    }
    setEditingFilterTitle(false);
    setEditTitleId(null);
    setCategorySearch('');
  }, [selectedFilter]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setEditTitleId(null);
        setEditingFilterTitle(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Load All Filters along with Category configurations
  const loadFiltersData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/filters/admin/all');
      const items = res.data?.data || [];
      setFilters(items);

      if (items.length > 0) {
        setSelectedFilter((prev) => {
          if (prev) {
            const found = items.find((f) => f.filterId === prev.filterId);
            if (found) return found;
          }
          return items[0];
        });
      }
    } catch (err) {
      console.error('Failed to load filters:', err);
      toast.error('Failed to load filters configuration');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiltersData();
  }, []);

  // Persist category changes for the currently selected filter
  const saveCategoryChanges = async (updatedCategories, successMsg = 'Category settings updated') => {
    if (!selectedFilter) return;
    try {
      const payload = {
        categories: updatedCategories.map((c, i) => ({
          categoryId: c.categoryId,
          categorySlug: c.categorySlug,
          enabled: c.enabled !== false,
          order: i + 1,
          customTitle: c.customTitle || undefined,
        })),
      };

      await api.put(`/filters/${selectedFilter.filterId}/categories`, payload);
      toast.success(successMsg, { id: 'category-filter-save', duration: 1500 });

      setFilters((prev) =>
        prev.map((f) =>
          f.filterId === selectedFilter.filterId ? { ...f, categories: updatedCategories } : f
        )
      );
      setSelectedFilter((prev) => ({ ...prev, categories: updatedCategories }));
    } catch (err) {
      console.error('Failed to save category filter settings:', err);
      toast.error('Failed to update category filter settings');
    }
  };

  // Toggle filter enabled/disabled for a specific category
  const handleToggleCategory = (categoryId) => {
    if (!selectedFilter?.categories) return;
    const nextCategories = selectedFilter.categories.map((c) =>
      c.categoryId === categoryId ? { ...c, enabled: !c.enabled } : c
    );
    saveCategoryChanges(nextCategories, 'Category visibility updated');
  };

  // Bulk enable / disable all categories for selected filter
  const handleBulkToggleCategories = (enabledVal) => {
    if (!selectedFilter?.categories?.length) return;
    const nextCategories = selectedFilter.categories.map((c) => ({
      ...c,
      enabled: enabledVal,
    }));
    saveCategoryChanges(
      nextCategories,
      enabledVal ? 'Enabled across all categories' : 'Hidden across all categories'
    );
  };

  // Save master filter title
  const handleSaveMasterFilterTitle = async () => {
    if (!selectedFilter) return;
    const trimmed = tempFilterTitle.trim();
    if (!trimmed) {
      toast.error('Filter title cannot be empty');
      return;
    }
    if (trimmed === selectedFilter.title) {
      setEditingFilterTitle(false);
      return;
    }
    try {
      setSavingFilterTitle(true);
      await api.put(`/filters/${selectedFilter.filterId}`, { title: trimmed });
      setFilters((prev) =>
        prev.map((f) => (f.filterId === selectedFilter.filterId ? { ...f, title: trimmed } : f))
      );
      setSelectedFilter((prev) => ({ ...prev, title: trimmed }));
      setEditingFilterTitle(false);
      toast.success('Filter title updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update filter title');
    } finally {
      setSavingFilterTitle(false);
    }
  };

  // Toggle master filter status (active / inactive)
  const handleToggleFilterStatus = async (e, flt) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    const isCurrentlyActive =
      flt.status === 'active' || (flt.status !== 'inactive' && flt.enabled !== false);
    const nextStatus = isCurrentlyActive ? 'inactive' : 'active';

    setFilters((prev) =>
      prev.map((f) =>
        f.filterId === flt.filterId
          ? { ...f, status: nextStatus, enabled: nextStatus === 'active' }
          : f
      )
    );
    if (selectedFilter?.filterId === flt.filterId) {
      setSelectedFilter((prev) => ({
        ...prev,
        status: nextStatus,
        enabled: nextStatus === 'active',
      }));
    }

    try {
      await api.put(`/filters/${flt.filterId}`, { status: nextStatus });
      toast.success(`Filter "${flt.title}" set to ${nextStatus}`, {
        id: `filter-status-${flt.filterId}`,
        duration: 1500,
      });
    } catch (err) {
      console.error('Failed to update filter status:', err);
      toast.error('Failed to update filter status');
      loadFiltersData();
    }
  };

  // Move filter order up / down in the sidebar
  const handleMoveFilterOrder = async (e, index, direction) => {
    e.stopPropagation();
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= filters.length) return;

    const next = [...filters];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;

    const reindexed = next.map((f, i) => ({ ...f, order: i + 1 }));
    setFilters(reindexed);

    try {
      await api.put('/filters/admin/reorder', {
        filterIds: reindexed.map((f) => f.filterId),
      });
      toast.success('Filter order updated', { id: 'filter-reorder', duration: 1500 });
    } catch (err) {
      console.error('Failed to reorder filters:', err);
      toast.error('Failed to update filter order');
      loadFiltersData();
    }
  };

  // Reorder categories
  const handleMoveOrder = (index, direction) => {
    if (!selectedFilter?.categories) return;
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= selectedFilter.categories.length) return;

    const next = [...selectedFilter.categories];
    const temp = next[index];
    next[index] = next[newIndex];
    next[newIndex] = temp;
    const reindexed = next.map((c, i) => ({ ...c, order: i + 1 }));
    saveCategoryChanges(reindexed, 'Category display order updated');
  };

  // Save custom title for a category
  const handleSaveTitle = (categoryId) => {
    if (!selectedFilter?.categories) return;
    const nextCategories = selectedFilter.categories.map((c) =>
      c.categoryId === categoryId ? { ...c, customTitle: tempTitle.trim() } : c
    );
    saveCategoryChanges(nextCategories, 'Category display title updated');
    setEditTitleId(null);
    setTempTitle('');
  };

  // Price Range Preset handlers
  const handleAddPriceRange = () => {
    setPriceRangesDraft((prev) => [...prev, { label: '', min: '', max: '' }]);
  };

  const handleQuickAddRange = (e) => {
    e.preventDefault();
    const hasMin = quickRange.min !== '' && quickRange.min !== null && quickRange.min !== undefined;
    const hasMax = quickRange.max !== '' && quickRange.max !== null && quickRange.max !== undefined;
    if (!hasMin && !hasMax) {
      toast.error('Enter at least a Min or Max price');
      return;
    }
    const minVal = hasMin ? Number(quickRange.min) : null;
    const maxVal = hasMax ? Number(quickRange.max) : null;
    if ((minVal !== null && minVal < 0) || (maxVal !== null && maxVal < 0)) {
      toast.error('Price cannot be negative');
      return;
    }
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      toast.error('Max price must be greater than or equal to Min price');
      return;
    }

    setPriceRangesDraft((prev) => [
      ...prev,
      {
        label: quickRange.label.trim(),
        min: hasMin ? String(minVal) : '',
        max: hasMax ? String(maxVal) : '',
      },
    ]);
    setQuickRange({ label: '', min: '', max: '' });
  };

  const handleUpdatePriceRangeField = (index, field, value) => {
    setPriceRangesDraft((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemovePriceRange = (index) => {
    setPriceRangesDraft((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMovePriceRange = (index, direction) => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= priceRangesDraft.length) return;
    setPriceRangesDraft((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSavePriceRanges = async () => {
    if (!selectedFilter) return;

    const cleaned = [];
    for (let i = 0; i < priceRangesDraft.length; i += 1) {
      const row = priceRangesDraft[i];
      const hasMin = row.min !== '' && row.min !== null && row.min !== undefined;
      const hasMax = row.max !== '' && row.max !== null && row.max !== undefined;
      const minVal = hasMin ? Number(row.min) : null;
      const maxVal = hasMax ? Number(row.max) : null;

      if (!hasMin && !hasMax) {
        toast.error(`Range #${i + 1}: enter at least a Min or Max price`);
        return;
      }
      if ((minVal !== null && minVal < 0) || (maxVal !== null && maxVal < 0)) {
        toast.error(`Range #${i + 1}: price cannot be negative`);
        return;
      }
      if (minVal !== null && maxVal !== null && minVal > maxVal) {
        toast.error(`Range #${i + 1}: Max price must be greater than or equal to Min price`);
        return;
      }

      cleaned.push({
        ...(row._id ? { _id: row._id } : {}),
        label: String(row.label || '').trim(),
        min: minVal,
        max: maxVal,
        order: i + 1,
      });
    }

    try {
      setSavingPriceRanges(true);
      const res = await api.put(`/filters/${selectedFilter.filterId}`, {
        priceRanges: cleaned,
      });
      const savedRanges = res.data?.data?.priceRanges ?? cleaned;
      setFilters((prev) =>
        prev.map((f) =>
          f.filterId === selectedFilter.filterId ? { ...f, priceRanges: savedRanges } : f
        )
      );
      setSelectedFilter((prev) =>
        prev?.filterId === selectedFilter.filterId ? { ...prev, priceRanges: savedRanges } : prev
      );
      toast.success('Price range options saved', { id: 'price-ranges-save' });
    } catch (err) {
      console.error('Failed to save price ranges:', err);
      toast.error(err.response?.data?.message || 'Failed to save price ranges');
    } finally {
      setSavingPriceRanges(false);
    }
  };

  // Derived collections
  const filteredFilters = useMemo(() => {
    const q = filterSearch.toLowerCase().trim();
    if (!q) return filters;
    return filters.filter(
      (f) =>
        (f.title || '').toLowerCase().includes(q) ||
        (f.key || '').toLowerCase().includes(q)
    );
  }, [filters, filterSearch]);

  const categoriesForSelectedFilter = selectedFilter?.categories || [];
  const filteredCategoriesForSelected = useMemo(() => {
    const q = categorySearch.toLowerCase().trim();
    if (!q) return categoriesForSelectedFilter;
    return categoriesForSelectedFilter.filter(
      (c) =>
        (c.customTitle || '').toLowerCase().includes(q) ||
        (c.categoryName || '').toLowerCase().includes(q) ||
        (c.categorySlug || '').toLowerCase().includes(q)
    );
  }, [categoriesForSelectedFilter, categorySearch]);

  const enabledCategoryCount = categoriesForSelectedFilter.filter((c) => c.enabled).length;
  const isRangeSelected = isPriceRangeFilter(selectedFilter);
  const isSelectedActive =
    selectedFilter?.status === 'active' ||
    (selectedFilter?.status !== 'inactive' && selectedFilter?.enabled !== false);
  const hasUnsavedRanges =
    isRangeSelected && JSON.stringify(priceRangesDraft) !== savedPriceRangesSnapshot;

  return (
    <div className="space-y-5 animate-fadeIn pb-12">
      <ModuleHeader
        title="Category Filters"
        subtitle="Control filter order, category visibility, custom headings, and price brackets across storefront shop pages."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── Left Sidebar: Filters List ── */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-1.5 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <HiOutlineFilter
                style={{ color: 'var(--theme-primary, #8c6b45)' }}
                className="w-4 h-4"
              />
              <h2 className="text-sm font-bold tracking-tight text-stone-900">Storefront Filters</h2>
            </div>
            <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full font-mono">
              {filters.length}
            </span>
          </div>

          <div className="relative">
            <HiOutlineSearch className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search filters..."
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 pl-9 pr-8 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)] focus:bg-white transition-all"
            />
            {filterSearch && (
              <button
                type="button"
                onClick={() => setFilterSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <HiOutlineX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-1.5 max-h-[660px] overflow-y-auto pr-0.5">
            {loading ? (
              <div className="py-10 text-center text-xs text-stone-400">Loading filters…</div>
            ) : filteredFilters.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">No filters found.</div>
            ) : (
              filteredFilters.map((flt, idx) => {
                const isSelected = selectedFilter?.filterId === flt.filterId;
                const activeCatsCount = (flt.categories || []).filter((c) => c.enabled).length;
                const isFltActive =
                  flt.status === 'active' || (flt.status !== 'inactive' && flt.enabled !== false);

                return (
                  <div
                    key={flt.filterId}
                    onClick={() => setSelectedFilter(flt)}
                    style={
                      isSelected
                        ? {
                            borderColor: 'color-mix(in srgb, var(--theme-primary, #8c6b45) 35%, white)',
                            backgroundColor: 'color-mix(in srgb, var(--theme-primary, #8c6b45) 7%, white)',
                          }
                        : undefined
                    }
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-all cursor-pointer border ${
                      isSelected
                        ? 'text-stone-900 shadow-2xs'
                        : 'border-stone-100 hover:border-stone-200 hover:bg-stone-50/80 text-stone-700'
                    } ${!isFltActive ? 'opacity-65' : ''}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--theme-primary, #8c6b45)',
                                borderColor: 'var(--theme-primary, #8c6b45)',
                              }
                            : undefined
                        }
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                          isSelected
                            ? 'text-white'
                            : 'bg-stone-100 border-stone-200/90 text-stone-700'
                        }`}
                      >
                        {idx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <span className="truncate block font-semibold text-stone-900">
                          {flt.title}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`text-[9.5px] font-mono font-bold px-1.5 py-0.2 rounded uppercase ${
                              flt.type === 'range'
                                ? 'bg-[#EBF3FB] text-[#2F73B8]'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {flt.type}
                          </span>
                          <span className="text-[10.5px] text-stone-400 truncate">
                            {activeCatsCount}/{(flt.categories || []).length} cats
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-1">
                      <ToggleSwitch
                        checked={isFltActive}
                        onChange={() => handleToggleFilterStatus(null, flt)}
                        size="xs"
                        stopPropagation={true}
                        ariaLabel={`Toggle status for ${flt.title}`}
                      />

                      {!filterSearch && (
                        <div className="flex flex-col items-center">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => handleMoveFilterOrder(e, idx, 'up')}
                            title="Move order up"
                            className="p-0.5 text-stone-400 hover:text-[var(--theme-primary,#8c6b45)] rounded disabled:opacity-20 transition cursor-pointer"
                          >
                            <HiOutlineChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === filters.length - 1}
                            onClick={(e) => handleMoveFilterOrder(e, idx, 'down')}
                            title="Move order down"
                            className="p-0.5 text-stone-400 hover:text-[var(--theme-primary,#8c6b45)] rounded disabled:opacity-20 transition cursor-pointer"
                          >
                            <HiOutlineChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <HiOutlineChevronRight
                        style={isSelected ? { color: 'var(--theme-primary, #8c6b45)' } : undefined}
                        className={`w-4 h-4 shrink-0 ${isSelected ? '' : 'text-stone-300'}`}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* ── Right Workspace ── */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {selectedFilter && (
            <>
              {/* Active Filter Summary Header Card */}
              <div className="rounded-2xl border border-stone-200/90 bg-white p-4 sm:px-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {editingFilterTitle ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={tempFilterTitle}
                          onChange={(e) => setTempFilterTitle(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveMasterFilterTitle()}
                          autoFocus
                          className="h-8 px-2.5 text-sm font-bold text-stone-900 rounded-lg border border-[var(--theme-primary,#8c6b45)] outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingFilterTitle}
                          onClick={handleSaveMasterFilterTitle}
                          style={{ backgroundColor: 'var(--theme-primary, #8c6b45)' }}
                          className="p-1.5 rounded-lg text-white hover:brightness-95 cursor-pointer"
                          title="Save title"
                        >
                          <HiOutlineCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingFilterTitle(false)}
                          className="p-1.5 rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200 cursor-pointer"
                          title="Cancel"
                        >
                          <HiOutlineX className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <h2 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight truncate">
                          {selectedFilter.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setTempFilterTitle(selectedFilter.title || '');
                            setEditingFilterTitle(true);
                          }}
                          className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                          title="Rename filter heading"
                        >
                          <HiOutlinePencilAlt className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase bg-stone-100 text-stone-600 border border-stone-200/70">
                      {selectedFilter.type}
                    </span>
                    <span className="text-[11px] font-semibold text-stone-600 bg-stone-50 border border-stone-200/70 px-2.5 py-0.5 rounded-full">
                      {enabledCategoryCount} of {categoriesForSelectedFilter.length} Categories Enabled
                    </span>
                    {isRangeSelected && (
                      <span className="text-[11px] font-semibold text-[#2F73B8] bg-[#EBF3FB] border border-[#cde0f5] px-2.5 py-0.5 rounded-full">
                        {priceRangesDraft.length} Price {priceRangesDraft.length === 1 ? 'Bracket' : 'Brackets'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-1.5 shrink-0">
                  <ToggleSwitch
                    checked={isSelectedActive}
                    onChange={() => handleToggleFilterStatus(null, selectedFilter)}
                    size="md"
                    ariaLabel="Toggle selected filter visibility"
                  />
                  <span className={`text-xs font-semibold ${isSelectedActive ? 'text-emerald-700' : 'text-stone-500'}`}>
                    {isSelectedActive ? 'Active on Storefront' : 'Hidden Globally'}
                  </span>
                </div>
              </div>

              {/* Tab Switcher when Price Range filter is selected so Categories are never buried off-screen */}
              {isRangeSelected && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-200/90 p-1 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setActiveRangeTab('ranges')}
                      style={
                        activeRangeTab === 'ranges'
                          ? { backgroundColor: 'var(--theme-primary, #8c6b45)', color: '#ffffff' }
                          : undefined
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                        activeRangeTab === 'ranges'
                          ? 'shadow-2xs'
                          : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                      }`}
                    >
                      <span>Price Range Presets ({priceRangesDraft.length})</span>
                      {hasUnsavedRanges && (
                        <span className="w-2 h-2 rounded-full bg-amber-400" title="Unsaved changes" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveRangeTab('categories')}
                      style={
                        activeRangeTab === 'categories'
                          ? { backgroundColor: 'var(--theme-primary, #8c6b45)', color: '#ffffff' }
                          : undefined
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeRangeTab === 'categories'
                          ? 'shadow-2xs'
                          : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                      }`}
                    >
                      Category Availability ({enabledCategoryCount}/{categoriesForSelectedFilter.length})
                    </button>
                  </div>
                </div>
              )}

              {/* ── Price Range Presets Panel (Compact Table + Quick Add Bar) ── */}
              {isRangeSelected && activeRangeTab === 'ranges' && (
                <div className="bg-white rounded-2xl shadow-xs border border-stone-200/90 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5 border-b border-stone-100 bg-[#FCFBF9]">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-stone-900">Price Range Brackets</h3>
                        {hasUnsavedRanges && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            Unsaved Changes
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-400 mt-0.5">
                        Leave Min blank for &quot;Below Max&quot; or Max blank for &quot;Above Min&quot;. Click Save Ranges when done.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAddPriceRange}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 transition-colors cursor-pointer"
                      >
                        <HiOutlinePlus className="w-3.5 h-3.5" />
                        <span>Add Empty Row</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSavePriceRanges}
                        disabled={savingPriceRanges}
                        style={{ backgroundColor: 'var(--theme-primary, #8c6b45)' }}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl hover:brightness-95 disabled:opacity-50 text-xs font-bold text-white shadow-2xs transition-all cursor-pointer"
                      >
                        <HiOutlineCheck className="w-3.5 h-3.5" />
                        <span>{savingPriceRanges ? 'Saving...' : 'Save Ranges'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick-Add Bar for adding a bracket in one step */}
                  <form
                    onSubmit={handleQuickAddRange}
                    className="p-3.5 sm:px-5 bg-stone-50/60 border-b border-stone-100 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        value={quickRange.label}
                        onChange={(e) => setQuickRange((prev) => ({ ...prev, label: e.target.value }))}
                        placeholder="Quick label (optional, auto-formats)"
                        className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)]"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={quickRange.min}
                        onChange={(e) => setQuickRange((prev) => ({ ...prev, min: e.target.value }))}
                        placeholder="Min Price ₹ (empty = Below)"
                        className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)]"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={quickRange.max}
                        onChange={(e) => setQuickRange((prev) => ({ ...prev, max: e.target.value }))}
                        placeholder="Max Price ₹ (empty = Above)"
                        className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        style={{ backgroundColor: 'var(--theme-primary, #8c6b45)' }}
                        className="w-full h-9 px-3 rounded-lg text-xs font-semibold text-white hover:brightness-95 transition-all cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <HiOutlinePlus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </form>

                  {/* Compact Table Header + Rows */}
                  {priceRangesDraft.length === 0 ? (
                    <div className="py-10 px-4 text-center text-xs text-stone-400">
                      No price brackets added yet. Use the quick-add bar above to create brackets.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                            <th className="py-2.5 px-3 text-center w-12">#</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Storefront Preview</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Display Label (Optional)</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Min Price (₹)</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Max Price (₹)</th>
                            <th className="py-2.5 px-3 text-right w-24">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-xs">
                          {priceRangesDraft.map((row, idx) => {
                            const previewText =
                              row.label?.trim() || formatPriceRangePreview(row.min, row.max);
                            return (
                              <tr key={row._id || `range-${idx}`} className="hover:bg-stone-50/60">
                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                  <SrNoBadge value={idx + 1} />
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-stone-100 text-stone-800 text-[11px] font-semibold">
                                    {previewText}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 min-w-[170px]">
                                  <input
                                    type="text"
                                    value={row.label}
                                    onChange={(e) => handleUpdatePriceRangeField(idx, 'label', e.target.value)}
                                    placeholder={formatPriceRangePreview(row.min, row.max)}
                                    className="w-full h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)]"
                                  />
                                </td>
                                <td className="py-2.5 px-3 w-36">
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={row.min}
                                    onChange={(e) => handleUpdatePriceRangeField(idx, 'min', e.target.value)}
                                    placeholder="Below"
                                    className="w-full h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)]"
                                  />
                                </td>
                                <td className="py-2.5 px-3 w-36">
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={row.max}
                                    onChange={(e) => handleUpdatePriceRangeField(idx, 'max', e.target.value)}
                                    placeholder="Above"
                                    className="w-full h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)]"
                                  />
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => handleMovePriceRange(idx, 'up')}
                                      title="Move up"
                                      className="p-1 text-stone-400 hover:text-[var(--theme-primary,#8c6b45)] disabled:opacity-25 cursor-pointer"
                                    >
                                      <HiOutlineChevronUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === priceRangesDraft.length - 1}
                                      onClick={() => handleMovePriceRange(idx, 'down')}
                                      title="Move down"
                                      className="p-1 text-stone-400 hover:text-[var(--theme-primary,#8c6b45)] disabled:opacity-25 cursor-pointer"
                                    >
                                      <HiOutlineChevronDown className="w-3.5 h-3.5" />
                                    </button>
                                    <DeleteActionButton
                                      onClick={() => handleRemovePriceRange(idx)}
                                      title="Remove range"
                                    />
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ── Category Availability Panel (Shown directly for checkbox filters, or via tab for Price Range) ── */}
              {(!isRangeSelected || activeRangeTab === 'categories') && (
                <div className="bg-white rounded-2xl shadow-xs border border-stone-200/90 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5 border-b border-stone-100 bg-[#FCFBF9]">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">
                        Category Availability &amp; Custom Headings
                      </h3>
                      <p className="text-xs text-stone-400 mt-0.5">
                        Toggle visibility, reorder priority, or customize how &quot;{selectedFilter.title}&quot; displays per category.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {categoriesForSelectedFilter.length > 0 && (
                        <>
                          <div className="relative">
                            <HiOutlineSearch className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={categorySearch}
                              onChange={(e) => setCategorySearch(e.target.value)}
                              placeholder="Filter categories..."
                              className="h-8 w-40 rounded-lg border border-stone-200 bg-white pl-8 pr-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#8c6b45)]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleBulkToggleCategories(true)}
                            className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-[11px] font-semibold text-emerald-700 transition-colors cursor-pointer"
                          >
                            Enable All
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBulkToggleCategories(false)}
                            className="h-8 px-2.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-[11px] font-semibold text-stone-600 transition-colors cursor-pointer"
                          >
                            Disable All
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {loading ? (
                    <div className="py-16 text-center text-xs text-stone-400 space-y-2">
                      <div className="w-6 h-6 border-2 border-[var(--theme-primary,#8c6b45)] border-t-transparent rounded-full animate-spin mx-auto" />
                      <span>Loading category configurations…</span>
                    </div>
                  ) : filteredCategoriesForSelected.length === 0 ? (
                    <div className="py-12 text-center text-xs text-stone-400">
                      {categorySearch ? 'No matching categories found.' : 'No categories available.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {filteredCategoriesForSelected.map((cat, index) => {
                        const actualIndex = categoriesForSelectedFilter.findIndex(
                          (item) => item.categoryId === cat.categoryId
                        );
                        const isFirst = actualIndex === 0;
                        const isLast = actualIndex === categoriesForSelectedFilter.length - 1;

                        return (
                          <div
                            key={cat.categoryId}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-4 sm:px-5 transition-colors bg-white hover:bg-stone-50/60"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span className="w-7 h-7 rounded-lg bg-stone-50 border border-stone-200/80 flex items-center justify-center text-xs font-mono font-bold text-stone-700 shrink-0">
                                {actualIndex >= 0 ? actualIndex + 1 : index + 1}
                              </span>

                              <div className="min-w-0 flex-1">
                                {editTitleId === cat.categoryId ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={tempTitle}
                                      onChange={(e) => setTempTitle(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle(cat.categoryId)}
                                      className="h-8 px-2.5 text-xs font-bold rounded-lg border border-[var(--theme-primary,#8c6b45)] outline-none"
                                      autoFocus
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleSaveTitle(cat.categoryId)}
                                      style={{ backgroundColor: 'var(--theme-primary, #8c6b45)' }}
                                      className="p-1.5 rounded-lg text-white hover:brightness-95 cursor-pointer"
                                    >
                                      <HiOutlineCheck className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditTitleId(null)}
                                      className="p-1.5 rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200 cursor-pointer"
                                    >
                                      <HiOutlineX className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-xs sm:text-[13.5px] text-stone-900 tracking-tight truncate">
                                        {cat.customTitle || cat.categoryName}
                                      </span>
                                      {cat.customTitle && cat.customTitle !== cat.categoryName && (
                                        <span className="text-[10.5px] text-stone-400">
                                          (Original: {cat.categoryName})
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 sm:shrink-0">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  cat.enabled
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-stone-100 text-stone-500'
                                }`}
                              >
                                {cat.enabled ? 'Visible' : 'Hidden'}
                              </span>

                              <ToggleSwitch
                                checked={cat.enabled}
                                onChange={() => handleToggleCategory(cat.categoryId)}
                                size="sm"
                                ariaLabel={`Toggle ${cat.categoryName} filter`}
                              />

                              <button
                                type="button"
                                onClick={() => {
                                  setEditTitleId(cat.categoryId);
                                  setTempTitle(cat.customTitle || cat.categoryName);
                                }}
                                title="Customize heading for this category"
                                className="p-1.5 rounded-lg border border-stone-200/80 text-stone-500 hover:text-stone-900 hover:bg-stone-50 transition-colors cursor-pointer"
                              >
                                <HiOutlinePencilAlt className="w-3.5 h-3.5" />
                              </button>

                              {!categorySearch && (
                                <div className="inline-flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={() => handleMoveOrder(actualIndex, 'up')}
                                    title="Move Up"
                                    className="p-1 rounded-lg text-stone-400 hover:text-[var(--theme-primary,#8c6b45)] hover:bg-stone-100 disabled:opacity-25 cursor-pointer"
                                  >
                                    <HiOutlineChevronUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={() => handleMoveOrder(actualIndex, 'down')}
                                    title="Move Down"
                                    className="p-1 rounded-lg text-stone-400 hover:text-[var(--theme-primary,#8c6b45)] hover:bg-stone-100 disabled:opacity-25 cursor-pointer"
                                  >
                                    <HiOutlineChevronDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
