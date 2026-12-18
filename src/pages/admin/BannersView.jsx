import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  HiOutlineTrash,
  HiOutlineX,
  HiOutlinePhotograph,
  HiOutlineDeviceMobile,
  HiOutlineViewGrid,
  HiOutlineCalendar,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineSearch,
  HiOutlineTag,
  HiOutlineGift,
      HiOutlineColorSwatch,
  HiOutlineCode,
  HiOutlineDotsHorizontal,
  HiOutlineDesktopComputer,
  HiOutlineAdjustments,
  HiOutlineCollection,
  HiOutlinePlus,
  HiOutlineEye,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { getCachedOrFetch } from '../../utils/requestCache';
import Pagination from '../../components/common/Pagination';
import ModuleHeader from '../../components/common/ModuleHeader';
import TableSrNo from '../../components/common/TableSrNo';
import usePagination from '../../hooks/usePagination';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import useCategoryLookup from '../../hooks/useCategoryLookup';
import Dropdown from '../../components/common/Dropdown';
import {
  COLLECTION_LAYOUT_OPTIONS,
  COLLECTION_STYLE_GROUPS,
  STANDALONE_COLLECTION_LAYOUT_KEYS,
} from '../../config/collectionLayouts';
import {
  DEFAULT_CUSTOM_LAYOUT_CONFIG,
  CUSTOM_GRID_OPTIONS,
  CUSTOM_SHAPE_OPTIONS,
  ASPECT_RATIO_OPTIONS,
  LABEL_STYLE_OPTIONS,
  FRAME_STYLE_OPTIONS,
  GAP_OPTIONS,
  InteractivePolygonEditor,
  CustomLayoutPreview,
} from '../../config/collectionShapeBuilder';
import MobileGridList from '../../components/common/MobileGridList';
import { useAdminPageSize } from '../../utils/adminPagination';
import { fetchNextOrder } from '../../utils/nextOrder';
import GalleryMediaPickerModal from '../../components/common/GalleryMediaPickerModal';
import ImageUploadDropzone from '../../components/common/ImageUploadDropzone';
import MediaAssetPreview from '../../components/common/MediaAssetPreview';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import { EditActionButton, DeleteActionButton } from '../../components/common/RowActions';

const getMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const backendBase = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
  return `${backendBase}${url.startsWith('/') ? '' : '/'}${url}`;
};

const formatForInput = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
};

const BANNER_TYPES = [
  {
    key: 'herobanner',
    label: 'Hero Banner',
    icon: HiOutlinePhotograph,
    desc: 'Main homepage slider banner for top section.',
    placement: 'Homepage hero',
    placementBadge: 'bg-[#fcf3e8] text-[#9a6435] border border-[#f5e3cc]/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'collectionbanner',
    label: 'Collection Banner',
    icon: HiOutlineTag,
    desc: 'Banners for collection pages and featured collections.',
    placement: 'Collection page',
    placementBadge: 'bg-[#faebee] text-[#b84d4d] border border-[#f7d5dc]/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'categorybanner',
    label: 'Category Banner',
    icon: HiOutlineViewGrid,
    desc: 'Banners for category pages and category highlights.',
    placement: 'Category page',
    placementBadge: 'bg-[#eaf5ef] text-[#2b7a4b] border border-[#cbe8d6]/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'offerbanner',
    label: 'Offer Banner',
    icon: HiOutlineGift,
    desc: 'Banners for offers, promotions and special deals.',
    placement: 'Offers & deals',
    placementBadge: 'bg-[#f4eefc] text-[#6b3ba7] border border-[#e2d5f5]/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'mobileappbanner',
    label: 'App Banner',
    icon: HiOutlineDeviceMobile,
    desc: 'Banners for app download promotion.',
    placement: 'App download',
    placementBadge: 'bg-[#edf5fc] text-[#20639b] border border-[#d2e5f8]/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'bookappointbanner',
    label: 'Appointment Banner',
    icon: HiOutlineCalendar,
    desc: 'Banners for appointment booking section.',
    placement: 'Appointment page',
    placementBadge: 'bg-[#eef8f8] text-[#1c7878] border border-[#cfeeee]/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'customizebanner',
    label: 'Customize Banner',
    icon: HiOutlineCode,
    desc: 'Customize banners for special pages or campaigns.',
    placement: 'Customize page',
    placementBadge: 'bg-[#fdf7e7] text-[#9c6a15] border border-[#fae8b8]/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'websitebanner',
    label: 'Other',
    icon: HiOutlineDotsHorizontal,
    desc: 'Other banners and miscellaneous placements.',
    placement: 'Other section',
    placementBadge: 'bg-stone-100 text-stone-600 border border-stone-200/70',
    recDesktop: '1920 × 600',
    recMobile: '768 × 1200',
  },
  {
    key: 'showcasebanner',
    label: 'Showcase Banner',
    icon: HiOutlineCollection,
    desc: 'Multi-image interactive showcase with item names, search keywords, or categories.',
    placement: 'Interactive showcase section',
    placementBadge: 'bg-stone-100 text-stone-700 border border-stone-200/80',
    recDesktop: '1600 × 900',
    recMobile: '1600 × 900',
  },
];

