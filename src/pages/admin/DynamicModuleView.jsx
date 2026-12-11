import { savePendingThemeMedia } from '../../utils/savePendingThemeMedia';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { productsAPI, categoriesAPI } from '../../api/services';
import { extractListItems } from '../../utils/apiHelpers';
import { preloadRoute } from '../../utils/routeLoaders';
import {
  getCachedData,
  setCachedData,
  getCachedOrFetch,
  clearRequestCache,
  isAbortError,
} from '../../utils/requestCache';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineRefresh,
  HiOutlineEye,
  HiOutlineSparkles,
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
import RowActions from '../../components/common/RowActions';
import Dropdown from '../../components/common/Dropdown';
import useCategoryLookup from '../../hooks/useCategoryLookup';
import DynamicFormModal from '../../components/dynamicModule/DynamicFormModal';
import DynamicRecordViewModal from '../../components/dynamicModule/DynamicRecordViewModal';
import SecretRecomputeModal from '../../components/modals/SecretRecomputeModal';
import { deleteUploadedFile, uploadWithPresignedUrl, formatBytes } from '../../utils/uploadWithPresignedUrl';
import { getMediaUrl } from '../../utils/imageUrl';
import { openProductPreview } from '../../utils/productPreview';
import { fetchNextOrder } from '../../utils/nextOrder';
import { useImagePreview } from '../../contexts/ImagePreviewContext';
import MediaAssetPreview from '../../components/common/MediaAssetPreview';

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
    const raw = row?.meta?.createdAt;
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

  const isJewelryPage = pathname.includes('jewelry-products');
  const isSilverPage = pathname.includes('silver-products');
  const isProductCatalogPage = isJewelryPage || isSilverPage;

  useEffect(() => {
    if (isJewelryPage || isSilverPage) {
      preloadRoute('/catalog/jewelry-products/edit');
    }
  }, [isJewelryPage, isSilverPage]);

  const handleEditProductRecord = (row) => {
    const id = row?._id || row?.id;
    if (!id) return;
    if (isSilverPage) {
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

        const list = extractListItems(res);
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
      // If we are configuring diamonds, fetch all diamond masters via cached single lookup
      if (config.endpoint === '/diamonds') {
        try {
          const data = await getCachedOrFetch(
            'lookup:diamonds-masters',
            async () => {
              const res = await api.get('/diamonds/masters');
              return res.data?.data || {};
            },
            300_000
          );
          const shapeList = data?.diamondShapes || [];
          const colorList = data?.diamondColors || [];
          const clarityList = data?.diamondClarities || [];
          const typeList = data?.diamondTypes || [];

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
                url: (typeof b.image === 'object' ? b.image?.url : b.image || '') || '',
                key: (typeof b.image === 'object' ? b.image?.key : b.key || '') || '',
              },
              order: Number(b.order ?? idx + 1),
            }))
            .filter((b) => b.title || b.image.url);
        }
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
    // 1. Ornate product images
    if (row.ornate?.ornateImages && row.ornate.ornateImages.length > 0) {
      const first = row.ornate.ornateImages[0];
      const u = typeof first === 'string' ? first : first?.url;
      if (isValidMediaUrl(u)) return u;
    }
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
    // 5. standard fallbacks (image, banner, lightImage, icon)
    if (isValidMediaUrl(row.image?.url)) return row.image.url;
    if (typeof row.image === 'string' && isValidMediaUrl(row.image)) return row.image;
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

    const currentWeb = row.visibility?.web !== false;
    const currentApp = row.visibility?.app !== false;

    const nextWeb = platform === 'web' ? !currentWeb : currentWeb;
    const nextApp = platform === 'app' ? !currentApp : currentApp;

    // Optimistic UI update
    setItems((prev) =>
      prev.map((item) => {
        const id = item._id || item.id;
        if (id === rowId) {
          return {
            ...item,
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

      await productsAPI.update(rowId, payload);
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
      await productsAPI.update(rowId, { status: nextStatus });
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

  const statCardsData = [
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
        subtitle={`Configure, manage and update real-time ${config.title.toLowerCase()} catalog data.`}
        onAdd={handleOpenAdd}
        addLabel={
          pathname.includes('jewelry-products')
            ? 'Add Jewellery Product'
            : isSilverPage
              ? 'Add Silver Product'
              : `Add ${singleName}`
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
                  const isWebVisible = row.visibility?.web !== false;
                  const isAppVisible = row.visibility?.app !== false;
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
                            <MediaAssetPreview url={thumbUrl} alt={rowLabel} mode="thumb" className="w-full h-full object-contain p-0.5" imgProps={{ loading: 'lazy' }} />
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
                      <th className="py-3.5 px-3 whitespace-nowrap w-28">CREATED AT</th>
                    )}
                    <th className="py-3.5 px-3 whitespace-nowrap">
                      {isProductCatalogPage ? 'PRODUCT' : 'ITEM / RECORD'}
                    </th>
                    {isProductCatalogPage ? (
                      <th className="py-3.5 px-3 whitespace-nowrap w-48">CATEGORY</th>
                    ) : (
                      <th className="py-3.5 px-3 whitespace-nowrap">SPECIFICATIONS</th>
                    )}
                    {isProductCatalogPage && (
                      <th className="py-3.5 px-3 whitespace-nowrap text-center w-36">VISIBILITY</th>
                    )}
                    {isCategoryPage && (
                      <th className="py-3.5 px-3 whitespace-nowrap text-center w-28">ORDER</th>
                    )}
                    <th className="py-3.5 px-3 whitespace-nowrap text-center w-28">STATUS</th>
                    <th className="py-3.5 pr-4 pl-2 whitespace-nowrap text-right w-28">ACTIONS</th>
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

                    const isWebVisible = row.visibility?.web !== false;
                    const isAppVisible = row.visibility?.app !== false;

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
                        <td className="py-3 px-3 text-stone-900 text-xs">
                          <div className="flex items-center gap-3.5">
                            <div
                              onClick={(e) => {
                                if (thumbUrl) {
                                  e.stopPropagation();
                                  openImagePreview(thumbUrl, { title: rowLabel });
                                }
                              }}
                              className={`w-11 h-11 rounded-xl bg-[#faf7f2] border border-stone-200/80 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs group-hover:border-[#8b6f4e]/45 transition-colors ${thumbUrl ? 'cursor-zoom-in' : ''
                                }`}
                              title={thumbUrl ? 'Click to preview image' : undefined}
                            >
                              {thumbUrl ? (
                                <MediaAssetPreview
                                  url={thumbUrl}
                                  alt={rowLabel}
                                  mode="thumb"
                                  className="w-full h-full object-contain p-0.5 group-hover:scale-105 transition-transform duration-300"
                                  imgProps={{
                                    loading: 'lazy',
                                    onError: (e) => {
                                      e.currentTarget.style.display = 'none';
                                      if (e.currentTarget.parentElement) {
                                        e.currentTarget.parentElement.innerHTML =
                                          '<span class="text-[9px] text-stone-400 font-medium select-none">No Img</span>';
                                      }
                                    },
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
                            <div className="min-w-0 flex-1 max-w-[540px] space-y-0.5">
                              <span
                                className="font-semibold text-stone-900 text-[12.5px] block leading-snug line-clamp-2 group-hover:text-[#8b6f4e] transition-colors"
                              >
                                {rowLabel}
                              </span>
                              {skuCode && skuCode !== rowLabel && (
                                <span className="font-mono text-[10.5px] text-stone-400 block truncate tracking-wide">
                                  {skuCode}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* CATEGORY (for products) OR SPECIFICATIONS (for other modules) */}
                        {isProductCatalogPage ? (
                          <td className="py-3 px-3 text-stone-700 text-xs whitespace-nowrap">
                            {productCategories.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1 max-w-[200px]">
                                {productCategories.slice(0, 2).map((catName, cIdx) => (
                                  <span
                                    key={`${row._id || row.id}-cat-${cIdx}`}
                                    className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#faf6f0] text-[#8b6f4e] border border-[#e8d8c0]/80 text-[11px] font-semibold truncate max-w-[165px]"
                                    title={catName}
                                  >
                                    {catName}
                                  </span>
                                ))}
                                {productCategories.length > 2 && (
                                  <span
                                    className="px-1.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10px] font-semibold"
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
                                  await categoriesAPI.update(row._id || row.id, { order: val });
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
                        <td className="py-3 px-3 text-center" onClick={(e) => isProductCatalogPage && handleToggleProductStatus(row, e)}>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize transition-all ${isProductCatalogPage ? 'cursor-pointer hover:scale-105 select-none' : ''
                              } ${isInactive
                                ? 'bg-stone-100 text-stone-600 border-stone-200'
                                : statusStr === 'approved'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-[#faf5ed] text-[#8b6f4e] border-[#e8d8c0]'
                              }`}
                            title={isProductCatalogPage ? 'Click to toggle status (draft / approved)' : undefined}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${isInactive
                                  ? 'bg-stone-400'
                                  : statusStr === 'approved'
                                    ? 'bg-emerald-500'
                                    : 'bg-[#a67c52]'
                                }`}
                            />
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

      <DynamicFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRecord(null);
        }}
        isCategoryPage={isCategoryPage}
        singleName={singleName}
        config={config}
        currentTheme={currentTheme}
        editingRecord={editingRecord}
        formData={formData}
        setFormData={setFormData}
        categoryModalTab={categoryModalTab}
        setCategoryModalTab={setCategoryModalTab}
        uploadingField={uploadingField}
        uploadingBannerIndex={uploadingBannerIndex}
        bannerFileInputRefs={bannerFileInputRefs}
        lookupData={lookupData}
        saving={saving}
        onSubmit={handleSubmit}
        onPendingThemeImagesChange={(slot, image) => setPendingThemeImages((current) => ({ ...current, [slot]: image }))}
        onClearPendingThemeImages={() => setPendingThemeImages({})}
        onFileUpload={handleFileUpload}
        onClearImageField={handleClearImageField}
        onAddBannerBox={handleAddBannerBox}
        onUploadBannerImageAtIndex={handleUploadBannerImageAtIndex}
        onUpdateBannerTitle={handleUpdateBannerTitle}
        onDeletePromoBannerItem={handleDeletePromoBannerItem}
        openImagePreview={openImagePreview}
      />

      <DynamicRecordViewModal
        viewingRecord={viewingRecord}
        onClose={() => setViewingRecord(null)}
        singleName={singleName}
        config={config}
        isProductCatalogPage={isProductCatalogPage}
        isSilverPage={isSilverPage}
        isJewelryPage={isJewelryPage}
        getRowThumbnail={getRowThumbnail}
        getRowLabel={getRowLabel}
        openImagePreview={openImagePreview}
        openProductPreview={openProductPreview}
        onNavigateEdit={(path) => navigate(path)}
        onOpenEdit={handleOpenEdit}
      />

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
