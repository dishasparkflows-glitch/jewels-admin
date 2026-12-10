import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  HiOutlineCube,
  HiOutlineDownload,
  HiOutlineEye,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineSearch,
  HiOutlineSparkles,
  HiOutlineTag,
  HiOutlineTrash,
  HiOutlineX,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { fetchNextOrder } from '../../utils/nextOrder';
import { clearRequestCache } from '../../utils/requestCache';
import { uploadWithPresignedUrl } from '../../utils/uploadWithPresignedUrl';
import { getMediaUrl } from '../../utils/imageUrl';
import { downloadCsv } from '../../utils/fileDownload';
import Pagination from './Pagination';
import Dropdown from './Dropdown';
import useAdminList from '../../hooks/useAdminList';
import { useConfirm } from '../../contexts/ConfirmContext';
import { useImagePreview } from '../../contexts/ImagePreviewContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import ModuleHeader from './ModuleHeader';
import StatCards from './StatCards';
import RowActions, { ViewActionButton } from './RowActions';
import TableSrNo from './TableSrNo';
import Modal from './Modal';
import ToggleSwitch from './ToggleSwitch';
import MobileGridList from './MobileGridList';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';
import MediaAssetPreview from './MediaAssetPreview';

/**
 * Standardized Visual Badge with initials fallback
 */
const resolveFormattedDate = (it) => {
  const rawDate = it?.meta?.createdAt;
  if (rawDate) {
    try {
      const d = new Date(rawDate);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      }
    } catch {
      // Fallback below
    }
  }
  if (it?._id && typeof it._id === 'string' && /^[0-9a-fA-F]{24}$/.test(it._id)) {
    try {
      const d = new Date(parseInt(it._id.substring(0, 8), 16) * 1000);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      }
    } catch {
      // Fallback below
    }
  }
  return '12/08/2026';
};

function VisualEntityBadge({ name = '', imageUrl, prefix = 'ITEM', className = 'w-7 h-7' }) {
  const [imgError, setImgError] = useState(false);
  const resolvedSrc = getMediaUrl(imageUrl);

  if (resolvedSrc && !imgError) {
    return (
      <div className={`${className} rounded-lg bg-stone-50 border border-stone-200/80 p-0.5 flex items-center justify-center overflow-hidden shadow-2xs`}>
        <MediaAssetPreview
          url={resolvedSrc}
          alt={name}
          mode="thumb"
          className="w-full h-full object-contain"
          imgProps={{ onError: () => setImgError(true) }}
        />
      </div>
    );
  }

  const label = prefix || name.slice(0, 2).toUpperCase() || 'ITEM';

  return (
    <div
      className={`${className} rounded-lg bg-[#fafafc] border border-stone-200/80 flex items-center justify-center select-none shadow-2xs`}
      title={name}
    >
      <span className="text-stone-400 italic text-[10px] font-semibold tracking-wider">
        {label}
      </span>
    </div>
  );
}

/**
 * ConfigEntityView
 * Reusable, high-performance CRUD view for administrative configuration entities
 * (Diamond Types/Shapes/Colors/Clarities/Sizes, Gemstone Types/Shapes, Metal Colors/Purities, etc.)
 */
