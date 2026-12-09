import { createPortal } from "react-dom";
import ThemeImageField from '../../components/common/ThemeImageField';
import { savePendingThemeMedia } from '../../utils/savePendingThemeMedia';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { preloadRoute } from '../../utils/routeLoaders';
import {
  getCachedData,
  setCachedData,
  clearRequestCache,
  isAbortError,
} from '../../utils/requestCache';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineRefresh,
  HiOutlineEye,
  HiOutlinePencil,
  HiOutlineX,
  HiOutlineUpload,
  HiOutlinePhotograph,
  HiOutlineSparkles,
  HiOutlineExternalLink,
  HiOutlineFolder,
} from 'react-icons/hi';
import { useTheme } from '../../contexts/ThemeContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import Pagination from '../../components/common/Pagination';
import usePagination from '../../hooks/usePagination';
import { useAdminPageSize } from '../../utils/adminPagination';
import { useConfirm } from '../../contexts/ConfirmContext';
import ModuleHeader from '../../components/common/ModuleHeader';
import TableSrNo from '../../components/common/TableSrNo';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import RowActions, { EditActionButton, DeleteActionButton } from '../../components/common/RowActions';
import Dropdown from '../../components/common/Dropdown';
import useCategoryLookup from '../../hooks/useCategoryLookup';
import OrnateSyncModal from '../../components/common/OrnateSyncModal';
import SecretRecomputeModal from '../../components/modals/SecretRecomputeModal';
import { deleteUploadedFile, uploadWithPresignedUrl, formatBytes } from '../../utils/uploadWithPresignedUrl';
import { getMediaUrl } from '../../utils/imageUrl';
import { openProductPreview } from '../../utils/productPreview';
import { fetchNextOrder } from '../../utils/nextOrder';
import { useImagePreview } from '../../contexts/ImagePreviewContext';

const routeMap = {
  // ─── 1. Catalog Products ──────────────────────────
  '/catalog/jewelry-products': {
    endpoint: '/products?productType=gold',
    listEndpoint: '/products/admin-list?productType=gold',
    title: 'Jewellery Products',
    singularTitle: 'Jewellery Product',
    fields: [
      { name: 'title', label: 'Product Title', type: 'text', required: true },
      { name: 'sku', label: 'SKU Code', type: 'text', required: true },
      { name: 'price', label: 'Retail Price (₹)', type: 'number', required: true },
    ],
  },
  '/catalog/silver-products': {
    endpoint: '/products?productType=silver',
    listEndpoint: '/products/admin-list?productType=silver',
    title: 'Silver Products',
    fields: [
      { name: 'title', label: 'Product Title', type: 'text', required: true },
      { name: 'sku', label: 'SKU Code', type: 'text', required: true },
      { name: 'price', label: 'Retail Price (₹)', type: 'number', required: true },
    ],
  },
  '/catalog/categories': {
    endpoint: '/categories',
    title: 'Categories',
    singularTitle: 'Category',
    fields: [
      { name: 'name', label: 'Category Name', type: 'text', required: true, placeholder: 'e.g. Rings, Necklaces' },
      { name: 'type', label: 'Category Type', type: 'select', default: 'category', options: [{ value: 'category', label: 'Category' }, { value: 'collection', label: 'Collection' }] },
      { name: 'order', label: 'Display Order', type: 'number', default: 0, placeholder: '0' },
      { name: 'icon', label: 'Icon', type: 'icon', placeholder: 'Upload Icon' },
      { name: 'banner', label: 'Banner', type: 'banner', placeholder: 'Upload Banner' },
    ],
  },
};

