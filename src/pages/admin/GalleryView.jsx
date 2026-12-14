import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
  HiOutlinePhotograph,
  HiOutlineEye,
  HiOutlineTrash,
  HiOutlineExternalLink,
  HiOutlineX,
  HiOutlineSparkles,
  HiOutlineCollection,
  HiOutlineTag,
  HiOutlineDeviceMobile,
  HiOutlineDesktopComputer,
  HiOutlineViewGrid,
  HiOutlineViewList,
  HiOutlineCalendar,
  HiOutlinePlus,
  HiOutlineGift,
  HiOutlinePencil,
} from 'react-icons/hi';
import { IoDiamondOutline, IoSparklesOutline, IoLayersOutline } from 'react-icons/io5';
import toast from 'react-hot-toast';
import { galleryAPI, themesAPI } from '../../api/services';
import GalleryUploadModal from '../../components/gallery/GalleryUploadModal';
import GalleryEditModal from '../../components/gallery/GalleryEditModal';
import MediaAssetPreview from '../../components/common/MediaAssetPreview';
import Dropdown from '../../components/common/Dropdown';
import PlacementSelect, { PLACEMENT_OPTIONS } from '../../components/common/PlacementSelect';
import Pagination from '../../components/common/Pagination';
import ModuleHeader from '../../components/common/ModuleHeader';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import MobileGridList from '../../components/common/MobileGridList';
import { useAdminPageSize } from '../../utils/adminPagination';
import { useConfirm } from '../../contexts/ConfirmContext';
import { DeleteActionButton, EditActionButton } from '../../components/common/RowActions';
import {
  getCachedData,
  setCachedData,
  getCachedOrFetch,
  clearRequestCache,
  isAbortError,
} from '../../utils/requestCache';

const BANNER_TYPES = [
  { key: 'all', label: 'All Media', icon: HiOutlinePhotograph },
  { key: 'herobanner', label: 'Hero Banners', icon: HiOutlineDesktopComputer },
  { key: 'collectionbanner', label: 'Collection Banners', icon: HiOutlineTag },
  { key: 'categorybanner', label: 'Category Banners', icon: HiOutlineViewGrid },
  { key: 'offerbanner', label: 'Offer Banners', icon: HiOutlineGift },
  { key: 'celebrate', label: 'Celebrate & Gifts', icon: IoDiamondOutline },
  { key: 'mobileappbanner', label: 'Mobile App', icon: HiOutlineDeviceMobile },
  { key: 'bookappointbanner', label: 'Appointments', icon: HiOutlineCalendar },
  { key: 'customizebanner', label: 'Customize Banners', icon: HiOutlineSparkles },
  { key: 'showcasebanner', label: 'Showcase Banners', icon: HiOutlineCollection },
  { key: 'asset', label: 'Media Assets', icon: HiOutlinePhotograph },
];