export default function BannersView() {
  const navigate = useNavigate();
  const location = useLocation();
  const { typeKey, bannerId } = useParams();
  const confirm = useConfirm();

  // Determine base path (/banners or /marketing/banners)
  const basePath = useMemo(() => {
    return location.pathname.startsWith('/marketing/banners') ? '/marketing/banners' : '/banners';
  }, [location.pathname]);

  // Determine current screen view mode: 'grid' (Screen 1) | 'list' (Screen 2 with edit modal)
  const viewMode = useMemo(() => {
    if (typeKey && BANNER_TYPES.some((t) => t.key === typeKey)) {
      return 'list';
    }
    return 'grid';
  }, [typeKey]);

  // Current active banner type configuration
  const currentBannerType = useMemo(() => {
    const key = typeKey || 'herobanner';
    return BANNER_TYPES.find((t) => t.key === key) || BANNER_TYPES[0];
  }, [typeKey]);

  // Modal open state for Add / Edit Banner
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState('details');
  const [isLayoutPickerOpen, setIsLayoutPickerOpen] = useState(false);
  const [previewMedia, setPreviewMedia] = useState(null);
  const [layoutPickerTab, setLayoutPickerTab] = useState('presets');
  const [activeStyleGroupId, setActiveStyleGroupId] = useState(null);

  useEffect(() => {
    if (isFormModalOpen) {
      setActiveModalTab('details');
    }
  }, [isFormModalOpen]);

  const nextOrderReqRef = useRef(0);

  const loadNextBannerOrder = (bannerTypeKey, fallbackOrder) => {
    const reqId = ++nextOrderReqRef.current;
    fetchNextOrder('banners', { displayType: bannerTypeKey }, fallbackOrder).then((nextOrder) => {
      if (nextOrderReqRef.current !== reqId) return;
      setOrder(nextOrder);
    });
  };

  const handleCloseModal = () => {
    nextOrderReqRef.current += 1;
    setIsFormModalOpen(false);
    setIsLayoutPickerOpen(false);
    resetForm();
    setEditingBanner(null);
    if (location.pathname.includes('/edit/') || location.pathname.endsWith('/new')) {
      navigate(`${basePath}/${currentBannerType.key}`);
    }
  };

  const { categories } = useCategoryLookup({ enabled: isFormModalOpen });

  // Data states
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingStatusId, setTogglingStatusId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(null);

  // Screen 2 Filter States
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [sortBy, setSortBy] = useState('order_asc');

  // Screen 3 Form States
  const [editingBanner, setEditingBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageKey, setImageKey] = useState('');
  const [mobileImageUrl, setMobileImageUrl] = useState('');
  const [mobileImageKey, setMobileImageKey] = useState('');
  const [formStatus, setFormStatus] = useState('active');
  const [order, setOrder] = useState(1);
  const [showOnDesktop, setShowOnDesktop] = useState(true);
  const [showOnMobile, setShowOnMobile] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [collectionImages, setCollectionImages] = useState([]);
  const [collectionLayout, setCollectionLayout] = useState('bento_collage');
  const [collectionLayoutConfig, setCollectionLayoutConfig] = useState(DEFAULT_CUSTOM_LAYOUT_CONFIG);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedMenuItemIds, setSelectedMenuItemIds] = useState([]);
  const [, setNavigationCategories] = useState([]);

  // Media Picker Modal State
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [mediaPickerSlot, setMediaPickerSlot] = useState('desktop'); // 'desktop' | 'mobile' | 'collection'
  const [mediaPickerSlotIndex, setMediaPickerSlotIndex] = useState(null);

  // Screen 1: Banner counts by type
  const [bannerCounts, setBannerCounts] = useState({
    herobanner: 0,
    collectionbanner: 0,
    categorybanner: 0,
    offerbanner: 0,
    mobileappbanner: 0,
    bookappointbanner: 0,
    customizebanner: 0,
    websitebanner: 0,
    showcasebanner: 0,
    total: 0,
  });

  const fetchCounts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/banners/counts');
      if (res.data?.data) {
        setBannerCounts(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load banner counts:', err);
      toast.error('Failed to load banner counts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'grid') {
      fetchCounts();
    }
  }, [viewMode]);

  // Screen 2: Paginated list banners for active type
  const fetchListBanners = async () => {
    try {
      setLoading(true);
      const params = {
        type: typeKey || 'herobanner',
        page: currentPage,
        limit: pageSize,
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'all') {
        if (statusFilter === 'published' || statusFilter === 'active') params.status = 'active';
        else if (statusFilter === 'draft' || statusFilter === 'inactive') params.status = 'inactive';
        else if (statusFilter === 'scheduled') params.status = 'scheduled';
      }
      if (deviceFilter !== 'all') {
        params.platform = deviceFilter;
      }
      if (sortBy) {
        params.sortBy = sortBy;
      }

      const res = await api.get('/banners', { params });
      const items = res.data?.data || [];
      setBanners(Array.isArray(items) ? items : []);
      const pagination = res.data?.pagination;
      if (pagination?.totalDocs !== undefined) {
        setServerTotal(pagination.totalDocs);
      } else {
        setServerTotal(items.length);
      }
    } catch (err) {
      console.error('Failed to load banners:', err);
      toast.error('Failed to load banners');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'list') {
      fetchListBanners();
    }
  }, [viewMode, typeKey, currentPage, pageSize, search, statusFilter, deviceFilter, sortBy]);

  // Reset pagination when list filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [typeKey, search, statusFilter, deviceFilter, sortBy]);

  // Fetch navigation categories when modal is open
  useEffect(() => {
    if (!isFormModalOpen) return;
    let cancelled = false;
    getCachedOrFetch(
      'lookup:categories:navigation',
      async () => {
        const res = await api.get('/categories/navigation');
        const rows = res.data?.data || [];
        return Array.isArray(rows) ? rows : [];
      },
      300_000
    )
      .then((rows) => {
        if (!cancelled) setNavigationCategories(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setNavigationCategories([]);
      });
    return () => { cancelled = true; };
  }, [isFormModalOpen]);

  // -------------------------------------------------------------------------
  // GALLERY MEDIA PICKER HANDLERS
  // -------------------------------------------------------------------------
  // Open Media Picker Modal
  const openMediaPicker = (slot, index = null) => {
    setMediaPickerSlot(slot);
    setMediaPickerSlotIndex(index);
    setIsMediaPickerOpen(true);
  };

  // On selecting an image from Theme Media Picker
  const handleSelectPickerImage = (item) => {
    const chosenUrl = item.image?.url || item.url;
    const chosenKey = item.image?.key || item.key || '';
    if (!chosenUrl) {
      toast.error('Selected item does not have a valid image URL');
      return;
    }

    if (mediaPickerSlot === 'desktop') {
      setImageUrl(chosenUrl);
      setImageKey(chosenKey);
      toast.success('Selected theme image for Desktop Banner');
    } else if (mediaPickerSlot === 'mobile') {
      setMobileImageUrl(chosenUrl);
      setMobileImageKey(chosenKey);
      toast.success('Selected theme image for Mobile Banner');
    } else if (mediaPickerSlot === 'collection' && mediaPickerSlotIndex !== null) {
      setCollectionImages((prev) => {
        const next = [...prev];
        next[mediaPickerSlotIndex] = {
          ...next[mediaPickerSlotIndex],
          url: chosenUrl,
          key: chosenKey,
        };
        return next;
      });
      toast.success(`Selected gallery image for Tile ${mediaPickerSlotIndex + 1}`);
    }

    setIsMediaPickerOpen(false);
  };

  // Synchronize modal state when entering Edit or New mode via URL
  useEffect(() => {
    if (location.pathname.endsWith('/new')) {
      resetForm();
      setEditingBanner(null);
      setIsFormModalOpen(true);
      const fallbackOrder = (bannerCounts[typeKey || 'herobanner'] ?? banners.length) + 1;
      loadNextBannerOrder(currentBannerType.key, fallbackOrder);
    } else if (bannerId) {
      nextOrderReqRef.current += 1;
      const existing = banners.find((b) => b._id === bannerId);
      if (existing) {
        populateFormWithBanner(existing);
        setIsFormModalOpen(true);
      } else {
        api.get(`/banners/${bannerId}`)
          .then((res) => {
            const b = res.data?.data;
            if (b) {
              populateFormWithBanner(b);
              setIsFormModalOpen(true);
            }
          })
          .catch(() => {
            toast.error('Banner not found');
            navigate(`${basePath}/${typeKey || 'herobanner'}`);
          });
      }
    }
  }, [location.pathname, bannerId, banners]);

  const populateFormWithBanner = (banner) => {
    setEditingBanner(banner);
    setTitle(banner.content?.title || '');
    setDescription(banner.content?.description || '');
    setImageUrl(banner.image?.url || '');
    setImageKey(banner.image?.key || '');
    setMobileImageUrl(banner.mobileImage?.url || '');
    setMobileImageKey(banner.mobileImage?.key || '');
    setFormStatus(banner.status || 'active');
    setOrder(banner.display?.order ?? 1);
    setStartDate(formatForInput(banner.startDate));
    setEndDate(formatForInput(banner.endDate));

    const platform = banner.display?.platform || 'web';
    if (platform === 'common') {
      setShowOnDesktop(true);
      setShowOnMobile(true);
    } else if (platform === 'mobile') {
      setShowOnDesktop(false);
      setShowOnMobile(true);
    } else {
      setShowOnDesktop(true);
      setShowOnMobile(Boolean(banner.mobileImage?.url));
    }

    const catObj = banner.display?.categoryId || banner.display?.category;
    setSelectedCategory(typeof catObj === 'object' ? catObj?._id : catObj || '');
    setSelectedMenuItemIds((banner.display?.menuItemIds || []).map((i) => String(i?._id || i)));

    setCollectionLayout(banner.collectionLayout || 'bento_collage');
    setCollectionLayoutConfig({
      ...DEFAULT_CUSTOM_LAYOUT_CONFIG,
      ...(banner.collectionLayoutConfig || {}),
      corners: {
        ...DEFAULT_CUSTOM_LAYOUT_CONFIG.corners,
        ...(banner.collectionLayoutConfig?.corners || {}),
      },
    });
    setCollectionImages((banner.collectionImages?.length ? banner.collectionImages : (banner.image?.url ? [banner.image] : [])).map((img, idx) => ({
      _id: img._id,
      url: img.url,
      key: img.key || '',
      title: img.title || '',
      keywords: img.keywords || '',
      categoryId: img.categoryId?._id || img.categoryId || banner.display?.categoryId?._id || banner.display?.categoryId || '',
      order: img.order ?? idx + 1,
    })));
  };

  const resetForm = () => {
    setEditingBanner(null);
    setTitle('');
    setDescription('');
    setImageUrl('');
    setImageKey('');
    setMobileImageUrl('');
    setMobileImageKey('');
    setFormStatus('active');
    const totalCount = bannerCounts[typeKey || 'herobanner'] ?? banners.length;
    setOrder(totalCount + 1);
    setShowOnDesktop(true);
    setShowOnMobile(true);
    setStartDate('');
    setEndDate('');
    setCollectionImages(
      typeKey === 'showcasebanner'
        ? [{ url: '', key: '', title: '', keywords: '', categoryId: '', order: 1 }]
        : []
    );
    setCollectionLayout('bento_collage');
    setCollectionLayoutConfig(DEFAULT_CUSTOM_LAYOUT_CONFIG);
    setLayoutPickerTab('presets');
    setSelectedCategory('');
    setSelectedMenuItemIds([]);
  };

  const updateCollectionTile = (slotIdx, patch) => {
    setCollectionImages((prev) => {
      const next = [...prev];
      next[slotIdx] = { ...next[slotIdx], ...patch };
      return next;
    });
  };

  const addCollectionTile = () => {
    setCollectionImages((prev) => [
      ...prev,
      { url: '', key: '', title: '', keywords: '', categoryId: '', order: prev.length + 1 },
    ]);
  };

  const removeCollectionTile = (slotIdx) => {
    setCollectionImages((prev) =>
      prev
        .filter((_, idx) => idx !== slotIdx)
        .map((item, idx) => ({ ...item, order: idx + 1 }))
    );
  };

  // Paginated items for Screen 2
  const { paginatedItems } = usePagination(banners, pageSize, serverTotal);

  // Submit banner from Modal
  const handleSaveBanner = async (saveStatus = null) => {
    const effectiveType = typeKey || editingBanner?.type || currentBannerType?.key || 'herobanner';
    const isCategoryBanner = effectiveType === 'categorybanner';
    const isMultiImageBanner = effectiveType === 'collectionbanner' || effectiveType === 'showcasebanner';
    const selectedCatObj = categories.find((c) => String(c._id) === String(selectedCategory));

    if (isCategoryBanner) {
      if (!selectedCategory) {
        toast.error('Please select a target category');
        return;
      }
    } else {
      if (!title.trim()) {
        toast.error('Please enter a banner title');
        return;
      }
    }

    if (effectiveType === 'showcasebanner') {
      const uploadedTiles = collectionImages.filter((img) => img.url);
      if (uploadedTiles.length === 0) {
        setActiveModalTab('media');
        toast.error('Please upload at least one image item in the Media tab');
        return;
      }
      const missingNameIdx = uploadedTiles.findIndex((img) => !String(img.title || '').trim());
      if (missingNameIdx !== -1) {
        setActiveModalTab('media');
        toast.error(`Please enter a name for Showcase Item ${missingNameIdx + 1}`);
        return;
      }
    }

    try {
      setSubmitting(true);

      let platform = 'web';
      if (showOnDesktop && showOnMobile) platform = 'common';
      else if (showOnDesktop && !showOnMobile) platform = 'web';
      else if (!showOnDesktop && showOnMobile) platform = 'mobile';

      const effectiveTitle = isCategoryBanner
        ? (title.trim() || selectedCatObj?.name || 'Category Banner')
        : title.trim();

      const payloadContent = {
        title: effectiveTitle,
      };
      if (!isCategoryBanner && description.trim()) {
        payloadContent.description = description.trim();
      }

      const payloadDisplay = {
        order: Number(order) || 1,
        platform,
      };

      if (selectedCategory) {
        payloadDisplay.categoryId = selectedCategory;
      } else if (editingBanner) {
        payloadDisplay.categoryId = null;
      }
      if (effectiveType === 'collectionbanner') {
        if (selectedMenuItemIds?.length > 0) payloadDisplay.menuItemIds = selectedMenuItemIds;
      }

      const payload = {
        type: effectiveType,
        content: payloadContent,
        display: payloadDisplay,
        mediaType: 'image',
        status: typeof saveStatus === 'string' ? saveStatus : formStatus,
      };

      if (!isMultiImageBanner) {
        if (imageUrl) {
          payload.image = { url: imageUrl, key: imageKey || undefined };
        } else if (editingBanner?.image?.url) {
          payload.image = null;
        }

        if (!isCategoryBanner) {
          if (mobileImageUrl) {
            payload.mobileImage = { url: mobileImageUrl, key: mobileImageKey || undefined };
          } else if (editingBanner?.mobileImage?.url) {
            payload.mobileImage = null;
          }
        }
      }

      if (effectiveType === 'collectionbanner') {
        payload.collectionLayout = collectionLayout || 'bento_collage';
        payload.collectionLayoutConfig =
          collectionLayout === 'custom' ? collectionLayoutConfig : null;
      }
      if (isMultiImageBanner) {
        payload.collectionImages = collectionImages
          .filter((img) => img.url)
          .map((img, idx) => ({
            _id: img._id || undefined,
            url: img.url,
            key: img.key || undefined,
            title: String(img.title || '').trim(),
            keywords: String(img.keywords || '').trim(),
            categoryId: img.categoryId || undefined,
            order: img.order !== undefined && img.order !== null ? Number(img.order) : idx + 1,
          }));
      }

      if (startDate) payload.startDate = new Date(startDate).toISOString();
      if (endDate) payload.endDate = new Date(endDate).toISOString();

      if (editingBanner?._id) {
        await api.put(`/banners/${editingBanner._id}`, payload);
        toast.success(`Banner ${saveStatus === 'active' ? 'published' : 'saved as draft'} successfully`);
      } else {
        await api.post('/banners', payload);
        toast.success(`Banner ${saveStatus === 'active' ? 'published' : 'saved as draft'} successfully`);
      }

      setIsFormModalOpen(false);
      resetForm();
      setEditingBanner(null);
      fetchListBanners();
      if (location.pathname.includes('/edit/') || location.pathname.endsWith('/new')) {
        navigate(`${basePath}/${effectiveType}`);
      }
    } catch (err) {
      console.error('Error saving banner:', err);
      toast.error(err.response?.data?.message || 'Failed to save banner');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle banner active/inactive status from table row
  const handleToggleBannerStatus = async (banner, nextChecked) => {
    if (!banner?._id || togglingStatusId === banner._id) return;
    const prevStatus = banner.status === 'active' ? 'active' : 'inactive';
    const nextStatus = nextChecked ? 'active' : 'inactive';
    setBanners((prev) =>
      prev.map((b) => (b._id === banner._id ? { ...b, status: nextStatus } : b))
    );
    setTogglingStatusId(banner._id);
    try {
      await api.put(`/banners/${banner._id}`, { status: nextStatus });
      toast.success(`Banner marked as ${nextStatus === 'active' ? 'Active' : 'Draft'}`);
    } catch (err) {
      setBanners((prev) =>
        prev.map((b) => (b._id === banner._id ? { ...b, status: prevStatus } : b))
      );
      toast.error(err.response?.data?.message || 'Failed to update banner status');
    } finally {
      setTogglingStatusId(null);
    }
  };

  // Delete a banner
  const handleDelete = async (banner, e) => {
    e?.stopPropagation();
    const bannerTitle = banner.content?.title || 'Banner';
    const isConfirmed = await confirm({
      title: 'Delete Banner',
      message: `Are you sure you want to delete "${bannerTitle}"? This cannot be undone.`,
      confirmText: 'Delete Banner',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await api.delete(`/banners/${banner._id}`);
      toast.success('Banner deleted');
      setSelectedIds((prev) => prev.filter((id) => id !== banner._id));
      fetchListBanners();
    } catch (err) {
      console.error('Delete failed:', err);
      await handleDeleteError(confirm, err, 'Failed to delete banner');
    }
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    const count = selectedIds.length;
    if (count === 0) return;
    const isConfirmed = await confirm({
      title: 'Delete Selected Banners',
      message: `Are you sure you want to delete ${count} selected banner${count > 1 ? 's' : ''}?`,
      confirmText: `Delete (${count})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await api.post('/banners/bulk-delete', { ids: selectedIds });
      setSelectedIds([]);
      toast.success(`${count} banner${count > 1 ? 's' : ''} deleted`);
      fetchListBanners();
    } catch (err) {
      console.error('Bulk delete failed:', err);
      await handleDeleteError(confirm, err, 'Failed to delete banners');
    }
  };

    // Lock body scroll when any banner modal is open
  useEffect(() => {
    if (isFormModalOpen || isMediaPickerOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isFormModalOpen, isMediaPickerOpen]);



  // =========================================================================
  // RENDER SCREEN 1: BANNER MANAGEMENT OVERVIEW (8 Boxes Grid)
  // =========================================================================
  if (viewMode === 'grid') {
    return (
      <div className="space-y-5 pb-14 animate-fadeIn">
        {/* Page Heading */}
        <ModuleHeader
          title="Banner Management"
          subtitle="Choose a banner type to manage its banners and theme placements."
        />

        {/* Banner Types Compact Small Box Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4.5">
          {BANNER_TYPES.map((card) => {
            const CardIcon = card.icon;
            const count = bannerCounts[card.key] || 0;

            return (
              <div
                key={card.key}
                onClick={() => navigate(`${basePath}/${card.key}`)}
                style={{ backgroundColor: '#ffffff' }}
                className="bg-white rounded-xl sm:rounded-2xl border border-[#8b6f4e]/35 p-4 sm:p-5 transition-all duration-200 cursor-pointer relative group flex flex-col justify-between hover:border-[#8b6f4e] hover:shadow-md hover:-translate-y-0.5 shadow-2xs"
              >
                <div>
                  {/* Top row: Icon and Count Badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#faf6f0] border border-[#8b6f4e]/20 flex items-center justify-center text-[#8b6f4e] shrink-0 group-hover:scale-105 group-hover:bg-[#8b6f4e] group-hover:text-white transition-all">
                      <CardIcon className="w-5 h-5 stroke-[1.8]" />
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold tracking-wide ${
                        count > 0
                          ? 'bg-[#faf6f0] text-stone-700 border border-[#8b6f4e]/30'
                          : 'bg-stone-50 text-stone-400 border border-stone-200/60'
                      }`}
                    >
                      {count} {count === 1 ? 'banner' : 'banners'}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm sm:text-base font-bold text-stone-900 group-hover:text-[#8b6f4e] transition-colors leading-snug">
                    {card.label}
                  </h3>

                  {/* Description */}
                  <p className="text-[11px] text-stone-500 mt-1.5 line-clamp-2 leading-relaxed">
                    {card.desc}
                  </p>
                </div>

                {/* Bottom link */}
                <div className="pt-3 mt-3 border-t border-stone-100 flex items-center justify-between text-[11px] font-semibold text-stone-400 group-hover:text-[#8b6f4e] transition-colors">
                  <span>Manage</span>
                  <HiOutlineChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER SCREEN 2: BANNER TYPE LIST VIEW (Table with filters & + Add Button)
  // =========================================================================
  if (viewMode === 'list') {
    const TypeIcon = currentBannerType.icon || HiOutlinePhotograph;

    return (
      <div className="space-y-5 pb-14 animate-fadeIn">
        {/* Header: Title + Description & + Add Button */}
        <ModuleHeader
          title={currentBannerType.label}
          subtitle={currentBannerType.desc}
          onAdd={() => {
            resetForm();
            setEditingBanner(null);
            setIsFormModalOpen(true);
            const fallbackOrder = (bannerCounts[typeKey || 'herobanner'] ?? banners.length) + 1;
            loadNextBannerOrder(currentBannerType.key, fallbackOrder);
          }}
          addLabel={`Add ${currentBannerType.label}`}
          extraActions={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(basePath)}
                className="flex items-center gap-1.5 px-3.5 h-9 sm:h-[42px] rounded-xl text-xs font-semibold border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <span>All Banners</span>
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="flex items-center gap-2 px-4 h-9 sm:h-[42px] rounded-xl text-xs font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                >
                  <HiOutlineTrash className="w-4 h-4" />
                  <span>Delete Selected ({selectedIds.length})</span>
                </button>
              )}
            </div>
          }
        />

        {/* Filter Bar matching screenshot */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-3.5 sm:p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <HiOutlineSearch className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search banners..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 text-xs sm:text-[13px] bg-stone-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#8a6d4b] focus:border-[#8a6d4b] transition-all"
            />
          </div>

          {/* Right Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto justify-start lg:justify-end">
            {/* Devices Filter */}
            <Dropdown
              value={deviceFilter}
              onChange={setDeviceFilter}
              options={[
                { value: 'all', label: 'All Devices' },
                { value: 'web', label: 'Desktop' },
                { value: 'mobile', label: 'Mobile' },
              ]}
              className="!w-auto flex-1 sm:flex-none"
              buttonClassName="h-9 px-3.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-700 bg-white hover:bg-stone-50 whitespace-nowrap min-w-[125px]"
              menuClassName="z-20"
            />

            {/* Status Filter */}
            <Dropdown
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'published', label: 'Active' },
                { value: 'draft', label: 'Draft' },
              ]}
              className="!w-auto flex-1 sm:flex-none"
              buttonClassName="h-9 px-3.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-700 bg-white hover:bg-stone-50 whitespace-nowrap min-w-[120px]"
              menuClassName="z-20"
            />

            {/* Sort Dropdown */}
            <Dropdown
              value={sortBy}
              onChange={setSortBy}
              options={[
                { value: 'order_asc', label: 'Display Order' },
                { value: 'order_desc', label: 'Order: High to Low' },
                { value: 'newest', label: 'Newest First' },
                { value: 'oldest', label: 'Oldest First' },
              ]}
              className="!w-auto flex-1 sm:flex-none"
              buttonClassName="h-9 px-3.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-700 bg-white hover:bg-stone-50 whitespace-nowrap min-w-[130px]"
              menuClassName="z-20"
            />
          </div>
        </div>

        {/* Banners Table (Mobile Grid + Desktop Table) */}
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden">
          <MobileGridList
            loading={loading}
            loadingText="Loading banners..."
            isEmpty={banners.length === 0}
            emptyText={`No ${currentBannerType.label}s found.`}
            items={paginatedItems}
            showSelectAll
            allSelected={banners.length > 0 && selectedIds.length === banners.length}
            onSelectAll={(e) => {
              if (e.target.checked) setSelectedIds(banners.map((b) => b._id));
              else setSelectedIds([]);
            }}
            renderCard={(banner) => {
              const bTitle = currentBannerType.key === 'categorybanner'
                ? (banner.display?.categoryId?.name || categories.find((c) => String(c._id) === String(banner.display?.categoryId?._id || banner.display?.categoryId))?.name || banner.content?.title || 'Category Banner')
                : (banner.content?.title || 'Untitled Banner');
              const bDesc = banner.content?.description || '';
              const assetUrl =
                currentBannerType.key === 'collectionbanner' || currentBannerType.key === 'showcasebanner'
                  ? (banner.collectionImages?.[0]?.url || banner.image?.url || banner.media?.url)
                  : (banner.media?.url || banner.image?.url || banner.collectionImages?.[0]?.url);
              const isPublished = banner.status === 'active';
              const isSelected = selectedIds.includes(banner._id);

              return (
                <div
                  key={banner._id}
                  onClick={() => {
                    populateFormWithBanner(banner);
                    setIsFormModalOpen(true);
                  }}
                  className={`rounded-xl border p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5 ${
                    isSelected ? 'border-[#8b6f4e]/60 bg-[#fcfaf7]' : 'border-stone-200/90 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          e.stopPropagation();
                          setSelectedIds((prev) =>
                            prev.includes(banner._id)
                              ? prev.filter((id) => id !== banner._id)
                              : [...prev, banner._id]
                          );
                        }}
                        className="rounded border-stone-300 text-[#8a6d4b] focus:ring-[#8a6d4b] cursor-pointer shrink-0"
                      />
                      <div className="w-14 h-10 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden flex items-center justify-center shrink-0">
                        {assetUrl ? (
                          <MediaAssetPreview
                            url={getMediaUrl(assetUrl)}
                            alt={bTitle}
                            mode="thumb"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <HiOutlinePhotograph className="w-4 h-4 text-stone-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-stone-900 text-xs truncate">{bTitle}</p>
                        {bDesc && <p className="text-[10px] text-stone-400 truncate mt-0.5">{bDesc}</p>}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
                    }`}>
                      {isPublished ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                    <span>Order: <strong className="text-stone-800">{banner.display?.order ?? 0}</strong></span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        populateFormWithBanner(banner);
                        setIsFormModalOpen(true);
                      }}
                      className="text-[#8a6d4b] font-semibold hover:underline cursor-pointer"
                    >
                      Edit Banner
                    </button>
                  </div>
                </div>
              );
            }}
          />

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[760px] text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={banners.length > 0 && selectedIds.length === banners.length}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedIds(banners.map((b) => b._id));
                        else setSelectedIds([]);
                      }}
                      className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3 text-center w-14 whitespace-nowrap">SR NO</th>
                  <th className="py-3 px-4 whitespace-nowrap">PREVIEW</th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    {currentBannerType.key === 'categorybanner' ? 'CATEGORY' : 'TITLE'}
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">STATUS</th>
                  <th className="py-3 px-4 whitespace-nowrap">DEVICES</th>
                  <th className="py-3 px-4 whitespace-nowrap">ORDER</th>
                  <th className="py-3 pr-6 pl-4 whitespace-nowrap text-right">ACTIONS</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-stone-100 text-xs sm:text-[13px] text-stone-700">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="py-16 text-center text-stone-400">
                      <div className="w-7 h-7 border-2 border-stone-300 border-t-[#8a6d4b] rounded-full animate-spin mx-auto mb-3" />
                      <span>Loading banners...</span>
                    </td>
                  </tr>
                ) : banners.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-16 text-center text-stone-400">
                      <HiOutlinePhotograph className="w-10 h-10 mx-auto text-stone-300 mb-2 stroke-1" />
                      <p className="text-sm font-medium text-stone-600">No {currentBannerType.label}s found</p>
                      <p className="text-xs text-stone-400 mt-1">
                        Click &quot;+ Add {currentBannerType.label}&quot; to create one.
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((banner, idx) => {
                    const bTitle = currentBannerType.key === 'categorybanner'
                      ? (banner.display?.categoryId?.name || categories.find((c) => String(c._id) === String(banner.display?.categoryId?._id || banner.display?.categoryId))?.name || banner.content?.title || 'Category Banner')
                      : (banner.content?.title || 'Untitled Banner');
                    const bDesc = banner.content?.description || '';
                    const assetUrl =
                currentBannerType.key === 'collectionbanner' || currentBannerType.key === 'showcasebanner'
                  ? (banner.collectionImages?.[0]?.url || banner.image?.url || banner.media?.url)
                  : (banner.media?.url || banner.image?.url || banner.collectionImages?.[0]?.url);
                    const isPublished = banner.status === 'active';
                    const isSelected = selectedIds.includes(banner._id);

                    return (
                      <tr
                        key={banner._id}
                        onClick={() => {
                          populateFormWithBanner(banner);
                          setIsFormModalOpen(true);
                        }}
                        className={`hover:bg-[#faf8f5]/60 transition-colors cursor-pointer ${isSelected ? 'bg-[#fcfaf7]' : ''}`}
                      >
                        {/* Checkbox */}
                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              setSelectedIds((prev) =>
                                prev.includes(banner._id)
                                  ? prev.filter((id) => id !== banner._id)
                                  : [...prev, banner._id]
                              );
                            }}
                            className="rounded border-stone-300 text-[#8a6d4b] focus:ring-[#8a6d4b] cursor-pointer"
                          />
                        </td>

                        {/* SR NO */}
                        <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} className="py-3.5 px-3 text-center whitespace-nowrap" />

                        {/* PREVIEW */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div
                            onClick={() => {
                              populateFormWithBanner(banner);
                              setIsFormModalOpen(true);
                            }}
                            className="w-28 sm:w-32 h-14 rounded-xl border border-stone-200/90 overflow-hidden bg-stone-900 relative shadow-2xs cursor-pointer group flex items-center justify-center shrink-0"
                          >
                            {assetUrl ? (
                              <MediaAssetPreview
                                url={getMediaUrl(assetUrl)}
                                alt={bTitle}
                                mode="thumb"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full bg-[#2a241e] flex items-center justify-center text-stone-500">
                                <HiOutlinePhotograph className="w-5 h-5 text-[#8a6d4b]/60" />
                              </div>
                            )}
                          </div>
                        </td>

                        {/* TITLE */}
                        <td className="py-3.5 px-4 font-medium text-stone-900">
                          <div
                            onClick={() => {
                              populateFormWithBanner(banner);
                              setIsFormModalOpen(true);
                            }}
                            className="font-bold text-stone-900 text-sm max-w-[260px] truncate cursor-pointer hover:text-[#8a6d4b] transition-colors"
                            title={bTitle}
                          >
                            {bTitle}
                          </div>
                          {bDesc && (
                            <div className="text-xs text-stone-400 font-normal max-w-[240px] truncate mt-0.5" title={bDesc}>
                              {bDesc}
                            </div>
                          )}
                          {banner.display?.categoryId && (
                            <div className="mt-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#f5efe6] text-[#8a6d4b] border border-[#e8dccb]">
                                Category: {banner.display.categoryId?.name || categories.find((c) => c._id === (banner.display.categoryId?._id || banner.display.categoryId))?.name || 'Assigned'}
                              </span>
                            </div>
                          )}
                        </td>

                        {/* STATUS */}
                        <td className="py-3.5 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <ToggleSwitch
                            checked={isPublished}
                            onChange={(nextChecked) => handleToggleBannerStatus(banner, nextChecked)}
                            disabled={togglingStatusId === banner._id}
                            size="sm"
                            stopPropagation={true}
                            ariaLabel={`Set banner ${bTitle || ''} ${isPublished ? 'Draft' : 'Active'}`}
                          />
                        </td>

                        {/* DEVICES */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-stone-500">
                            <span
                              title="Desktop View"
                              className={`p-1 rounded-md ${banner.image?.url ? 'text-stone-700 bg-stone-100' : 'text-stone-400'}`}
                            >
                              <HiOutlineDesktopComputer className="w-4 h-4" />
                            </span>
                            <span
                              title="Mobile View"
                              className={`p-1 rounded-md ${banner.mobileImage?.url ? 'text-stone-700 bg-stone-100' : 'text-stone-400'}`}
                            >
                              <HiOutlineDeviceMobile className="w-4 h-4" />
                            </span>
                          </div>
                        </td>

                        {/* ORDER */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 bg-stone-50">
                            {banner.display?.order ?? 1}
                          </span>
                        </td>

                        {/* ACTIONS */}
                        <td className="py-3.5 pr-6 pl-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                            {/* Edit Action */}
                            <EditActionButton
                              onClick={() => {
                                populateFormWithBanner(banner);
                                setIsFormModalOpen(true);
                              }}
                              title="Edit banner"
                            />

                            {/* Delete Action */}
                            <DeleteActionButton
                              onClick={(e) => handleDelete(banner, e)}
                              title="Delete banner"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-5 py-4 border-t border-stone-150 flex flex-col sm:flex-row items-center justify-between gap-3 bg-stone-50/50">
            <span className="text-xs text-stone-500 font-medium">
              Showing {(serverTotal ?? banners.length) > 0 ? (currentPage - 1) * pageSize + 1 : 0}-
              {Math.min(currentPage * pageSize, serverTotal ?? banners.length)} of {serverTotal ?? banners.length} banners
            </span>

            <Pagination
              currentPage={currentPage}
              totalItems={serverTotal ?? banners.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        {/* ─── ADD / EDIT BANNER POPUP MODAL (MATCHING SCREENSHOT) ─── */}
        {isFormModalOpen && createPortal((
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-stone-900/60 backdrop-blur-xs overflow-y-auto animate-fadeIn"
            onClick={handleCloseModal}
          >
            <div
              className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white rounded-2xl sm:rounded-3xl border border-stone-200 shadow-2xl overflow-hidden my-auto animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-white px-5 sm:px-6 py-4 border-b border-stone-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-center text-stone-700 shadow-2xs shrink-0">
                    <TypeIcon className="w-5 h-5 stroke-[1.8]" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 font-playfair tracking-tight">
                      {editingBanner ? `Edit ${currentBannerType.label}` : `Add ${currentBannerType.label}`}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-stone-500 font-normal">
                      Upload banner images and set details for the {currentBannerType.label.toLowerCase()}.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="w-8 h-8 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-400 hover:text-stone-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                  aria-label="Close modal"
                >
                  <HiOutlineX className="w-4 h-4 stroke-2" />
                </button>
              </div>

              {/* 2-Tab Navigation */}
              <div className="px-5 sm:px-6 pt-2.5 bg-stone-50/70 border-b border-stone-200 flex items-center gap-2 shrink-0">
                {[
                  { id: 'details', label: 'Details & Settings', icon: HiOutlinePhotograph },
                  { id: 'media', label: 'Banner Media', icon: HiOutlineColorSwatch },
                ].map((tab) => {
                  const TabIcon = tab.icon;
                  const isActive = activeModalTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveModalTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border transition-all cursor-pointer -mb-px ${
                        isActive
                          ? 'bg-white text-[#8a6d4b] border-stone-200 border-b-white shadow-2xs'
                          : 'bg-transparent text-stone-500 border-transparent hover:text-stone-800 hover:bg-white/50'
                      }`}
                    >
                      <TabIcon className={`w-4 h-4 ${isActive ? 'text-[#8a6d4b]' : 'text-stone-400'}`} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Modal Body (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 scrollbar-thin">
                {activeModalTab === 'details' && (
                  <>
                {/* 1. Banner Details Card (Link & Open in Removed) */}
                <div className="bg-[#f8fafc] rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 text-stone-800">
                    <HiOutlinePhotograph className="w-4 h-4 text-[#8a6d4b]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      Banner Details
                    </h3>
                  </div>

                  {currentBannerType.key === 'categorybanner' ? (
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Category <span className="text-red-500">*</span>
                      </label>
                      <Dropdown
                        value={selectedCategory}
                        onChange={setSelectedCategory}
                        options={[
                          { value: '', label: 'Select Target Category' },
                          ...categories.map((c) => ({ value: c._id, label: c.name })),
                        ]}
                        buttonClassName="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs text-stone-800 bg-white"
                        menuClassName="z-30"
                      />
                    </div>
                  ) : currentBannerType.key === 'herobanner' ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Title */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-stone-700">
                            Title <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Enter banner title"
                            className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-xs sm:text-[13px] text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-[#8a6d4b] focus:border-[#8a6d4b] transition-all placeholder:text-stone-400"
                          />
                        </div>

                        {/* Category (Optional) */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-stone-700">
                            Category <span className="text-[11px] font-normal text-stone-400">(Optional)</span>
                          </label>
                          <Dropdown
                            value={selectedCategory}
                            onChange={setSelectedCategory}
                            options={[
                              { value: '', label: 'Select Category (Optional)' },
                              ...categories.map((c) => ({ value: c._id, label: c.name })),
                            ]}
                            buttonClassName="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs text-stone-800 bg-white"
                            menuClassName="z-30"
                          />
                        </div>
                      </div>

                      {/* Description */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-stone-700">
                          Description
                        </label>
                        <input
                          type="text"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Enter short description (optional)"
                          className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-xs sm:text-[13px] text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-[#8a6d4b] focus:border-[#8a6d4b] transition-all placeholder:text-stone-400"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Title */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-stone-700">
                            Title <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Enter banner title"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-[13px] text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-[#8a6d4b] focus:border-[#8a6d4b] transition-all placeholder:text-stone-400"
                          />
                        </div>

                        {/* Description */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-stone-700">
                            Description
                          </label>
                          <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Enter short description (optional)"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs sm:text-[13px] text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-[#8a6d4b] focus:border-[#8a6d4b] transition-all placeholder:text-stone-400"
                          />
                        </div>
                      </div>

                      {/* Collection Banner extra options */}
                      {currentBannerType.key === 'collectionbanner' && (
                        <div className="pt-2 border-t border-stone-200/60 space-y-3">
                          <div className="grid grid-cols-1 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-stone-700 mb-1">
                                Associated Category
                              </label>
                              <Dropdown
                                value={selectedCategory}
                                onChange={setSelectedCategory}
                                options={[
                                  { value: '', label: 'Select Category (Optional)' },
                                  ...categories.map((c) => ({ value: c._id, label: c.name })),
                                ]}
                                buttonClassName="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs text-stone-800 bg-white"
                                menuClassName="z-30"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* 2. Display Settings Card (Status, Display Order, Show On) */}
                <div className="bg-[#f8fafc] rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 text-stone-800">
                    <HiOutlineAdjustments className="w-4 h-4 text-[#8a6d4b]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      Display Settings
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    {/* Status */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-stone-700">
                        Status <span className="text-red-500">*</span>
                      </label>
                      <div
                        onClick={() => setFormStatus((prev) => (prev === 'active' ? 'inactive' : 'active'))}
                        className="h-10 px-3.5 rounded-xl border border-stone-200 bg-white flex items-center justify-between shadow-2xs cursor-pointer select-none hover:border-stone-300 transition-colors"
                      >
                        <span className="text-xs font-semibold text-stone-800">
                          {formStatus === 'active' ? 'Active' : 'Inactive'}
                        </span>
                        <ToggleSwitch
                          checked={formStatus === 'active'}
                          onChange={(nextVal) => setFormStatus(nextVal ? 'active' : 'inactive')}
                          size="sm"
                          stopPropagation={true}
                          ariaLabel="Banner Status"
                        />
                      </div>
                    </div>

                    {/* Display Order */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-stone-700">
                        Display Order <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={order}
                        onChange={(e) => setOrder(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-xs sm:text-[13px] text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-[#8a6d4b] focus:border-[#8a6d4b] transition-all"
                      />
                    </div>

                    {/* Show On (Desktop / Mobile Checkboxes) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-stone-700">
                        Show On
                      </label>
                      <div className="h-10 px-3.5 rounded-xl border border-stone-200 bg-white flex items-center gap-4">
                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-stone-700 select-none">
                          <input
                            type="checkbox"
                            checked={showOnDesktop}
                            onChange={(e) => setShowOnDesktop(e.target.checked)}
                            className="rounded border-stone-300 text-[var(--theme-primary,#8b6f4e)] focus:ring-[var(--theme-primary,#8b6f4e)] w-4 h-4 cursor-pointer"
                          />
                          <span>Desktop</span>
                        </label>

                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-stone-700 select-none">
                          <input
                            type="checkbox"
                            checked={showOnMobile}
                            onChange={(e) => setShowOnMobile(e.target.checked)}
                            className="rounded border-stone-300 text-[var(--theme-primary,#8b6f4e)] focus:ring-[var(--theme-primary,#8b6f4e)] w-4 h-4 cursor-pointer"
                          />
                          <span>Mobile</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
                  </>
                )}

                {activeModalTab === 'media' && (
                /* 3. Banner Images & Theme Placement Media Card */
                <div className="bg-[#f8fafc] rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-4">
                  {/* Desktop and Mobile Banner Upload Boxes (not used for collectionbanner or showcasebanner) */}
                  {currentBannerType.key !== 'collectionbanner' && currentBannerType.key !== 'showcasebanner' && (
                    <div className={`grid gap-4 ${currentBannerType.key === 'categorybanner' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                      <div>
                        <ImageUploadDropzone
                          label="Desktop Banner"
                          required
                          value={imageUrl}
                          alt="Desktop Banner"
                          onChooseGallery={() => openMediaPicker('desktop')}
                        />
                      </div>

                      {currentBannerType.key !== 'categorybanner' && (
                        <ImageUploadDropzone
                          label="Mobile Banner"
                          required
                          value={mobileImageUrl}
                          alt="Mobile Banner"
                          onChooseGallery={() => openMediaPicker('mobile')}
                        />
                      )}
                    </div>
                  )}

                  {/* Collection Banners Layout Selector & Grid Slots (4 items) */}
                  {currentBannerType.key === 'collectionbanner' && (
                    <div className="space-y-4">
                      {/* Selected Layout Summary + Popup Trigger Button */}
                      {(() => {
                        const isCustom = collectionLayout === 'custom';
                        const selectedLayout =
                          COLLECTION_LAYOUT_OPTIONS.find((opt) => opt.key === collectionLayout) ||
                          COLLECTION_LAYOUT_OPTIONS[0];

                        return (
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="block text-xs font-semibold text-stone-700">
                                Storefront Display Layout &amp; Shape ({COLLECTION_LAYOUT_OPTIONS.length} + Custom)
                              </label>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#f8fafc] p-3 sm:p-3.5">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-24 sm:w-28 shrink-0 rounded-lg border border-[#8a6d4b]/35 bg-white p-2 shadow-2xs text-[#8a6d4b]">
                                  {isCustom ? (
                                    <CustomLayoutPreview config={collectionLayoutConfig} compact />
                                  ) : (
                                    selectedLayout?.preview
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <span className="inline-flex items-center rounded-full bg-[#8a6d4b]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8a6d4b]">
                                    {isCustom ? 'Custom Builder' : 'Selected Layout'}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setLayoutPickerTab(isCustom ? 'custom' : 'presets');
                                  setActiveStyleGroupId(null);
                                  setIsLayoutPickerOpen(true);
                                }}
                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#8a6d4b] bg-white px-4 py-2 text-xs font-semibold text-[#8a6d4b] hover:bg-[#8a6d4b] hover:text-white transition cursor-pointer shadow-2xs"
                              >
                                <HiOutlineViewGrid className="h-4 w-4" />
                                <span>Choose / Build Shape</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      <label className="block text-xs font-semibold text-stone-700">
                        Collection Grid Tiles (4 Slots)
                      </label>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[0, 1, 2, 3].map((slotIdx) => {
                          const tile = collectionImages[slotIdx] || {};
                          const tileUrl = tile.url;

                          return (
                            <div
                              key={slotIdx}
                              className="bg-white rounded-xl border border-stone-200 p-2.5 space-y-2 shadow-2xs"
                            >
                              <span className="text-[10px] font-bold text-stone-500 block uppercase">
                                Tile {slotIdx + 1}
                              </span>

                              {tileUrl ? (
                                <div className="relative aspect-square rounded-lg overflow-hidden border border-stone-200 bg-stone-900 group">
                                  <MediaAssetPreview
                                    url={getMediaUrl(tileUrl)}
                                    alt={tile.title || `Tile ${slotIdx + 1}`}
                                    mode="thumb"
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 p-1 z-20">
                                    <button
                                      type="button"
                                      onClick={() => openMediaPicker('collection', slotIdx)}
                                      className="px-2 py-1 rounded bg-[#8a6d4b] text-white text-[10px] font-semibold cursor-pointer"
                                    >
                                      Change
                                    </button>
                                      <button
                                        type="button"
                                        onClick={() => updateCollectionTile(slotIdx, { url: '', key: '' })}
                                        className="px-2 py-1 rounded bg-red-700 hover:bg-red-800 text-white text-[10px] font-semibold cursor-pointer"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="aspect-square rounded-lg border-2 border-dashed border-stone-200 flex flex-col items-center justify-center p-2 text-center bg-stone-50/50">
                                    <button
                                      type="button"
                                      onClick={() => openMediaPicker('collection', slotIdx)}
                                      className="px-2 py-1 rounded-lg border border-stone-300 bg-white text-[10px] font-semibold text-stone-700 hover:text-[#8a6d4b] hover:border-[#8a6d4b] transition cursor-pointer shadow-2xs"
                                    >
                                      Choose Media
                                    </button>
                                  </div>
                                )}

                                <input
                                  type="text"
                                  value={tile.title || ''}
                                  onChange={(e) => updateCollectionTile(slotIdx, { title: e.target.value })}
                                  placeholder="Tile Title"
                                  className="w-full h-7 px-2 rounded-lg border border-stone-200 text-[10.5px] text-stone-800 placeholder:text-stone-400 bg-white focus:outline-none focus:border-[#8b6f4e]"
                                />

                                <input
                                  type="text"
                                  value={tile.keywords || ''}
                                  onChange={(e) => updateCollectionTile(slotIdx, { keywords: e.target.value })}
                                  placeholder="Search Keywords (e.g. rose cut)"
                                  className="w-full h-7 px-2 rounded-lg border border-stone-200 text-[10.5px] text-stone-800 placeholder:text-stone-400 bg-white focus:outline-none focus:border-[#8b6f4e]"
                                />

                                <Dropdown
                                  value={tile.categoryId || ''}
                                  onChange={(val) => updateCollectionTile(slotIdx, { categoryId: val })}
                                  options={[
                                    { value: '', label: 'Select Category' },
                                    ...categories.map((c) => ({ value: c._id, label: c.name })),
                                  ]}
                                  buttonClassName="w-full h-7 px-2 rounded-lg border border-stone-200 text-[10.5px] text-stone-700 bg-white"
                                  menuClassName="z-30"
                                />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Showcase Banner Dynamic Multi-Image Builder */}
                  {currentBannerType.key === 'showcasebanner' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <label className="block text-xs font-semibold text-stone-700">
                            Showcase Items ({collectionImages.length})
                          </label>
                          <p className="text-[11px] text-stone-500 mt-0.5">
                            Add multiple images with an item Name, search Keywords, or a target Category.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={addCollectionTile}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#8a6d4b] hover:bg-[#765c3e] px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer shadow-2xs"
                        >
                          <HiOutlinePlus className="w-3.5 h-3.5" />
                          <span>Add Image Item</span>
                        </button>
                      </div>

                      {collectionImages.length === 0 ? (
                        <div className="rounded-xl border-2 border-dashed border-stone-200 bg-white/70 p-6 text-center space-y-2">
                          <p className="text-xs text-stone-500">No showcase items added yet.</p>
                          <button
                            type="button"
                            onClick={addCollectionTile}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8a6d4b] bg-white px-3 py-1.5 text-xs font-semibold text-[#8a6d4b] hover:bg-[#8a6d4b] hover:text-white transition cursor-pointer"
                          >
                            <HiOutlinePlus className="w-3.5 h-3.5" />
                            <span>Add First Showcase Item</span>
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                          {collectionImages.map((tile, slotIdx) => {
                            const tileUrl = tile.url;

                            return (
                              <div
                                key={tile._id || slotIdx}
                                className="bg-white rounded-xl border border-stone-200 p-3 space-y-2.5 shadow-2xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-bold text-stone-600 uppercase tracking-wider">
                                    Item #{slotIdx + 1}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <label className="text-[10px] text-stone-400 font-medium">Order</label>
                                    <input
                                      type="number"
                                      min="1"
                                      value={tile.order ?? slotIdx + 1}
                                      onChange={(e) =>
                                        updateCollectionTile(slotIdx, {
                                          order: Math.max(1, parseInt(e.target.value, 10) || 1),
                                        })
                                      }
                                      className="w-12 h-6 px-1.5 rounded-md border border-stone-200 text-[10.5px] text-stone-700 bg-stone-50 focus:outline-none focus:border-[#8b6f4e]"
                                    />
                                    {collectionImages.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => removeCollectionTile(slotIdx)}
                                        title="Remove item"
                                        className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-200/80 hover:bg-red-600 hover:text-white transition cursor-pointer"
                                      >
                                        <HiOutlineTrash className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {tileUrl ? (
                                  <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-stone-200 bg-stone-900 group">
                                    <MediaAssetPreview
                                      url={getMediaUrl(tileUrl)}
                                      alt={tile.title || `Showcase Item ${slotIdx + 1}`}
                                      mode="thumb"
                                      className="w-full h-full object-cover"
                                    />
                                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1 z-20">
                                        <button
                                          type="button"
                                          onClick={() => openMediaPicker('collection', slotIdx)}
                                          className="px-2.5 py-1 rounded bg-[#8a6d4b] hover:bg-[#765c3e] text-white text-[10px] font-semibold cursor-pointer transition-colors"
                                        >
                                          Change
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPreviewMedia({
                                              url: getMediaUrl(tileUrl),
                                              title: tile.title || `Showcase Item ${slotIdx + 1}`,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/95 hover:bg-white text-stone-800 text-[10px] font-semibold cursor-pointer shadow-2xs transition-colors"
                                        >
                                          <HiOutlineEye className="w-3 h-3" />
                                          <span>Preview</span>
                                        </button>
                                      </div>
                                  </div>
                                ) : (
                                  <div className="aspect-[16/9] rounded-lg border-2 border-dashed border-stone-200 flex flex-col items-center justify-center p-2 text-center bg-stone-50/50">
                                    <button
                                      type="button"
                                      onClick={() => openMediaPicker('collection', slotIdx)}
                                      className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-[10.5px] font-semibold text-stone-700 hover:text-[#8a6d4b] hover:border-[#8a6d4b] transition cursor-pointer shadow-2xs"
                                    >
                                      Choose Image
                                    </button>
                                  </div>
                                )}

                                <div className="space-y-1">
                                  <label className="block text-[10px] font-semibold text-stone-600">
                                    Name <span className="text-red-500">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={tile.title || ''}
                                    onChange={(e) => updateCollectionTile(slotIdx, { title: e.target.value })}
                                    placeholder="e.g. Brilliant Cut, Old Cut..."
                                    className="w-full h-7 px-2 rounded-lg border border-stone-200 text-[11px] text-stone-800 placeholder:text-stone-400 bg-white focus:outline-none focus:border-[#8b6f4e]"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="block text-[10px] font-semibold text-stone-600">
                                    Keywords
                                  </label>
                                  <input
                                    type="text"
                                    value={tile.keywords || ''}
                                    onChange={(e) => updateCollectionTile(slotIdx, { keywords: e.target.value })}
                                    placeholder="Search keywords (e.g. solitaire)"
                                    className="w-full h-7 px-2 rounded-lg border border-stone-200 text-[11px] text-stone-800 placeholder:text-stone-400 bg-white focus:outline-none focus:border-[#8b6f4e]"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="block text-[10px] font-semibold text-stone-600">
                                    Category
                                  </label>
                                  <Dropdown
                                    value={tile.categoryId || ''}
                                    onChange={(val) => updateCollectionTile(slotIdx, { categoryId: val })}
                                    options={[
                                      { value: '', label: 'Select Category (Optional)' },
                                      ...categories.map((c) => ({ value: c._id, label: c.name })),
                                    ]}
                                    buttonClassName="w-full h-7 px-2 rounded-lg border border-stone-200 text-[11px] text-stone-700 bg-white"
                                    menuClassName="z-30"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                )}

                </div>

              {/* Modal Footer matching screenshot */}
              <div className="px-5 sm:px-6 py-3.5 border-t border-stone-150 bg-stone-50/80 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs sm:text-sm font-semibold text-stone-700 transition cursor-pointer shadow-2xs"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSaveBanner('inactive')}
                    className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs sm:text-sm font-semibold text-stone-700 transition cursor-pointer shadow-2xs disabled:opacity-50"
                  >
                    Save as Draft
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSaveBanner('active')}
                    style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                    className="px-5 py-2 rounded-xl hover:opacity-90 text-white text-xs sm:text-sm font-semibold transition flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    {submitting && <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                    <span>{editingBanner ? 'Update Banner' : 'Publish Banner'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ), document.body)}

        {/* ─── STOREFRONT DISPLAY LAYOUT & SHAPE POPUP MODAL ─── */}
        {isLayoutPickerOpen && createPortal((
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose or build storefront display layout and shape"
            className="fixed inset-0 z-[10005] flex items-center justify-center bg-stone-900/65 p-3 sm:p-5 backdrop-blur-xs animate-fadeIn"
            onClick={() => setIsLayoutPickerOpen(false)}
          >
            <div
              className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-stone-200 bg-white shadow-2xl animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 sm:px-6 py-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-[#8a6d4b] shadow-2xs">
                    <HiOutlineViewGrid className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-stone-900 font-playfair tracking-tight">
                      Storefront Display Layout &amp; Shape
                    </h3>
                    <p className="text-[11px] sm:text-xs text-stone-500">
                      Choose a grouped layout style, select a slider showcase directly, or build a custom shape.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100/80 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setLayoutPickerTab('presets');
                        setActiveStyleGroupId(null);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        layoutPickerTab === 'presets'
                          ? 'bg-white text-stone-900 shadow-2xs'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      Styles ({COLLECTION_STYLE_GROUPS.length + STANDALONE_COLLECTION_LAYOUT_KEYS.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutPickerTab('custom')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        layoutPickerTab === 'custom'
                          ? 'bg-[#8a6d4b] text-white shadow-2xs'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      <HiOutlineAdjustments className="h-3.5 w-3.5" />
                      <span>Custom Shape Builder</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsLayoutPickerOpen(false)}
                    aria-label="Close layout selector"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition cursor-pointer"
                  >
                    <HiOutlineX className="h-4 w-4 stroke-2" />
                  </button>
                </div>
              </div>

              {layoutPickerTab === 'presets' ? (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                  {activeStyleGroupId ? (
                    (() => {
                      const activeGroup =
                        COLLECTION_STYLE_GROUPS.find((g) => g.id === activeStyleGroupId) ||
                        COLLECTION_STYLE_GROUPS[0];
                      const optionMap = new Map(COLLECTION_LAYOUT_OPTIONS.map((o) => [o.key, o]));
                      const groupOptions = activeGroup.keys.map((k) => optionMap.get(k)).filter(Boolean);

                      return (
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => setActiveStyleGroupId(null)}
                                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:text-stone-900 transition cursor-pointer"
                              >
                                <HiOutlineChevronLeft className="h-3.5 w-3.5" />
                                <span>All Styles</span>
                              </button>
                              <div>
                                <h4 className="text-sm font-bold text-stone-900 leading-tight">
                                  {activeGroup.label}
                                </h4>
                                <p className="text-[11px] text-stone-500">
                                  {groupOptions.length}{' '}
                                  {groupOptions.length === 1 ? 'shape variant' : 'shape variants'}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {COLLECTION_STYLE_GROUPS.map((g) => (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => setActiveStyleGroupId(g.id)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                    g.id === activeGroup.id
                                      ? 'bg-[#8a6d4b] text-white shadow-2xs'
                                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
                                  }`}
                                >
                                  {g.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                            {groupOptions.map((opt) => {
                              const isSelected = collectionLayout === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => {
                                    setCollectionLayout(opt.key);
                                    setIsLayoutPickerOpen(false);
                                  }}
                                  className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-[#8a6d4b] bg-[#8a6d4b]/8 text-[#8a6d4b] ring-1 ring-[#8a6d4b] shadow-xs'
                                      : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300 hover:text-stone-700 hover:shadow-2xs'
                                  }`}
                                >
                                  <div className="mb-2.5">{opt.preview}</div>
                                  <p className="text-xs font-bold text-stone-800 leading-tight truncate">
                                    {opt.label}
                                  </p>
                                  <p className="text-[10px] text-stone-400 truncate mt-0.5">
                                    {opt.hint}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {COLLECTION_STYLE_GROUPS.map((group) => {
                        const isGroupActive = group.keys.includes(collectionLayout);
                        const activeOpt = isGroupActive
                          ? COLLECTION_LAYOUT_OPTIONS.find((o) => o.key === collectionLayout)
                          : null;

                        return (
                          <button
                            key={group.id}
                            type="button"
                            onClick={() => setActiveStyleGroupId(group.id)}
                            className={`group flex flex-col justify-between text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                              isGroupActive
                                ? 'border-[#8a6d4b] bg-[#8a6d4b]/6 text-[#8a6d4b] ring-1 ring-[#8a6d4b] shadow-xs'
                                : 'border-stone-200 bg-white text-stone-600 hover:border-[#8a6d4b]/50 hover:shadow-sm'
                            }`}
                          >
                            <div>
                              <div className="mb-3 rounded-xl border border-stone-100 bg-stone-50/70 p-2.5 flex items-center justify-center min-h-[64px]">
                                <div className="w-full">{activeOpt?.preview || group.preview}</div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[13px] font-bold text-stone-900 leading-tight">
                                  {group.label}
                                </p>
                                <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                                  {group.keys.length} {group.keys.length === 1 ? 'shape' : 'shapes'}
                                </span>
                              </div>
                              <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500">
                                {group.description}
                              </p>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                              {activeOpt ? (
                                <span className="text-[11px] font-semibold text-[#8a6d4b] truncate">
                                  Active: {activeOpt.label}
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-stone-400">
                                  Choose shape
                                </span>
                              )}
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#8a6d4b] group-hover:translate-x-0.5 transition-transform shrink-0">
                                View <HiOutlineChevronRight className="h-3.5 w-3.5" />
                              </span>
                            </div>
                          </button>
                        );
                      })}

                      {STANDALONE_COLLECTION_LAYOUT_KEYS.map((key) => {
                        const opt = COLLECTION_LAYOUT_OPTIONS.find((o) => o.key === key);
                        if (!opt) return null;
                        const isSelected = collectionLayout === opt.key;

                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              setCollectionLayout(opt.key);
                              setIsLayoutPickerOpen(false);
                            }}
                            className={`group flex flex-col justify-between text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[#8a6d4b] bg-[#8a6d4b]/8 text-[#8a6d4b] ring-1 ring-[#8a6d4b] shadow-xs'
                                : 'border-stone-200 bg-white text-stone-600 hover:border-[#8a6d4b]/50 hover:shadow-sm'
                            }`}
                          >
                            <div>
                              <div className="mb-3 rounded-xl border border-stone-100 bg-stone-50/70 p-2.5 flex items-center justify-center min-h-[64px]">
                                <div className="w-full">{opt.preview}</div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[13px] font-bold text-stone-900 leading-tight">
                                  {opt.label}
                                </p>
                                <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                                  Slider
                                </span>
                              </div>
                              <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500">
                                {opt.hint}
                              </p>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                              <span
                                className={`text-[11px] font-semibold ${
                                  isSelected ? 'text-[#8a6d4b]' : 'text-stone-400'
                                }`}
                              >
                                {isSelected ? 'Selected' : 'Select style'}
                              </span>
                              <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8a6d4b] group-hover:translate-x-0.5 transition-transform shrink-0" />
                            </div>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setLayoutPickerTab('custom')}
                        className={`flex flex-col justify-between text-left rounded-2xl border-2 border-dashed p-4 transition-all cursor-pointer ${
                          collectionLayout === 'custom'
                            ? 'border-[#8a6d4b] bg-[#8a6d4b]/8 text-[#8a6d4b]'
                            : 'border-[#8a6d4b]/45 bg-[#faf8f5] text-[#8a6d4b] hover:border-[#8a6d4b] hover:bg-[#8a6d4b]/5'
                        }`}
                      >
                        <div>
                          <div className="mb-3 flex h-[64px] items-center justify-center rounded-xl bg-[#8a6d4b]/10">
                            <HiOutlineAdjustments className="h-7 w-7" />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[13px] font-bold text-stone-900 leading-tight">
                              Create Custom Shape
                            </p>
                            <span className="shrink-0 rounded-full bg-[#8a6d4b]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8a6d4b]">
                              Builder
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500">
                            Design custom polygon cuts, corner radii, aspect ratios &amp; grid gaps.
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#8a6d4b]/15 flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#8a6d4b]">
                            {collectionLayout === 'custom' ? 'Active: Custom Builder' : 'Open Custom Builder'}
                          </span>
                          <HiOutlineChevronRight className="h-3.5 w-3.5 text-[#8a6d4b]" />
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-7 space-y-4">
                      {/* 1. Grid Arrangement */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-stone-800">
                          1. Grid &amp; Card Arrangement
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {CUSTOM_GRID_OPTIONS.map((g) => (
                            <button
                              key={g.key}
                              type="button"
                              onClick={() =>
                                setCollectionLayoutConfig((prev) => ({ ...prev, gridStyle: g.key }))
                              }
                              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                                collectionLayoutConfig.gridStyle === g.key
                                  ? 'border-[#8a6d4b] bg-[#8a6d4b] text-white shadow-2xs'
                                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                              }`}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 2. Frame Shape */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-stone-800">
                          2. Frame Shape &amp; Silhouette
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {CUSTOM_SHAPE_OPTIONS.map((s) => (
                            <button
                              key={s.key}
                              type="button"
                              onClick={() =>
                                setCollectionLayoutConfig((prev) => ({ ...prev, shape: s.key }))
                              }
                              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                                collectionLayoutConfig.shape === s.key
                                  ? 'border-[#8a6d4b] bg-[#8a6d4b] text-white shadow-2xs'
                                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Shape-specific parameters */}
                      {collectionLayoutConfig.shape === 'rounded' && (
                        <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 space-y-1.5">
                          <div className="flex justify-between text-[11px] font-semibold text-stone-700">
                            <span>Corner Roundness</span>
                            <span>{collectionLayoutConfig.cornerRadius}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={64}
                            value={collectionLayoutConfig.cornerRadius ?? 20}
                            onChange={(e) =>
                              setCollectionLayoutConfig((prev) => ({
                                ...prev,
                                cornerRadius: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-[#8a6d4b]"
                          />
                        </div>
                      )}

                      {collectionLayoutConfig.shape === 'ngon' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-semibold text-stone-700">
                              <span>Polygon Sides</span>
                              <span>{collectionLayoutConfig.sides} sides</span>
                            </div>
                            <input
                              type="range"
                              min={3}
                              max={16}
                              value={collectionLayoutConfig.sides ?? 6}
                              onChange={(e) =>
                                setCollectionLayoutConfig((prev) => ({
                                  ...prev,
                                  sides: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#8a6d4b]"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-semibold text-stone-700">
                              <span>Rotation Angle</span>
                              <span>{collectionLayoutConfig.rotation}°</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={360}
                              step={5}
                              value={collectionLayoutConfig.rotation ?? 0}
                              onChange={(e) =>
                                setCollectionLayoutConfig((prev) => ({
                                  ...prev,
                                  rotation: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#8a6d4b]"
                            />
                          </div>
                        </div>
                      )}

                      {collectionLayoutConfig.shape === 'custom_corners' && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3">
                          {[
                            { key: 'tl', label: 'Top Left' },
                            { key: 'tr', label: 'Top Right' },
                            { key: 'br', label: 'Bottom Right' },
                            { key: 'bl', label: 'Bottom Left' },
                          ].map((corner) => (
                            <div key={corner.key} className="space-y-1">
                              <div className="flex justify-between text-[10px] font-semibold text-stone-700">
                                <span>{corner.label}</span>
                                <span>{collectionLayoutConfig.corners?.[corner.key] ?? 16}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={50}
                                value={collectionLayoutConfig.corners?.[corner.key] ?? 16}
                                onChange={(e) =>
                                  setCollectionLayoutConfig((prev) => ({
                                    ...prev,
                                    corners: {
                                      ...(prev.corners || {}),
                                      [corner.key]: Number(e.target.value),
                                    },
                                  }))
                                }
                                className="w-full accent-[#8a6d4b]"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {collectionLayoutConfig.shape === 'custom_clip' && (
                        <InteractivePolygonEditor
                          value={collectionLayoutConfig.customClipPath}
                          onChange={(nextClip) =>
                            setCollectionLayoutConfig((prev) => ({ ...prev, customClipPath: nextClip }))
                          }
                        />
                      )}

                      {/* 3. Aspect Ratio, Label, Frame & Gap */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-stone-700">Aspect</label>
                          <select
                            value={collectionLayoutConfig.aspectRatio || '4/3'}
                            onChange={(e) =>
                              setCollectionLayoutConfig((prev) => ({ ...prev, aspectRatio: e.target.value }))
                            }
                            className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-800 focus:border-[#8a6d4b] focus:outline-none"
                          >
                            {ASPECT_RATIO_OPTIONS.map((o) => (
                              <option key={o.key} value={o.key}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-stone-700">Label Style</label>
                          <select
                            value={collectionLayoutConfig.labelStyle || 'gradient'}
                            onChange={(e) =>
                              setCollectionLayoutConfig((prev) => ({ ...prev, labelStyle: e.target.value }))
                            }
                            className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-800 focus:border-[#8a6d4b] focus:outline-none"
                          >
                            {LABEL_STYLE_OPTIONS.map((o) => (
                              <option key={o.key} value={o.key}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-stone-700">Frame Mat</label>
                          <select
                            value={collectionLayoutConfig.frameStyle || 'clean'}
                            onChange={(e) =>
                              setCollectionLayoutConfig((prev) => ({ ...prev, frameStyle: e.target.value }))
                            }
                            className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-800 focus:border-[#8a6d4b] focus:outline-none"
                          >
                            {FRAME_STYLE_OPTIONS.map((o) => (
                              <option key={o.key} value={o.key}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-stone-700">Spacing</label>
                          <select
                            value={collectionLayoutConfig.gap || 'normal'}
                            onChange={(e) =>
                              setCollectionLayoutConfig((prev) => ({ ...prev, gap: e.target.value }))
                            }
                            className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-800 focus:border-[#8a6d4b] focus:outline-none"
                          >
                            {GAP_OPTIONS.map((o) => (
                              <option key={o.key} value={o.key}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Right: Live Preview Pane */}
                    <div className="lg:col-span-5">
                      <div className="sticky top-0 rounded-2xl border border-stone-200 bg-[#f8fafc] p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-stone-900">Live Collection Preview</span>
                          <span className="rounded-full bg-[#8a6d4b]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#8a6d4b]">
                            Storefront Match
                          </span>
                        </div>
                        <div className="rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-2xs">
                          <CustomLayoutPreview
                            config={collectionLayoutConfig}
                            images={collectionImages.map((img) => ({ ...img, url: getMediaUrl(img.url) }))}
                          />
                        </div>
                        <p className="text-[11px] text-stone-500">
                          Uses your uploaded tile images when present. Shapes scale responsively on desktop and mobile.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-stone-200 bg-stone-50/80 px-5 sm:px-6 py-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsLayoutPickerOpen(false)}
                  className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
                >
                  Close
                </button>
                {layoutPickerTab === 'custom' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCollectionLayout('custom');
                      setIsLayoutPickerOpen(false);
                    }}
                    className="rounded-xl bg-[#8a6d4b] px-5 py-2 text-xs font-semibold text-white hover:bg-[#755a3b] transition cursor-pointer shadow-xs"
                  >
                    Apply Custom Layout &amp; Shape
                  </button>
                )}
              </div>
            </div>
          </div>
        ), document.body)}

        {/* ─── COMMON GALLERY MEDIA PICKER MODAL ─── */}
        <GalleryMediaPickerModal
          isOpen={isMediaPickerOpen}
          onClose={() => setIsMediaPickerOpen(false)}
          onSelect={handleSelectPickerImage}
          currentSelectedUrl={
            mediaPickerSlot === 'desktop'
              ? imageUrl
              : mediaPickerSlot === 'mobile'
              ? mobileImageUrl
              : mediaPickerSlotIndex !== null
              ? collectionImages[mediaPickerSlotIndex]?.url
              : ''
          }
          initialPlacement={currentBannerType.key}
          initialPlatform="web"
          title="Gallery Media Picker"
          subtitle={`Select an image for ${currentBannerType.label} · ${
            mediaPickerSlot === 'mobile'
              ? 'Mobile'
              : mediaPickerSlot === 'collection'
              ? `Tile ${(mediaPickerSlotIndex || 0) + 1}`
              : 'Desktop'
          } slot.`}
        />

        {/* ─── SHOWCASE ITEM IMAGE PREVIEW LIGHTBOX ─── */}
        {previewMedia &&
          createPortal(
            <div
              className="fixed inset-0 z-[10050] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setPreviewMedia(null)}
            >
              <div
                className="relative max-w-3xl w-full bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between gap-3 bg-stone-50">
                  <h4 className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                    {previewMedia.title}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setPreviewMedia(null)}
                    aria-label="Close preview"
                    className="p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-200/70 transition cursor-pointer"
                  >
                    <HiOutlineX className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 bg-stone-900 flex items-center justify-center max-h-[75vh]">
                  <MediaAssetPreview
                    url={previewMedia.url}
                    alt={previewMedia.title}
                    mode="lightbox"
                    className="max-h-[68vh] w-auto max-w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }
}