const DynamicModuleView = () => {
  const confirm = useConfirm();
  const { openImagePreview } = useImagePreview();
  const { currentTheme } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const config = routeMap[pathname] || {
    endpoint: pathname,
    title: pathname.split('/').filter(Boolean).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' '),
  };

  const singleName =
    config.singularTitle ||
    (config.title.endsWith('ies')
      ? config.title.slice(0, -3) + 'y'
      : config.title.replace(/s$/, ''));

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(null);
  const [serverMaxOrder, setServerMaxOrder] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [categoryModalTab, setCategoryModalTab] = useState('details');

  const abortControllerRef = useRef(null);
  const activePathnameRef = useRef(pathname);
  const loadedEndpointRef = useRef(null);

  const getProductCategories = (row) => {
    if (Array.isArray(row?.categoryNames) && row.categoryNames.length > 0) {
      return row.categoryNames;
    }
    const source = Array.isArray(row?.categories) && row.categories.length > 0
      ? row.categories
      : Array.isArray(row?.categoryIds)
        ? row.categoryIds
        : [];
    return source
      .map((c) => (typeof c === 'object' && c !== null ? (c.name || c.title || '') : ''))
      .filter(Boolean);
  };

  const formatCreatedAtParts = (row) => {
    const raw = row?.meta?.createdAt || row?.createdAt;
    if (!raw) return null;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return null;
    return {
      date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
    };
  };
  const [viewingRecord, setViewingRecord] = useState(null);
  const [formData, setFormData] = useState({});
  const [pendingThemeImages, setPendingThemeImages] = useState({});
  const [saving, setSaving] = useState(false);
  const [isOrnateSyncModalOpen, setIsOrnateSyncModalOpen] = useState(false);
  const [isSecretRecomputeModalOpen, setIsSecretRecomputeModalOpen] = useState(false);
  const titleClickTimestampsRef = useRef([]);
  const [lookupData, setLookupData] = useState({}); // { fieldName: [{ value, label }] }
  const [uploadingField, setUploadingField] = useState(null);

  const isCategoryPage = pathname === '/catalog/categories' || config.endpoint === '/categories';
  const isJewelryOrSilverPage = pathname.includes('jewelry-products') || pathname.includes('silver-products');

  // Category filter state for Jewellery & Silver product lists
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [categoryCounts, setCategoryCounts] = useState({});
  const [totalCatalogProducts, setTotalCatalogProducts] = useState(null);
  const { categoryOptions, loading: categoryLookupLoading } = useCategoryLookup({
    enabled: isJewelryOrSilverPage,
  });

  const categoryFilterOptions = useMemo(() => {
    const allCount = totalCatalogProducts !== null ? totalCatalogProducts : serverTotal;
    const baseOption = {
      value: 'all',
      label: allCount !== null ? `All Categories (${allCount})` : 'All Categories',
      badge: allCount !== null ? String(allCount) : undefined,
    };

    const mapped = (Array.isArray(categoryOptions) ? categoryOptions : []).map((opt) => {
      if (opt.isHeader) return opt;
      const count = categoryCounts[String(opt.value)] ?? 0;
      return {
        ...opt,
        rawLabel: opt.label,
        label: `${opt.label} (${count})`,
        badge: undefined,
      };
    });

    return [baseOption, ...mapped];
  }, [categoryOptions, categoryCounts, totalCatalogProducts, serverTotal]);

  const selectedCategoryInfo = useMemo(() => {
    if (!categoryFilter || categoryFilter === 'all') return null;
    const matched = (Array.isArray(categoryOptions) ? categoryOptions : []).find(
      (opt) => !opt.isHeader && String(opt.value) === String(categoryFilter)
    );
    const count =
      categoryCounts[String(categoryFilter)] ??
      (serverTotal !== null ? serverTotal : 0);
    return {
      name: matched?.label || 'Selected Category',
      count,
    };
  }, [categoryFilter, categoryOptions, categoryCounts, serverTotal]);

  // Promo Banner state for category modules
  const [uploadingBannerIndex, setUploadingBannerIndex] = useState(null);
  const bannerFileInputRefs = useRef({});
  const nextOrderReqRef = useRef(0);

  const handleOpenAdd = () => {
    if (pathname === '/catalog/jewelry-products' || pathname.includes('jewelry-products')) {
      navigate('/catalog/jewelry-products/add');
    } else if (pathname === '/catalog/silver-products' || pathname.includes('silver-products')) {
      navigate('/catalog/silver-products/add');
    } else if (pathname === '/catalog/ornate-products' || pathname.includes('ornate-products')) {
      navigate('/catalog/ornate-products/add');
    } else {
      setEditingRecord(null);
      const defaults = isCategoryPage
        ? {
          promoBanners: [],
          status: 'active',
          themeId: '',
          type: 'category',
          order: 0,
          sizeChart: '',
          sizeChartKey: '',
          iconKey: '',
          bannerKey: '',
          sizingConfig: [
            {
              _isNew: true,
              sizeType: '',
              isScalable: false,
              sizeLabel: 'Size',
              baseSize: 7.0,
              stepSize: 1.0,
              percentPerStep: 2.5,
            },
          ],
        }
        : {};
      setPendingThemeImages({});
      (config.fields || []).forEach((f) => {
        if (f.default !== undefined) defaults[f.name] = f.default;
      });
      if (isCategoryPage) {
        const itemsMaxOrder = items.reduce((max, item) => {
          const ord = Number(item?.order);
          return Number.isFinite(ord) && ord > max ? ord : max;
        }, 0);
        const hasAllRows = !search.trim() && (serverTotal === null || items.length >= serverTotal);
        const lastOrder = hasAllRows
          ? itemsMaxOrder
          : Math.max(itemsMaxOrder, Number(serverMaxOrder) || 0);
        defaults.order = lastOrder + 1;
      }
      setFormData(defaults);
      setUploadingBannerIndex(null);
      setCategoryModalTab('details');
      setIsModalOpen(true);

      if (isCategoryPage) {
        const reqId = ++nextOrderReqRef.current;
        fetchNextOrder('categories', {}, defaults.order).then((nextOrder) => {
          if (nextOrderReqRef.current !== reqId) return;
          setFormData((prev) => ({ ...prev, order: nextOrder }));
        });
      }
    }
  };

  const handleOpenEdit = (row) => {
    nextOrderReqRef.current += 1;
    setEditingRecord(row);
    setCategoryModalTab('details');
    const initial = {};
    if (isCategoryPage) {
      initial.status = row.status ?? 'active';
      initial.themeId = row.themeId?._id || row.themeId || '';
      initial.type = row.type || 'category';
      initial.order = row.order !== undefined && row.order !== null ? Number(row.order) : 0;

      const rawRules = Array.isArray(row.sizingConfig)
        ? row.sizingConfig
        : row.sizingConfig && typeof row.sizingConfig === 'object'
          ? [row.sizingConfig]
          : [];

      const lowerCatName = String(row.name || '').toLowerCase();
      const isRing = lowerCatName.includes('ring') && !lowerCatName.includes('earring');
      const isBangle = lowerCatName.includes('bangle');
      const isNecklace = lowerCatName.includes('necklace');
      const isBracelet = !isBangle && lowerCatName.includes('bracelet');

      initial.sizingConfig =
        rawRules.length > 0
          ? rawRules.map((cfg) => ({
            ...(cfg._id ? { _id: cfg._id } : {}),
            sizeType: cfg.sizeType || '',
            isScalable: Boolean(cfg.isScalable),
            sizeLabel: cfg.sizeLabel || 'Size',
            baseSize: cfg.baseSize !== undefined ? Number(cfg.baseSize) : 7.0,
            stepSize: cfg.stepSize !== undefined ? Number(cfg.stepSize) : 1.0,
            percentPerStep: cfg.percentPerStep !== undefined ? Number(cfg.percentPerStep) : 2.5,
          }))
          : [
            {
              _isNew: true,
              sizeType: isRing ? 'Ring' : isBangle ? 'Bangle' : isBracelet ? 'Bracelet' : isNecklace ? 'Necklace' : '',
              isScalable: Boolean(isRing || isBangle || isBracelet || isNecklace),
              sizeLabel: isRing ? 'Size (US)' : isBangle ? 'Bangle Size' : (isBracelet || isNecklace) ? 'Length (Inch)' : 'Size',
              baseSize: isBangle ? 2.4 : isNecklace ? 16.0 : 7.0,
              stepSize: isBangle ? 0.2 : isNecklace ? 2.0 : isBracelet ? 0.5 : 1.0,
              percentPerStep: isBangle ? 4.0 : isNecklace ? 10.0 : isBracelet ? 3.0 : 2.5,
            },
          ];
    }
    if (config.fields) {
      config.fields.forEach((f) => {
        let val = row[f.name];
        if (val && typeof val === 'object' && val.url !== undefined) {
          val = val.url || '';
        }
        initial[f.name] = val !== undefined ? val : (f.default || '');
      });
    }
    if (row.name && initial.name === undefined) initial.name = row.name;
    if (row.type && initial.type === undefined) initial.type = row.type;
    if (row.icon !== undefined) {
      initial.icon = typeof row.icon === 'object' ? (row.icon?.url || '') : (row.icon || '');
      initial.iconKey = typeof row.icon === 'object' ? (row.icon?.key || '') : '';
    }
    if (row.banner !== undefined) {
      initial.banner = typeof row.banner === 'object' ? (row.banner?.url || '') : (row.banner || '');
      initial.bannerKey = typeof row.banner === 'object' ? (row.banner?.key || '') : '';
    }
    if (row.sizeChart !== undefined) {
      initial.sizeChart = typeof row.sizeChart === 'object' ? (row.sizeChart?.url || '') : (row.sizeChart || '');
      initial.sizeChartKey = typeof row.sizeChart === 'object' ? (row.sizeChart?.key || '') : '';
    }
    if (Array.isArray(row.promoBanners)) {
      initial.promoBanners = row.promoBanners.map((b, idx) => ({
        _id: b._id,
        title: b.title || '',
        image: typeof b.image === 'object' ? { url: b.image?.url || '', key: b.image?.key || '' } : { url: b.image || '', key: '' },
        imageUrl: typeof b.image === 'object' ? (b.image?.url || '') : (b.image || ''),
        order: b.order ?? idx + 1,
      }));
    } else if (isCategoryPage) {
      initial.promoBanners = [];
    }
    setUploadingBannerIndex(null);
    setPendingThemeImages({});
    setFormData(initial);
    setIsModalOpen(true);
  };

  const handleAddBannerBox = () => {
    setFormData((prev) => {
      const currentList = Array.isArray(prev.promoBanners) ? [...prev.promoBanners] : [];
      currentList.push({
        title: '',
        image: { url: '', key: '' },
        imageUrl: '',
        order: currentList.length + 1,
      });
      return { ...prev, promoBanners: currentList };
    });
  };

  const handleUploadBannerImageAtIndex = async (index, file) => {
    if (!file) return;
    const localPreview = URL.createObjectURL(file);
    setFormData((prev) => {
      const currentList = Array.isArray(prev.promoBanners) ? [...prev.promoBanners] : [];
      if (currentList[index]) {
        currentList[index] = {
          ...currentList[index],
          imageUrl: localPreview,
          image: { ...(currentList[index].image || {}), url: localPreview },
        };
      }
      return { ...prev, promoBanners: currentList };
    });

    try {
      setUploadingBannerIndex(index);
      toast.loading('Uploading banner image...', { id: 'promo-banner-upload' });
      const upload = await uploadWithPresignedUrl(file, 'banners');
      const { url, fileUrl, key, wasCompressed, savingsPercent } = upload;
      const finalUrl = url || fileUrl || '';
      setFormData((prev) => {
        const currentList = Array.isArray(prev.promoBanners) ? [...prev.promoBanners] : [];
        if (currentList[index]) {
          currentList[index] = {
            ...currentList[index],
            imageUrl: finalUrl,
            image: { url: finalUrl, key: key || '' },
          };
        }
        return { ...prev, promoBanners: currentList };
      });
      const successMsg = wasCompressed && savingsPercent > 0
        ? `Promo banner uploaded! (Optimized -${savingsPercent}%)`
        : 'Promo banner image uploaded!';
      toast.success(successMsg, { id: 'promo-banner-upload' });
    } catch (err) {
      toast.error(`Image upload failed: ${err.message}`, { id: 'promo-banner-upload' });
    } finally {
      URL.revokeObjectURL(localPreview);
      setUploadingBannerIndex((prev) => (prev === index ? null : prev));
    }
  };

  const handleUpdateBannerTitle = (index, newTitle) => {
    setFormData((prev) => {
      const currentList = Array.isArray(prev.promoBanners) ? [...prev.promoBanners] : [];
      if (currentList[index]) {
        currentList[index] = { ...currentList[index], title: newTitle };
      }
      return { ...prev, promoBanners: currentList };
    });
  };

  const handleDeletePromoBannerItem = async (index) => {
    const bannerToRemove = (Array.isArray(formData.promoBanners) ? formData.promoBanners : [])[index];
    try {
      await deleteUploadedFile(bannerToRemove?.image || bannerToRemove?.imageUrl);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Could not delete banner image from storage');
      return;
    }
    setFormData((prev) => {
      const currentList = Array.isArray(prev.promoBanners) ? [...prev.promoBanners] : [];
      return { ...prev, promoBanners: currentList.filter((_, i) => i !== index) };
    });
    toast.success('Promo banner removed');
  };

  const handleClearImageField = async (fieldName) => {
    try {
      const currentVal = formData[fieldName];
      const url = typeof currentVal === 'object' ? currentVal?.url : currentVal;
      const key = formData[`${fieldName}Key`] || (typeof currentVal === 'object' ? currentVal?.key : '');
      if (key || url) {
        await deleteUploadedFile({ key, url });
      }
      setFormData((prev) => ({ ...prev, [fieldName]: '', [`${fieldName}Key`]: '' }));
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Could not delete file from storage');
    }
  };

  const executeFileUpload = async (fieldName, file, folder = 'categories') => {
    if (!file) return;
    const localPreview = URL.createObjectURL(file);
    // Instant local preview so the admin sees the selected image immediately!
    setFormData((prev) => ({
      ...prev,
      [fieldName]: localPreview,
      [`${fieldName}Key`]: '',
    }));

    try {
      setUploadingField(fieldName);
      toast.loading(`Optimizing & uploading ${fieldName}...`, { id: `upload-${fieldName}` });
      const res = await uploadWithPresignedUrl(file, folder);
      const finalUrl = res.fileUrl || '';
      setFormData((prev) => ({
        ...prev,
        [fieldName]: finalUrl,
        [`${fieldName}Key`]: res.key || '',
      }));
      const savings = res.wasCompressed ? ` (optimized ${formatBytes(res.originalSize)} → ${formatBytes(res.compressedSize)})` : '';
      toast.success(`${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} uploaded${savings}!`, {
        id: `upload-${fieldName}`,
      });
    } catch (err) {
      toast.error(`Upload failed: ${err.message}`, { id: `upload-${fieldName}` });
    } finally {
      setUploadingField(null);
    }
  };

  const handleFileUpload = (fieldName, file, folder = 'categories') => {
    if (!file) return;
    executeFileUpload(fieldName, file, folder);
  };

  const isOrnatePage = pathname.includes('ornate-products');
  const isJewelryPage = pathname.includes('jewelry-products');
  const isSilverPage = pathname.includes('silver-products');
  const isProductCatalogPage = isOrnatePage || isJewelryPage || isSilverPage;

  useEffect(() => {
    if (isJewelryPage || isSilverPage) {
      preloadRoute('/catalog/jewelry-products/edit');
    } else if (isOrnatePage) {
      preloadRoute('/catalog/ornate-products/edit');
    }
  }, [isJewelryPage, isSilverPage, isOrnatePage]);

  const handleEditProductRecord = (row) => {
    const id = row?._id || row?.id;
    if (!id) return;
    if (isOrnatePage) {
      preloadRoute('/catalog/ornate-products/edit');
      navigate(`/catalog/ornate-products/edit/${id}`, { state: { previewProduct: row } });
    } else if (isSilverPage) {
      preloadRoute('/catalog/silver-products/edit');
      navigate(`/catalog/silver-products/edit/${id}`, { state: { previewProduct: row } });
    } else if (isJewelryPage) {
      preloadRoute('/catalog/jewelry-products/edit');
      navigate(`/catalog/jewelry-products/edit/${id}`, { state: { previewProduct: row } });
    } else {
      handleOpenEdit(row);
    }
  };

  const fetchItems = useCallback(
    async (page = currentPage, limit = pageSize, q = search, { silent = false } = {}) => {
      if (silent) {
        clearRequestCache(`dyn:${config.endpoint}`);
        if (config.endpoint === '/categories') {
          clearRequestCache('lookup:categories');
        }
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const trimmedQ = String(q || '').trim();
      const activeCat = isJewelryOrSilverPage ? categoryFilter : 'all';
      const cacheKey = `dyn:${config.endpoint}:c=${activeCat}:p=${page}:l=${limit}:q=${trimmedQ}`;
      const cached = !silent ? getCachedData(cacheKey, 60_000) : null;
      const sameEndpointLoaded = loadedEndpointRef.current === config.endpoint;

      if (cached) {
        setItems(cached.items);
        setServerTotal(cached.serverTotal);
        setServerMaxOrder(cached.serverMaxOrder);
        if (cached.categoryCounts) setCategoryCounts(cached.categoryCounts);
        if (cached.totalCatalogProducts !== undefined) setTotalCatalogProducts(cached.totalCatalogProducts);
        loadedEndpointRef.current = config.endpoint;
        setLoading(false);
        setRefreshing(false);
      } else if (!silent) {
        if (sameEndpointLoaded) {
          setRefreshing(true);
          setLoading(false);
        } else {
          setLoading(true);
          setRefreshing(false);
        }
      }

      try {
        const params = { page, limit };
        if (trimmedQ) params.search = trimmedQ;
        if (isJewelryOrSilverPage && activeCat && activeCat !== 'all') {
          params.category = activeCat;
        }
        const listUrl = config.listEndpoint || config.endpoint;
        const res = await api.get(listUrl, { params, signal: controller.signal });
        if (controller.signal.aborted) return;

        const data = res.data?.data?.items || res.data?.data || [];
        const list = Array.isArray(data) ? data : [];
        let nextTotal = null;
        if (res.data?.data?.pagination?.total !== undefined) {
          nextTotal = res.data.data.pagination.total;
        } else if (res.data?.pagination?.totalDocs !== undefined) {
          nextTotal = res.data.pagination.totalDocs;
        }
        const maxOrd = res.data?.pagination?.maxOrder ?? res.data?.data?.pagination?.maxOrder;
        const nextMaxOrder = maxOrd !== undefined && maxOrd !== null ? Number(maxOrd) : null;
        const facets = res.data?.facets || res.data?.data?.facets;
        const nextCategoryCounts = facets?.categoryCounts || null;
        const nextTotalCatalogProducts = facets?.totalProducts !== undefined ? facets.totalProducts : undefined;

        loadedEndpointRef.current = config.endpoint;
        setItems(list);
        setServerTotal(nextTotal);
        setServerMaxOrder(nextMaxOrder);
        if (nextCategoryCounts) setCategoryCounts(nextCategoryCounts);
        if (nextTotalCatalogProducts !== undefined) setTotalCatalogProducts(nextTotalCatalogProducts);
        setCachedData(cacheKey, {
          items: list,
          serverTotal: nextTotal,
          serverMaxOrder: nextMaxOrder,
          categoryCounts: nextCategoryCounts,
          totalCatalogProducts: nextTotalCatalogProducts,
        });
      } catch (err) {
        if (isAbortError(err)) return;
        console.error('Failed to load records for', config.endpoint, err);
        if (!cached && !sameEndpointLoaded) {
          setItems([]);
          setServerTotal(null);
          setServerMaxOrder(null);
        }
      } finally {
        if (!controller.signal.aborted && !silent) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [config.endpoint, config.listEndpoint, currentPage, pageSize, search, isJewelryOrSilverPage, categoryFilter]
  );

  useEffect(() => {
    if (activePathnameRef.current !== pathname) {
      activePathnameRef.current = pathname;
      setSelectedIds([]);
      setServerMaxOrder(null);
      setCategoryCounts({});
      setTotalCatalogProducts(null);
      if (currentPage !== 1 || search !== '' || categoryFilter !== 'all') {
        setCurrentPage(1);
        setSearch('');
        setCategoryFilter('all');
        return;
      }
    }
    fetchItems(currentPage, pageSize, search);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [pathname, fetchItems, currentPage, pageSize, search, categoryFilter]);

  // Fetch lookup options when modal opens for fields with type: 'lookup'
  useEffect(() => {
    if (!isModalOpen) return;
    const lookupFields = (config.fields || []).filter((f) => f.type === 'lookup');
    if (lookupFields.length === 0) return;

    const fetchLookups = async () => {
      // If we are configuring diamonds, fetch all diamond attributes in ONE single API call
      if (config.endpoint === '/diamonds') {
        try {
          const res = await api.get('/diamonds/attributes');
          const data = res.data?.data || {};
          const shapeList = data.diamondShapes || [];
          const colorList = data.diamondColors || [];
          const clarityList = data.diamondClarities || [];
          const typeList = data.diamondTypes || [];

          setLookupData((prev) => ({
            ...prev,
            shapeId: shapeList.map((i) => ({ value: i._id || i.id, label: i.name })),
            colorId: colorList.map((i) => ({ value: i._id || i.id, label: i.name })),
            clarityId: clarityList.map((i) => ({ value: i._id || i.id, label: i.name })),
            typeId: typeList.map((i) => ({ value: i._id || i.id, label: i.name })),
          }));
          return;
        } catch (err) {
          console.warn('Single diamond options fetch fallback:', err);
        }
      }

      const results = {};
      await Promise.all(
        lookupFields.map(async (field) => {
          try {
            let res;
            try {
              res = await api.get(field.lookupEndpoint);
            } catch {
              res = await api.get(field.lookupFallback);
            }
            const data = res.data?.data?.items || res.data?.data || [];
            const arr = Array.isArray(data) ? data : [];
            results[field.name] = arr.map((item) => ({
              value: item._id || item.id,
              label: item.name || item.title || item.label || item._id,
            }));
          } catch {
            results[field.name] = [];
          }
        })
      );
      setLookupData((prev) => ({ ...prev, ...results }));
    };

    fetchLookups();
  }, [isModalOpen, config.fields]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const cleanEndpoint = config.endpoint.split('?')[0];
      let payload = { ...formData };

      // Ensure proper structure for categories
      if (cleanEndpoint === '/categories') {
        if (!String(payload.name || '').trim()) {
          setSaving(false);
          setCategoryModalTab('details');
          toast.error('Category Name is required');
          return;
        }
        payload.themeId = payload.themeId || null;
        payload.type = (payload.type || 'category').toLowerCase();
        if (!editingRecord && (payload.order === '' || payload.order === undefined || payload.order === null)) {
          delete payload.order;
        } else {
          payload.order = Number(payload.order ?? 0) || 0;
        }
        delete payload.categoryType;
        const iconVal = typeof payload.icon === 'object' ? (payload.icon?.url || '') : (payload.icon || '');
        const iconKey = payload.iconKey || (typeof payload.icon === 'object' ? payload.icon?.key : '') || '';
        payload.icon = { url: (iconVal || '').trim(), key: (iconKey || '').trim() };

        const bannerVal = typeof payload.banner === 'object' ? (payload.banner?.url || '') : (payload.banner || '');
        const bannerKey = payload.bannerKey || (typeof payload.banner === 'object' ? payload.banner?.key : '') || '';
        payload.banner = { url: (bannerVal || '').trim(), key: (bannerKey || '').trim() };

        const sizeChartVal = typeof payload.sizeChart === 'object' ? (payload.sizeChart?.url || '') : (payload.sizeChart || '');
        const sizeChartKey = payload.sizeChartKey || (typeof payload.sizeChart === 'object' ? payload.sizeChart?.key : '') || '';
        payload.sizeChart = { url: (sizeChartVal || '').trim(), key: (sizeChartKey || '').trim() };

        delete payload.iconKey;
        delete payload.bannerKey;
        delete payload.sizeChartKey;
        if (payload.sizingConfig !== undefined) {
          const rawRules = Array.isArray(payload.sizingConfig)
            ? payload.sizingConfig
            : payload.sizingConfig && typeof payload.sizingConfig === 'object'
              ? [payload.sizingConfig]
              : [];
          payload.sizingConfig = rawRules.map((cfg) => ({
            ...(cfg._id ? { _id: cfg._id } : {}),
            sizeType: (cfg.sizeType || '').trim(),
            isScalable: Boolean(cfg.isScalable),
            sizeLabel: (cfg.sizeLabel || 'Size').trim(),
            baseSize: Number(cfg.baseSize ?? 7.0),
            stepSize: Number(cfg.stepSize ?? 1.0) || 1.0,
            percentPerStep: Number(cfg.percentPerStep ?? 2.5),
          }));
        }
        if (Array.isArray(payload.promoBanners)) {
          payload.promoBanners = payload.promoBanners
            .map((b, idx) => ({
              _id: b._id,
              title: (b.title || '').trim(),
              image: {
                url: (typeof b.image === 'object' ? b.image?.url : b.image || b.imageUrl || '') || '',
                key: (typeof b.image === 'object' ? b.image?.key : b.key || '') || '',
              },
              order: Number(b.order ?? idx + 1),
            }))
            .filter((b) => b.title || b.image.url);
        }
      }

      if (cleanEndpoint === '/products') {
        const title = formData.title || '';
        const sku = formData.sku || '';
        const slug = (formData.slug || title)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        const isOrnate = config.endpoint.includes('isOrnate=true') || Boolean(formData.isOrnate);
        const productType = (config.endpoint.toLowerCase().includes('producttype=silver') || isOrnate) ? 'silver' : 'gold';
        const mrp = Number(formData.mrp || formData.price) || 0;
        const salePrice = Number(formData.salePrice || formData.price) || 0;
        const costPrice = Number(formData.costPrice) || 0;
        const displayPrice = Number(formData.displayPrice || salePrice) || 0;
        const gstPercentage = Number(formData.gstPercentage) || 0;
        const markupPercentage = Number(formData.markupPercentage) || 0;

        payload = {
          ...formData,
          basicInfo: {
            ...(formData.basicInfo || {}),
            title,
            sku,
            slug,
            description: formData.description || '',
          },
          pricing: {
            mrp,
            salePrice,
            costPrice,
            displayPrice,
            gstPercentage,
            markupPercentage,
            ...(formData.pricing || {}),
          },
          specifications: {
            metalWeight: Number(formData.metalWeight) || 0,
          },
          ornate: {
            tagNo: formData.tagNo || '',
            barcode: formData.barcode || '',
            itemCode: formData.itemCode || '',
            goldAmt: Number(formData.goldAmt) || 0,
            labourAmt: Number(formData.labourAmt) || 0,
            diamondAmt: Number(formData.diamondAmt) || 0,
            stockQty: Number(formData.stockQty) || 0,
            isSold: Boolean(formData.isSold),
            ...(formData.ornate || {}),
          },
          title,
          sku,
          slug,
          price: mrp,
          salePrice,
          displayPrice,
          productType,
          isOrnate,
        };
      }

      let saveResponse;
      if (editingRecord) {
        saveResponse = await api.put(`${cleanEndpoint}/${editingRecord._id || editingRecord.id}`, payload);
        toast.success(`${singleName} updated successfully!`);
      } else {
        saveResponse = await api.post(cleanEndpoint, payload);
        if (isCategoryPage && saveResponse.data?.data) setEditingRecord(saveResponse.data.data);
        toast.success(`${singleName} created successfully!`);
      }
      const savedId = saveResponse.data?.data?._id || editingRecord?._id || editingRecord?.id;
      if (isCategoryPage && savedId && Object.keys(pendingThemeImages).length) {
        await savePendingThemeMedia(formData.themeId, 'category', savedId, pendingThemeImages);
      }
      setPendingThemeImages({});

      setIsModalOpen(false);
      setEditingRecord(null);
      setFormData({});
      clearRequestCache(`dyn:${config.endpoint}`);
      fetchItems(currentPage, pageSize, search, { silent: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save record');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const isConfirmed = await confirm({
      title: `Delete ${config.singularTitle || config.title}`,
      message: 'Are you sure you want to delete this record? This action cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;
    try {
      const cleanEndpoint = config.endpoint.split('?')[0];
      await api.delete(`${cleanEndpoint}/${id}`);
      toast.success('Record deleted successfully');
      setItems((prev) => prev.filter((i) => i._id !== id && i.id !== id));
      setSelectedIds((prev) => prev.filter((i) => i !== id));
      clearRequestCache(`dyn:${config.endpoint}`);
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete record');
    }
  };

  // Selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedItems.map((i) => i._id || i.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    const count = selectedIds.length;
    if (count === 0) {
      toast.error('Please select records to delete');
      return;
    }

    const isConfirmed = await confirm({
      title: `Delete Selected ${config.title} Records`,
      message: `Are you sure you want to delete ${count} selected record${count > 1 ? 's' : ''}? This action cannot be undone.`,
      confirmText: `Delete (${count})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      const cleanEndpoint = config.endpoint.split('?')[0];
      try {
        await api.post(`${cleanEndpoint}/bulk-delete`, { ids: selectedIds });
      } catch (bulkErr) {
        if (bulkErr?.response?.status === 404) {
          const results = await Promise.allSettled(
            selectedIds.map((id) => api.delete(`${cleanEndpoint}/${id}`))
          );
          const failed = results.find((r) => r.status === 'rejected');
          if (failed) {
            throw failed.reason;
          }
        } else {
          throw bulkErr;
        }
      }
      setItems((prev) => prev.filter((i) => !selectedIds.includes(i._id) && !selectedIds.includes(i.id)));
      setSelectedIds([]);
      clearRequestCache(`dyn:${config.endpoint}`);
      toast.success(`${count} record${count > 1 ? 's' : ''} deleted successfully`);
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete some records');
    }
  };

  // Helper to get row label/name
  const getRowLabel = (row) => {
    if (!row) return 'Record';
    if (row.orderNumber) {
      const firstItem = Array.isArray(row.items) && row.items[0]?.title;
      return firstItem ? `${row.orderNumber} - ${firstItem}` : row.orderNumber;
    }
    const val =
      row.basicInfo?.title ||
      row.basicInfo?.name ||
      row.title ||
      row.name ||
      row.productName ||
      row.itemName ||
      row.coupon?.code ||
      row.couponcode ||
      row.fullName ||
      row.basicInfo?.sku ||
      row.sku ||
      row.tagNo ||
      row.ornate?.tagNo ||
      row.bodyPart ||
      row.url ||
      row.copyright ||
      'Record';

    if (typeof val === 'object' && val !== null) {
      return val.name || val.title || val.label || JSON.stringify(val);
    }
    return String(val ?? '');
  };

  // Helper to filter out legacy/seed static images like /featured/ or /promos/
  const isValidMediaUrl = (u) => {
    if (!u || typeof u !== 'string') return false;
    const trimmed = u.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('/featured/') || trimmed.startsWith('/promos/') || trimmed.includes('example.com')) {
      return false;
    }
    return true;
  };

  // Helper to resolve product and generic thumbnails
  const getRowThumbnail = (row) => {
    if (!row) return null;
    if (isValidMediaUrl(row.thumbnail)) return row.thumbnail;
    // 0. Order items first image
    if (row.orderNumber && Array.isArray(row.items) && row.items.length > 0) {
      const first = row.items[0];
      const img = first.image?.url || first.image || first.productId?.images?.[0]?.url || first.productId?.images?.[0];
      if (isValidMediaUrl(img)) return img;
    }
    // 1. Ornate product images
    if (row.ornate?.ornateImages && row.ornate.ornateImages.length > 0) {
      const first = row.ornate.ornateImages[0];
      const u = typeof first === 'string' ? first : first?.url;
      if (isValidMediaUrl(u)) return u;
    }
    if (isValidMediaUrl(row.ornate?.firstPhoto)) return row.ornate.firstPhoto;
    if (Array.isArray(row.ornateImages) && row.ornateImages.length > 0) {
      const first = row.ornateImages[0];
      const u = typeof first === 'string' ? first : first?.url;
      if (isValidMediaUrl(u)) return u;
    }
    // 2. Color images (catalog products)
    if (Array.isArray(row.colorImages) && row.colorImages.length > 0) {
      for (const col of row.colorImages) {
        if (Array.isArray(col?.images) && col.images.length > 0) {
          const nonVid = col.images.find(
            (img) => img?.mediaType !== 'video' && (img?.url || typeof img === 'string')
          );
          const target = nonVid || col.images[0];
          const u = typeof target === 'string' ? target : target?.url;
          if (isValidMediaUrl(u)) return u;
        }
      }
    }
    // 3. metalColors
    if (Array.isArray(row.metalColors) && row.metalColors.length > 0) {
      for (const mc of row.metalColors) {
        if (isValidMediaUrl(mc?.firstPhoto)) return mc.firstPhoto;
        if (Array.isArray(mc?.images) && mc.images.length > 0) {
          const u = typeof mc.images[0] === 'string' ? mc.images[0] : mc.images[0]?.url;
          if (isValidMediaUrl(u)) return u;
        }
      }
    }
    // 4. images array
    if (Array.isArray(row.images) && row.images.length > 0) {
      for (const item of row.images) {
        const u = typeof item === 'string' ? item : item?.url;
        if (isValidMediaUrl(u)) return u;
      }
    }
    // 5. media gallery
    if (Array.isArray(row.media?.gallery)) {
      for (const g of row.media.gallery) {
        const u = typeof g === 'string' ? g : g?.url;
        if (isValidMediaUrl(u)) return u;
      }
    }
    // 6. standard fallbacks (image, banner, lightImage, icon)
    if (isValidMediaUrl(row.image?.url)) return row.image.url;
    if (typeof row.image === 'string' && isValidMediaUrl(row.image)) return row.image;
    if (isValidMediaUrl(row.imageUrl)) return row.imageUrl;
    if (isValidMediaUrl(row.banner?.url)) return row.banner.url;
    if (typeof row.banner === 'string' && isValidMediaUrl(row.banner)) return row.banner;
    if (isValidMediaUrl(row.lightImage?.url)) return row.lightImage.url;
    if (isValidMediaUrl(row.icon?.url)) return row.icon.url;
    if (typeof row.icon === 'string' && isValidMediaUrl(row.icon)) return row.icon;
    return null;
  };

  const [updatingVisibilityId, setUpdatingVisibilityId] = useState(null);

  // Toggle Web & App platform visibility
  const handleToggleProductVisibility = async (row, platform, e) => {
    if (e) e.stopPropagation();
    const rowId = row._id || row.id;
    if (!rowId) return;

    const currentWeb = row.inweb !== false && row.visibility?.web !== false;
    const currentApp = row.inapp !== false && row.visibility?.app !== false;

    const nextWeb = platform === 'web' ? !currentWeb : currentWeb;
    const nextApp = platform === 'app' ? !currentApp : currentApp;

    // Optimistic UI update
    setItems((prev) =>
      prev.map((item) => {
        const id = item._id || item.id;
        if (id === rowId) {
          return {
            ...item,
            inweb: nextWeb,
            inapp: nextApp,
            visibility: {
              ...(item.visibility || {}),
              web: nextWeb,
              app: nextApp,
            },
          };
        }
        return item;
      })
    );

    try {
      setUpdatingVisibilityId(`${rowId}-${platform}`);
      const payload =
        platform === 'web'
          ? { 'visibility.web': nextWeb }
          : { 'visibility.app': nextApp };

      await api.put(`/products/${rowId}`, payload);
      clearRequestCache(`dyn:${config.endpoint}`);
      toast.success(
        `${platform === 'web' ? 'Web' : 'App'} visibility ${(platform === 'web' ? nextWeb : nextApp) ? 'enabled' : 'disabled'
        }`
      );
    } catch (err) {
      console.error('Failed to update product visibility:', err);
      toast.error(`Failed to update ${platform} visibility`);
      // Revert on error
      setItems((prev) =>
        prev.map((item) => {
          const id = item._id || item.id;
          if (id === rowId) {
            return {
              ...item,
              inweb: currentWeb,
              inapp: currentApp,
              visibility: {
                ...(item.visibility || {}),
                web: currentWeb,
                app: currentApp,
              },
            };
          }
          return item;
        })
      );
    } finally {
      setUpdatingVisibilityId(null);
    }
  };

  // Toggle draft/approved status for products
  const handleToggleProductStatus = async (row, e) => {
    if (e) e.stopPropagation();
    const rowId = row._id || row.id;
    if (!rowId) return;

    const currentStatus = row.status === 'approved' ? 'approved' : 'draft';
    const nextStatus = currentStatus === 'approved' ? 'draft' : 'approved';

    setItems((prev) =>
      prev.map((item) =>
        (item._id || item.id) === rowId ? { ...item, status: nextStatus } : item
      )
    );

    try {
      await api.put(`/products/${rowId}`, { status: nextStatus });
      clearRequestCache(`dyn:${config.endpoint}`);
      toast.success(`Status updated to ${nextStatus}`);
    } catch (err) {
      console.error('Failed to update product status:', err);
      toast.error('Failed to update status');
      setItems((prev) =>
        prev.map((item) =>
          (item._id || item.id) === rowId ? { ...item, status: currentStatus } : item
        )
      );
    }
  };

  const filteredItems = useMemo(() => {
    let list = items;
    if (serverTotal !== null && !search.trim()) return list;
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter((row) => {
      const label = String(getRowLabel(row)).toLowerCase();
      const id = String(row._id || row.id || '').toLowerCase();
      const sku = String(row.basicInfo?.sku || row.ornate?.tagNo || row.sku || '').toLowerCase();
      return label.includes(q) || id.includes(q) || sku.includes(q);
    });
  }, [items, search, serverTotal]);

  const {
    totalItems,
    paginatedItems,
  } = usePagination(filteredItems, pageSize, serverTotal);

  const inStockCount = useMemo(
    () => items.filter((p) => !p.isSold && (p.inStock ?? 1) > 0).length,
    [items]
  );
  const outOfStockCount = useMemo(
    () => items.filter((p) => p.isSold || p.inStock === 0).length,
    [items]
  );

  const statCardsData = isOrnatePage
    ? [
      {
        label: 'Total Ornate Products',
        value: serverTotal !== null ? serverTotal : (items.length || 0),
        icon: HiOutlineEye,
        color: 'bronze',
      },
      {
        label: 'In Stock Products',
        value: inStockCount,
        icon: HiOutlineRefresh,
        color: 'green',
      },
      {
        label: 'Sold / Out of Stock',
        value: outOfStockCount,
        icon: HiOutlineTrash,
        color: 'peach',
      },
      {
        label: 'ERP Live Sync',
        value: 'Connected',
        icon: HiOutlineRefresh,
        color: 'gold',
      },
    ]
    : [
      {
        label: `Total ${config.title}`,
        value: isJewelryOrSilverPage && totalCatalogProducts !== null
          ? totalCatalogProducts
          : serverTotal !== null
            ? serverTotal
            : (items.length || 0),
        icon: HiOutlineEye,
        color: 'bronze',
      },
      {
        label: 'Verified Records',
        value: isJewelryOrSilverPage && totalCatalogProducts !== null
          ? totalCatalogProducts
          : serverTotal !== null
            ? serverTotal
            : (items.length || 0),
        icon: HiOutlineRefresh,
        color: 'green',
      },
      {
        label: selectedCategoryInfo ? selectedCategoryInfo.name : 'Catalog Items',
        value: selectedCategoryInfo
          ? (serverTotal !== null ? serverTotal : selectedCategoryInfo.count)
          : (filteredItems.length || 0),
        icon: HiOutlinePlus,
        color: 'peach',
      },
      {
        label: 'Active Sync',
        value: 'Live',
        icon: HiOutlineEye,
        color: 'gold',
      },
    ];

  const handleHeaderTitleClick = () => {
    if (!isJewelryPage) return;
    const now = Date.now();
    const recent = titleClickTimestampsRef.current.filter((t) => now - t <= 2000);
    recent.push(now);
    titleClickTimestampsRef.current = recent;
    if (recent.length >= 5) {
      titleClickTimestampsRef.current = [];
      setIsSecretRecomputeModalOpen(true);
    }
  };

  return (
    <div className="space-y-2">
      {/* ─── Breadcrumb & Header Row ─── */}
      <ModuleHeader
        title={config.title}
        onTitleClick={isJewelryPage ? handleHeaderTitleClick : undefined}
        subtitle={
          isOrnatePage
            ? 'Real-time synchronization and catalog management of Ornate ERP jewellery products.'
            : `Configure, manage and update real-time ${config.title.toLowerCase()} catalog data.`
        }
        onAdd={handleOpenAdd}
        addLabel={
          pathname.includes('jewelry-products')
            ? 'Add Jewellery Product'
            : isSilverPage
              ? 'Add Silver Product'
              : isOrnatePage
                ? 'Add Ornate Product'
                : `Add ${singleName}`
        }
        extraActions={
          isOrnatePage && (
            <button
              type="button"
              onClick={() => setIsOrnateSyncModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-[#8b6f4e] hover:bg-[#785e40] active:scale-[0.98] text-white rounded-lg text-xs sm:text-[13px] font-semibold tracking-wide transition-all shadow-xs hover:shadow cursor-pointer"
            >
              <HiOutlineRefresh className="w-4 h-4 stroke-[2.5]" />
              <span>Sync Products</span>
            </button>
          )
        }
        exportData={items}
        exportFileName={`${config.title.toLowerCase().replace(/\s+/g, '_')}_export`}
      />

      {/* ─── 4 Stat Cards Row ─── */}
      <StatCards cards={statCardsData} />

      {/* ─── Search & Filter Bar (NO active/deactive filter) ─── */}
      <SearchFilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setCurrentPage(1);
        }}
        placeholder={`Search ${config.title.toLowerCase()}...`}
        extraActions={
          <>
            {isJewelryOrSilverPage && (
              <div className="w-full sm:w-64 shrink-0">
                <Dropdown
                  value={categoryFilter}
                  onChange={(val) => {
                    setCategoryFilter(val || 'all');
                    setCurrentPage(1);
                  }}
                  options={categoryFilterOptions}
                  placeholder={categoryLookupLoading ? 'Loading categories...' : 'All Categories'}
                  searchable
                  searchPlaceholder="Search category..."
                  size="sm"
                  buttonClassName="w-full h-[42px] px-3.5 text-xs sm:text-[13px] font-semibold rounded-xl bg-white border-stone-200 shadow-2xs"
                />
              </div>
            )}
            <button
              type="button"
              onClick={handleBulkDelete}
              className={`flex items-center gap-2 h-[42px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold transition-all border shadow-2xs cursor-pointer ${selectedIds.length > 0
                  ? 'bg-[#fef2f2] text-[#ef4444] border-[#fee2e2] hover:bg-[#fee2e2] hover:border-[#fca5a5] active:scale-95 ring-1 ring-red-200/50'
                  : 'bg-white text-stone-400 border-stone-200/90 hover:text-stone-600 hover:bg-stone-50'
                }`}
              title={
                selectedIds.length > 0
                  ? `Delete ${selectedIds.length} selected record${selectedIds.length > 1 ? 's' : ''}`
                  : 'Select records to delete'
              }
            >
              <HiOutlineTrash className="w-3.5 h-3.5 stroke-2 text-[#ef4444]" />
              <span>{selectedIds.length > 0 ? `Delete (${selectedIds.length})` : 'Delete'}</span>
            </button>
          </>
        }
      />

      {/* ─── Table Card Container ─── */}
      <div className="bg-white rounded-lg border border-stone-200/90 shadow-2xs overflow-hidden relative">
        {refreshing && (
          <div className="h-0.5 w-full bg-stone-200/70 overflow-hidden">
            <div className="h-full w-1/3 rounded-full bg-[#8b6f4e] animate-pulse" />
          </div>
        )}
        {/* Table view */}
        <div className={`overflow-x-auto transition-opacity duration-150 ${refreshing ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
          {loading ? (
            <div className="py-8 text-center text-xs text-stone-400 flex flex-col items-center justify-center gap-1.5">
              <HiOutlineRefresh className="w-4 h-4 animate-spin text-[#8b6f4e]" />
              <span>Loading {config.title.toLowerCase()} from database...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-400 flex flex-col items-center justify-center gap-1.5">
              <div className="w-8 h-8 rounded-lg bg-[#faf6f0] border border-[#e8d9c2] flex items-center justify-center text-[#8b6f4e]">
                <HiOutlineEye className="w-4 h-4" />
              </div>
              <p className="font-medium text-stone-600 text-xs">No records found</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="md:hidden divide-y divide-stone-100">
                <div className="px-3.5 py-2.5 bg-[#eef2f6] border-b border-stone-200/80 flex items-center justify-between text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={
                        paginatedItems.length > 0 &&
                        paginatedItems.every((row) => selectedIds.includes(row._id || row.id))
                      }
                      onChange={handleSelectAll}
                      className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                    />
                    <span>Select All ({paginatedItems.length})</span>
                  </label>
                  <span>{isProductCatalogPage ? 'Products' : config.title}</span>
                </div>

                {paginatedItems.map((row, idx) => {
                  const rowId = row._id || row.id;
                  const rowLabel = getRowLabel(row);
                  const isEmoji =
                    typeof row.icon === 'string' &&
                    row.icon.length <= 4 &&
                    !row.icon.startsWith('http') &&
                    !row.icon.startsWith('/');
                  const rawThumb = getRowThumbnail(row);
                  const thumbUrl = getMediaUrl(rawThumb);
                  const isWebVisible = row.inweb !== false && row.visibility?.web !== false;
                  const isAppVisible = row.inapp !== false && row.visibility?.app !== false;
                  const skuCode =
                    row.basicInfo?.sku ||
                    row.ornate?.tagNo ||
                    (typeof row.sku === 'string' ? row.sku : '');
                  const productCategories = isProductCatalogPage ? getProductCategories(row) : [];
                  const createdAtParts = isProductCatalogPage ? formatCreatedAtParts(row) : null;
                  const statusStr =
                    typeof row.status === 'object' && row.status !== null
                      ? (row.status.name || 'active')
                      : String(row.status || (row.isActive !== false ? 'active' : 'inactive'));
                  const isInactive = statusStr === 'inactive' || row.isActive === false;

                  return (
                    <div
                      key={`m-${rowId}`}
                      onClick={() => handleEditProductRecord(row)}
                      className={`p-3.5 space-y-2.5 transition-colors cursor-pointer ${selectedIds.includes(rowId) ? 'bg-amber-50/40' : 'hover:bg-[#faf7f2]'
                        }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="pt-1 flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(rowId)}
                            onChange={() => handleSelectItem(rowId)}
                            className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                          />
                          <span className="text-[11px] font-bold text-stone-400">
                            #{(currentPage - 1) * pageSize + idx + 1}
                          </span>
                        </div>

                        <div
                          onClick={(e) => {
                            if (thumbUrl) {
                              e.stopPropagation();
                              openImagePreview(thumbUrl, { title: rowLabel });
                            }
                          }}
                          className="w-11 h-11 rounded-lg bg-[#faf6f0] border border-stone-200/90 overflow-hidden flex items-center justify-center shrink-0"
                        >
                          {thumbUrl ? (
                            <img src={thumbUrl} alt={rowLabel} className="w-full h-full object-cover" loading="lazy" />
                          ) : isEmoji ? (
                            <span className="text-base">{row.icon}</span>
                          ) : (
                            <span className="text-[9px] text-stone-400 font-medium">No Img</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bold text-stone-900 text-xs leading-snug line-clamp-2">{rowLabel}</p>
                            <span
                              onClick={(e) => isProductCatalogPage && handleToggleProductStatus(row, e)}
                              className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${isInactive
                                  ? 'bg-stone-100 text-stone-600 border-stone-200'
                                  : statusStr === 'approved'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-[#faf5ed] text-[#8b6f4e] border-[#e8d8c0]'
                                }`}
                            >
                              {statusStr}
                            </span>
                          </div>
                          {skuCode && skuCode !== rowLabel && (
                            <p className="font-mono text-[10px] text-stone-400 truncate">{skuCode}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {isProductCatalogPage ? (
                          <>
                            {productCategories.length > 0 ? (
                              productCategories.map((catName, cIdx) => (
                                <span
                                  key={`${rowId}-mcat-${cIdx}`}
                                  className="px-2 py-0.5 rounded bg-[#faf6f0] text-[#8b6f4e] border border-[#e8d8c0] text-[10px] font-semibold"
                                >
                                  {catName}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-stone-400">No Category</span>
                            )}
                            {createdAtParts && (
                              <span className="px-2 py-0.5 rounded bg-stone-50 text-stone-600 border border-stone-200/80 text-[10px] font-medium">
                                {createdAtParts.date}
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            {isCategoryPage && (
                              <>
                                <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 text-[10px] font-semibold border border-stone-200 capitalize">
                                  {row.type || 'Category'}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-stone-50 text-stone-600 text-[10px] border border-stone-200">
                                  Order: <strong>{row.order ?? 0}</strong>
                                </span>
                              </>
                            )}
                            {row.stockStatus && (
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${row.stockStatus === 'In Stock'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                                  : 'bg-stone-100 text-stone-600'
                                }`}>
                                {row.stockStatus}
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-stone-100" onClick={(e) => e.stopPropagation()}>
                        {isProductCatalogPage ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => handleToggleProductVisibility(row, 'web', e)}
                              disabled={updatingVisibilityId === `${rowId}-web`}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border ${isWebVisible
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                  : 'bg-white text-stone-400 border-stone-200'
                                }`}
                            >
                              <span>🌐</span>
                              <span>Web</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleToggleProductVisibility(row, 'app', e)}
                              disabled={updatingVisibilityId === `${rowId}-app`}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border ${isAppVisible
                                  ? 'bg-sky-50 text-sky-700 border-sky-200/80'
                                  : 'bg-white text-stone-400 border-stone-200'
                                }`}
                            >
                              <span>📱</span>
                              <span>App</span>
                            </button>
                          </div>
                        ) : <span />}

                        <RowActions
                          record={row}
                          detailsEndpoint={config.endpoint}
                          onView={() => handleEditProductRecord(row)}
                          onOpenWebsite={isProductCatalogPage ? () => openProductPreview(row) : undefined}
                          onEdit={() => handleEditProductRecord(row)}
                          onDelete={() => handleDelete(rowId, rowLabel)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <table className="hidden md:table w-full text-left border-collapse min-w-[860px]">
                <thead>
                  <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                    <th className="py-3 pl-4 pr-1 w-8">
                      <input
                        type="checkbox"
                        checked={
                          paginatedItems.length > 0 &&
                          paginatedItems.every((row) => selectedIds.includes(row._id || row.id))
                        }
                        onChange={handleSelectAll}
                        className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-2 text-center w-12 whitespace-nowrap">
                      SR NO
                    </th>
                    {isProductCatalogPage && (
                      <th className="py-3 px-3 whitespace-nowrap">CREATED AT</th>
                    )}
                    <th className="py-3 px-3 whitespace-nowrap">
                      {isProductCatalogPage ? 'PRODUCT' : 'ITEM / RECORD'}
                    </th>
                    {isProductCatalogPage ? (
                      <th className="py-3 px-3 whitespace-nowrap">CATEGORY</th>
                    ) : (
                      <th className="py-3 px-3 whitespace-nowrap">SPECIFICATIONS</th>
                    )}
                    {isProductCatalogPage && (
                      <th className="py-3 px-3 whitespace-nowrap text-center">VISIBILITY</th>
                    )}
                    {isCategoryPage && (
                      <th className="py-3 px-3 whitespace-nowrap text-center w-28">ORDER</th>
                    )}
                    <th className="py-3 px-3 whitespace-nowrap text-center">STATUS</th>
                    <th className="py-3 pr-4 pl-2 whitespace-nowrap text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {paginatedItems.map((row, idx) => {
                    const rowLabel = getRowLabel(row);
                    const isEmoji =
                      typeof row.icon === 'string' &&
                      row.icon.length <= 4 &&
                      !row.icon.startsWith('http') &&
                      !row.icon.startsWith('/');

                    const rawThumb = getRowThumbnail(row);
                    const thumbUrl = getMediaUrl(rawThumb);

                    const isWebVisible = row.inweb !== false && row.visibility?.web !== false;
                    const isAppVisible = row.inapp !== false && row.visibility?.app !== false;

                    const skuCode =
                      row.basicInfo?.sku ||
                      row.ornate?.tagNo ||
                      (typeof row.sku === 'string' ? row.sku : '');

                    const productCategories = isProductCatalogPage ? getProductCategories(row) : [];
                    const createdAtParts = isProductCatalogPage ? formatCreatedAtParts(row) : null;

                    const typeName =
                      typeof row.typeId === 'object' && row.typeId !== null
                        ? (row.typeId.name || row.typeId.title || '')
                        : (typeof row.type === 'object' && row.type !== null
                          ? (row.type.name || row.type.title || '')
                          : (typeof row.typeId === 'string' ? row.typeId : (typeof row.type === 'string' ? row.type : '')));

                    const shapeName =
                      typeof row.shapeId === 'object' && row.shapeId !== null
                        ? (row.shapeId.name || row.shapeId.title || '')
                        : (typeof row.shape === 'object' && row.shape !== null
                          ? (row.shape.name || row.shape.title || '')
                          : (typeof row.shapeId === 'string' ? row.shapeId : (typeof row.shape === 'string' ? row.shape : '')));

                    const colorName =
                      typeof row.colorId === 'object' && row.colorId !== null
                        ? (row.colorId.name || row.colorId.title || '')
                        : (typeof row.color === 'object' && row.color !== null
                          ? (row.color.name || row.color.title || '')
                          : (typeof row.colorId === 'string' ? row.colorId : (typeof row.color === 'string' ? row.color : '')));

                    const clarityName =
                      typeof row.clarityId === 'object' && row.clarityId !== null
                        ? (row.clarityId.name || row.clarityId.title || '')
                        : (typeof row.clarity === 'object' && row.clarity !== null
                          ? (row.clarity.name || row.clarity.title || '')
                          : (typeof row.clarityId === 'string' ? row.clarityId : (typeof row.clarity === 'string' ? row.clarity : '')));

                    const statusStr =
                      typeof row.status === 'object' && row.status !== null
                        ? (row.status.name || 'active')
                        : String(row.status || (row.isActive !== false ? 'active' : 'inactive'));

                    const isInactive = statusStr === 'inactive' || row.isActive === false;

                    return (
                      <tr
                        key={row._id || row.id}
                        onClick={() => {
                          handleEditProductRecord(row);
                        }}
                        className="hover:bg-[#faf7f2] transition-colors cursor-pointer group"
                      >
                        <td className="py-2.5 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(row._id || row.id)}
                            onChange={() => handleSelectItem(row._id || row.id)}
                            className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                          />
                        </td>
                        <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} />

                        {/* CREATED AT (for products) */}
                        {isProductCatalogPage && (
                          <td className="py-2.5 px-3 text-stone-600 text-xs whitespace-nowrap">
                            {createdAtParts ? (
                              <div>
                                <div className="font-semibold text-stone-800 text-[11px]">
                                  {createdAtParts.date}
                                </div>
                                <div className="text-[10px] text-stone-400 mt-0.5">
                                  {createdAtParts.time}
                                </div>
                              </div>
                            ) : (
                              <span className="text-stone-400 text-[11px]">—</span>
                            )}
                          </td>
                        )}

                        {/* PRODUCT / ITEM COLUMN */}
                        <td className="py-2.5 px-3 text-stone-900 text-xs">
                          <div className="flex items-center gap-3">
                            <div
                              onClick={(e) => {
                                if (thumbUrl) {
                                  e.stopPropagation();
                                  openImagePreview(thumbUrl, { title: rowLabel });
                                }
                              }}
                              className={`w-10 h-10 rounded-lg bg-[#faf6f0] border border-stone-200/90 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs group-hover:border-[#8b6f4e]/40 transition-colors ${thumbUrl ? 'cursor-zoom-in' : ''
                                }`}
                              title={thumbUrl ? 'Click to preview image' : undefined}
                            >
                              {thumbUrl ? (
                                <img
                                  src={thumbUrl}
                                  alt={rowLabel}
                                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                                  loading="lazy"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    if (e.currentTarget.parentElement) {
                                      e.currentTarget.parentElement.innerHTML =
                                        '<span class="text-[9px] text-stone-400 font-medium select-none">No Img</span>';
                                    }
                                  }}
                                />
                              ) : isEmoji ? (
                                <span className="text-base">{row.icon}</span>
                              ) : (
                                <span className="text-[9px] text-stone-400 font-medium select-none">
                                  No Img
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 max-w-xs space-y-0.5">
                              <span
                                className="font-bold text-stone-900 text-xs block leading-tight truncate hover:text-[#8b6f4e] transition-colors"
                                title={rowLabel}
                              >
                                {rowLabel}
                              </span>
                              {skuCode && skuCode !== rowLabel && (
                                <span className="font-mono text-[10px] text-stone-400 block truncate">
                                  {skuCode}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* CATEGORY (for products) OR SPECIFICATIONS (for other modules) */}
                        {isProductCatalogPage ? (
                          <td className="py-2.5 px-3 text-stone-700 text-xs">
                            {productCategories.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1 max-w-[220px]">
                                {productCategories.slice(0, 2).map((catName, cIdx) => (
                                  <span
                                    key={`${row._id || row.id}-cat-${cIdx}`}
                                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#faf6f0] text-[#8b6f4e] border border-[#e8d8c0] text-[11px] font-semibold truncate max-w-[160px]"
                                    title={catName}
                                  >
                                    {catName}
                                  </span>
                                ))}
                                {productCategories.length > 2 && (
                                  <span
                                    className="px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[10px] font-semibold"
                                    title={productCategories.slice(2).join(', ')}
                                  >
                                    +{productCategories.length - 2}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-stone-400 text-[11px]">—</span>
                            )}
                          </td>
                        ) : (
                          <td className="py-2.5 px-3 text-stone-600 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {row.sku && typeof row.sku === 'string' && row.sku !== rowLabel && (
                                <span className="font-mono text-[10px] bg-stone-100 text-stone-700 px-1 py-0.5 rounded border border-stone-200/50">
                                  {row.sku}
                                </span>
                              )}
                              {row.carat !== undefined && row.carat !== null && (
                                <span className="font-semibold text-stone-900">
                                  {row.carat} ct
                                </span>
                              )}
                              {shapeName && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/60 text-[10px] font-medium">
                                  {shapeName}
                                </span>
                              )}
                              {colorName && (
                                <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700 text-[10px]">
                                  Color: {colorName}
                                </span>
                              )}
                              {clarityName && (
                                <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700 text-[10px]">
                                  {clarityName}
                                </span>
                              )}
                              {row.karat ? <span>{row.karat}KT</span> : null}
                              {row.colorCode && (
                                <span className="flex items-center gap-1.5">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-stone-300 shadow-2xs"
                                    style={{
                                      background: row.colorCodeEnd
                                        ? `linear-gradient(135deg, ${row.colorCode}, ${row.colorCodeEnd})`
                                        : row.colorCode,
                                    }}
                                  />
                                  <span className="text-[11px] text-stone-500">{row.colorCode}</span>
                                </span>
                              )}
                              {row.sizeFrom !== undefined && `${row.sizeFrom} - ${row.sizeTo}ct`}
                              {row.price !== undefined && row.price !== null && (
                                <span className="font-semibold text-stone-900">
                                  ₹{Number(row.price).toLocaleString('en-IN')}
                                </span>
                              )}
                              {row.ratePerCarat && `₹${Number(row.ratePerCarat).toLocaleString('en-IN')}/ct`}
                              {row.rate && !row.ratePerCarat && `₹${Number(row.rate).toLocaleString('en-IN')}/ct`}
                              {!isCategoryPage && typeName && (
                                <span className="capitalize px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px]">
                                  {typeName}
                                </span>
                              )}
                              {isCategoryPage && (
                                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border capitalize ${String(row.type || '').toLowerCase() === 'collection'
                                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                                    : 'bg-stone-100 text-stone-700 border-stone-200'
                                  }`}>
                                  {row.type ? (row.type.charAt(0).toUpperCase() + row.type.slice(1)) : 'Category'}
                                </span>
                              )}
                              {row.banner && (row.banner.url || (typeof row.banner === 'string' && row.banner)) && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-medium">
                                  Banner ✓
                                </span>
                              )}
                              {row.icon && (row.icon.url || (typeof row.icon === 'string' && row.icon)) && !isEmoji && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/60 text-[10px] font-medium">
                                  Icon ✓
                                </span>
                              )}
                              {Array.isArray(row.promoBanners) && row.promoBanners.length > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200/60 text-[10px] font-medium flex items-center gap-1">
                                  <HiOutlineSparkles className="w-3 h-3 text-purple-500" />
                                  {row.promoBanners.length} Promo Banner{row.promoBanners.length > 1 ? 's' : ''}
                                </span>
                              )}
                              {isCategoryPage &&
                                (Array.isArray(row.sizingConfig)
                                  ? row.sizingConfig
                                  : row.sizingConfig
                                    ? [row.sizingConfig]
                                    : []
                                )
                                  .filter((cfg) => cfg?.isScalable)
                                  .map((cfg, cfgIdx) => (
                                    <span
                                      key={cfg._id || cfg.sizeType || cfgIdx}
                                      className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60 text-[10px] font-medium"
                                      title={`${cfg.sizeType ? `${cfg.sizeType}: ` : ''}Base ${cfg.baseSize}, Step ${cfg.stepSize}, ±${cfg.percentPerStep}%`}
                                    >
                                      📏 {cfg.sizeType || cfg.sizeLabel || 'Scalable'} ({cfg.sizeLabel || 'Size'})
                                    </span>
                                  ))}
                            </div>
                          </td>
                        )}

                        {/* VISIBILITY COLUMN (Web & App) */}
                        {isProductCatalogPage && (
                          <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5 bg-stone-50/90 p-1 rounded-lg border border-stone-200/80 shadow-2xs">
                              {/* Web Status Toggle */}
                              <button
                                type="button"
                                onClick={(e) => handleToggleProductVisibility(row, 'web', e)}
                                disabled={updatingVisibilityId === `${row._id || row.id}-web`}
                                title={isWebVisible ? 'Web: Visible (Click to Hide)' : 'Web: Hidden (Click to Show)'}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer ${isWebVisible
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100'
                                    : 'bg-white text-stone-400 border-stone-200 hover:text-stone-600 hover:bg-stone-50'
                                  }`}
                              >
                                <span className="text-[10px]">🌐</span>
                                <span>Web</span>
                              </button>

                              {/* App Status Toggle */}
                              <button
                                type="button"
                                onClick={(e) => handleToggleProductVisibility(row, 'app', e)}
                                disabled={updatingVisibilityId === `${row._id || row.id}-app`}
                                title={isAppVisible ? 'App: Visible (Click to Hide)' : 'App: Hidden (Click to Show)'}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer ${isAppVisible
                                    ? 'bg-sky-50 text-sky-700 border-sky-200/80 hover:bg-sky-100'
                                    : 'bg-white text-stone-400 border-stone-200 hover:text-stone-600 hover:bg-stone-50'
                                  }`}
                              >
                                <span className="text-[10px]">📱</span>
                                <span>App</span>
                              </button>
                            </div>
                          </td>
                        )}

                        {/* CATEGORY ORDER COLUMN */}
                        {isCategoryPage && (
                          <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="number"
                              min="0"
                              placeholder="0"
                              key={`${row._id || row.id}-${row.order ?? 0}`}
                              defaultValue={row.order !== undefined && row.order !== null ? row.order : 0}
                              onFocus={(e) => {
                                if (e.target.value === '0') {
                                  e.target.value = '';
                                }
                              }}
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (raw.length > 1 && raw.startsWith('0')) {
                                  e.target.value = String(Math.max(0, Number(raw) || 0));
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.target.blur();
                                }
                              }}
                              onBlur={async (e) => {
                                const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
                                e.target.value = String(val);
                                if (val === (row.order ?? 0)) return;
                                try {
                                  await api.put(`/categories/${row._id || row.id}`, { order: val });
                                  clearRequestCache(`dyn:${config.endpoint}`);
                                  toast.success(`Order updated to ${val}`);
                                  setItems((prev) =>
                                    prev.map((item) =>
                                      (item._id || item.id) === (row._id || row.id) ? { ...item, order: val } : item
                                    )
                                  );
                                } catch (err) {
                                  toast.error(err.response?.data?.message || 'Failed to update order');
                                  e.target.value = String(row.order ?? 0);
                                }
                              }}
                              className="w-16 h-7 text-center rounded-lg border border-stone-200 bg-stone-50 hover:bg-white focus:bg-white text-xs font-bold text-stone-800 focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 outline-none transition-all shadow-2xs mx-auto block cursor-text"
                              title="Click to edit display order directly"
                            />
                          </td>
                        )}

                        {/* STATUS COLUMN */}
                        <td className="py-2.5 px-3 text-center" onClick={(e) => isProductCatalogPage && handleToggleProductStatus(row, e)}>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize transition-all ${isProductCatalogPage ? 'cursor-pointer hover:scale-105 select-none' : ''
                              } ${isInactive
                                ? 'bg-stone-100 text-stone-600 border-stone-200'
                                : statusStr === 'approved'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-[#faf5ed] text-[#8b6f4e] border-[#e8d8c0]'
                              }`}
                            title={isProductCatalogPage ? 'Click to toggle status (draft / approved)' : undefined}
                          >
                            {statusStr}
                          </span>
                        </td>

                        {/* ACTIONS */}
                        <td className="py-2.5 pr-4 pl-2 whitespace-nowrap text-right">
                          <RowActions
                            record={row}
                            detailsEndpoint={config.endpoint}
                            onView={() => handleEditProductRecord(row)}
                            onOpenWebsite={isProductCatalogPage ? () => openProductPreview(row) : undefined}
                            onEdit={() => handleEditProductRecord(row)}
                            onDelete={() => handleDelete(row._id || row.id, rowLabel)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Luxury Common Pagination */}
              <Pagination
                currentPage={currentPage}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* ─── Create / Edit Record Modal ────────────────────────────── */}
      {isModalOpen && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/40 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => {
            setIsModalOpen(false);
            setEditingRecord(null);
          }}
        >
          <div
            className={`bg-[#fcfbf9] rounded-2xl sm:rounded-3xl ${isCategoryPage
                ? 'max-w-4xl flex flex-col overflow-hidden'
                : 'max-w-lg p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto'
              } w-full shadow-2xl border border-stone-200 animate-in fade-in zoom-in duration-200 max-h-[90vh]`}
            onClick={(e) => e.stopPropagation()}
          >
            {isCategoryPage ? (
              <div className="flex items-center justify-between px-5 sm:px-7 py-4 sm:py-5 border-b border-stone-200/80 bg-white shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-700 shrink-0">
                    <HiOutlineFolder className="w-5 h-5 text-stone-700" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight">
                      {editingRecord ? 'Edit Category' : 'Add Category'}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Configure category details, visual assets, and sizing rules
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingRecord(null);
                  }}
                  className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
                >
                  <HiOutlineX className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between pb-3.5 border-b border-stone-100">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-stone-900 tracking-tight">
                    {editingRecord ? 'Edit' : 'Add'} {singleName}
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8b6f4e] block mt-0.5">
                    LUXURY CATALOG MANAGEMENT
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingRecord(null);
                  }}
                  className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-50 rounded-xl transition-colors cursor-pointer"
                >
                  <HiOutlineX className="w-5 h-5" />
                </button>
              </div>
            )}

            {isCategoryPage ? (() => {
              const promoBannerCount = Array.isArray(formData.promoBanners) ? formData.promoBanners.length : 0;
              const sizingRules = Array.isArray(formData.sizingConfig)
                ? formData.sizingConfig
                : formData.sizingConfig && typeof formData.sizingConfig === 'object'
                  ? [formData.sizingConfig]
                  : [];

              const iconUrlCheck = typeof formData.icon === 'object' ? formData.icon?.url || '' : formData.icon || '';
              const bannerUrlCheck = typeof formData.banner === 'object' ? formData.banner?.url || '' : formData.banner || '';
              const sizeChartUrlCheck = typeof formData.sizeChart === 'object' ? formData.sizeChart?.url || '' : formData.sizeChart || '';
              const mediaUploadedCount = [iconUrlCheck, bannerUrlCheck, sizeChartUrlCheck].filter((u) => Boolean(String(u || '').trim())).length;

              const categoryTabs = [
                { id: 'details', label: 'General Details' },
                { id: 'media', label: 'Media & Size Chart', badge: `${mediaUploadedCount}/3` },
                { id: 'banners', label: 'Promo Banners', badge: promoBannerCount > 0 ? String(promoBannerCount) : null },
                { id: 'sizing', label: 'Sizing Rules', badge: sizingRules.length > 0 ? String(sizingRules.length) : null },
              ];
              const activeTabIdx = Math.max(0, categoryTabs.findIndex((t) => t.id === categoryModalTab));

              const updateSizingRule = (idx, updater) => {
                setFormData((prev) => {
                  const list = Array.isArray(prev.sizingConfig)
                    ? [...prev.sizingConfig]
                    : prev.sizingConfig && typeof prev.sizingConfig === 'object'
                      ? [prev.sizingConfig]
                      : [];
                  const current = list[idx] || {};
                  list[idx] = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
                  return { ...prev, sizingConfig: list };
                });
              };

              const addSizingRule = () => {
                setFormData((prev) => {
                  const list = Array.isArray(prev.sizingConfig)
                    ? [...prev.sizingConfig]
                    : prev.sizingConfig && typeof prev.sizingConfig === 'object'
                      ? [prev.sizingConfig]
                      : [];
                  list.push({
                    _isNew: true,
                    sizeType: '',
                    isScalable: true,
                    sizeLabel: 'Size',
                    baseSize: 7.0,
                    stepSize: 1.0,
                    percentPerStep: 2.5,
                  });
                  return { ...prev, sizingConfig: list };
                });
              };

              const removeSizingRule = (idx) => {
                setFormData((prev) => {
                  const list = Array.isArray(prev.sizingConfig) ? [...prev.sizingConfig] : [];
                  if (list.length <= 1) return prev;
                  list.splice(idx, 1);
                  return { ...prev, sizingConfig: list };
                });
              };

              return (
                <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
                  {/* ─── HORIZONTAL TAB NAVIGATION ─── */}
                  <div className="px-5 sm:px-7 bg-white border-b border-stone-200/80 flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
                    {categoryTabs.map((tab) => {
                      const isActive = categoryModalTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCategoryModalTab(tab.id)}
                          style={
                            isActive
                              ? { borderBottomColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)', color: '#1c1917' }
                              : undefined
                          }
                          className={`relative flex items-center gap-2 whitespace-nowrap px-3 sm:px-4 py-3 text-xs sm:text-[13px] border-b-2 transition-colors cursor-pointer ${
                            isActive
                              ? 'font-bold border-[var(--theme-primary,#8b6f4e)] text-stone-900'
                              : 'font-medium border-transparent text-stone-500 hover:text-stone-800 hover:bg-stone-50/70'
                          }`}
                        >
                          <span>{tab.label}</span>
                          {tab.badge && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                                isActive
                                  ? 'bg-stone-900 text-white'
                                  : 'bg-stone-100 text-stone-600 border border-stone-200/80'
                              }`}
                            >
                              {tab.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* ─── ACTIVE TAB CONTENT ─── */}
                  <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                    {/* TAB 1: GENERAL DETAILS */}
                    {categoryModalTab === 'details' && (
                      <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-5 shadow-2xs">
                        <div>
                          <h4 className="text-sm font-bold text-stone-900 leading-tight">
                            General Information
                          </h4>
                          <p className="text-xs text-stone-500 mt-0.5">
                            Set the category name, type, storefront ordering, and visibility status.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start">
                          {/* Category Name */}
                          <div>
                            <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                              Category Name <span className="text-rose-500 font-bold">*</span>
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Rings, Necklaces, Bracelets"
                              value={formData.name || ''}
                              onChange={(e) =>
                                setFormData((prev) => ({ ...prev, name: e.target.value }))
                              }
                              className="w-full h-11 px-4 text-xs sm:text-sm font-medium text-stone-900 bg-white border border-stone-200 rounded-xl hover:border-stone-300 focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs placeholder:text-stone-400"
                            />
                          </div>

                          {/* Category Type */}
                          <div>
                            <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                              Category Type
                            </label>
                            <Dropdown
                              value={formData.type || 'category'}
                              onChange={(val) =>
                                setFormData((prev) => ({ ...prev, type: val }))
                              }
                              options={[
                                { value: 'category', label: 'Category' },
                                { value: 'collection', label: 'Collection' },
                              ]}
                              placeholder="Select Category Type"
                              size="field"
                              buttonClassName="w-full h-11 px-4 rounded-xl border border-stone-200 hover:border-stone-300 bg-white text-stone-900 text-xs sm:text-sm font-medium shadow-2xs flex items-center justify-between"
                            />
                          </div>

                          {/* Display Order */}
                          <div>
                            <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                              Display Order
                            </label>
                            <input
                              type="number"
                              min="0"
                              placeholder="0"
                              value={formData.order !== undefined && formData.order !== null ? formData.order : ''}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  order: e.target.value === '' ? '' : Number(e.target.value),
                                }))
                              }
                              className="w-full h-11 px-4 text-xs sm:text-sm font-medium text-stone-900 bg-white border border-stone-200 rounded-xl hover:border-stone-300 focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs placeholder:text-stone-400"
                            />
                          </div>

                          {/* Category Status Toggle */}
                          <div>
                            <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                              Category Status
                            </label>
                            <div className="h-11 flex items-center justify-between px-4 bg-white border border-stone-200 rounded-xl hover:border-stone-300 transition-colors shadow-2xs">
                              <span className="text-xs sm:text-sm font-semibold text-stone-800">
                                {formData.status === 'active'
                                  ? 'Active (Visible on Storefront)'
                                  : 'Inactive (Hidden)'}
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={formData.status === 'active'}
                                onClick={() =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    status: prev.status === 'active' ? 'inactive' : 'active',
                                  }))
                                }
                                style={
                                  formData.status === 'active'
                                    ? {
                                      backgroundColor:
                                        currentTheme?.primary || 'var(--theme-primary, #855836)',
                                    }
                                    : undefined
                                }
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${formData.status === 'active'
                                    ? 'bg-[var(--theme-primary,#855836)]'
                                    : 'bg-stone-300'
                                  }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${formData.status === 'active'
                                      ? 'translate-x-4'
                                      : 'translate-x-0'
                                    }`}
                                />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 2: MEDIA & SIZE CHART */}
                    {categoryModalTab === 'media' && (
                      <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-5 shadow-2xs">
                        <div>
                          <h4 className="text-sm font-bold text-stone-900 leading-tight">
                            Media &amp; Visual Assets
                          </h4>
                          <p className="text-xs text-stone-500 mt-0.5">
                            Upload the navigation icon, hero banner image, and optional size chart guide.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                          {/* Col 1: Category Icon */}
                          {(() => {
                            const iconVal = formData.icon;
                            const iconUrl = typeof iconVal === 'object' ? iconVal?.url || '' : iconVal || '';
                            const hasIcon = Boolean(iconUrl && typeof iconUrl === 'string' && iconUrl.trim().length > 0);

                            return (
                              <div className="flex flex-col h-full">
                                <div className="mb-2">
                                  <label className="text-xs font-bold text-stone-900 block leading-tight">
                                    Category Icon <span className="text-rose-500 font-bold">*</span>
                                  </label>
                                  <span className="text-[11px] text-stone-400 font-normal block mt-0.5">
                                    PNG, JPG, SVG or WEBP
                                  </span>
                                </div>

                                <div className="flex-1 min-h-[164px] relative rounded-xl border border-dashed border-stone-200 hover:border-[#8b6f4e] bg-white p-3 flex flex-col items-center justify-center text-center transition-all group shadow-2xs">
                                  {uploadingField === 'icon' ? (
                                    <div className="flex flex-col items-center justify-center py-4 gap-2">
                                      <div className="w-6 h-6 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                      <span className="text-[11px] font-medium text-[#8b6f4e]">Uploading icon...</span>
                                    </div>
                                  ) : hasIcon ? (
                                    <div className="flex flex-col items-center justify-center w-full h-full py-1">
                                      <div
                                        onClick={() => iconUrl && openImagePreview(getMediaUrl(iconUrl), { title: `${formData.name || 'Category'} Icon` })}
                                        className="w-20 h-20 rounded-xl border border-stone-100 bg-[#FAF4ED]/50 p-2 flex items-center justify-center overflow-hidden shadow-2xs mb-2.5 cursor-pointer group/icon relative hover:border-[#8b6f4e]/50 transition-all"
                                        title="Click to zoom in"
                                      >
                                        <img
                                          src={getMediaUrl(iconUrl)}
                                          alt="Category Icon"
                                          className="w-full h-full object-contain transition-transform group-hover/icon:scale-105"
                                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                        />
                                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/icon:opacity-100 transition-opacity flex items-center justify-center text-white">
                                          <HiOutlineEye className="w-4 h-4" />
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <label
                                          {...getUploadTriggerProps()}
                                          className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                        >
                                          <span>Change</span>
                                          <input
                                            type="file"
                                            accept="image/png, image/jpeg, image/svg+xml, image/webp"
                                            className="hidden"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                handleFileUpload('icon', file, 'categories');
                                                e.target.value = '';
                                              }
                                            }}
                                          />
                                        </label>
                                        <span className="text-stone-300">•</span>
                                        <button
                                          type="button"
                                          onClick={() => handleClearImageField('icon')}
                                          className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                        >
                                          Remove
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label
                                      {...getUploadTriggerProps()}
                                      className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-3 group rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                    >
                                      <input
                                        type="file"
                                        accept="image/png, image/jpeg, image/svg+xml, image/webp"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleFileUpload('icon', file, 'categories');
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                      <HiOutlinePhotograph className="w-8 h-8 text-stone-400 group-hover:text-[#8b6f4e] transition-colors mb-1.5" />
                                      <span className="text-xs font-semibold text-stone-800 group-hover:text-[#8b6f4e] transition-colors">
                                        Click to upload
                                      </span>
                                    </label>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Col 2: Category Banner */}
                          {(() => {
                            const bannerVal = formData.banner;
                            const bannerUrl = typeof bannerVal === 'object' ? bannerVal?.url || '' : bannerVal || '';
                            const hasBanner = Boolean(bannerUrl && typeof bannerUrl === 'string' && bannerUrl.trim().length > 0);

                            return (
                              <div className="flex flex-col h-full">
                                <div className="mb-2">
                                  <label className="text-xs font-bold text-stone-900 block leading-tight">
                                    Category Banner <span className="text-rose-500 font-bold">*</span>
                                  </label>
                                  <span className="text-[11px] text-stone-400 font-normal block mt-0.5">
                                    Wide storefront header banner
                                  </span>
                                </div>

                                <div className="flex-1 min-h-[164px] relative rounded-xl border border-dashed border-stone-200 hover:border-[#8b6f4e] bg-white p-3 flex flex-col items-center justify-center text-center transition-all group shadow-2xs">
                                  {uploadingField === 'banner' ? (
                                    <div className="flex flex-col items-center justify-center py-4 gap-2">
                                      <div className="w-6 h-6 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                      <span className="text-[11px] font-medium text-[#8b6f4e]">Uploading banner...</span>
                                    </div>
                                  ) : hasBanner ? (
                                    <div className="flex flex-col items-center justify-center w-full h-full py-1">
                                      <div
                                        onClick={() => bannerUrl && openImagePreview(getMediaUrl(bannerUrl), { title: `${formData.name || 'Category'} Banner` })}
                                        className="w-full h-24 rounded-lg overflow-hidden border border-stone-200 shadow-2xs mb-2.5 bg-stone-100 cursor-pointer group/banner relative hover:border-[#8b6f4e]/50 transition-all"
                                        title="Click to zoom in"
                                      >
                                        <img
                                          src={getMediaUrl(bannerUrl)}
                                          alt="Banner preview"
                                          className="w-full h-full object-cover transition-transform group-hover/banner:scale-105"
                                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                        />
                                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/banner:opacity-100 transition-opacity flex items-center justify-center text-white">
                                          <HiOutlineEye className="w-4 h-4" />
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <label
                                          {...getUploadTriggerProps()}
                                          className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                        >
                                          <span>Change</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                handleFileUpload('banner', file, 'categories');
                                                e.target.value = '';
                                              }
                                            }}
                                          />
                                        </label>
                                        <span className="text-stone-300">•</span>
                                        <button
                                          type="button"
                                          onClick={() => handleClearImageField('banner')}
                                          className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                        >
                                          Remove
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label
                                      {...getUploadTriggerProps()}
                                      className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-3 group rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                    >
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleFileUpload('banner', file, 'categories');
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                      <HiOutlinePhotograph className="w-8 h-8 text-stone-400 group-hover:text-[#8b6f4e] transition-colors mb-1.5" />
                                      <span className="text-xs font-semibold text-stone-800 group-hover:text-[#8b6f4e] transition-colors">
                                        Click to upload
                                      </span>
                                    </label>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Col 3: Size Chart */}
                          {(() => {
                            const sizeChartVal = formData.sizeChart;
                            const sizeChartUrl = typeof sizeChartVal === 'object' ? sizeChartVal?.url || '' : sizeChartVal || '';
                            const hasSizeChart = Boolean(sizeChartUrl && typeof sizeChartUrl === 'string' && sizeChartUrl.trim().length > 0);

                            return (
                              <div className="flex flex-col h-full">
                                <div className="mb-2">
                                  <label className="text-xs font-bold text-stone-900 block leading-tight">
                                    Size Chart <span className="text-stone-400 font-normal text-[11px]">(Optional)</span>
                                  </label>
                                  <span className="text-[11px] text-stone-400 font-normal block mt-0.5 truncate">
                                    PDF document or Image
                                  </span>
                                </div>

                                <div className="flex-1 min-h-[164px] relative rounded-xl border border-dashed border-stone-200 hover:border-[#8b6f4e] bg-white p-3 flex flex-col items-center justify-center text-center transition-all group shadow-2xs">
                                  {uploadingField === 'sizeChart' ? (
                                    <div className="flex flex-col items-center justify-center py-4 gap-2">
                                      <div className="w-6 h-6 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                      <span className="text-[11px] font-medium text-[#8b6f4e]">Uploading size chart...</span>
                                    </div>
                                  ) : hasSizeChart ? (
                                    <div className="flex flex-col items-center justify-center w-full h-full py-1">
                                      {/\.pdf($|\?)/i.test(sizeChartUrl) ? (
                                        <div className="w-full h-24 rounded-lg overflow-hidden border border-rose-200 bg-rose-50/60 p-2 flex flex-col items-center justify-center gap-1 shadow-2xs mb-2.5">
                                          <div className="flex items-center gap-1.5 text-rose-600 font-bold text-xs">
                                            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono text-[10px]">PDF</span>
                                            <span>Size Guide Document</span>
                                          </div>
                                        </div>
                                      ) : (
                                        <div
                                          onClick={() => sizeChartUrl && openImagePreview(getMediaUrl(sizeChartUrl), { title: `${formData.name || 'Category'} Size Chart` })}
                                          className="w-full h-24 rounded-lg overflow-hidden border border-stone-200 shadow-2xs mb-2.5 bg-stone-50 p-1 flex items-center justify-center cursor-pointer group/size relative hover:border-[#8b6f4e]/50 transition-all"
                                          title="Click to zoom in"
                                        >
                                          <img
                                            src={getMediaUrl(sizeChartUrl)}
                                            alt="Size Chart preview"
                                            className="w-full h-full object-contain transition-transform group-hover/size:scale-105"
                                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                          />
                                          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/size:opacity-100 transition-opacity flex items-center justify-center text-white">
                                            <HiOutlineEye className="w-4 h-4" />
                                          </div>
                                        </div>
                                      )}
                                      <div className="flex items-center gap-2">
                                        <a
                                          href={getMediaUrl(sizeChartUrl)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[11px] font-semibold text-stone-600 hover:text-[#8b6f4e] hover:underline flex items-center gap-0.5"
                                        >
                                          View <HiOutlineExternalLink className="w-3 h-3" />
                                        </a>
                                        <span className="text-stone-300">•</span>
                                        <label
                                          {...getUploadTriggerProps()}
                                          className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                        >
                                          <span>Change</span>
                                          <input
                                            type="file"
                                            accept="image/*,application/pdf,.pdf"
                                            className="hidden"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                handleFileUpload('sizeChart', file, 'categories');
                                                e.target.value = '';
                                              }
                                            }}
                                          />
                                        </label>
                                        <span className="text-stone-300">•</span>
                                        <button
                                          type="button"
                                          onClick={() => handleClearImageField('sizeChart')}
                                          className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                        >
                                          Remove
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <label
                                      {...getUploadTriggerProps()}
                                      className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-3 group rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                    >
                                      <input
                                        type="file"
                                        accept="image/*,application/pdf,.pdf"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleFileUpload('sizeChart', file, 'categories');
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                      <HiOutlinePhotograph className="w-8 h-8 text-stone-400 group-hover:text-[#8b6f4e] transition-colors mb-1.5" />
                                      <span className="text-xs font-semibold text-stone-800 group-hover:text-[#8b6f4e] transition-colors">
                                        Click to upload
                                      </span>
                                    </label>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {/* TAB 3: PROMO BANNERS */}
                    {categoryModalTab === 'banners' && (
                      <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-4 shadow-2xs">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                          <div>
                            <h4 className="text-sm font-bold text-stone-900 leading-tight">
                              Promo Banners <span className="text-stone-400 font-normal text-xs">(Optional)</span>
                            </h4>
                            <p className="text-xs text-stone-500 mt-0.5">
                              Add promotional banners to showcase featured highlights inside this category.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={handleAddBannerBox}
                            style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                            className="px-3.5 py-2 rounded-xl hover:opacity-90 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
                          >
                            <HiOutlinePlus className="w-3.5 h-3.5" />
                            <span>Add Banner</span>
                          </button>
                        </div>

                        {!(formData.promoBanners && formData.promoBanners.length > 0) ? (
                          <div className="min-h-[160px] border border-dashed border-stone-200 rounded-xl bg-stone-50/40 p-6 flex flex-col items-center justify-center text-center">
                            <HiOutlinePhotograph className="w-9 h-9 text-stone-300 mb-2" />
                            <span className="text-xs font-semibold text-stone-700">No promo banners yet</span>
                            <span className="text-[11px] text-stone-400 mt-0.5">
                              Click &quot;Add Banner&quot; to attach promotional category imagery.
                            </span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {formData.promoBanners.map((banner, index) => {
                              const bannerImg =
                                banner.imageUrl ||
                                (typeof banner.image === 'object' ? banner.image?.url : banner.image) ||
                                '';
                              const isUploadingThis = uploadingBannerIndex === index;

                              return (
                                <div
                                  key={banner._id || index}
                                  className="rounded-xl border border-stone-200 bg-white p-3 flex items-center gap-3 shadow-2xs hover:border-stone-300 transition-colors"
                                >
                                  <input
                                    ref={(el) => {
                                      bannerFileInputRefs.current[index] = el;
                                    }}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={isUploadingThis}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) handleUploadBannerImageAtIndex(index, file);
                                      e.target.value = '';
                                    }}
                                  />

                                  {bannerImg ? (
                                    <div
                                      onClick={() => {
                                        const allPromoUrls = formData.promoBanners
                                          .map((b) => getMediaUrl(b.imageUrl || (typeof b.image === 'object' ? b.image?.url : b.image) || ''))
                                          .filter(Boolean);
                                        openImagePreview(getMediaUrl(bannerImg), {
                                          title: `Promo Banner: ${banner.title || 'Untitled'}`,
                                          gallery: allPromoUrls,
                                        });
                                      }}
                                      className="w-16 h-12 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden shrink-0 group/p relative cursor-pointer hover:border-[#8b6f4e]/60 transition-all"
                                      title="Click to view full preview"
                                    >
                                      <img
                                        src={getMediaUrl(bannerImg)}
                                        alt={banner.title || 'Banner'}
                                        className="w-full h-full object-cover transition-transform group-hover/p:scale-105"
                                        onError={(e) => {
                                          e.currentTarget.onerror = null;
                                          e.currentTarget.src =
                                            'https://placehold.co/100x70/f5efe6/8b6f4e?text=Banner';
                                        }}
                                      />
                                      {isUploadingThis ? (
                                        <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                          <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                                        </div>
                                      ) : (
                                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/p:opacity-100 transition-opacity flex items-center justify-center text-white">
                                          <HiOutlineEye className="w-4 h-4" />
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => bannerFileInputRefs.current[index]?.click()}
                                      disabled={isUploadingThis}
                                      title="Click to upload banner image"
                                      className="w-16 h-12 rounded-lg border border-dashed border-stone-300 bg-stone-50 hover:bg-white hover:border-[#8b6f4e] flex flex-col items-center justify-center gap-0.5 text-stone-400 hover:text-[#8b6f4e] shrink-0 transition-colors cursor-pointer"
                                    >
                                      {isUploadingThis ? (
                                        <div className="w-4 h-4 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                      ) : (
                                        <>
                                          <HiOutlineUpload className="w-3.5 h-3.5" />
                                          <span className="text-[9px] font-semibold leading-none">Upload</span>
                                        </>
                                      )}
                                    </button>
                                  )}

                                  <div className="flex-1 min-w-0">
                                    <label className="text-[10px] font-bold text-stone-700 block mb-1">
                                      Banner Title
                                    </label>
                                    <input
                                      type="text"
                                      value={banner.title || ''}
                                      placeholder="e.g. New Arrivals"
                                      onChange={(e) => handleUpdateBannerTitle(index, e.target.value)}
                                      className="w-full px-2.5 py-1.5 text-xs font-medium text-stone-900 bg-stone-50/70 hover:bg-stone-50 focus:bg-white border border-stone-200 focus:border-[#8b6f4e] rounded-lg focus:outline-none transition-colors"
                                    />
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <EditActionButton
                                      onClick={() => bannerFileInputRefs.current[index]?.click()}
                                      title={bannerImg ? 'Change Banner Image' : 'Upload Banner Image'}
                                    />
                                    <DeleteActionButton
                                      onClick={() => handleDeletePromoBannerItem(index)}
                                      title="Delete Banner"
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 4: JEWELRY SIZING RULES */}
                    {categoryModalTab === 'sizing' && (
                      <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-4 shadow-2xs">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                          <div>
                            <h4 className="text-sm font-bold text-stone-900 leading-tight">
                              Jewelry Sizing Engine Configuration
                            </h4>
                            <p className="text-xs text-stone-500 mt-0.5">
                              Configure scaling rules per size type (e.g., Rings, Bangles, Bracelets).
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={addSizingRule}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-800 shadow-2xs cursor-pointer transition-colors"
                          >
                            <HiOutlinePlus className="w-3.5 h-3.5" />
                            Add Sizing Type
                          </button>
                        </div>

                        <datalist id="sizing-type-suggestions">
                          <option value="Ring" />
                          <option value="Bangle" />
                          <option value="Bracelet" />
                          <option value="Necklace" />
                          <option value="Earring" />
                          <option value="Collection" />
                        </datalist>

                        <div className="space-y-3.5">
                          {sizingRules.map((rule, ruleIdx) => (
                            <div
                              key={rule._id || `sizing-rule-${ruleIdx}`}
                              className="rounded-xl border border-stone-200/80 bg-stone-50/40 p-4 space-y-3"
                            >
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-md bg-stone-200/70 text-stone-800 text-[11px] font-bold">
                                    Rule #{ruleIdx + 1}
                                  </span>
                                  {rule.sizeType ? (
                                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold">
                                      {rule.sizeType}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-stone-400 font-medium">
                                      Default / All Size Types
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  <div className="flex items-center gap-2.5 bg-white px-3 py-1 rounded-xl border border-stone-200 shadow-2xs">
                                    <span className="text-[11px] font-bold text-stone-800">
                                      {rule.isScalable ? 'Size Scales Gold Weight' : 'Fixed Gold Weight'}
                                    </span>
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={Boolean(rule.isScalable)}
                                      onClick={() => updateSizingRule(ruleIdx, { isScalable: !rule.isScalable })}
                                      style={rule.isScalable ? { backgroundColor: currentTheme?.primary || 'var(--theme-primary, #855836)' } : undefined}
                                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${rule.isScalable ? 'bg-[var(--theme-primary,#855836)]' : 'bg-stone-300'}`}
                                    >
                                      <span
                                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${rule.isScalable ? 'translate-x-4' : 'translate-x-0'}`}
                                      />
                                    </button>
                                  </div>

                                  {sizingRules.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeSizingRule(ruleIdx)}
                                      title="Remove sizing rule"
                                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                                    >
                                      <HiOutlineTrash className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {rule.isScalable ? (
                                <div className="space-y-3 pt-2 border-t border-stone-200/60">
                                  {rule._isNew && (
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                                        Quick Fill Rule:
                                      </label>
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateSizingRule(ruleIdx, {
                                              sizeType: 'Ring',
                                              isScalable: true,
                                              sizeLabel: 'Size (US)',
                                              baseSize: 7.0,
                                              stepSize: 1.0,
                                              percentPerStep: 2.5,
                                            })
                                          }
                                          className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                        >
                                          💍 Rings (US 7.0 · Step 1.0 · ±2.5%)
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateSizingRule(ruleIdx, {
                                              sizeType: 'Bangle',
                                              isScalable: true,
                                              sizeLabel: 'Bangle Size',
                                              baseSize: 2.4,
                                              stepSize: 0.2,
                                              percentPerStep: 4.0,
                                            })
                                          }
                                          className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                        >
                                          ⭕ Bangles (2.4 · Step 0.2 · ±4.0%)
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateSizingRule(ruleIdx, {
                                              sizeType: 'Bracelet',
                                              isScalable: true,
                                              sizeLabel: 'Length (Inch)',
                                              baseSize: 7.0,
                                              stepSize: 0.5,
                                              percentPerStep: 3.0,
                                            })
                                          }
                                          className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                        >
                                          ✨ Bracelets (7.0&quot; · Step 0.5&quot; · ±3.0%)
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateSizingRule(ruleIdx, {
                                              sizeType: 'Necklace',
                                              isScalable: true,
                                              sizeLabel: 'Chain Length (Inch)',
                                              baseSize: 16.0,
                                              stepSize: 2.0,
                                              percentPerStep: 10.0,
                                            })
                                          }
                                          className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                        >
                                          📿 Necklaces (16.0&quot; · Step 2.0&quot; · ±10.0%)
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                                    <div>
                                      <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                        Size Type
                                      </label>
                                      <input
                                        type="text"
                                        list="sizing-type-suggestions"
                                        placeholder="e.g. Bangle, Bracelet"
                                        value={rule.sizeType || ''}
                                        onChange={(e) => updateSizingRule(ruleIdx, { sizeType: e.target.value })}
                                        className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                        Storefront Size Label
                                      </label>
                                      <input
                                        type="text"
                                        placeholder="e.g. Size (US), Bangle Size"
                                        value={rule.sizeLabel || ''}
                                        onChange={(e) => updateSizingRule(ruleIdx, { sizeLabel: e.target.value })}
                                        className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                        CAD Base Size
                                      </label>
                                      <input
                                        type="number"
                                        step="0.1"
                                        placeholder="e.g. 7.0 or 2.4"
                                        value={rule.baseSize ?? 7.0}
                                        onChange={(e) =>
                                          updateSizingRule(ruleIdx, { baseSize: parseFloat(e.target.value) || 0 })
                                        }
                                        className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                        Step Size Increment
                                      </label>
                                      <input
                                        type="number"
                                        step="0.1"
                                        placeholder="e.g. 1.0 or 0.2"
                                        value={rule.stepSize ?? 1.0}
                                        onChange={(e) =>
                                          updateSizingRule(ruleIdx, { stepSize: parseFloat(e.target.value) || 0 })
                                        }
                                        className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                        Weight Change % / Step
                                      </label>
                                      <div className="relative">
                                        <input
                                          type="number"
                                          step="0.1"
                                          placeholder="e.g. 2.5"
                                          value={rule.percentPerStep ?? 2.5}
                                          onChange={(e) =>
                                            updateSizingRule(ruleIdx, { percentPerStep: parseFloat(e.target.value) || 0 })
                                          }
                                          className="w-full h-9 pl-3 pr-7 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                        />
                                        <span className="absolute right-2.5 top-2 text-xs font-bold text-stone-400 pointer-events-none">
                                          %
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-white border border-stone-200/80 rounded-xl px-3.5 py-2 text-[11px] text-stone-700 flex items-center gap-2">
                                    <span className="text-sm">💡</span>
                                    <span>
                                      <strong>Formula ({rule.sizeType || 'Default'}):</strong> Every <strong>{rule.stepSize || 1.0}</strong> step difference from base <strong>{rule.baseSize ?? 7.0}</strong> will adjust metal weight by <strong>±{rule.percentPerStep ?? 0}%</strong>.
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <div className="pt-2 border-t border-stone-200/60 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                                  <div>
                                    <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                      Size Type
                                    </label>
                                    <input
                                      type="text"
                                      list="sizing-type-suggestions"
                                      placeholder="e.g. Earring, Collection"
                                      value={rule.sizeType || ''}
                                      onChange={(e) => updateSizingRule(ruleIdx, { sizeType: e.target.value })}
                                      className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                    />
                                  </div>
                                  <div className="sm:col-span-2 text-xs text-stone-500 italic pt-4">
                                    Fixed gold weight mode active: Sizes matching this type use the exact base metal weight entered on the product.
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ─── BOTTOM FOOTER BAR ─── */}
                  <div className="px-5 sm:px-7 py-3.5 border-t border-stone-200/80 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={activeTabIdx <= 0}
                        onClick={() => activeTabIdx > 0 && setCategoryModalTab(categoryTabs[activeTabIdx - 1].id)}
                        className="px-3.5 py-2 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={activeTabIdx >= categoryTabs.length - 1}
                        onClick={() => activeTabIdx < categoryTabs.length - 1 && setCategoryModalTab(categoryTabs[activeTabIdx + 1].id)}
                        className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-stone-50 hover:bg-stone-100 border border-stone-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                      >
                        Next
                      </button>
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setIsModalOpen(false);
                          setEditingRecord(null);
                        }}
                        className="px-5 py-2.5 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 border border-stone-200/90 rounded-xl transition-all shadow-2xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                        className="px-6 py-2.5 text-xs font-semibold text-white hover:opacity-95 rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        {saving
                          ? editingRecord
                            ? 'Saving...'
                            : 'Creating...'
                          : editingRecord
                            ? 'Save Changes'
                            : 'Create Category'}
                      </button>
                    </div>
                  </div>
                </form>
              );
            })() : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {config.fields?.map((field) => (
                  <div key={field.name} className="space-y-1">
                    {field.type === 'banner' ? (
                      (() => {
                        const bannerVal = formData[field.name];
                        const bannerUrl = typeof bannerVal === 'object' ? (bannerVal?.url || '') : (bannerVal || '');
                        const hasBanner = Boolean(bannerUrl && typeof bannerUrl === 'string' && bannerUrl.trim().length > 0);

                        return (
                          <div className="space-y-2 p-3.5 bg-stone-50/80 rounded-2xl border border-stone-200/80">
                            <div className="flex items-center gap-1.5">
                              <HiOutlinePhotograph className="w-4 h-4 text-[#8b6f4e]" />
                              <span className="text-xs font-bold text-stone-900">
                                {field.label}
                              </span>
                            </div>

                            <ThemeImageField key={editingRecord?._id || 'new'} module="category" recordId={editingRecord?._id} selectedThemeId={formData.themeId || ''} onThemeChange={(value) => { setFormData((previous) => ({ ...previous, themeId: value })); setPendingThemeImages({}); }} onPendingChange={(slot, image) => setPendingThemeImages((current) => ({ ...current, [slot]: image }))} slots={[{ key: 'banner', label: 'Category banner', url: bannerUrl }]}>
                              <div className="space-y-2 pt-1">
                                {hasBanner ? (
                                  <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100 group shadow-2xs">
                                    <img
                                      key={bannerUrl}
                                      src={getMediaUrl(bannerUrl)}
                                      alt="Banner preview"
                                      className="w-full h-28 object-cover"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                      onLoad={(e) => {
                                        e.currentTarget.style.display = 'block';
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                      <label
                                        {...getUploadTriggerProps()}
                                        className="px-3 py-1.5 bg-white text-stone-800 rounded-lg text-xs font-semibold hover:bg-stone-100 cursor-pointer shadow-md flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]"
                                      >
                                        <HiOutlineUpload className="w-3.5 h-3.5" />
                                        <span>Change</span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              handleFileUpload(field.name, file, 'categories');
                                              e.target.value = '';
                                            }
                                          }}
                                        />
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => handleClearImageField(field.name)}
                                        className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer shadow-md flex items-center gap-1"
                                      >
                                        <HiOutlineTrash className="w-3.5 h-3.5" />
                                        <span>Remove</span>
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <label
                                    {...getUploadTriggerProps(null, { disabled: uploadingField === field.name })}
                                    className={`w-full py-4 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40 ${uploadingField === field.name
                                        ? 'border-[#8b6f4e] bg-[#faf5ed]'
                                        : 'border-stone-200 bg-white hover:border-[#8b6f4e] hover:bg-[#fcfaf7]'
                                      }`}
                                  >
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      disabled={uploadingField === field.name}
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          handleFileUpload(field.name, file, 'categories');
                                          e.target.value = '';
                                        }
                                      }}
                                    />
                                    {uploadingField === field.name ? (
                                      <>
                                        <div className="w-5 h-5 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                        <span className="text-[11px] font-semibold text-[#8b6f4e]">
                                          Uploading banner...
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <HiOutlineUpload className="w-5 h-5 text-stone-400 group-hover:text-[#8b6f4e]" />
                                        <span className="text-xs font-semibold text-stone-700">
                                          Click to upload category banner
                                        </span>
                                      </>
                                    )}
                                  </label>
                                )}
                              </div>
                            </ThemeImageField>
                          </div>
                        );
                      })()
                    ) : field.type === 'icon' ? (
                      (() => {
                        const iconVal = formData[field.name];
                        const iconUrl = typeof iconVal === 'object' ? (iconVal?.url || '') : (iconVal || '');
                        const hasIcon = Boolean(iconUrl && typeof iconUrl === 'string' && iconUrl.trim().length > 0);

                        return (
                          <ThemeImageField key={editingRecord?._id || 'new'} module="category" recordId={editingRecord?._id} selectedThemeId={formData.themeId || ''} onThemeChange={(value) => { setFormData((previous) => ({ ...previous, themeId: value })); setPendingThemeImages({}); }} onPendingChange={(slot, image) => setPendingThemeImages((current) => ({ ...current, [slot]: image }))} slots={[{ key: 'icon', label: 'Category icon', url: iconUrl }]}>
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                                <HiOutlineSparkles className="w-3.5 h-3.5 text-[#8b6f4e]" />
                                <span>{field.label}</span>
                              </label>

                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl border border-stone-200 bg-[#fdfcfb] flex items-center justify-center shrink-0 overflow-hidden shadow-2xs relative">
                                  {uploadingField === field.name ? (
                                    <div className="w-5 h-5 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                  ) : hasIcon ? (
                                    <img
                                      key={iconUrl}
                                      src={getMediaUrl(iconUrl)}
                                      alt="Category Icon"
                                      className="w-full h-full object-contain p-1.5"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                      onLoad={(e) => {
                                        e.currentTarget.style.display = 'block';
                                      }}
                                    />
                                  ) : (
                                    <HiOutlineSparkles className="w-5 h-5 text-stone-300" />
                                  )}
                                </div>

                                <label
                                  {...getUploadTriggerProps(null, { disabled: uploadingField === field.name })}
                                  className="flex-1 py-2.5 px-4 bg-stone-50 hover:bg-stone-100 border border-dashed border-stone-200 hover:border-[#8b6f4e] focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/25 rounded-xl text-stone-700 transition-all cursor-pointer flex items-center justify-center gap-2 text-xs font-semibold shadow-2xs"
                                >
                                  {uploadingField === field.name ? (
                                    <>
                                      <div className="w-3.5 h-3.5 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                      <span className="text-[#8b6f4e]">Uploading icon...</span>
                                    </>
                                  ) : (
                                    <>
                                      <HiOutlineUpload className="w-4 h-4 text-stone-500" />
                                      <span>{hasIcon ? 'Change Category Icon' : 'Upload Category Icon'}</span>
                                    </>
                                  )}
                                  <input
                                    type="file"
                                    accept="image/png, image/jpeg, image/svg+xml, image/webp"
                                    className="hidden"
                                    disabled={uploadingField === field.name}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleFileUpload(field.name, file, 'categories');
                                        e.target.value = '';
                                      }
                                    }}
                                  />
                                </label>

                                {hasIcon && (
                                  <button
                                    type="button"
                                    onClick={() => handleClearImageField(field.name)}
                                    className="p-2.5 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors cursor-pointer border border-stone-200"
                                    title="Clear Icon"
                                  >
                                    <HiOutlineX className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </ThemeImageField>
                        );
                      })()
                    ) : (
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                          {field.label} {field.required && <span className="text-rose-500 font-bold">*</span>}
                        </label>
                        {field.type === 'select' ? (
                          <Dropdown
                            value={formData[field.name] || field.default || ''}
                            onChange={(val) =>
                              setFormData((prev) => ({ ...prev, [field.name]: val }))
                            }
                            options={field.options}
                            placeholder={`Select ${field.label}`}
                            size="field"
                            buttonClassName="w-full h-10 px-3.5 rounded-xl border border-stone-200 hover:border-stone-300 bg-white text-stone-900 text-xs sm:text-[13px] font-medium shadow-2xs"
                          />
                        ) : field.type === 'lookup' ? (
                          <Dropdown
                            value={formData[field.name] || ''}
                            onChange={(val) =>
                              setFormData((prev) => ({ ...prev, [field.name]: val }))
                            }
                            options={lookupData[field.name] || []}
                            placeholder={`Select ${field.label}`}
                            size="field"
                            buttonClassName="w-full h-10 px-3.5 rounded-xl border border-stone-200 hover:border-stone-300 bg-white text-stone-900 text-xs sm:text-[13px] font-medium shadow-2xs"
                          />
                        ) : (
                          <input
                            type={field.type}
                            required={field.required}
                            placeholder={field.placeholder || field.label}
                            value={formData[field.name] || ''}
                            onChange={(e) =>
                              setFormData((prev) => ({ ...prev, [field.name]: e.target.value }))
                            }
                            className="w-full h-10 px-3.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-stone-200 hover:border-stone-300 rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all shadow-2xs placeholder:text-stone-400"
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingRecord(null);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 text-xs font-semibold tracking-wider text-white bg-[#8b6f4e] hover:bg-[#785e40] rounded-xl uppercase shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {saving
                      ? editingRecord
                        ? 'Saving...'
                        : 'Creating...'
                      : editingRecord
                        ? 'Save Changes'
                        : 'Create Record'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>, document.body)
      )}

      {/* ─── View Record Details Modal ──────────────────────── */}
      {viewingRecord && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/45 backdrop-blur-xs animate-fadeIn"
          onClick={() => setViewingRecord(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200/90 space-y-4 animate-scaleUp max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#faf5ed] text-[#8b6f4e] flex items-center justify-center font-bold text-sm">
                  <HiOutlineEye className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900 leading-tight">
                    {`${singleName} Details`}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="w-8 h-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <HiOutlineX className="w-4 h-4" />
              </button>
            </div>
            {/* Media thumbnail if exists */}
            {(() => {
              const rawMedia = getRowThumbnail(viewingRecord);
              const mediaUrl = getMediaUrl(rawMedia);
              if (!mediaUrl) return null;
              return (
                <div className="w-full h-44 rounded-xl overflow-hidden bg-stone-50 border border-stone-200/60 flex items-center justify-center image-preview-container">
                  <img
                    src={mediaUrl}
                    alt={getRowLabel(viewingRecord)}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      const container = e.currentTarget.closest('.image-preview-container');
                      if (container) container.style.display = 'none';
                    }}
                  />
                </div>
              );
            })()}

            {/* Details Grid - Display All Available Fields */}
            <div className="space-y-2 bg-stone-50/70 p-3.5 sm:p-4 rounded-xl border border-stone-200/60 text-xs">
              {/* Name / Title */}
              <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-stone-200/50">
                <span className="text-stone-400 font-medium">Name / Title</span>
                <span className="font-bold text-stone-900 text-right break-words">{getRowLabel(viewingRecord)}</span>
              </div>

              {/* SKU / Tag */}
              {(viewingRecord.basicInfo?.sku || viewingRecord.ornate?.tagNo || viewingRecord.sku) && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">SKU / Tag</span>
                  <span className="font-mono text-stone-800 bg-stone-100 px-2 py-0.5 rounded text-[11px]">
                    {viewingRecord.basicInfo?.sku || viewingRecord.ornate?.tagNo || viewingRecord.sku}
                  </span>
                </div>
              )}

              {/* Web Visibility */}
              {isProductCatalogPage && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Web Visibility</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${viewingRecord.inweb !== false && viewingRecord.visibility?.web !== false
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-stone-100 text-stone-500 border-stone-200'
                      }`}
                  >
                    🌐 {viewingRecord.inweb !== false && viewingRecord.visibility?.web !== false ? 'Visible on Web' : 'Hidden from Web'}
                  </span>
                </div>
              )}

              {/* App Visibility */}
              {isProductCatalogPage && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">App Visibility</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${viewingRecord.inapp !== false && viewingRecord.visibility?.app !== false
                        ? 'bg-sky-50 text-sky-700 border-sky-200'
                        : 'bg-stone-100 text-stone-500 border-stone-200'
                      }`}
                  >
                    📱 {viewingRecord.inapp !== false && viewingRecord.visibility?.app !== false ? 'Visible in App' : 'Hidden from App'}
                  </span>
                </div>
              )}

              {/* Slug */}
              {viewingRecord.slug && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Slug</span>
                  <span className="font-mono text-stone-700 bg-stone-100 px-2 py-0.5 rounded text-[11px]">
                    /{viewingRecord.slug}
                  </span>
                </div>
              )}

              {/* Type / Collection */}
              {viewingRecord.type && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Type</span>
                  <span className="capitalize font-semibold text-[#8b6f4e] bg-[#faf5ed] border border-[#e8d8c0] px-2 py-0.5 rounded-full text-[10px]">
                    {typeof viewingRecord.type === 'object' ? viewingRecord.type.name : viewingRecord.type}
                  </span>
                </div>
              )}

              {/* Status */}
              {viewingRecord.status !== undefined && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Status</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${String(viewingRecord.status).toLowerCase() === 'inactive'
                        ? 'bg-stone-100 text-stone-600 border-stone-200'
                        : 'bg-[#faf5ed] text-[#8b6f4e] border-[#e8d8c0]'
                      }`}
                  >
                    {typeof viewingRecord.status === 'object' ? viewingRecord.status.name : String(viewingRecord.status)}
                  </span>
                </div>
              )}


              {/* Category Icon */}
              {viewingRecord.icon && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Icon</span>
                  <span className="flex items-center gap-1.5 font-semibold text-stone-800">
                    {typeof viewingRecord.icon === 'string' &&
                      viewingRecord.icon.length <= 4 &&
                      !viewingRecord.icon.startsWith('http') &&
                      !viewingRecord.icon.startsWith('/') ? (
                      <span className="text-base">{viewingRecord.icon}</span>
                    ) : (
                      <img
                        src={getMediaUrl(
                          typeof viewingRecord.icon === 'object'
                            ? viewingRecord.icon.url
                            : viewingRecord.icon
                        )}
                        alt="Icon"
                        className="w-5 h-5 object-contain"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    )}
                    <span className="text-xs font-mono text-stone-600 truncate max-w-[180px]">
                      {typeof viewingRecord.icon === 'object'
                        ? viewingRecord.icon.url
                        : viewingRecord.icon}
                    </span>
                  </span>
                </div>
              )}

              {/* Category Banner */}
              {viewingRecord.banner && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Banner</span>
                  <span className="font-mono text-[11px] text-stone-700 truncate max-w-[200px]">
                    {typeof viewingRecord.banner === 'object'
                      ? viewingRecord.banner.url
                      : viewingRecord.banner}
                  </span>
                </div>
              )}

              {/* Gallery Images */}
              {Array.isArray(viewingRecord.images) && viewingRecord.images.length > 0 && (
                <div className="flex flex-col gap-1.5 pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">
                    Gallery Images ({viewingRecord.images.length})
                  </span>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {viewingRecord.images.map((img, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-2 py-1 bg-white rounded-lg border border-stone-200 shadow-2xs">
                        <img
                          src={getMediaUrl(img.url || img)}
                          alt={img.title || `Image ${i + 1}`}
                          className="w-6 h-6 rounded object-cover"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                        <span className="text-[11px] font-medium text-stone-700">
                          {img.title || `Image #${i + 1}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Promo Banners */}
              {(Array.isArray(viewingRecord.promoBanners) && viewingRecord.promoBanners.length > 0) && (
                <div className="space-y-2 py-3 border-b border-stone-200/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <HiOutlineSparkles className="w-3.5 h-3.5 text-[#8b6f4e]" />
                      <span>Category Promo Banners</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#faf5ed] text-[#8b6f4e] border border-[#e8d8c0]">
                      {viewingRecord.promoBanners.length} Banner{viewingRecord.promoBanners.length > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {viewingRecord.promoBanners.map((p, idx) => {
                      const pImg = p.image?.url || p.url || (typeof p.image === 'string' ? p.image : '') || '';
                      return (
                        <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl border border-stone-200 bg-[#faf7f2]/70">
                          {pImg ? (
                            <div
                              onClick={() => {
                                const allPromoUrls = viewingRecord.promoBanners
                                  .map((b) => getMediaUrl(b.image?.url || b.url || (typeof b.image === 'string' ? b.image : '') || ''))
                                  .filter(Boolean);
                                openImagePreview(getMediaUrl(pImg), {
                                  title: `Category Promo: ${p.title || 'Banner'}`,
                                  gallery: allPromoUrls,
                                });
                              }}
                              className="w-16 h-11 rounded-lg overflow-hidden border border-stone-200 shrink-0 cursor-pointer group/vd relative hover:border-[#8b6f4e]/60 transition-all"
                              title="Click to view full preview"
                            >
                              <img
                                src={getMediaUrl(pImg)}
                                alt={p.title}
                                className="w-full h-full object-cover transition-transform group-hover/vd:scale-105"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = 'https://placehold.co/100x70/f5efe6/8b6f4e?text=Banner';
                                }}
                              />
                              <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/vd:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <HiOutlineEye className="w-4 h-4" />
                              </div>
                            </div>
                          ) : (
                            <div className="w-16 h-11 rounded-lg bg-stone-200 flex items-center justify-center text-stone-400 text-xs shrink-0">
                              No Img
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-xs font-bold text-stone-900 truncate">{p.title || 'Untitled Banner'}</p>
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}`}>
                                {p.status || 'active'}
                              </span>
                            </div>
                            {p.subtitle && <p className="text-[11px] text-stone-500 truncate">{p.subtitle}</p>}
                            {(p.link || p.url) && (
                              <p className="text-[10px] font-mono text-[#8b6f4e] truncate mt-0.5 flex items-center gap-1">
                                <HiOutlineExternalLink className="w-3 h-3 shrink-0" />
                                <span>{p.link || p.url}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Chart */}
              {viewingRecord.sizeChart && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Size Chart</span>
                  <span className="font-mono text-[11px] text-[#8b6f4e]">
                    {typeof viewingRecord.sizeChart === 'object' ? viewingRecord.sizeChart.url : viewingRecord.sizeChart}
                  </span>
                </div>
              )}

              {/* SKU / Code */}
              {viewingRecord.sku && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">SKU / Code</span>
                  <span className="font-mono font-semibold text-stone-900">{viewingRecord.sku}</span>
                </div>
              )}

              {/* Price */}
              {viewingRecord.price !== undefined && viewingRecord.price !== null && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Price</span>
                  <span className="font-bold text-[#8b6f4e] text-sm">₹ {Number(viewingRecord.price).toLocaleString('en-IN')}</span>
                </div>
              )}

              {/* MRP / Sale Price */}
              {viewingRecord.mrp !== undefined && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">MRP</span>
                  <span className="font-semibold text-stone-800">₹ {Number(viewingRecord.mrp).toLocaleString('en-IN')}</span>
                </div>
              )}
              {viewingRecord.salePrice !== undefined && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Sale Price</span>
                  <span className="font-bold text-emerald-600">₹ {Number(viewingRecord.salePrice).toLocaleString('en-IN')}</span>
                </div>
              )}

              {/* Carat Weight */}
              {viewingRecord.carat !== undefined && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Carat Weight</span>
                  <span className="font-semibold text-stone-800">{viewingRecord.carat} ct</span>
                </div>
              )}

              {/* Rate / Carat */}
              {viewingRecord.ratePerCarat && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Rate / Carat (INR)</span>
                  <span className="font-semibold text-stone-800">₹ {Number(viewingRecord.ratePerCarat).toLocaleString('en-IN')}</span>
                </div>
              )}
              {viewingRecord.ratePerCaratUSD && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Rate / Carat (USD)</span>
                  <span className="font-semibold text-stone-800">$ {Number(viewingRecord.ratePerCaratUSD).toLocaleString('en-US')}</span>
                </div>
              )}

              {/* Size Range */}
              {(viewingRecord.sizeFrom !== undefined || viewingRecord.sizeTo !== undefined) && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Size Range</span>
                  <span className="font-semibold text-stone-800">{viewingRecord.sizeFrom} - {viewingRecord.sizeTo} ct</span>
                </div>
              )}

              {/* Karat */}
              {viewingRecord.karat && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Karat</span>
                  <span className="font-semibold text-stone-800">{viewingRecord.karat}KT</span>
                </div>
              )}

              {/* Metal Category */}
              {viewingRecord.metalType && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Metal Category</span>
                  <span className="font-semibold text-stone-800">{viewingRecord.metalType}</span>
                </div>
              )}

              {/* Metal Color */}
              {viewingRecord.metalColor && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Metal Color</span>
                  <span className="font-semibold text-stone-800">{viewingRecord.metalColor}</span>
                </div>
              )}

              {/* Color Swatch */}
              {viewingRecord.colorCode && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Color Swatch</span>
                  <span className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full border border-stone-300 inline-block shadow-2xs"
                      style={{
                        background: viewingRecord.colorCodeEnd
                          ? `linear-gradient(135deg, ${viewingRecord.colorCode}, ${viewingRecord.colorCodeEnd})`
                          : viewingRecord.colorCode,
                      }}
                    />
                    <span className="font-mono text-stone-700">{viewingRecord.colorCode}</span>
                  </span>
                </div>
              )}

              {/* Body Part */}
              {viewingRecord.bodyPart && (
                <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Body Part</span>
                  <span className="capitalize font-semibold text-stone-800">{viewingRecord.bodyPart}</span>
                </div>
              )}

              {/* Description */}
              {viewingRecord.description && (
                <div className="flex flex-col gap-1 pb-2 border-b border-stone-200/50">
                  <span className="text-stone-400 font-medium">Description</span>
                  <span className="text-stone-700 leading-relaxed text-xs">{viewingRecord.description}</span>
                </div>
              )}

              {/* Any additional config.fields not already rendered */}
              {(config.fields || []).map((f) => {
                const renderedKeys = [
                  'name', 'title', 'slug', 'type', 'status', 'icon', 'banner', 'images',
                  'promoBanners', 'sizeChart', 'sku', 'price', 'mrp', 'salePrice',
                  'carat', 'ratePerCarat', 'ratePerCaratUSD', 'sizeFrom', 'sizeTo', 'karat',
                  'metalType', 'metalColor', 'colorCode', 'colorCodeEnd', 'bodyPart', 'description'
                ];
                if (renderedKeys.includes(f.name)) return null;
                const val = viewingRecord[f.name];
                if (val === undefined || val === null || val === '') return null;
                return (
                  <div key={f.name} className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                    <span className="text-stone-400 font-medium">{f.label || f.name}</span>
                    <span className="font-semibold text-stone-800">
                      {typeof val === 'object' ? (val.name || val.title || JSON.stringify(val)) : String(val)}
                    </span>
                  </div>
                );
              })}

              {/* Timestamps */}
              {(viewingRecord.createdAt || viewingRecord.meta?.createdAt) && (
                <div className="flex justify-between items-center pb-1">
                  <span className="text-stone-400 font-medium">Created On</span>
                  <span className="font-medium text-stone-600">
                    {new Date(viewingRecord.createdAt || viewingRecord.meta?.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              )}

              {(viewingRecord.updatedAt || viewingRecord.meta?.updatedAt) && (
                <div className="flex justify-between items-center">
                  <span className="text-stone-400 font-medium">Last Updated</span>
                  <span className="font-medium text-stone-600">
                    {new Date(viewingRecord.updatedAt || viewingRecord.meta?.updatedAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              )}
            </div>

            {isOrnatePage ? (
              <button
                type="button"
                onClick={() => {
                  navigate(`/catalog/ornate-products/edit/${viewingRecord._id || viewingRecord.id}`);
                }}
                className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
              >
                <HiOutlinePencil className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Edit Product (Tab-Wise Designer)</span>
              </button>
            ) : isSilverPage ? (
              <button
                type="button"
                onClick={() => {
                  navigate(`/catalog/silver-products/edit/${viewingRecord._id || viewingRecord.id}`);
                }}
                className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
              >
                <HiOutlinePencil className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Edit Silver Product</span>
              </button>
            ) : isJewelryPage ? (
              <button
                type="button"
                onClick={() => {
                  navigate(`/catalog/jewelry-products/edit/${viewingRecord._id || viewingRecord.id}`);
                }}
                className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
              >
                <HiOutlinePencil className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Edit Jewellery Product</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const rec = viewingRecord;
                  setViewingRecord(null);
                  handleOpenEdit(rec);
                }}
                className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
              >
                <HiOutlinePencil className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Edit {singleName}</span>
              </button>
            )}

            {isProductCatalogPage && (
              <button
                type="button"
                onClick={() => openProductPreview(viewingRecord)}
                className="w-full py-2 bg-white border border-[#d6cfc2] hover:bg-[#faf7f2] text-[#785e40] text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
              >
                <HiOutlineExternalLink className="w-3.5 h-3.5 stroke-[2]" />
                <span>View on Store</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setViewingRecord(null)}
              className="w-full py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>, document.body)
      )}

      {/* ─── Ornate ERP Category Sync Modal ─── */}
      {isOrnatePage && (
        <OrnateSyncModal
          isOpen={isOrnateSyncModalOpen}
          onClose={() => setIsOrnateSyncModalOpen(false)}
          onSyncComplete={() => {
            fetchItems(currentPage, pageSize, search, { silent: true });
          }}
        />
      )}

      {/* ─── Hidden Catalogue Recompute & Rollback Modal (5x click title trigger) ─── */}
      {isJewelryPage && (
        <SecretRecomputeModal
          isOpen={isSecretRecomputeModalOpen}
          onClose={() => setIsSecretRecomputeModalOpen(false)}
          onComplete={() => {
            fetchItems(currentPage, pageSize, search, { silent: true });
          }}
        />
      )}


    </div>
  );
};

export default DynamicModuleView;