function getMediaDisplayInfo(item) {
  if (!item) return { fileName: 'media.jpg' };
  let fileName = item.fileName || item.name;
  const key = item.key || item.image?.key;
  if (!fileName && key) {
    fileName = key.split('/').pop();
  }
  const url = item.url || item.image?.url;
  if (!fileName && url) {
    try {
      const urlObj = new URL(url);
      fileName = urlObj.pathname.split('/').pop();
    } catch {
      fileName = url.split('/').pop()?.split('?')[0];
    }
  }
  if (!fileName || fileName.length > 40 || /^[a-f0-9-]{24,}/i.test(fileName)) {
    const cleanPlacement = (item.typeLabel || item.type || 'media').toLowerCase().replace(/[^a-z0-9]/g, '-');
    const urlExtMatch = String(url || fileName || '').split(/[?#]/)[0].match(/\.([a-z0-9]{1,10})$/i);
    const safeExt = urlExtMatch ? urlExtMatch[1].toLowerCase() : 'file';
    fileName = `${cleanPlacement}-${(item.id || item._id || '').slice(-6) || 'asset'}.${safeExt}`;
  }

  return {
    fileName,
  };
}

export default function GalleryView() {
  // ─── Data State ─────────────────────────────────────────────
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    herobanner: 0,
    collectionbanner: 0,
    categorybanner: 0,
    offerbanner: 0,
    celebrate: 0,
    mobileappbanner: 0,
    bookappointbanner: 0,
    customizebanner: 0,
    showcasebanner: 0,
    asset: 0,
  });
  const [themes, setThemes] = useState([]);
  const [uploadThemeId, setUploadThemeId] = useState('');
  const [loading, setLoading] = useState(true);

  // ─── Filter & View State ────────────────────────────────────
  const confirm = useConfirm();
  const [selectedTheme, setSelectedTheme] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedPlatform, setSelectedPlatform] = useState('all'); // 'all' | 'web' | 'mobile' | 'common'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // ─── Modals State ───────────────────────────────────────────
  const [searchParams, setSearchParams] = useSearchParams();
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [initialUploadType, setInitialUploadType] = useState('asset');
  const [previewItem, setPreviewItem] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  // ─── Pagination State ──────────────────────────────────────
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize(10);
  const [totalItems, setTotalItems] = useState(0);

  const handlePageSizeChange = (newSize) => {
    const num = Number(newSize);
    if (num > 0) {
      setPageSize(num);
      setPage(1);
    }
  };

  // ─── Fetch Themes Lookup (Only called when uploading/editing images) ────────
  const fetchThemesLookup = useCallback(async () => {
    try {
      const rawList = await getCachedOrFetch(
        'lookup:themes',
        async () => {
          const themesRes = await themesAPI.getLookup();
          return themesRes.data?.data || [];
        },
        300_000
      );
      const themeList = (Array.isArray(rawList) ? rawList : []).map((t) => ({
        ...t,
        isLive: t.isLive ?? t.status === 'active',
      }));
      setThemes(themeList);
      const active = themeList.find((t) => t.isLive);
      if (active && !uploadThemeId) {
        setUploadThemeId(active._id);
      }
      return themeList;
    } catch (err) {
      console.error('Failed to load themes lookup:', err);
      return [];
    }
  }, [uploadThemeId]);

  // ─── Auto-open Upload Modal when redirected from Theme Studio / other views ───
  useEffect(() => {
    const shouldOpen = searchParams.get('openUpload') === 'true' || searchParams.get('upload') === 'true';
    const paramTheme = searchParams.get('themeId');
    const paramType = searchParams.get('type');

    if (paramTheme) {
      setSelectedTheme(paramTheme);
      setUploadThemeId(paramTheme);
    }
    if (paramType) {
      setInitialUploadType(paramType);
    }
    if (shouldOpen) {
      fetchThemesLookup();
      setUploadModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('openUpload');
      next.delete('upload');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, fetchThemesLookup, setSearchParams]);

  const [refreshing, setRefreshing] = useState(false);
  const abortControllerRef = useRef(null);
  const hasLoadedRef = useRef(false);

  // ─── Fetch Gallery Items (With Pagination, AbortController & SWR cache) ───
  const fetchGallery = useCallback(async (targetPage = page, targetLimit = pageSize, { silent = false } = {}) => {
    if (silent) {
      clearRequestCache('gallery:');
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const cacheKey = `gallery:th=${selectedTheme}:tp=${selectedType}:pl=${selectedPlatform}:p=${targetPage}:l=${targetLimit}`;
    const cached = !silent ? getCachedData(cacheKey, 60_000) : null;

    if (cached) {
      setItems(cached.items);
      setCounts(cached.counts);
      setTotalItems(cached.total);
      hasLoadedRef.current = true;
      setLoading(false);
      setRefreshing(false);
    } else if (!silent) {
      if (hasLoadedRef.current) {
        setRefreshing(true);
        setLoading(false);
      } else {
        setLoading(true);
        setRefreshing(false);
      }
    }

    try {
      const res = await galleryAPI.getAll({
        themeId: selectedTheme,
        type: selectedType,
        platform: selectedPlatform,
        search: '',
        sortBy: 'newest',
        page: targetPage,
        limit: targetLimit,
      }, { signal: controller.signal });
      if (controller.signal.aborted) return;

      const data = res.data?.data || {};
      const rawItems = data.items || [];
      const normalizedItems = rawItems.map((item) => {
        const url = item.url || item.image?.url || '';
        const key = item.key || item.image?.key || '';
        const type = item.type || 'asset';
        const bt = BANNER_TYPES.find((b) => b.key === type);
        const typeLabel = item.typeLabel || bt?.label || type;
        const themeObj = typeof item.themeId === 'object' && item.themeId !== null ? item.themeId : null;
        const themeName = item.themeName || themeObj?.name || 'Global / Unassigned';
        const isThemeLive = item.isThemeLive !== undefined ? item.isThemeLive : (themeObj?.status === 'active');
        return {
          ...item,
          id: item.id || item._id,
          url,
          key,
          type,
          typeLabel,
          themeName,
          isThemeLive,
        };
      });
      const resolvedCounts = data.counts || {};
      const resolvedTotal = data.pagination?.totalDocs ?? data.pagination?.totalItems ?? (data.items || []).length;

      hasLoadedRef.current = true;
      setItems(normalizedItems);
      setCounts(resolvedCounts);
      setTotalItems(resolvedTotal);
      setCachedData(cacheKey, { items: normalizedItems, counts: resolvedCounts, total: resolvedTotal });

      if (data.themes && (!themes || themes.length === 0)) {
        setThemes(data.themes);
        const active = data.themes.find((t) => t.isLive);
        if (active && !uploadThemeId) {
          setUploadThemeId(active._id);
        }
      }
    } catch (err) {
      if (isAbortError(err)) return;
      console.error('Failed to fetch gallery items:', err);
      if (!cached) {
        toast.error('Could not load gallery images.');
      }
    } finally {
      if (!controller.signal.aborted && !silent) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [page, pageSize, selectedTheme, selectedType, selectedPlatform, themes, uploadThemeId]);

  const handleSelectType = (nextType) => {
    const val = nextType || 'all';
    if (val === selectedType) return;
    setSelectedType(val);
    setPage(1);
  };

  const handleSelectTheme = (nextTheme) => {
    const val = nextTheme || 'all';
    if (val === selectedTheme) return;
    setSelectedTheme(val);
    setPage(1);
  };

  const handleSelectPlatform = (nextPlatform) => {
    if (nextPlatform === selectedPlatform) return;
    setSelectedPlatform(nextPlatform);
    setPage(1);
  };

  // On mount and filter changes: ONLY call gallery get list API with pagination
  useEffect(() => {
    fetchGallery(page, pageSize);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [page, pageSize, selectedTheme, selectedType, selectedPlatform]);

  // ─── Modal Scroll Lock & ESC Key Handling ───────────────────
  useEffect(() => {
    if (uploadModalOpen || previewItem || editingItem) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          if (uploadModalOpen) setUploadModalOpen(false);
          if (previewItem) setPreviewItem(null);
          if (editingItem) setEditingItem(null);
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [uploadModalOpen, previewItem, editingItem]);

  // ─── Delete / Unassign Action ───────────────────────────────
  const handleDeleteItem = async (item) => {
    if (!item) return;
    if (String(item.id || '').startsWith('demo-')) {
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.success('Media item removed successfully.');
      return;
    }
    const isConfirmed = await confirm({
      title: 'Remove Media Item',
      message: `Are you sure you want to remove "${item.typeLabel || item.type || 'this media item'}"?\nThis image will be unassigned from its banner and theme.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await galleryAPI.deleteItem(item.id);
      toast.success('Media item removed successfully.');
      await fetchGallery(page, pageSize, { silent: true });
    } catch (err) {
      console.error('Delete failed:', err);
      toast.error(err.response?.data?.message || 'Could not delete media item.');
    }
  };

  // ─── Status Toggle ──────────────────────────────────────────
  const handleToggleStatus = async (item) => {
    try {
      const nextStatus = item.status === 'active' ? 'inactive' : 'active';
      await galleryAPI.toggleStatus(item.id);
      clearRequestCache('gallery:');
      toast.success(`${item.typeLabel || item.type || 'Media'} set to ${nextStatus}`);
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: nextStatus } : i))
      );
    } catch (err) {
      console.error('Failed to toggle status:', err);
      toast.error('Failed to update media status.');
    }
  };

  // ─── Open Edit Modal ────────────────────────────────────────
  const handleOpenEdit = (item) => {
    if (themes.length === 0) {
      fetchThemesLookup();
    }
    const rawTheme = item.themeId || item.theme;
    const resolvedThemeId =
      typeof rawTheme === 'object' && rawTheme !== null
        ? String(rawTheme._id || rawTheme.id || '')
        : (rawTheme ? String(rawTheme) : '');

    setEditingItem({
      ...item,
      themeId: resolvedThemeId || item.themeId,
    });
  };

  const handleOpenUploadModal = () => {
    if (themes.length === 0) {
      fetchThemesLookup();
    }
    setUploadModalOpen(true);
  };

  // ─── Filtered Items & Themes ────────────────────────────────
  const activeThemeObj = useMemo(() => {
    return themes.find((t) => t.isLive);
  }, [themes]);

  // ─── Common Dropdown Options ────────────────────────────────
  const filterThemeOptions = useMemo(() => {
    return [
      { value: 'all', label: 'All Website Themes' },
      ...themes.map((t) => ({
        value: String(t._id),
        label: t.isLive ? `${t.name} (Live)` : t.status ? `${t.name} (${t.status})` : t.name,
      })),
    ];
  }, [themes]);

  const modalThemeOptions = useMemo(() => {
    return [
      {
        value: '',
        label: 'Global / Unassigned Theme',
        sublabel: 'Available across all storefront themes',
      },
      ...themes.map((t) => ({
        value: String(t._id),
        label: t.name,
      })),
    ];
  }, [themes]);

  const placementTypeOptions = PLACEMENT_OPTIONS;

  const displayCounts = {
    total: counts.total ?? items.length ?? 0,
    herobanner: counts.herobanner ?? 0,
    collectionbanner: counts.collectionbanner ?? 0,
    categorybanner: counts.categorybanner ?? 0,
    offerbanner: counts.offerbanner ?? 0,
    celebrate: counts.celebrate ?? 0,
    mobileappbanner: counts.mobileappbanner ?? 0,
    bookappointbanner: counts.bookappointbanner ?? 0,
    customizebanner: counts.customizebanner ?? 0,
    showcasebanner: counts.showcasebanner ?? 0,
    asset: counts.asset ?? 0,
  };

  const effectiveItems = useMemo(() => {
    return items;
  }, [items]);

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* ─── 1. MODULE HEADER ─── */}
      <ModuleHeader
        title="Media & Theme Gallery"
        subtitle="Manage promotional banners, product imagery, and active theme media assets."
        onAdd={handleOpenUploadModal}
        addLabel="Upload Media"
        extraActions={
          <span className="inline-flex items-center gap-1.5 w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 whitespace-nowrap">
            Live: {activeThemeObj?.name || 'diwali 2026'}
          </span>
        }
      />

      {/* ─── 2. STAT CARDS ROW (Matching Jewellery Products boxes) ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
        {/* Total Media */}
        <div
          onClick={() => handleSelectType('all')}
          className={`bg-white rounded-lg border px-3 py-1.5 sm:py-2 shadow-2xs flex items-center gap-2.5 transition-all cursor-pointer ${selectedType === 'all'
            ? 'border-[#8b6f4e] ring-1 ring-[#8b6f4e]/30'
            : 'border-stone-200/90 hover:border-stone-300 hover:shadow-xs'
            }`}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#fcf5e5] text-[#b45309] border border-amber-200/50 flex items-center justify-center shrink-0">
            <IoLayersOutline className="w-3.5 h-3.5 stroke-[2]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-stone-500 truncate leading-none">Total Media</p>
            <p className="text-sm sm:text-base font-bold text-stone-900 tracking-tight mt-0.5 truncate leading-none">
              {displayCounts.total}
            </p>
          </div>
        </div>

        {/* Hero Banners */}
        <div
          onClick={() => handleSelectType('herobanner')}
          className={`bg-white rounded-lg border px-3 py-1.5 sm:py-2 shadow-2xs flex items-center gap-2.5 transition-all cursor-pointer ${selectedType === 'herobanner'
            ? 'border-[#8b6f4e] ring-1 ring-[#8b6f4e]/30'
            : 'border-stone-200/90 hover:border-stone-300 hover:shadow-xs'
            }`}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#fff1f2] text-[#e11d48] border border-rose-200/50 flex items-center justify-center shrink-0">
            <HiOutlineDesktopComputer className="w-3.5 h-3.5 stroke-[2]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-stone-500 truncate leading-none">Hero Banners</p>
            <p className="text-sm sm:text-base font-bold text-stone-900 tracking-tight mt-0.5 truncate leading-none">
              {displayCounts.herobanner}
            </p>
          </div>
        </div>

        {/* Collection Banners */}
        <div
          onClick={() => handleSelectType('collectionbanner')}
          className={`bg-white rounded-lg border px-3 py-1.5 sm:py-2 shadow-2xs flex items-center gap-2.5 transition-all cursor-pointer ${selectedType === 'collectionbanner'
            ? 'border-[#8b6f4e] ring-1 ring-[#8b6f4e]/30'
            : 'border-stone-200/90 hover:border-stone-300 hover:shadow-xs'
            }`}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#eff6ff] text-[#2563eb] border border-blue-200/50 flex items-center justify-center shrink-0">
            <HiOutlineTag className="w-3.5 h-3.5 stroke-[2]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-stone-500 truncate leading-none">Collection Banners</p>
            <p className="text-sm sm:text-base font-bold text-stone-900 tracking-tight mt-0.5 truncate leading-none">
              {displayCounts.collectionbanner}
            </p>
          </div>
        </div>

        {/* Category Banners */}
        <div
          onClick={() => handleSelectType('categorybanner')}
          className={`bg-white rounded-lg border px-3 py-1.5 sm:py-2 shadow-2xs flex items-center gap-2.5 transition-all cursor-pointer ${selectedType === 'categorybanner'
            ? 'border-[#8b6f4e] ring-1 ring-[#8b6f4e]/30'
            : 'border-stone-200/90 hover:border-stone-300 hover:shadow-xs'
            }`}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#faf5ff] text-[#9333ea] border border-purple-200/50 flex items-center justify-center shrink-0">
            <HiOutlineViewGrid className="w-3.5 h-3.5 stroke-[2]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-stone-500 truncate leading-none">Category Banners</p>
            <p className="text-sm sm:text-base font-bold text-stone-900 tracking-tight mt-0.5 truncate leading-none">
              {displayCounts.categorybanner}
            </p>
          </div>
        </div>

        {/* Offer Banners */}
        <div
          onClick={() => handleSelectType('offerbanner')}
          className={`bg-white rounded-lg border px-3 py-1.5 sm:py-2 shadow-2xs flex items-center gap-2.5 transition-all cursor-pointer ${selectedType === 'offerbanner'
            ? 'border-[#8b6f4e] ring-1 ring-[#8b6f4e]/30'
            : 'border-stone-200/90 hover:border-stone-300 hover:shadow-xs'
            }`}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#fef6ee] text-[#ea580c] border border-orange-200/50 flex items-center justify-center shrink-0">
            <HiOutlineGift className="w-3.5 h-3.5 stroke-[2]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-stone-500 truncate leading-none">Offer Banners</p>
            <p className="text-sm sm:text-base font-bold text-stone-900 tracking-tight mt-0.5 truncate leading-none">
              {displayCounts.offerbanner}
            </p>
          </div>
        </div>

        {/* Celebrate & Gifts */}
        <div
          onClick={() => handleSelectType('celebrate')}
          className={`bg-white rounded-lg border px-3 py-1.5 sm:py-2 shadow-2xs flex items-center gap-2.5 transition-all cursor-pointer ${selectedType === 'celebrate'
            ? 'border-[#8b6f4e] ring-1 ring-[#8b6f4e]/30'
            : 'border-stone-200/90 hover:border-stone-300 hover:shadow-xs'
            }`}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#effaf2] text-[#16a34a] border border-emerald-200/50 flex items-center justify-center shrink-0">
            <IoDiamondOutline className="w-3.5 h-3.5 stroke-[2]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold text-stone-500 truncate leading-none">Celebrate & Gifts</p>
            <p className="text-sm sm:text-base font-bold text-stone-900 tracking-tight mt-0.5 truncate leading-none">
              {displayCounts.celebrate}
            </p>
          </div>
        </div>
      </div>

      {/* ─── 3. FILTER & TOOLBAR (Compact Responsive Layout) ─── */}
      <div className="rounded-xl border border-stone-200/90 bg-white p-2.5 sm:p-3 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          {/* Placement + Theme Dropdowns: 2-column grid on mobile, inline on sm+ */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 sm:gap-2.5">
            {/* Placement Type Dropdown Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold sm:font-semibold uppercase sm:normal-case tracking-wider sm:tracking-normal text-stone-400 sm:text-stone-600 whitespace-nowrap">
                Placement
              </span>
              <div className="w-full sm:w-48 md:w-52">
                <PlacementSelect
                  size="sm"
                  includeAll={true}
                  allLabel="All Placements"
                  value={selectedType}
                  onChange={(val) => handleSelectType(val || 'all')}
                />
              </div>
            </div>

            {/* Theme Dropdown Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold sm:font-semibold uppercase sm:normal-case tracking-wider sm:tracking-normal text-stone-400 sm:text-stone-600 whitespace-nowrap">
                Theme
              </span>
              <div className="w-full sm:w-48 md:w-52">
                <Dropdown
                  size="sm"
                  value={selectedTheme}
                  onChange={(val) => handleSelectTheme(val || 'all')}
                  options={filterThemeOptions}
                  placeholder="All Website Themes"
                />
              </div>
            </div>
          </div>

          {/* Platform Filter + View Mode Toggle in one balanced row */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            {/* Platform Filter: All, Web, App, Common */}
            <div className="flex items-center gap-0.5 rounded-lg border border-stone-200 bg-stone-50 p-0.5 flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={() => handleSelectPlatform('all')}
                className={`flex-1 sm:flex-initial rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold transition cursor-pointer text-center ${selectedPlatform === 'all'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800'
                  }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => handleSelectPlatform('web')}
                className={`flex-1 sm:flex-initial rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold transition flex items-center justify-center gap-1 cursor-pointer ${selectedPlatform === 'web'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800'
                  }`}
              >
                <HiOutlineDesktopComputer className="h-3 w-3 shrink-0" />
                <span>Web</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectPlatform('app')}
                className={`flex-1 sm:flex-initial rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold transition flex items-center justify-center gap-1 cursor-pointer ${selectedPlatform === 'app'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800'
                  }`}
              >
                <HiOutlineDeviceMobile className="h-3 w-3 shrink-0" />
                <span>App</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectPlatform('common')}
                className={`flex-1 sm:flex-initial rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold transition flex items-center justify-center gap-1 cursor-pointer ${selectedPlatform === 'common'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800'
                  }`}
              >
                <IoSparklesOutline className="h-3 w-3 text-amber-600 shrink-0" />
                <span>Common</span>
              </button>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-0.5 shrink-0 rounded-lg border border-stone-200 bg-stone-50 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-md p-1.5 sm:p-1 transition cursor-pointer ${viewMode === 'grid' ? 'bg-white text-[#855836] shadow-2xs' : 'text-stone-400 hover:text-stone-700'
                  }`}
                title="Cards Grid View"
              >
                <HiOutlineViewGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded-md p-1.5 sm:p-1 transition cursor-pointer ${viewMode === 'list' ? 'bg-white text-[#855836] shadow-2xs' : 'text-stone-400 hover:text-stone-700'
                  }`}
                title="List / Table View"
              >
                <HiOutlineViewList className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 4. MEDIA DISPLAY GRID / LIST ─── */}
      {refreshing && (
        <div className="mb-2 h-0.5 w-full rounded-full bg-stone-200/80 overflow-hidden">
          <div className="h-full w-1/3 rounded-full bg-[#8b6f4e] animate-pulse" />
        </div>
      )}
      <div className={`transition-opacity duration-150 ${refreshing ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 shadow-2xs">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#8b6f4e] border-t-transparent"></div>
            <p className="mt-3 text-xs font-medium text-stone-500">Loading gallery images…</p>
          </div>
        ) : effectiveItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center shadow-2xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8b6f4e]/10 text-[#8b6f4e]">
              <HiOutlinePhotograph className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-stone-800">No media found</h3>
            <button
              type="button"
              onClick={handleOpenUploadModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#8b6f4e] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#785e40] transition cursor-pointer"
            >
              <HiOutlinePlus className="h-4 w-4" />
              Upload New Media
            </button>
          </div>
        ) : viewMode === 'list' ? (
          /* ─── LIST VIEW (Mobile Grid + Desktop Table) ────────────────── */
          <div className="rounded-xl border border-stone-200 bg-white shadow-2xs overflow-hidden">
            <MobileGridList
              items={effectiveItems}
              renderCard={(item) => (
                <div
                  key={item.id}
                  onClick={() => setPreviewItem(item)}
                  className="rounded-xl border border-stone-200/90 hover:border-stone-300 p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-11 w-14 overflow-hidden rounded-lg border border-stone-200 bg-stone-100 shrink-0">
                        <MediaAssetPreview
                          url={item.url}
                          name={item.key || item.url}
                          alt={item.name}
                          mode="thumb"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-900 text-xs truncate">{item.typeLabel || item.type}</p>
                        <p className="text-[10px] text-stone-400 truncate">{item.themeName || 'Global'}</p>
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                        title="Edit"
                      >
                        <HiOutlinePencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete"
                      >
                        <HiOutlineTrash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[10px]">
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 font-semibold text-stone-700 truncate">
                      {item.platform === 'common' ? 'Web & App' : item.platform === 'app' ? 'App' : 'Web'}
                    </span>
                    <span className={`rounded-md px-2 py-0.5 font-bold ${item.isThemeLive ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'
                      }`}>
                      {item.isThemeLive ? 'Live Theme' : 'Standby'}
                    </span>
                  </div>
                </div>
              )}
            />

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                    <th className="py-3 px-3 whitespace-nowrap">Preview</th>
                    <th className="py-3 px-3 whitespace-nowrap">Image Name / Banner Title</th>
                    <th className="py-3 px-3 whitespace-nowrap">Placement Type</th>
                    <th className="py-3 px-3 whitespace-nowrap">Target Platform</th>
                    <th className="py-3 px-3 whitespace-nowrap">Assigned Theme</th>
                    <th className="py-3 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-700">
                  {effectiveItems.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50/70 transition">
                      <td className="py-2.5 px-3">
                        <div
                          onClick={() => setPreviewItem(item)}
                          className="h-10 w-14 cursor-pointer overflow-hidden rounded-lg border border-stone-200 bg-stone-100 shadow-2xs group"
                        >
                          <MediaAssetPreview
                            url={item.url}
                            name={item.key || item.url}
                            alt={item.name}
                            mode="thumb"
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-stone-900">
                        <div className="flex flex-col">
                          <span className="truncate max-w-xs">{item.typeLabel || item.type}</span>
                          {item.linkedBanner?.title ? (
                            <span className="text-[10px] text-[#8b6c3a] font-medium truncate">
                              Banner: {item.linkedBanner.title}
                            </span>
                          ) : item.linkedFeatured?.title ? (
                            <span className="text-[10px] text-[#8b6c3a] font-medium truncate">
                              Celebrate: {item.linkedFeatured.title}
                            </span>
                          ) : item.categoryName ? (
                            <span className="text-[10px] text-stone-400">Category: {item.categoryName}</span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                          {item.typeLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        {item.platform === 'common' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                            <IoSparklesOutline className="h-3 w-3 text-amber-600" /> Common (Web & App)
                          </span>
                        ) : item.platform === 'app' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 border border-sky-200">
                            <HiOutlineDeviceMobile className="h-3 w-3" /> App
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                            <HiOutlineDesktopComputer className="h-3 w-3" /> Web
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${item.isThemeLive
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-stone-100 text-stone-700'
                            }`}
                        >
                          {item.themeName || 'Global'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center">
                          <ToggleSwitch
                            checked={item.status === 'active'}
                            onChange={() => handleToggleStatus(item)}
                            size="sm"
                            ariaLabel={`Set ${item.title || 'asset'} ${item.status === 'active' ? 'Inactive' : 'Active'}`}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="p-1 rounded-lg border border-[#e0e7ff] bg-[#eef2ff] text-[#4f46e5] hover:bg-[#dbeafe] hover:border-[#bfdbfe] transition cursor-pointer"
                            title="Preview Media Image"
                          >
                            <HiOutlineEye className="w-3.5 h-3.5" />
                          </button>
                          <EditActionButton
                            onClick={() => handleOpenEdit(item)}
                            title="Edit Details"
                          />
                          <DeleteActionButton
                            onClick={() => handleDeleteItem(item)}
                            title="Remove Media Item"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ─── GRID VIEW (6 items per row on desktop for larger card sizing) ─────────────── */
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-6">
            {effectiveItems.map((item) => {
              const bt = BANNER_TYPES.find((b) => b.key === item.type) || { icon: HiOutlinePhotograph };
              const Icon = bt.icon;
              const { fileName } = getMediaDisplayInfo(item);

              return (
                <div
                  key={item.id}
                  className="group relative flex flex-col justify-between rounded-lg border border-stone-200/90 bg-white shadow-2xs hover:shadow-xs transition-all overflow-hidden"
                >
                  {/* Image Media Box (16:10 aspect ratio) */}
                  <div
                    onClick={() => setPreviewItem(item)}
                    className="relative aspect-[16/10] w-full bg-stone-100 overflow-hidden cursor-pointer group/media"
                    title="Click to preview image"
                  >
                    <MediaAssetPreview
                      url={item.url}
                      name={fileName}
                      alt={fileName}
                      mode="thumb"
                      imgProps={{ loading: 'lazy' }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Hover Overlay with Eye Icon */}
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/media:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold shadow-lg">
                        <HiOutlineEye className="w-3 h-3" />
                        <span>Preview</span>
                      </span>
                    </div>

                    {/* Top-Left: Placement Badge */}
                    <div className="absolute left-1 top-1 z-10 pointer-events-none">
                      <span className="inline-flex items-center gap-0.5 rounded bg-black/65 backdrop-blur-md px-1 py-0.5 text-[8px] font-medium text-white shadow-xs">
                        <Icon className="h-2 w-2" />
                        <span>{item.typeLabel || 'Asset'}</span>
                      </span>
                    </div>

                    {/* Top-Right: Platform Badge */}
                    <div className="absolute right-1 top-1 z-10 pointer-events-none">
                      <span className="inline-flex items-center gap-0.5 rounded bg-black/65 backdrop-blur-md px-1 py-0.5 text-[8px] font-medium text-white shadow-xs">
                        {item.platform === 'common' ? (
                          <>
                            <IoSparklesOutline className="h-2 w-2 text-amber-300" />
                            <span>Common</span>
                          </>
                        ) : item.platform === 'app' ? (
                          <>
                            <HiOutlineDeviceMobile className="h-2 w-2 text-sky-300" />
                            <span>App</span>
                          </>
                        ) : (
                          <>
                            <HiOutlineDesktopComputer className="h-2 w-2 text-stone-300" />
                            <span>Web</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Card Info Content */}
                  <div className="p-2 flex flex-col justify-between flex-1">
                    <div>
                      {item.themeName ? (
                        <h4 className="text-[11px] font-bold text-stone-900 truncate" title={item.themeName}>
                          {item.themeName}
                        </h4>
                      ) : null}
                      {item.linkedBanner?.title ? (
                        <p className="mt-0.5 text-[9.5px] text-[#8b6c3a] font-semibold truncate flex items-center gap-1" title={item.linkedBanner.title}>
                          <span className="h-1 w-1 rounded-full bg-[#8b6c3a]" />
                          <span>{item.linkedBanner.title}</span>
                        </p>
                      ) : item.linkedFeatured?.title ? (
                        <p className="mt-0.5 text-[9.5px] text-[#8b6c3a] font-semibold truncate flex items-center gap-1" title={item.linkedFeatured.title}>
                          <span className="h-1 w-1 rounded-full bg-[#8b6c3a]" />
                          <span>Celebrate: {item.linkedFeatured.title}</span>
                        </p>
                      ) : item.linkedRecord?.module === 'banner' ? (
                        <p className="mt-0.5 text-[9.5px] text-[#8b6c3a] font-semibold truncate flex items-center gap-1">
                          <span className="h-1 w-1 rounded-full bg-[#8b6c3a]" />
                          <span>Banner #{String(item.linkedRecord.recordId).slice(-4)}</span>
                        </p>
                      ) : item.linkedRecord?.module === 'featured' ? (
                        <p className="mt-0.5 text-[9.5px] text-[#8b6c3a] font-semibold truncate flex items-center gap-1">
                          <span className="h-1 w-1 rounded-full bg-[#8b6c3a]" />
                          <span>Celebrate #{String(item.linkedRecord.recordId).slice(-4)}</span>
                        </p>
                      ) : item.typeLabel ? (
                        <p className="mt-0.5 text-[9.5px] text-[#8b6c3a] font-semibold truncate flex items-center gap-1">
                          <span className="h-1 w-1 rounded-full bg-[#8b6c3a]" />
                          <span>{item.typeLabel}</span>
                        </p>
                      ) : null}
                    </div>

                    {/* Action Buttons Row */}
                    <div className="mt-1.5 flex items-center justify-between gap-1.5 pt-1.5 border-t border-stone-100" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="flex-1 py-1 flex items-center justify-center rounded-md border border-[#e0e7ff] bg-[#eef2ff] text-[#4f46e5] hover:bg-[#dbeafe] hover:border-[#bfdbfe] active:scale-95 transition-all shadow-2xs cursor-pointer"
                        title="Preview Media Item"
                      >
                        <HiOutlineEye className="h-3 w-3 stroke-[2]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(item)}
                        className="flex-1 py-1 flex items-center justify-center rounded-md border border-[#dbeafe] bg-[#eff6ff] text-[#2563eb] hover:bg-[#dbeafe] hover:border-[#bfdbfe] active:scale-95 transition-all shadow-2xs cursor-pointer"
                        title="Edit Media Item"
                      >
                        <HiOutlinePencil className="h-3 w-3 stroke-[2]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item)}
                        className="flex-1 py-1 flex items-center justify-center rounded-md border border-[#fadbd8] bg-[#fdeeed] text-[#d93025] hover:bg-[#fadbd8] hover:border-[#f5b7b1] active:scale-95 transition-all shadow-2xs cursor-pointer"
                        title="Remove Media Item"
                      >
                        <HiOutlineTrash className="h-3 w-3 stroke-[2]" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── Pagination Footer ─── */}
      {!loading && totalItems > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white shadow-2xs overflow-hidden mt-3 sm:mt-4">
          <Pagination
            currentPage={page}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={(p) => setPage(p)}
            onPageSizeChange={handlePageSizeChange}
            showPageSize={true}
            itemLabel="assets"
            className="border-t-0"
          />
        </div>
      )}

      {/* ─── 5. UPLOAD & ASSIGN MODAL (MODULAR SUBCOMPONENT) ─── */}
      <GalleryUploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        defaultThemeId={selectedTheme !== 'all' ? selectedTheme : uploadThemeId}
        defaultType={initialUploadType}
        modalThemeOptions={modalThemeOptions}
        placementTypeOptions={placementTypeOptions}
        onSuccess={() => fetchGallery(page, pageSize, { silent: true })}
      />

      {/* ─── 6. IMAGE FULLSCREEN / INSPECTOR MODAL ──────────────── */}
      {previewItem &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-stone-900/80 backdrop-blur-sm animate-fadeIn"
            onClick={() => setPreviewItem(null)}
          >
            <div
              className="relative flex max-h-[90vh] w-full max-w-4xl flex-col rounded-3xl border border-stone-200 bg-white shadow-2xl overflow-hidden animate-scaleUp"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 px-4 sm:px-6 py-3.5 sm:py-4">
                <div>
                  <h3 className="text-base font-bold text-stone-900">{previewItem.typeLabel || previewItem.type}</h3>
                  <span className="text-xs text-stone-400">
                    {previewItem.typeLabel} · {previewItem.platform === 'common' ? 'Common (Web & App)' : previewItem.platform === 'app' ? 'App' : 'Web'} · Theme: {previewItem.themeName || 'Global'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-xl p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition cursor-pointer shrink-0"
                >
                  <HiOutlineX className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body: Image & Metadata */}
              <div className="flex flex-1 flex-col overflow-y-auto p-4 sm:p-6 md:flex-row gap-4 sm:gap-6">
                <div className="flex flex-1 items-center justify-center rounded-2xl bg-stone-100/70 p-4 border border-stone-200">
                  <MediaAssetPreview
                    url={previewItem.url}
                    name={previewItem.key || previewItem.url}
                    alt={previewItem.name || previewItem.typeLabel || 'Media Preview'}
                    mode="lightbox"
                    className="max-h-[60vh] max-w-full rounded-xl object-contain shadow-sm"
                  />
                </div>

                {/* Inspector Details Panel */}
                <div className="w-full md:w-80 space-y-4">
                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3 text-xs">
                    <h5 className="font-bold uppercase tracking-wider text-stone-500 text-[10px]">Image Details</h5>
                    <div>
                      <span className="font-semibold text-stone-700 block">Placement Type</span>
                      <span className="text-stone-900 font-bold">{previewItem.typeLabel}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-stone-700 block">Theme Assignment</span>
                      <span className="text-stone-900">{previewItem.themeName || 'Global / Unassigned'}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-stone-700 block">Target Platform</span>
                      <span className="text-stone-900 font-bold capitalize">
                        {previewItem.platform === 'common'
                          ? 'Common (Web & App Universal)'
                          : previewItem.platform === 'app'
                            ? 'App'
                            : 'Web'}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-stone-700 block">Status</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        Active
                      </span>
                    </div>
                    {(previewItem.linkedBanner?.title || previewItem.linkedRecord?.module === 'banner') && (
                      <div>
                        <span className="font-semibold text-stone-700 block">Linked Banner</span>
                        <span className="text-[#8b6c3a] font-bold">
                          {previewItem.linkedBanner?.title || `Banner #${String(previewItem.linkedRecord.recordId).slice(-6)}`}
                        </span>
                      </div>
                    )}
                    {(previewItem.linkedFeatured?.title || previewItem.linkedRecord?.module === 'featured') && (
                      <div>
                        <span className="font-semibold text-stone-700 block">Linked Showcase (Celebrate & Gifts)</span>
                        <span className="text-[#8b6c3a] font-bold">
                          {previewItem.linkedFeatured?.title || `Featured #${String(previewItem.linkedRecord.recordId).slice(-6)}`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions in Inspector */}
                  <div className="space-y-2">
                    <a
                      href={previewItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 transition text-center"
                    >
                      <HiOutlineExternalLink className="h-4 w-4" />
                      Open File in New Tab
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ─── 7. EDIT GALLERY ITEM MODAL (MODULAR SUBCOMPONENT) ─── */}
      <GalleryEditModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
        modalThemeOptions={modalThemeOptions}
        placementTypeOptions={placementTypeOptions}
        onSuccess={() => fetchGallery(page, pageSize, { silent: true })}
      />
    </div>
  );
}