export default function ConfigEntityView({
  title = 'Configuration Items',
  singularTitle = 'Item',
  subtitle,
  addLabel,
  itemLabel,
  endpoint = '',
  uploadFolder = 'config',
  hasIcon = true,
  hasCode = false,
  codeLabel = 'Code',
  hasNameField = true,
  nameLabel,
  nameColumnLabel = 'NAME',
  namePlaceholder,
  hasStatusColumn = true,
  hasCreatedDateColumn = true,
  showStatusFilter = true,
  showStatusToggleInModal = true,
  openAddFromRoute = false,
  placeholderPrefix = 'IT',
  statColors = { total: 'bronze', active: 'green', other: 'gold' },
  buildStatCards,
  leadingColumns = [],
  extraFields = [],
  renderModalPreview,
  searchMatcher,
  validateAndBuildPayload,
}) {
  const confirm = useConfirm();
  const { openImagePreview } = useImagePreview();
  const location = useLocation();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [status, setStatus] = useState('active');
  const [extraValues, setExtraValues] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fileInputRef = useRef(null);

  const fetcher = useCallback(
    ({ page, limit, signal }) => api.get(`${endpoint}?page=${page}&limit=${limit}`, { signal }),
    [endpoint]
  );

  const filterListItems = useCallback(
    (list, query) => {
      let result = list;

      if (showStatusFilter && statusFilter !== 'all') {
        result = result.filter((it) => it.status === statusFilter);
      }

      if (query.trim()) {
        const q = query.toLowerCase();
        result = result.filter(
          (it) =>
            (it.name && it.name.toLowerCase().includes(q)) ||
            (it.code && String(it.code).toLowerCase().includes(q)) ||
            (searchMatcher ? searchMatcher(it, q) : false)
        );
      }

      return result;
    },
    [showStatusFilter, statusFilter, searchMatcher]
  );

  const {
    items,
    setItems,
    displayedItems: filteredItems,
    loading,
    search,
    setSearch,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    serverTotal,
    totalItems,
    paginatedItems,
    selectedIds,
    toggleSelect,
    toggleSelectAll,
    isAllSelected: checkAllSelected,
    clearSelection,
    removeFromSelection,
    invalidateAndRefetch,
  } = useAdminList({
    fetcher,
    cacheKey: endpoint ? `config:${endpoint}` : '',
    errorMessage: `Failed to load ${title.toLowerCase()}`,
    filterItems: filterListItems,
    getId: (it) => it._id,
  });

  // Quick stat cards
  const activeCount = useMemo(() => items.filter((it) => it.status === 'active').length, [items]);
  const inactiveCount = useMemo(() => items.filter((it) => it.status === 'inactive').length, [items]);

  const totalStatCount =
    serverTotal !== null && serverTotal !== undefined ? Number(serverTotal) : items.length;

  const statCardsData = useMemo(() => {
    if (buildStatCards) return buildStatCards(items);
    const applyFilter = showStatusFilter
      ? (nextStatus) => {
          setStatusFilter(nextStatus);
          setCurrentPage(1);
        }
      : undefined;

    return [
      {
        label: `Total ${title}`,
        value: totalStatCount,
        icon: HiOutlineCube,
        color: statColors.total || 'bronze',
        ...(applyFilter ? { onClick: () => applyFilter('all'), active: statusFilter === 'all' } : {}),
      },
      {
        label: `Active ${title}`,
        value: activeCount,
        icon: HiOutlineSparkles,
        color: statColors.active || 'green',
        ...(applyFilter
          ? {
              onClick: () => applyFilter(statusFilter === 'active' ? 'all' : 'active'),
              active: statusFilter === 'active',
            }
          : {}),
      },
      {
        label: `Inactive ${title}`,
        value: inactiveCount,
        icon: HiOutlineTag,
        color: statColors.other || 'gold',
        ...(applyFilter
          ? {
              onClick: () => applyFilter(statusFilter === 'inactive' ? 'all' : 'inactive'),
              active: statusFilter === 'inactive',
            }
          : {}),
      },
    ];
  }, [buildStatCards, items, totalStatCount, title, statColors, activeCount, inactiveCount, showStatusFilter, statusFilter, setCurrentPage]);

  const buildDefaultExtras = useCallback(
    (sourceItem = null) => {
      const extras = {};
      extraFields.forEach((field) => {
        if (sourceItem && sourceItem[field.name] !== undefined && sourceItem[field.name] !== null) {
          extras[field.name] = sourceItem[field.name];
        } else if (typeof field.defaultValue === 'function') {
          extras[field.name] = field.defaultValue(items);
        } else {
          extras[field.name] = field.defaultValue ?? '';
        }
      });
      return extras;
    },
    [extraFields, items]
  );

  const nextOrderReqRef = useRef(0);

  // Open modal to Add
  const handleOpenAdd = useCallback(() => {
    setEditingItem(null);
    setViewingItem(null);
    setName('');
    setCode('');
    setIconUrl('');
    setStatus('active');
    const defaults = buildDefaultExtras(null);
    setExtraValues(defaults);
    setIsUploading(false);
    setIsModalOpen(true);

    if (endpoint && extraFields.some((f) => f.name === 'order')) {
      const reqId = ++nextOrderReqRef.current;
      fetchNextOrder(endpoint, {}, defaults.order || 1).then((nextOrder) => {
        if (nextOrderReqRef.current !== reqId) return;
        setExtraValues((prev) => ({ ...prev, order: String(nextOrder) }));
      });
    }
  }, [buildDefaultExtras, endpoint, extraFields]);

  useEffect(() => {
    if (!openAddFromRoute) return;
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'add' || location.state?.openAdd) {
      handleOpenAdd();
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [openAddFromRoute, location.search, location.state, location.pathname, navigate, handleOpenAdd]);

  // Open modal to Edit
  const handleOpenEdit = (it) => {
    nextOrderReqRef.current += 1;
    setEditingItem(it);
    setViewingItem(null);
    setName(it.name || '');
    setCode(it.code || '');
    setIconUrl(it.image?.url || (typeof it.image === 'string' ? it.image : '') || '');
    setStatus(it.status || 'active');
    setExtraValues(buildDefaultExtras(it));
    setIsUploading(false);
    setIsModalOpen(true);
  };

  // Open modal to View
  const handleOpenView = (it) => {
    nextOrderReqRef.current += 1;
    setViewingItem(it);
    setEditingItem(null);
    setName(it.name || '');
    setCode(it.code || '');
    setIconUrl(it.image?.url || (typeof it.image === 'string' ? it.image : '') || '');
    setStatus(it.status || 'active');
    setExtraValues(buildDefaultExtras(it));
    setIsModalOpen(true);
  };

  // Upload Icon via Cloudflare Presigned URL
  const handleIconUpload = async (e) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    try {
      setIsUploading(true);
      const result = await uploadWithPresignedUrl(file, uploadFolder);
      const uploadedUrl = result?.fileUrl || result?.url;
      if (!uploadedUrl) {
        throw new Error('Upload succeeded but no file URL was returned');
      }
      setIconUrl(uploadedUrl);
      toast.success('Icon uploaded successfully');
    } catch (err) {
      console.error('Upload failed:', err);
      const message =
        err?.response?.data?.message || err?.message || 'Failed to upload icon';
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  // Toggle Item Status
  const handleToggleStatus = async (itemRecord) => {
    try {
      const nextStatus = itemRecord.status === 'active' ? 'inactive' : 'active';
      await api.put(`${endpoint}/${itemRecord._id}`, { status: nextStatus });
      if (endpoint) clearRequestCache(`config:${endpoint}`);
      clearRequestCache('lookup:');
      toast.success(`${itemRecord.name} status set to ${nextStatus}`);
      setItems((prev) =>
        prev.map((it) => (it._id === itemRecord._id ? { ...it, status: nextStatus } : it))
      );
    } catch {
      toast.error('Failed to update status');
    }
  };

  // Delete Item
  const handleDelete = async (id, itemName) => {
    const isConfirmed = await confirm({
      title: `Delete ${singularTitle}`,
      message: `Are you sure you want to delete "${itemName}"? This action cannot be undone.`,
      confirmText: `Delete ${singularTitle}`,
      confirmVariant: 'danger',
      type: 'danger',
    });

    if (!isConfirmed) return;

    try {
      await api.delete(`${endpoint}/${id}`);
      if (endpoint) clearRequestCache(`config:${endpoint}`);
      clearRequestCache('lookup:');
      toast.success(`${singularTitle} deleted successfully`);
      setItems((prev) => prev.filter((it) => it._id !== id));
      removeFromSelection(id);
    } catch (err) {
      console.error(`Failed to delete ${singularTitle.toLowerCase()}:`, err);
      await handleDeleteError(confirm, err, `Failed to delete ${singularTitle.toLowerCase()}`);
    }
  };

  // Bulk Delete
  const handleBulkDelete = async () => {
    const idsToDelete = Array.from(selectedIds);
    if (!idsToDelete.length) return;

    const isConfirmed = await confirm({
      title: `Delete Selected ${title}`,
      message: `Are you sure you want to delete ${idsToDelete.length} selected ${title.toLowerCase()}? This action cannot be undone.`,
      confirmText: `Delete ${idsToDelete.length} Items`,
      confirmVariant: 'danger',
      type: 'danger',
    });

    if (!isConfirmed) return;

    try {
      const cleanEndpoint = endpoint.split('?')[0];
      try {
        await api.post(`${cleanEndpoint}/bulk-delete`, { ids: idsToDelete });
      } catch (bulkErr) {
        if (bulkErr?.response?.status === 404) {
          await Promise.all(idsToDelete.map((id) => api.delete(`${cleanEndpoint}/${id}`)));
        } else {
          throw bulkErr;
        }
      }
      if (endpoint) clearRequestCache(`config:${endpoint}`);
      clearRequestCache('lookup:');
      toast.success(`${idsToDelete.length} ${title.toLowerCase()} deleted successfully`);
      setItems((prev) => prev.filter((it) => !selectedIds.has(it._id)));
      clearSelection();
    } catch (err) {
      console.error(`Failed to bulk delete ${title.toLowerCase()}:`, err);
      await handleDeleteError(confirm, err, 'Failed to delete selected items');
    }
  };

  const isAllSelected = checkAllSelected(paginatedItems);
  const handleSelectAll = () => toggleSelectAll(paginatedItems);

  // Submit form (Add or Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();

    let payload;
    if (validateAndBuildPayload) {
      payload = validateAndBuildPayload({
        name,
        code,
        status,
        iconUrl,
        extraValues,
        editingItem,
      });
      if (!payload) return;
    } else {
      if (hasNameField && !name.trim()) {
        toast.error(`Please enter a ${singularTitle.toLowerCase()} name`);
        return;
      }

      payload = {
        ...(hasNameField ? { name: name.trim() } : {}),
        status,
        ...extraValues,
      };

      if (hasCode && code.trim()) {
        payload.code = code.trim();
      }

      if (hasIcon) {
        payload.image = iconUrl ? { url: iconUrl } : null;
      }
    }

    try {
      setSubmitting(true);

      if (editingItem) {
        await api.put(`${endpoint}/${editingItem._id}`, payload);
        toast.success(`${singularTitle} updated successfully`);
      } else {
        await api.post(endpoint, payload);
        toast.success(`${singularTitle} created successfully`);
      }

      setIsModalOpen(false);
      clearRequestCache('lookup:');
      await invalidateAndRefetch(currentPage, pageSize);
    } catch (err) {
      console.error(`Failed to save ${singularTitle.toLowerCase()}:`, err);
      toast.error(err.response?.data?.message || `Failed to save ${singularTitle.toLowerCase()}`);
    } finally {
      setSubmitting(false);
    }
  };

  const tableExtraColumns = useMemo(
    () => extraFields.filter((f) => !f.hideInTable),
    [extraFields]
  );

  const totalColSpan =
    4 +
    leadingColumns.length +
    (hasIcon ? 1 : 0) +
    (hasCode ? 1 : 0) +
    tableExtraColumns.length +
    (hasStatusColumn ? 1 : 0) +
    (hasCreatedDateColumn ? 1 : 0);

  const handleExtraFieldUpdate = (field, rawVal) => {
    const val = field.type === 'color' ? String(rawVal || '').toUpperCase() : rawVal;
    const nextValues = { ...extraValues, [field.name]: val };
    setExtraValues(nextValues);
    if (field.onChangeExtra) {
      field.onChangeExtra({
        value: val,
        extraValues: nextValues,
        setExtraValues,
        name,
        setName,
        editingItem,
      });
    }
  };

  const renderFieldInput = (field) => {
    const disabled = Boolean(viewingItem);
    const val = extraValues[field.name] ?? '';

    if (field.type === 'select') {
      return (
        <div key={field.name}>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            {field.label} {field.required && <span className="text-red-500">*</span>}
          </label>
          <Dropdown
            value={val}
            onChange={(selected) => handleExtraFieldUpdate(field, selected)}
            options={field.options || []}
            disabled={disabled}
            portal={field.portal ?? true}
            placeholder={field.placeholder || `Select ${field.label}`}
            buttonClassName="w-full h-11 px-3.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl shadow-2xs"
            menuClassName={field.portal === false ? 'z-[60]' : 'z-[100000]'}
          />
        </div>
      );
    }

    if (field.type === 'color') {
      const hex = val || '#F9E498';
      return (
        <div key={field.name}>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            {field.label} {field.required && <span className="text-red-500">*</span>}
          </label>
          <div className="flex items-center gap-2 border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl px-2.5 py-1.5 bg-white transition-all">
            <input
              type="color"
              disabled={disabled}
              value={hex}
              onChange={(e) => handleExtraFieldUpdate(field, e.target.value)}
              className="w-7 h-7 rounded-md cursor-pointer border-0 p-0 bg-transparent disabled:opacity-75"
            />
            <input
              type="text"
              disabled={disabled}
              value={hex}
              onChange={(e) => handleExtraFieldUpdate(field, e.target.value)}
              className="w-full text-xs font-mono font-semibold text-stone-900 uppercase focus:outline-none disabled:opacity-75"
            />
          </div>
        </div>
      );
    }

    const dynamicPlaceholder =
      typeof field.placeholder === 'function' ? field.placeholder(extraValues) : (field.placeholder || '');
    const dynamicLabel =
      typeof field.dynamicLabel === 'function' ? field.dynamicLabel(extraValues) : field.label;
    const dynamicMax =
      typeof field.max === 'function' ? field.max(extraValues) : field.max;

    return (
      <div key={field.name}>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
          {dynamicLabel} {field.required && <span className="text-red-500">*</span>}
        </label>
        <input
          type={field.type || 'text'}
          min={field.min}
          max={dynamicMax}
          step={field.step}
          required={Boolean(field.required)}
          disabled={disabled}
          value={val}
          onChange={(e) => handleExtraFieldUpdate(field, e.target.value)}
          placeholder={dynamicPlaceholder}
          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all disabled:opacity-75 disabled:bg-stone-100"
        />
      </div>
    );
  };

  const renderFieldGroupList = (fieldsList) => {
    const rendered = [];
    let i = 0;
    while (i < fieldsList.length) {
      const f = fieldsList[i];
      if (f.gridGroup) {
        const groupName = f.gridGroup;
        const groupFields = [];
        while (i < fieldsList.length && fieldsList[i].gridGroup === groupName) {
          groupFields.push(fieldsList[i]);
          i++;
        }
        rendered.push(
          <div key={`group-${groupName}`} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {groupFields.map(renderFieldInput)}
          </div>
        );
      } else {
        rendered.push(renderFieldInput(f));
        i++;
      }
    }
    return rendered;
  };

  const beforeNameFields = useMemo(
    () => extraFields.filter((f) => f.position === 'beforeName'),
    [extraFields]
  );
  const afterNameFields = useMemo(
    () => extraFields.filter((f) => f.position !== 'beforeName'),
    [extraFields]
  );

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await invalidateAndRefetch();
    } finally {
      setRefreshing(false);
    }
  };

  const handleExportCsv = () => {
    if (!filteredItems.length) {
      toast.error(`No ${title.toLowerCase()} to export`);
      return;
    }
    const headers = ['SR NO', nameColumnLabel];
    if (hasCode) headers.push(codeLabel.toUpperCase());
    tableExtraColumns.forEach((col) => headers.push((col.tableHeader || col.label).toUpperCase()));
    if (hasStatusColumn) headers.push('STATUS');
    if (hasCreatedDateColumn) headers.push('CREATED DATE');

    const rows = filteredItems.map((it, idx) => {
      const row = [idx + 1, `"${String(it.name || '').replace(/"/g, '""')}"`];
      if (hasCode) row.push(`"${String(it.code || '').replace(/"/g, '""')}"`);
      tableExtraColumns.forEach((col) => {
        const val = it[col.name] !== undefined && it[col.name] !== null ? String(it[col.name]) : '';
        row.push(`"${val.replace(/"/g, '""')}"`);
      });
      if (hasStatusColumn) row.push(it.status === 'active' ? 'Active' : 'Inactive');
      if (hasCreatedDateColumn) row.push(`"${resolveFormattedDate(it)}"`);
      return row;
    });

    const fileSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    downloadCsv(headers, rows, `${fileSlug || 'export'}.csv`);
    toast.success(`Exported ${filteredItems.length} ${title.toLowerCase()}`);
  };

  return (
    <div className="space-y-4">
      {/* ─── Header & Stat Cards ─── */}
      <div className="space-y-3.5">
        <ModuleHeader
          title={title}
          subtitle={subtitle || `Manage, organize, and configure catalog ${title.toLowerCase()}`}
          onAdd={handleOpenAdd}
          addLabel={addLabel || `Add ${singularTitle}`}
        />

        <StatCards cards={statCardsData} />

        {/* ─── ERP Toolbar Card ─── */}
        <div className="bg-white rounded-xl border border-stone-200/90 p-2.5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 w-full lg:max-w-sm">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${title.toLowerCase()} by name${hasCode ? ' or code' : ''}...`}
              className="w-full h-9 pl-9 pr-8 text-xs font-medium rounded-lg bg-stone-50/70 border border-stone-200 text-stone-800 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer p-0.5"
                title="Clear search"
              >
                <HiOutlineX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Tabs & Utility Actions */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            {showStatusFilter && (
              <div className="inline-flex items-center p-0.5 rounded-lg bg-stone-100/90 border border-stone-200/70">
                {[
                  { value: 'all', label: 'All', count: totalStatCount },
                  { value: 'active', label: 'Active', count: activeCount },
                  { value: 'inactive', label: 'Inactive', count: inactiveCount },
                ].map((opt) => {
                  const isActive = statusFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setStatusFilter(opt.value);
                        setCurrentPage(1);
                      }}
                      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/60'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-[#faf3e8] text-[#8b6f4e]'
                            : 'bg-stone-200/70 text-stone-600'
                        }`}
                      >
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredItems.length === 0}
                title={`Export ${title} to CSV`}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-[11px] font-semibold transition-all shadow-2xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <HiOutlineDownload className="w-3.5 h-3.5 text-stone-500" />
                <span className="hidden sm:inline">Export</span>
              </button>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                title="Refresh list"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <HiOutlineRefresh className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#8b6f4e]' : ''}`} />
              </button>

              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={selectedIds.size === 0}
                title={selectedIds.size > 0 ? `Delete ${selectedIds.size} selected` : 'Select rows to delete'}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[11px] font-semibold transition-all shadow-2xs ${
                  selectedIds.size > 0
                    ? 'border-[#fadbd8] bg-[#fdeeed] text-[#d93025] hover:bg-[#fbdad8] cursor-pointer'
                    : 'border-stone-200/80 bg-white text-stone-300 cursor-not-allowed opacity-70'
                }`}
              >
                <HiOutlineTrash className="w-3.5 h-3.5" />
                <span>Delete{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Table Card (Mobile Grid + Desktop Table) ─── */}
      <div className="bg-white rounded-xl border border-stone-200/90 shadow-2xs overflow-hidden relative">
        {refreshing && (
          <div className="h-0.5 w-full bg-stone-200/70 overflow-hidden">
            <div
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="h-full w-1/3 rounded-full animate-pulse"
            />
          </div>
        )}
        <MobileGridList
          loading={loading}
          loadingText={`Loading ${title.toLowerCase()}...`}
          isEmpty={filteredItems.length === 0}
          emptyText={`No ${title.toLowerCase()} found.`}
          items={paginatedItems}
          showSelectAll
          allSelected={isAllSelected}
          onSelectAll={handleSelectAll}
          renderCard={(it, idx) => {
            const isSelected = selectedIds.has(it._id);
            const isViewing = viewingItem?._id === it._id;
            const srNo = (currentPage - 1) * pageSize + idx + 1;

            return (
              <div
                key={it._id}
                onClick={() => handleOpenEdit(it)}
                className={`rounded-xl border p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5 ${
                  isSelected
                    ? 'border-[#8b6f4e]/60 bg-[#fcfaf7]'
                    : isViewing
                    ? 'border-stone-300 bg-stone-50'
                    : 'border-stone-200/90 hover:border-stone-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleSelect(it._id)}
                      className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer shrink-0"
                    />
                    {hasIcon && (
                      <VisualEntityBadge
                        name={it.name}
                        imageUrl={it.image?.url || (typeof it.image === 'string' ? it.image : '')}
                        prefix={placeholderPrefix}
                        className="w-7 h-7"
                      />
                    )}
                    {leadingColumns.slice(0, 1).map((col, cIdx) => (
                      <span key={`m-lead-${cIdx}`} className="shrink-0">
                        {col.render(it)}
                      </span>
                    ))}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {it.name}
                      </p>
                      <p className="text-[10px] font-medium text-stone-400">
                        #{srNo}{hasCode && it.code ? ` · ${it.code}` : ''}
                      </p>
                    </div>
                  </div>

                  <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                    <RowActions
                      onView={() => handleOpenView(it)}
                      onEdit={() => handleOpenEdit(it)}
                      onDelete={() => handleDelete(it._id, it.name)}
                      viewLabel={`View ${singularTitle}`}
                      editLabel={`Edit ${singularTitle}`}
                      deleteLabel={`Delete ${singularTitle}`}
                    />
                  </div>
                </div>

                {(leadingColumns.length > 1 || tableExtraColumns.length > 0) && (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-100 text-[11px]">
                    {leadingColumns.slice(1).map((col, cIdx) => (
                      <div key={`m-lead2-${cIdx}`} className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold truncate">
                          {col.header}
                        </p>
                        <div className="mt-0.5 text-stone-700 font-medium truncate">
                          {col.render(it)}
                        </div>
                      </div>
                    ))}
                    {tableExtraColumns.map((f) => (
                      <div key={`m-ext-${f.name}`} className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold truncate">
                          {f.tableHeader || f.label}
                        </p>
                        <div className="mt-0.5 text-stone-700 font-medium truncate">
                          {f.renderCell
                            ? f.renderCell(it)
                            : it[f.name] !== undefined
                            ? String(it[f.name])
                            : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {(hasStatusColumn || hasCreatedDateColumn) && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[11px]">
                    {hasStatusColumn ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch
                          checked={it.status === 'active'}
                          onChange={() => handleToggleStatus(it)}
                          size="sm"
                          ariaLabel={`Set ${it.name} ${it.status === 'active' ? 'Inactive' : 'Active'}`}
                        />
                        <span className="text-[11px] font-medium text-stone-500 capitalize">
                          {it.status || 'inactive'}
                        </span>
                      </div>
                    ) : <span />}
                    {hasCreatedDateColumn && (
                      <span className="text-[11px] text-stone-400 font-medium">
                        {resolveFormattedDate(it)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          }}
        />

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-1 w-8">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2 text-center w-12 whitespace-nowrap">SR NO</th>
                {hasIcon && <th className="py-3 px-3 whitespace-nowrap">VISUAL</th>}
                {leadingColumns.map((col, idx) => (
                  <th key={`lead-${idx}`} className="py-3 px-3 whitespace-nowrap">
                    {col.header}
                  </th>
                ))}
                <th className="py-3 px-3 whitespace-nowrap">{nameColumnLabel}</th>
                {hasCode && <th className="py-3 px-3 whitespace-nowrap">{codeLabel.toUpperCase()}</th>}
                {tableExtraColumns.map((f) => (
                  <th key={f.name} className={`py-3 px-3 whitespace-nowrap ${f.align === 'center' ? 'text-center' : ''}`}>
                    {(f.tableHeader || f.label).toUpperCase()}
                  </th>
                ))}
                {hasStatusColumn && <th className="py-3 px-3 whitespace-nowrap">STATUS</th>}
                {hasCreatedDateColumn && <th className="py-3 px-3 whitespace-nowrap">CREATED DATE</th>}
                <th className="py-3 pr-4 pl-2 whitespace-nowrap text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs text-stone-700">
              {loading ? (
                <tr>
                  <td colSpan={totalColSpan} className="py-12 text-center text-stone-400">
                    <div className="w-6 h-6 border-2 border-[#8b6f4e] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading {title.toLowerCase()}...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={totalColSpan} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-stone-400">
                      <div className="w-10 h-10 rounded-xl bg-[#faf6f0] border border-[#e8d9c2] flex items-center justify-center text-[#8b6f4e]">
                        <HiOutlineCube className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-semibold text-stone-700">
                        No {title.toLowerCase()} found
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {search || statusFilter !== 'all'
                          ? 'Try adjusting your search query or status filter.'
                          : `Click "${addLabel || `Add ${singularTitle}`}" above to create your first entry.`}
                      </p>
                      {search || statusFilter !== 'all' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch('');
                            setStatusFilter('all');
                          }}
                          className="mt-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-[11px] font-semibold text-stone-700 cursor-pointer"
                        >
                          Clear Filters
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleOpenAdd}
                          style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                          className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-[11px] font-semibold shadow-2xs hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <HiOutlinePlus className="w-3.5 h-3.5" />
                          {addLabel || `Add ${singularTitle}`}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedItems.map((it, idx) => {
                  const isSelected = selectedIds.has(it._id);
                  const isViewing = viewingItem?._id === it._id;
                  const rowImageUrl = it.image?.url || (typeof it.image === 'string' ? it.image : '');

                  return (
                    <tr
                      key={it._id}
                      onClick={() => handleOpenEdit(it)}
                      className={`transition-colors cursor-pointer group ${
                        isSelected ? 'bg-[#fcfaf7]' : isViewing ? 'bg-stone-50' : 'hover:bg-[#faf7f2]'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(it._id)}
                          className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
                        />
                      </td>

                      <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} />

                      {hasIcon && (
                        <td
                          className="py-3 px-3 whitespace-nowrap"
                          onClick={(e) => {
                            if (rowImageUrl) {
                              e.stopPropagation();
                              openImagePreview(getMediaUrl(rowImageUrl), { title: it.name });
                            }
                          }}
                        >
                          <div className={rowImageUrl ? 'inline-block cursor-zoom-in transition-transform hover:scale-105' : 'inline-block'}>
                            <VisualEntityBadge
                              name={it.name}
                              imageUrl={rowImageUrl}
                              prefix={placeholderPrefix}
                              className="w-9 h-9"
                            />
                          </div>
                        </td>
                      )}

                      {leadingColumns.map((col, cIdx) => (
                        <td key={`lead-cell-${cIdx}`} className="py-3 px-3 whitespace-nowrap">
                          {col.render(it)}
                        </td>
                      ))}

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-[13px] font-semibold text-stone-900 group-hover:text-[#7a5d3b] transition-colors">
                            {it.name}
                          </span>
                          {it.slug && (
                            <span className="text-[10px] font-mono text-stone-400 mt-0.5">
                              {it.slug}
                            </span>
                          )}
                        </div>
                      </td>

                      {hasCode && (
                        <td className="py-3 px-3 whitespace-nowrap font-mono text-xs text-stone-600">
                          {it.code ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200/80 font-mono text-[11px] font-semibold">
                              {it.code}
                            </span>
                          ) : (
                            <span className="text-stone-400">—</span>
                          )}
                        </td>
                      )}

                      {tableExtraColumns.map((f) => (
                        <td
                          key={f.name}
                          className={`py-3 px-3 whitespace-nowrap text-xs text-stone-600 ${
                            f.align === 'center' ? 'text-center' : ''
                          }`}
                        >
                          {f.renderCell
                            ? f.renderCell(it)
                            : it[f.name] !== undefined
                            ? String(it[f.name])
                            : '—'}
                        </td>
                      ))}

                      {hasStatusColumn && (
                        <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-2.5">
                            <ToggleSwitch
                              checked={it.status === 'active'}
                              onChange={() => handleToggleStatus(it)}
                              size="sm"
                              ariaLabel={`Set ${it.name} ${it.status === 'active' ? 'Inactive' : 'Active'}`}
                            />
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                                it.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                  : 'bg-stone-100 text-stone-500 border-stone-200/80'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  it.status === 'active' ? 'bg-emerald-500' : 'bg-stone-400'
                                }`}
                              />
                              {it.status === 'active' ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </td>
                      )}

                      {hasCreatedDateColumn && (
                        <td className="py-3 px-3 whitespace-nowrap text-stone-600 font-medium text-xs tabular-nums">
                          {resolveFormattedDate(it)}
                        </td>
                      )}

                      <td className="py-3 pr-4 pl-2 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                        <RowActions
                          onView={() => handleOpenView(it)}
                          onEdit={() => handleOpenEdit(it)}
                          onDelete={() => handleDelete(it._id, it.name)}
                          viewLabel={`View ${singularTitle}`}
                          editLabel={`Edit ${singularTitle}`}
                          deleteLabel={`Delete ${singularTitle}`}
                          beforeActions={
                            <ViewActionButton
                              onClick={() => handleOpenView(it)}
                              title={`View ${singularTitle}`}
                            />
                          }
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          itemLabel={itemLabel || title.toLowerCase()}
          className="border-t border-stone-200/80"
        />
      </div>

      {/* ─── Add / Edit / View Modal ─── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={viewingItem ? `View ${singularTitle}` : editingItem ? `Edit ${singularTitle}` : `Add New ${singularTitle}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {renderFieldGroupList(beforeNameFields)}

          {hasNameField && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                {nameLabel || `${singularTitle} Name`} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={Boolean(viewingItem)}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  typeof namePlaceholder === 'function'
                    ? namePlaceholder(extraValues)
                    : namePlaceholder || `e.g. ${singularTitle} standard`
                }
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all disabled:opacity-75 disabled:bg-stone-100"
              />
            </div>
          )}

          {hasCode && (
            <div
              className={
                showStatusToggleInModal
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start'
                  : undefined
              }
            >
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  {codeLabel}
                </label>
                <input
                  type="text"
                  disabled={Boolean(viewingItem)}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. RD, EM, PR"
                  className="w-full h-[42px] px-3.5 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all disabled:opacity-75 disabled:bg-stone-100 font-mono"
                />
              </div>

              {showStatusToggleInModal && (
                <div>
                  <span className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                    Status
                  </span>
                  <div className="h-[42px] flex items-center justify-between px-3.5 bg-stone-50 border border-stone-200 rounded-xl">
                    <span className="text-xs font-medium text-stone-700">
                      {status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                    <ToggleSwitch
                      checked={status === 'active'}
                      onChange={() => setStatus((prev) => (prev === 'active' ? 'inactive' : 'active'))}
                      disabled={Boolean(viewingItem)}
                      size="md"
                      ariaLabel="Toggle Status"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {renderModalPreview && renderModalPreview({ extraValues })}

          {renderFieldGroupList(afterNameFields)}

          {hasIcon && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Icon Image
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {iconUrl ? (
                  <div
                    onClick={() =>
                      openImagePreview(getMediaUrl(iconUrl), {
                        title: `${name || singularTitle} Media`,
                      })
                    }
                    className="relative w-14 h-14 rounded-xl border border-stone-200 bg-stone-50 p-1 flex items-center justify-center overflow-hidden cursor-pointer"
                    title="Click to preview media"
                  >
                    <MediaAssetPreview
                      url={getMediaUrl(iconUrl)}
                      alt="Preview"
                      mode="thumb"
                      className="w-full h-full object-contain"
                    />
                    {!viewingItem && (
                      <button
                        type="button"
                        onClick={() => setIconUrl('')}
                        className="absolute top-0.5 right-0.5 p-0.5 bg-stone-900/80 text-white rounded-full hover:bg-red-600 transition cursor-pointer"
                      >
                        <HiOutlineX className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-xl border border-dashed border-stone-300 bg-stone-50 flex items-center justify-center text-stone-400 text-xs italic">
                    {placeholderPrefix}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {!viewingItem && (
                    <div>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleIconUpload}
                        className="hidden"
                        id="entity-icon-upload"
                      />
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => {
                          if (isUploading) return;
                          if (fileInputRef.current) fileInputRef.current.value = '';
                          fileInputRef.current?.click();
                        }}
                        {...getUploadTriggerProps(
                          () => {
                            if (isUploading) return;
                            if (fileInputRef.current) fileInputRef.current.value = '';
                            fileInputRef.current?.click();
                          },
                          {
                            disabled: isUploading,
                            fileInputId: 'entity-icon-upload',
                          }
                        )}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl cursor-pointer transition focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isUploading ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-[#8b6f4e] border-t-transparent rounded-full animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          'Choose Icon'
                        )}
                      </button>
                    </div>
                  )}

                  {iconUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        openImagePreview(getMediaUrl(iconUrl), {
                          title: `${name || singularTitle} Media`,
                        })
                      }
                      title="Click to preview full media"
                      className="group relative w-28 h-24 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white hover:border-[#8b6f4e]/50 p-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition overflow-hidden"
                    >
                      <div className="w-full h-14 overflow-hidden flex items-center justify-center">
                        <MediaAssetPreview
                          url={getMediaUrl(iconUrl)}
                          alt="Preview"
                          mode="thumb"
                          className="w-full h-14 object-contain transition-transform duration-200 group-hover:scale-105"
                        />
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-600 group-hover:text-[#8b6f4e]">
                        <HiOutlineEye className="w-3.5 h-3.5 text-[#8b6f4e]" />
                        <span>Preview</span>
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {!hasCode && showStatusToggleInModal && (
            <div className="flex items-center justify-between p-3 bg-stone-50 border border-stone-200/80 rounded-xl">
              <span className="text-xs font-semibold text-stone-800 uppercase tracking-wider">
                Status
              </span>
              <ToggleSwitch
                checked={status === 'active'}
                onChange={() => setStatus((prev) => (prev === 'active' ? 'inactive' : 'active'))}
                disabled={Boolean(viewingItem)}
                size="md"
                ariaLabel="Toggle Status"
              />
            </div>
          )}

          {viewingItem && (
            <div className="flex items-center justify-between p-3 bg-stone-50 border border-stone-200/80 rounded-xl text-xs">
              <span className="font-semibold text-stone-500 uppercase tracking-wider">
                Created Date
              </span>
              <span className="font-semibold text-stone-800">
                {resolveFormattedDate(viewingItem)}
              </span>
            </div>
          )}

          {!viewingItem && (
            <div className="flex justify-end gap-2.5 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || isUploading}
                style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                className="px-5 py-2 text-xs font-semibold text-white rounded-xl hover:brightness-95 transition shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Saving...' : editingItem ? 'Update' : 'Create'}
              </button>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
