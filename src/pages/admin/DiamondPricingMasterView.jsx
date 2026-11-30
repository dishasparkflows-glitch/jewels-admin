import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  HiOutlinePlus,
  HiOutlineUpload,
  HiOutlineDownload,
  HiOutlineCheck,
  HiOutlineX,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Dropdown from '../../components/common/Dropdown';
import { useConfirm } from '../../contexts/ConfirmContext';
import Pagination from '../../components/common/Pagination';
import { DeleteActionButton } from '../../components/common/RowActions';
import MobileGridList from '../../components/common/MobileGridList';
import { useAdminPageSize } from '../../utils/adminPagination';
import { downloadCsv } from '../../utils/fileDownload';
import {
  getCachedData,
  setCachedData,
  clearRequestCache,
  isAbortError,
} from '../../utils/requestCache';

export default function DiamondPricingMasterView() {
  const [searchParams] = useSearchParams();
  const confirm = useConfirm();
  const fileInputRef = useRef(null);
  const tableTopRef = useRef(null);

  // Active Type & Tab State
  const [activeType, setActiveType] = useState('')
  const [activeTab, setActiveTab] = useState('center'); // 'center' | 'side'
  const [shapeFilter, setShapeFilter] = useState('');
  const [colorFilter, setColorFilter] = useState('');
  const [clarityFilter, setClarityFilter] = useState('');

  // Master attributes lookup
  const [shapesList, setShapesList] = useState([]);
  const [colorsList, setColorsList] = useState([]);
  const [claritiesList, setClaritiesList] = useState([]);
  const [typesList, setTypesList] = useState([]);
  const [masterIds, setMasterIds] = useState({ types: {}, shapes: {}, colors: {}, clarities: {} });
  const [mastersLoaded, setMastersLoaded] = useState(false);

  // Rows state for Center and Side
  const [centerRows, setCenterRows] = useState([]);
  const [sideRows, setSideRows] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const abortControllerRef = useRef(null);
  const hasLoadedTabRef = useRef({ center: false, side: false });

  // Sync initial query params if present (e.g. ?type=Lab+Grown+Diamond&shape=FANCY...)
  useEffect(() => {
    const qType = searchParams.get('type');
    const qTab = searchParams.get('tab');
    const qShape = searchParams.get('shape');
    const qColor = searchParams.get('color');
    const qClarity = searchParams.get('clarity');
    if (qType) {
      setActiveType(qType.replace(/\+/g, ' '));
    }
    if (qTab === 'side' || qTab === 'center') {
      setActiveTab(qTab);
    }
    if (qShape) setShapeFilter(qShape.toUpperCase());
    if (qColor) setColorFilter(qColor.toUpperCase());
    if (qClarity) setClarityFilter(qClarity.toUpperCase());
  }, [searchParams]);

  // Fetch Master Lookups (Shapes, Colors, Clarities, Types)
  useEffect(() => {
    const loadMasters = async () => {
      try {
        const [resTypes, resShapes, resColors, resClarities] = await Promise.allSettled([
          api.get('/diamond-types/lookup').catch(() => api.get('/diamond-types?limit=100')),
          api.get('/diamond-shapes/lookup').catch(() => api.get('/diamond-shapes?limit=100')),
          api.get('/diamond-colors/lookup').catch(() => api.get('/diamond-colors?limit=100')),
          api.get('/diamond-clarities/lookup').catch(() => api.get('/diamond-clarities?limit=100')),
        ]);

        const ids = { types: {}, shapes: {}, colors: {}, clarities: {} };

        if (resTypes.status === 'fulfilled' && resTypes.value.data?.data) {
          const items = resTypes.value.data.data.items || resTypes.value.data.data || [];
          if (Array.isArray(items)) {
            const names = items.map((i) => i.name).filter(Boolean);
            setTypesList(names);
            setActiveType((current) => names.some((name) => name.toLowerCase() === current.toLowerCase()) ? current : (names[0] || ''));
            items.forEach((i) => { if (i.name) ids.types[i.name.toLowerCase()] = i._id || i.id; });
          }
        }

        if (resShapes.status === 'fulfilled' && resShapes.value.data?.data) {
          const items = resShapes.value.data.data.items || resShapes.value.data.data || [];
          if (Array.isArray(items)) {
            setShapesList(items.map((i) => String(i.name || '').toUpperCase()).filter(Boolean));
            items.forEach((i) => { if (i.name) ids.shapes[String(i.name).toUpperCase()] = i._id || i.id; });
          }
        }

        if (resColors.status === 'fulfilled' && resColors.value.data?.data) {
          const items = resColors.value.data.data.items || resColors.value.data.data || [];
          if (Array.isArray(items)) {
            setColorsList(items.map((i) => String(i.name || '').toUpperCase()).filter(Boolean));
            items.forEach((i) => { if (i.name) ids.colors[String(i.name).toUpperCase()] = i._id || i.id; });
          }
        }

        if (resClarities.status === 'fulfilled' && resClarities.value.data?.data) {
          const items = resClarities.value.data.data.items || resClarities.value.data.data || [];
          if (Array.isArray(items)) {
            setClaritiesList(items.map((i) => String(i.name || '').toUpperCase()).filter(Boolean));
            items.forEach((i) => { if (i.name) ids.clarities[String(i.name).toUpperCase()] = i._id || i.id; });
          }
        }

        setMasterIds(ids);
      } catch (err) {
        console.warn('Masters lookup notice:', err);
      } finally {
        setMastersLoaded(true);
      }
    };

    loadMasters();
  }, []);

  // Fetch Diamond Prices from Backend API with AbortController + SWR cache
  const fetchPrices = useCallback(
    async (page = currentPage, limit = pageSize, { silent = false } = {}) => {
      if (silent) {
        clearRequestCache('diamond-prices:');
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const cacheKey = `diamond-prices:tab=${activeTab}:type=${activeType}:shape=${shapeFilter || 'all'}:color=${colorFilter || 'all'}:clarity=${clarityFilter || 'all'}:p=${page}:l=${limit}`;
      const cached = !silent ? getCachedData(cacheKey, 60_000) : null;

      if (cached) {
        if (activeTab === 'center') setCenterRows(cached.formatted);
        else setSideRows(cached.formatted);
        setServerTotal(cached.total);
        hasLoadedTabRef.current[activeTab] = true;
        setLoading(false);
        setRefreshing(false);
      } else if (!silent) {
        if (hasLoadedTabRef.current[activeTab]) {
          setRefreshing(true);
          setLoading(false);
        } else {
          setLoading(true);
          setRefreshing(false);
        }
      }

      try {
        const endpoint = activeTab === 'center' ? '/center-diamond-prices' : '/side-diamond-prices';
        const typeId = masterIds.types[activeType.toLowerCase()];
        const shapeId = shapeFilter ? masterIds.shapes[shapeFilter.toUpperCase()] : null;
        const colorId = colorFilter ? masterIds.colors[colorFilter.toUpperCase()] : null;
        const clarityId = clarityFilter ? masterIds.clarities[clarityFilter.toUpperCase()] : null;
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (typeId) params.set('diamondTypeId', typeId);
        if (shapeId) params.set('diamondShapeId', shapeId);
        if (colorId) params.set('diamondColorId', colorId);
        if (clarityId) params.set('diamondClarityId', clarityId);

        const res = await api.get(`${endpoint}?${params.toString()}`, { signal: controller.signal });
        if (controller.signal.aborted) return;

        const items = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : []);
        const total = Number(res.data?.pagination?.totalDocs ?? items.length);

        const formatted = Array.isArray(items)
          ? items.map((doc) => {
              const sName = doc.diamondShapeId?.name || doc.diamondShape || '';
              const cName = doc.diamondColorId?.name || doc.diamondColor || '';
              const clName = doc.diamondClarityId?.name || doc.diamondClarity || '';
              const tName = doc.diamondTypeId?.name || doc.diamondType || activeType;

              return {
                _id: doc._id || doc.id,
                id: doc._id || doc.id,
                type: tName,
                shape: String(sName).toUpperCase(),
                color: String(cName).toUpperCase(),
                clarity: String(clName).toUpperCase(),
                sizeFrom: doc.sizeFrom ?? '',
                sizeTo: doc.sizeTo ?? '',
                priceINR: doc.priceINR ?? '',
                priceUSD: Number(doc.priceUSD ?? 0),
              };
            })
          : [];

        hasLoadedTabRef.current[activeTab] = true;
        setServerTotal(total);
        if (activeTab === 'center') setCenterRows(formatted);
        else setSideRows(formatted);
        setCachedData(cacheKey, { formatted, total });
      } catch (err) {
        if (isAbortError(err)) return;
        console.warn(`Could not load ${activeTab} diamond prices from API:`, err);
        if (!cached) {
          setServerTotal(0);
          if (activeTab === 'center') setCenterRows([]);
          else setSideRows([]);
        }
      } finally {
        if (!controller.signal.aborted && !silent) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [activeTab, activeType, shapeFilter, colorFilter, clarityFilter, currentPage, pageSize, masterIds]
  );

  useEffect(() => {
    if (!mastersLoaded) return;
    fetchPrices(currentPage, pageSize);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [mastersLoaded, fetchPrices, currentPage, pageSize]);

  const handleTypeSelect = (type) => {
    if (type.toLowerCase() === activeType.toLowerCase()) return;
    setActiveType(type);
    setCurrentPage(1);
  };

  const handleTabSelect = (tab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleFilterSelect = useCallback((setter) => (value) => {
    setter(value || '');
    setCurrentPage(1);
  }, []);

  const handleResetFilters = () => {
    setShapeFilter('');
    setColorFilter('');
    setClarityFilter('');
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(shapeFilter || colorFilter || clarityFilter);

  // Current active rows
  const currentRows = activeTab === 'center' ? centerRows : sideRows;
  const setCurrentRows = activeTab === 'center' ? setCenterRows : setSideRows;

  // Filtered rows matching selected Diamond Type (plus fallback client filtering if master ID is unresolved)
  const filteredRows = useMemo(() => {
    const resolvedShapeId = shapeFilter ? masterIds.shapes[shapeFilter.toUpperCase()] : null;
    const resolvedColorId = colorFilter ? masterIds.colors[colorFilter.toUpperCase()] : null;
    const resolvedClarityId = clarityFilter ? masterIds.clarities[clarityFilter.toUpperCase()] : null;

    return currentRows.filter((r) => {
      if (r.type) {
        const isNatural = activeType.toLowerCase().includes('natural');
        const rowNatural = String(r.type).toLowerCase().includes('natural');
        if (isNatural !== rowNatural) return false;
      }
      if (r.isNew) return true;
      if (shapeFilter && !resolvedShapeId && r.shape !== shapeFilter.toUpperCase()) return false;
      if (colorFilter && !resolvedColorId && r.color !== colorFilter.toUpperCase()) return false;
      if (clarityFilter && !resolvedClarityId && r.clarity !== clarityFilter.toUpperCase()) return false;
      return true;
    });
  }, [currentRows, activeType, shapeFilter, colorFilter, clarityFilter, masterIds]);

  const filterConfigs = useMemo(
    () => [
      {
        key: 'shape',
        value: shapeFilter,
        onChange: handleFilterSelect(setShapeFilter),
        allLabel: 'All Shapes',
        items: shapesList,
        widthClass: 'w-32 sm:w-36',
      },
      {
        key: 'color',
        value: colorFilter,
        onChange: handleFilterSelect(setColorFilter),
        allLabel: 'All Colors',
        items: colorsList,
        widthClass: 'w-28 sm:w-32',
      },
      {
        key: 'clarity',
        value: clarityFilter,
        onChange: handleFilterSelect(setClarityFilter),
        allLabel: 'All Clarities',
        items: claritiesList,
        widthClass: 'w-28 sm:w-32',
      },
    ],
    [shapeFilter, colorFilter, clarityFilter, shapesList, colorsList, claritiesList, handleFilterSelect]
  );

  // Update a single cell in the table
  const handleUpdateRow = (id, field, value) => {
    setCurrentRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  // Add a new row to the top of the table
  const handleAddRow = () => {
    const newId = `new_${Date.now()}`;
    const newRecord = {
      id: newId,
      _id: newId,
      type: activeType,
      shape: shapeFilter || 'FANCY',
      color: colorFilter || 'D-E',
      clarity: clarityFilter || 'VS',
      sizeFrom: '',
      sizeTo: '',
      priceINR: '',
      isNew: true,
    };

    setCurrentRows((prev) => [newRecord, ...prev]);
    toast.success('New diamond rate row added');
    setTimeout(() => {
      tableTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  // Delete a row from the table
  const handleDeleteRow = async (id, shape, color, clarity) => {
    const ok = await confirm({
      title: 'Delete Diamond Rate',
      message: `Are you sure you want to delete rate for ${shape} / ${color} / ${clarity}?`,
      confirmText: 'Delete',
      cancelText: 'Keep',
      type: 'danger',
    });
    if (!ok) return;

    setCurrentRows((prev) => prev.filter((r) => r.id !== id));

    // If persisted on server, trigger backend delete
    if (!String(id).startsWith('new_')) {
      try {
        const endpoint = activeTab === 'center' ? '/center-diamond-prices' : '/side-diamond-prices';
        await api.delete(`${endpoint}/${id}`);
        clearRequestCache('diamond-prices:');
      } catch (err) {
        console.warn('Backend delete error (ignorable if offline):', err);
      }
    }
    toast.success('Diamond rate removed');
  };

  // Export current table to Excel / CSV
  const handleExportExcel = () => {
    if (filteredRows.length === 0) {
      toast.error('No rows available to export');
      return;
    }

    const headers = ['SHAPE', 'COLOR', 'CLARITY', 'SIZE FROM', 'SIZE TO', 'INR PRICE PER CARAT (₹)'];
    const rowsCsv = filteredRows.map((r) => [
      `"${r.shape || 'ROUND'}"`,
      `"${r.color || 'D-E'}"`,
      `"${r.clarity || 'VS'}"`,
      r.sizeFrom ?? 0.3,
      r.sizeTo ?? 1.49,
      r.priceINR ?? 20000,
    ]);

    const fileName = `Diamond_Pricing_Master_${activeTab === 'center' ? 'Center_Diamond' : 'Side_Diamond'}_${activeType.replace(/\s+/g, '_')}.csv`;
    downloadCsv(headers, rowsCsv, fileName);

    toast.success(`Exported ${filteredRows.length} rows to Excel/CSV successfully!`);
  };

  // Upload Excel / CSV file handler
  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const typeId = masterIds.types[activeType.toLowerCase()];
    if (!typeId) {
      toast.error('Could not identify the selected diamond type. Please reload and try again.');
      event.target.value = '';
      return;
    }
    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      toast.error('Please select an .xlsx or .csv file');
      event.target.value = '';
      return;
    }

    try {
      setUploadingFile(true);
      const endpoint = activeTab === 'center' ? '/center-diamond-prices' : '/side-diamond-prices';
      const response = await api.post(
        `${endpoint}/import?diamondTypeId=${encodeURIComponent(typeId)}&filename=${encodeURIComponent(file.name)}`,
        file,
        { headers: { 'Content-Type': 'application/octet-stream' } }
      );
      const count = response.data?.data?.count ?? 0;
      toast.success(`Imported and saved ${count} ${activeTab} diamond price rows`);
      setCurrentPage(1);
      await fetchPrices(1, pageSize, { silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Failed to import Excel file');
    } finally {
      setUploadingFile(false);
      event.target.value = '';
    }
  };

  // Save Master Handler: Persists all rows to the backend API
  const handleSaveMaster = async () => {
    try {
      setSaving(true);
      const endpoint = activeTab === 'center' ? '/center-diamond-prices' : '/side-diamond-prices';

      // Prepare payload with resolved ObjectIds or names
      const payloadItems = currentRows.map((r) => {
        const shapeId = masterIds.shapes[String(r.shape).toUpperCase()] || r.shape;
        const colorId = masterIds.colors[String(r.color).toUpperCase()] || r.color;
        const clarityId = masterIds.clarities[String(r.clarity).toUpperCase()] || r.clarity;
        const typeId = masterIds.types[String(r.type || activeType).toLowerCase()] || r.type || activeType;

        return {
          _id: String(r.id).startsWith('new_') ? undefined : r._id || r.id,
          diamondTypeId: typeId,
          diamondShapeId: shapeId,
          diamondColorId: colorId,
          diamondClarityId: clarityId,
          sizeFrom: Number(r.sizeFrom) || 0,
          sizeTo: Number(r.sizeTo) || 0,
          priceINR: Number(r.priceINR) || 0,
          priceUSD: Number(r.priceUSD) || 0,
        };
      });

      // Try bulk save endpoint first
      try {
        await api.post(`${endpoint}/bulk`, { items: payloadItems });
      } catch (bulkErr) {
        console.warn('Bulk endpoint fallback to individual creates/updates:', bulkErr);
        // Fallback: update existing and create new
        await Promise.allSettled(
          payloadItems.map((item) =>
            item._id
              ? api.put(`${endpoint}/${item._id}`, item)
              : api.post(endpoint, item)
          )
        );
      }

      toast.success(`${activeTab === 'center' ? 'Center' : 'Side'} Diamond Pricing Master saved successfully!`);
      fetchPrices(currentPage, pageSize, { silent: true });
    } catch (err) {
      console.error('Failed to save master:', err);
      toast.error('Error saving diamond pricing master');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-12 font-sans animate-fadeIn">
      {/* Hidden File Input for Excel/CSV Upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".csv,.xlsx"
        className="hidden"
      />

      {/* Top Header & Action Buttons */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 font-serif">
            Diamond Pricing Master
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Configure rates per carat for center and side stones.
          </p>
        </div>

        {/* 4 Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          {/* 1. Add Row */}
          <button
            type="button"
            onClick={handleAddRow}
            className="h-9 px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 hover:border-stone-300 text-stone-700 text-xs font-semibold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <HiOutlinePlus className="w-4 h-4 stroke-2" />
            <span>Add Row</span>
          </button>

          {/* 2. Upload Excel */}
          <button
            type="button"
            data-upload-trigger="true"
            onClick={handleUploadClick}
            disabled={uploadingFile}
            className="h-9 px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 hover:border-stone-300 text-stone-700 text-xs font-semibold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
            title="Import .xlsx or .csv and save to the database. Blank clarity cells are treated as SI."
          >
            <HiOutlineUpload className="w-4 h-4 stroke-2 text-[#8b6f4e]" />
            <span>{uploadingFile ? 'Importing…' : 'Upload Excel'}</span>
          </button>

          {/* 3. Export Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="h-9 px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 hover:border-stone-300 text-stone-700 text-xs font-semibold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
            title="Export rates to Excel / CSV"
          >
            <HiOutlineDownload className="w-4 h-4 stroke-2 text-[#8b6f4e]" />
            <span>Export Excel</span>
          </button>

          {/* 4. Save Master */}
          <button
            type="button"
            onClick={handleSaveMaster}
            disabled={saving}
            className="h-9 px-5 rounded-xl bg-[#8b6f4e] hover:bg-[#785e42] text-white text-xs font-bold tracking-wider uppercase transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {saving ? (
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <HiOutlineCheck className="w-4 h-4 stroke-2" />
            )}
            <span>Save Master</span>
          </button>
        </div>
      </div>

      {/* Unified Controls Bar: Diamond Type + Center/Side Switch + Filters + Total */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-3.5 sm:p-4 shadow-2xs space-y-3">
        {/* Top Row: Diamond Type Selector Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
          <div className="flex flex-wrap items-center gap-2">
            {typesList.map((type) => {
              const isSelected = activeType.toLowerCase() === type.toLowerCase();
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleTypeSelect(type)}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#8b6f4e] text-white shadow-xs'
                      : 'bg-stone-50 border border-stone-200/80 text-stone-700 hover:bg-white hover:border-stone-300'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>

          {/* Total Rows Indicator */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200/80 text-[11px] font-bold uppercase tracking-wider text-stone-600 whitespace-nowrap">
            <span>Total Rows:</span>
            <span className="text-stone-900 font-extrabold">{serverTotal}</span>
          </div>
        </div>

        {/* Bottom Row: Segmented Switch (Center/Side) + Shape/Color/Clarity Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div className="bg-stone-100/90 p-1 rounded-xl inline-flex items-center gap-1 border border-stone-200/70">
            <button
              type="button"
              onClick={() => handleTabSelect('center')}
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'center'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900 font-semibold'
              }`}
            >
              Center Diamond
            </button>
            <button
              type="button"
              onClick={() => handleTabSelect('side')}
              className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'side'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-900 font-semibold'
              }`}
            >
              Side Diamond
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {filterConfigs.map((filter) => (
              <div key={filter.key} className={filter.widthClass}>
                <Dropdown
                  size="sm"
                  portal
                  autoMenuWidth
                  value={filter.value}
                  onChange={filter.onChange}
                  options={[
                    { value: '', label: filter.allLabel },
                    ...filter.items.map((item) => ({ value: item, label: item })),
                  ]}
                  buttonClassName={`w-full h-9 px-3 rounded-xl border text-xs font-semibold shadow-2xs transition-colors ${
                    filter.value
                      ? 'bg-[#faf6f0] border-[#8b6f4e] text-[#8b6f4e]'
                      : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
                  }`}
                  menuClassName="z-50"
                />
              </div>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Clear shape, color, and clarity filters"
                className="h-9 px-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-500 hover:text-stone-800 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <HiOutlineX className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Diamond Pricing Master Table (Mobile Grid + Desktop Table) */}
      <div ref={tableTopRef} className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden relative">
        {refreshing && (
          <div className="h-0.5 w-full bg-stone-200/70 overflow-hidden">
            <div className="h-full w-1/3 rounded-full bg-[#8b6f4e] animate-pulse" />
          </div>
        )}
        <div className={`transition-opacity duration-150 ${refreshing ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
        <MobileGridList
          loading={loading}
          loadingText="Loading diamond rates from API..."
          isEmpty={filteredRows.length === 0}
          emptyText={
            hasActiveFilters
              ? 'No diamond rates match the selected filters.'
              : 'No diamond rates found. Click "+ Add Row" or "Upload Excel" to configure prices.'
          }
          items={filteredRows}
          renderCard={(row, index) => (
            <div
              key={row.id}
              className="rounded-xl border border-stone-200/90 p-3.5 bg-white shadow-2xs space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-stone-500">
                  #{String((currentPage - 1) * pageSize + index + 1).padStart(2, '0')}
                </span>
                <DeleteActionButton
                  onClick={() => handleDeleteRow(row.id)}
                  title="Delete Row"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">Shape</label>
                  <Dropdown
                    size="sm"
                    value={row.shape || 'FANCY'}
                    onChange={(val) => handleUpdateRow(row.id, 'shape', val)}
                    options={shapesList}
                    buttonClassName="h-9 w-full px-2.5 text-xs font-bold uppercase rounded-xl bg-stone-50/70 border-stone-200 text-stone-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">Color</label>
                  <Dropdown
                    size="sm"
                    value={row.color || 'D-E'}
                    onChange={(val) => handleUpdateRow(row.id, 'color', val)}
                    options={colorsList}
                    buttonClassName="h-9 w-full px-2.5 text-xs font-bold uppercase rounded-xl bg-stone-50/70 border-stone-200 text-stone-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">Clarity</label>
                  <Dropdown
                    size="sm"
                    value={row.clarity || 'VS'}
                    onChange={(val) => handleUpdateRow(row.id, 'clarity', val)}
                    options={claritiesList}
                    buttonClassName="h-9 w-full px-2.5 text-xs font-bold uppercase rounded-xl bg-stone-50/70 border-stone-200 text-stone-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">INR / Carat</label>
                  <input
                    type="number"
                    value={row.price ?? ''}
                    onChange={(e) => handleUpdateRow(row.id, 'price', e.target.value)}
                    placeholder="Price"
                    className="w-full h-9 px-2.5 text-xs font-bold rounded-xl border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
              </div>

              <div className="pt-1">
                <label className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">Size Range (Carat)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="From"
                    value={row.sizeFrom ?? ''}
                    onChange={(e) => handleUpdateRow(row.id, 'sizeFrom', e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg border border-stone-200 bg-stone-50/60 focus:outline-none focus:border-[#8b6f4e]"
                  />
                  <span className="text-stone-400 text-xs">–</span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="To"
                    value={row.sizeTo ?? ''}
                    onChange={(e) => handleUpdateRow(row.id, 'sizeTo', e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg border border-stone-200 bg-stone-50/60 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
              </div>
            </div>
          )}
        />

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead>
              <tr className="border-b border-stone-200 bg-[#faf8f5] text-[10.5px] font-bold text-stone-600 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-16 text-center font-bold whitespace-nowrap">SR NO</th>
                <th className="py-3.5 px-4 min-w-[160px] font-bold">SHAPE</th>
                <th className="py-3.5 px-4 min-w-[140px] font-bold">COLOR</th>
                <th className="py-3.5 px-4 min-w-[140px] font-bold">CLARITY</th>
                <th className="py-3.5 px-4 min-w-[220px] font-bold">SIZE RANGE (CT)</th>
                <th className="py-3.5 px-4 min-w-[200px] font-bold">INR PRICE PER CARAT (₹)</th>
                <th className="py-3.5 px-4 w-16 text-center font-bold">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    <div className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-[#8b6f4e] border-t-transparent rounded-full animate-spin" />
                      <span>Loading diamond rates from API...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    <p className="font-semibold text-stone-700 mb-1">
                      {hasActiveFilters ? 'No matching diamond rates found' : 'No diamond rates found'}
                    </p>
                    <p className="text-xs">
                      {hasActiveFilters
                        ? 'Try adjusting or resetting the Shape, Color, or Clarity filters.'
                        : 'Click "+ Add Row" or "Upload Excel" to configure prices.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, index) => (
                  <tr key={row.id} className="hover:bg-[#fdfbf8] transition-colors group">
                    {/* # Index */}
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-md bg-stone-100/80 text-[11px] font-mono font-semibold text-stone-500">
                        {String((currentPage - 1) * pageSize + index + 1).padStart(2, '0')}
                      </span>
                    </td>

                    {/* SHAPE Dropdown */}
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <Dropdown
                        size="sm"
                        value={row.shape || 'FANCY'}
                        onChange={(val) => handleUpdateRow(row.id, 'shape', val)}
                        options={shapesList}
                        buttonClassName="h-9 px-3 text-xs font-semibold uppercase rounded-xl bg-white border-stone-200/90 hover:border-stone-300 text-stone-800 shadow-2xs"
                      />
                    </td>

                    {/* COLOR Dropdown */}
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <Dropdown
                        size="sm"
                        value={row.color || 'D-E'}
                        onChange={(val) => handleUpdateRow(row.id, 'color', val)}
                        options={colorsList}
                        buttonClassName="h-9 px-3 text-xs font-semibold uppercase rounded-xl bg-white border-stone-200/90 hover:border-stone-300 text-stone-800 shadow-2xs"
                      />
                    </td>

                    {/* CLARITY Dropdown */}
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <Dropdown
                        size="sm"
                        value={row.clarity || 'VS'}
                        onChange={(val) => handleUpdateRow(row.id, 'clarity', val)}
                        options={claritiesList}
                        buttonClassName="h-9 px-3 text-xs font-semibold uppercase rounded-xl bg-white border-stone-200/90 hover:border-stone-300 text-stone-800 shadow-2xs"
                      />
                    </td>

                    {/* SIZE RANGE (From - To) */}
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="From"
                          value={row.sizeFrom ?? ''}
                          onChange={(e) => handleUpdateRow(row.id, 'sizeFrom', e.target.value)}
                          className="w-22 h-9 px-3 text-center text-xs font-semibold tabular-nums text-stone-800 rounded-xl bg-white border border-stone-200/90 hover:border-stone-300 focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 focus:outline-none transition-all shadow-2xs"
                        />
                        <span className="text-stone-400 font-semibold">–</span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="To"
                          value={row.sizeTo ?? ''}
                          onChange={(e) => handleUpdateRow(row.id, 'sizeTo', e.target.value)}
                          className="w-22 h-9 px-3 text-center text-xs font-semibold tabular-nums text-stone-800 rounded-xl bg-white border border-stone-200/90 hover:border-stone-300 focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 focus:outline-none transition-all shadow-2xs"
                        />
                      </div>
                    </td>

                    {/* INR PRICE PER CARAT */}
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="relative max-w-[200px]">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                          ₹
                        </span>
                        <input
                          type="number"
                          placeholder="Rate (INR)"
                          value={row.priceINR ?? ''}
                          onChange={(e) => handleUpdateRow(row.id, 'priceINR', e.target.value)}
                          className="w-full h-9 pl-8 pr-3 text-xs font-bold tabular-nums text-stone-900 rounded-xl bg-white border border-stone-200/90 hover:border-stone-300 focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 focus:outline-none transition-all shadow-2xs"
                        />
                      </div>
                    </td>

                    {/* Delete Action */}
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      <DeleteActionButton
                        onClick={() => handleDeleteRow(row.id, row.shape, row.color, row.clarity)}
                        title="Delete Rate"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={serverTotal}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
          itemLabel="diamond rates"
        />

        {/* Bottom Action Bar */}
        <div className="p-3 bg-stone-50/60 border-t border-stone-200/80 flex items-center justify-between">
          <button
            type="button"
            onClick={handleAddRow}
            className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 hover:text-[#8b6f4e] text-xs font-semibold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <HiOutlinePlus className="w-4 h-4 stroke-2 text-[#8b6f4e]" />
            <span>Add Row</span>
          </button>
          <span className="text-[11px] font-semibold text-stone-400">
            Total {serverTotal} diamond rate {serverTotal === 1 ? 'row' : 'rows'}
          </span>
        </div>
        </div>
      </div>
    </div>
  );
}
