import { useState, useEffect, useRef, useMemo } from 'react';
import {
  HiOutlinePhotograph,
  HiOutlineCheckCircle,
  HiOutlineBan,
  HiOutlineUpload,
  HiOutlineTrash,
  HiOutlineArrowUp,
  HiOutlineArrowDown,
  HiOutlineX,
  HiOutlineLink,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { getCachedOrFetch } from '../../utils/requestCache';
import { happyClientsAPI } from '../../api/services';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import RowActions from '../../components/common/RowActions';
import Dropdown from '../../components/common/Dropdown';
import Modal from '../../components/common/Modal';
import MobileGridList from '../../components/common/MobileGridList';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import Pagination from '../../components/common/Pagination';
import TableSrNo, { TableSrNoHeader } from '../../components/common/TableSrNo';
import usePagination from '../../hooks/usePagination';
import {
  uploadWithPresignedUrl,
  uploadFilesWithPresignedUrls,
  deleteUploadedFile,
} from '../../utils/uploadWithPresignedUrl';
import { getMediaUrl } from '../../utils/imageUrl';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';
import MediaAssetPreview from '../../components/common/MediaAssetPreview';

const INITIAL_EDIT_FORM = {
  imageUrl: '',
  imageKey: '',
  clientName: '',
  caption: '',
  linkUrl: '',
  order: 1,
  status: 'active',
};

export default function HappyClientsView() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  // Storefront visibility toggle stored in Settings (settings.happyClients.showOnStorefront)
  const [showOnStorefront, setShowOnStorefront] = useState(true);
  const [togglingStorefront, setTogglingStorefront] = useState(false);

  // Batch upload modal state
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [queuedItems, setQueuedItems] = useState([]);
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [savingBatch, setSavingBatch] = useState(false);
  const batchInputRef = useRef(null);

  // Edit single item modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState(INITIAL_EDIT_FORM);
  const [uploadingSingle, setUploadingSingle] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const singleInputRef = useRef(null);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await happyClientsAPI.getAll({ limit: 200 });
      const data = Array.isArray(res.data?.data) ? res.data.data : [];
      setItems(data);
      const activeCount = data.filter((item) => item.status === 'active').length;
      setStats(
        res.data?.stats || {
          total: data.length,
          active: activeCount,
          inactive: data.length - activeCount,
        }
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load Happy Clients gallery');
    } finally {
      setLoading(false);
    }
  };

  const fetchStorefrontVisibility = async () => {
    try {
      const data = await getCachedOrFetch(
        'settings:main',
        async () => {
          const res = await api.get('/settings');
          return res.data?.data || {};
        },
        300_000
      );
      setShowOnStorefront(data?.happyClients?.showOnStorefront !== false);
    } catch {
      // Keep default visibility state
    }
  };

  useEffect(() => {
    fetchItems();
    fetchStorefrontVisibility();
  }, []);

  const handleToggleStorefront = async () => {
    const nextVal = !showOnStorefront;
    setTogglingStorefront(true);
    try {
      await api.put('/settings', { happyClients: { showOnStorefront: nextVal } });
      setShowOnStorefront(nextVal);
      toast.success(
        nextVal
          ? 'Happy Clients section is now visible on the Homepage'
          : 'Happy Clients section is now hidden from the Homepage'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update storefront visibility');
    } finally {
      setTogglingStorefront(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(item.clientName || '').toLowerCase().includes(q) ||
          String(item.caption || '').toLowerCase().includes(q) ||
          String(item.linkUrl || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusFilter]);

  const {
    paginatedItems,
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    setCurrentPage,
    setPageSize,
  } = usePagination(filteredItems, 12);

  // ─── Multi-Image Upload Handlers ──────────────────────────────────────────
  const handleOpenBatchAdd = () => {
    setQueuedItems([]);
    setIsUploadModalOpen(true);
  };

  const handleCloseBatchModal = async () => {
    if (uploadingBatch || savingBatch) return;
    if (queuedItems.length > 0) {
      const uploadedKeys = queuedItems.map((q) => q.imageKey).filter(Boolean);
      if (uploadedKeys.length > 0) {
        await Promise.allSettled(uploadedKeys.map((k) => deleteUploadedFile(k)));
      }
    }
    setQueuedItems([]);
    setIsUploadModalOpen(false);
  };

  const handleBatchFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0) {
      toast.error('Please select files to upload');
      return;
    }

    try {
      setUploadingBatch(true);
      const uploaded = await uploadFilesWithPresignedUrls(files, 'happy-clients');
      const nextEntries = uploaded.map((res, idx) => ({
        tempId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        imageUrl: res.url,
        imageKey: res.key || '',
        clientName: '',
        caption: '',
        linkUrl: '',
        status: 'active',
      }));
      setQueuedItems((prev) => [...prev, ...nextEntries]);
      toast.success(`Uploaded ${nextEntries.length} file${nextEntries.length === 1 ? '' : 's'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to upload files');
    } finally {
      setUploadingBatch(false);
    }
  };

  const handleRemoveQueuedItem = async (tempId) => {
    const target = queuedItems.find((item) => item.tempId === tempId);
    setQueuedItems((prev) => prev.filter((item) => item.tempId !== tempId));
    if (target?.imageKey) {
      await deleteUploadedFile(target.imageKey).catch(() => {});
    }
  };

  const updateQueuedField = (tempId, field, value) => {
    setQueuedItems((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, [field]: value } : item))
    );
  };

  const handleSaveBatch = async (e) => {
    e.preventDefault();
    if (queuedItems.length === 0) {
      toast.error('Please upload at least one client photo');
      return;
    }

    try {
      setSavingBatch(true);
      const payload = queuedItems.map((item) => ({
        image: { url: item.imageUrl, key: item.imageKey },
        clientName: item.clientName.trim(),
        caption: item.caption.trim(),
        linkUrl: item.linkUrl.trim(),
        status: item.status,
      }));
      await happyClientsAPI.bulkCreate(payload);
      toast.success(`Saved ${payload.length} Happy Client photo${payload.length === 1 ? '' : 's'}`);
      setQueuedItems([]);
      setIsUploadModalOpen(false);
      await fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save photos');
    } finally {
      setSavingBatch(false);
    }
  };

  // ─── Edit Single Item Handlers ────────────────────────────────────────────
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setEditForm({
      imageUrl: item.image?.url || '',
      imageKey: item.image?.key || '',
      clientName: item.clientName || '',
      caption: item.caption || '',
      linkUrl: item.linkUrl || '',
      order: Number(item.order) || 1,
      status: item.status === 'inactive' ? 'inactive' : 'active',
    });
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    if (savingEdit || uploadingSingle) return;
    setIsEditModalOpen(false);
    setEditingItem(null);
    setEditForm(INITIAL_EDIT_FORM);
  };

  const handleSingleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingSingle(true);
      const { url, key } = await uploadWithPresignedUrl(file, 'happy-clients');
      setEditForm((prev) => ({ ...prev, imageUrl: url, imageKey: key || '' }));
      toast.success('Photo uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload photo');
    } finally {
      setUploadingSingle(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.imageUrl.trim()) {
      toast.error('Please upload a client photo');
      return;
    }

    try {
      setSavingEdit(true);
      await happyClientsAPI.update(editingItem._id, {
        image: { url: editForm.imageUrl.trim(), key: editForm.imageKey || '' },
        clientName: editForm.clientName.trim(),
        caption: editForm.caption.trim(),
        linkUrl: editForm.linkUrl.trim(),
        order: Number(editForm.order) || 1,
        status: editForm.status,
      });
      toast.success('Happy client photo updated');
      setIsEditModalOpen(false);
      setEditingItem(null);
      setEditForm(INITIAL_EDIT_FORM);
      await fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update photo');
    } finally {
      setSavingEdit(false);
    }
  };

  // ─── Status, Reorder & Delete Handlers ────────────────────────────────────
  const handleToggleStatus = async (item) => {
    try {
      await happyClientsAPI.toggleStatus(item._id);
      toast.success(`Photo ${item.status === 'active' ? 'deactivated' : 'activated'}`);
      await fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleMoveOrder = async (indexInFullList, direction) => {
    const targetIdx = indexInFullList + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;

    const reordered = [...items];
    const [moved] = reordered.splice(indexInFullList, 1);
    reordered.splice(targetIdx, 0, moved);

    const payload = reordered.map((it, idx) => ({ id: it._id, order: idx + 1 }));
    setItems(reordered.map((it, idx) => ({ ...it, order: idx + 1 })));

    try {
      await happyClientsAPI.reorder(payload);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reorder photos');
      await fetchItems();
    }
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: 'Delete Client Photo',
      message: `Are you sure you want to delete this client photo${item.clientName ? ` (${item.clientName})` : ''}?`,
      confirmText: 'Delete',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await happyClientsAPI.delete(item._id);
      toast.success('Client photo deleted');
      setSelectedIds((prev) => prev.filter((id) => id !== item._id));
      await fetchItems();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete photo');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ok = await confirm({
      title: 'Delete Selected Client Photos',
      message: `Delete ${selectedIds.length} selected photo(s)?`,
      confirmText: 'Delete Selected',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await happyClientsAPI.bulkDelete(selectedIds);
      toast.success('Selected client photos deleted');
      setSelectedIds([]);
      await fetchItems();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Bulk delete failed');
    }
  };

  const allSelected =
    paginatedItems.length > 0 && paginatedItems.every((item) => selectedIds.includes(item._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      const pageIds = new Set(paginatedItems.map((i) => i._id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...paginatedItems.map((i) => i._id)])));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const canReorder = !search.trim() && !statusFilter;

  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Happy Clients"
        subtitle='Upload and order client photos displayed in the "Feel the Love by Happy Clients" homepage gallery.'
        onAdd={handleOpenBatchAdd}
        addLabel="Upload Client Photos"
        extraActions={
          <div className="flex items-center gap-3 bg-white border border-stone-200/90 rounded-xl px-3.5 py-1.5 shadow-2xs">
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold text-stone-800 leading-tight whitespace-nowrap">
                Storefront Display
              </span>
              <span className="text-[10.5px] text-stone-500 font-medium leading-tight whitespace-nowrap">
                {showOnStorefront ? 'Visible on Homepage' : 'Hidden from Homepage'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showOnStorefront}
              aria-label="Toggle Storefront Display"
              disabled={togglingStorefront}
              onClick={handleToggleStorefront}
              style={showOnStorefront ? { backgroundColor: 'var(--theme-primary, #8b6f4e)' } : undefined}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                showOnStorefront ? 'bg-[var(--theme-primary,#8b6f4e)]' : 'bg-stone-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  showOnStorefront ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        }
      />

      <StatCards
        cards={[
          {
            label: 'Total Photos',
            value: stats.total,
            icon: HiOutlinePhotograph,
            color: 'bronze',
            onClick: () => setStatusFilter(''),
            active: statusFilter === '',
          },
          {
            label: 'Active Photos',
            value: stats.active,
            icon: HiOutlineCheckCircle,
            color: 'green',
            onClick: () => setStatusFilter(statusFilter === 'active' ? '' : 'active'),
            active: statusFilter === 'active',
          },
          {
            label: 'Inactive Photos',
            value: stats.inactive,
            icon: HiOutlineBan,
            color: 'peach',
            onClick: () => setStatusFilter(statusFilter === 'inactive' ? '' : 'inactive'),
            active: statusFilter === 'inactive',
          },
        ]}
      />

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by client name, caption, or link..."
        resultCount={totalItems}
        extraActions={
          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 h-[42px] px-3.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition cursor-pointer"
              >
                <HiOutlineTrash className="w-4 h-4" />
                <span>Delete ({selectedIds.length})</span>
              </button>
            )}
            <div className="w-40">
              <Dropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: '', label: 'All Status' },
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
                size="sm"
                buttonClassName="w-full h-[42px] rounded-xl text-xs bg-white border-stone-200 shadow-2xs"
              />
            </div>
          </div>
        }
      />

      {/* Data Table */}
      <div className="bg-white border border-stone-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-stone-300 text-[#8b6f4e] cursor-pointer"
                  />
                </th>
                <TableSrNoHeader className="py-3 px-2 text-center whitespace-nowrap w-14" />
                <th className="py-3 px-3">Photo</th>
                <th className="py-3 px-3">Client / Caption</th>
                <th className="py-3 px-3">Link URL</th>
                <th className="py-3 px-3 text-center">Order</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400">
                    Loading Happy Clients photos...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400">
                    No client photos uploaded yet. Click &ldquo;Upload Client Photos&rdquo; to add multiple images.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const fullIdx = (currentPage - 1) * pageSize + idx;
                  return (
                    <tr
                      key={item._id}
                      onClick={() => handleOpenEdit(item)}
                      className="hover:bg-stone-50/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item._id)}
                          onChange={() => toggleSelectRow(item._id)}
                          className="h-4 w-4 rounded border-stone-300 text-[#8b6f4e] cursor-pointer"
                        />
                      </td>
                      <TableSrNo
                        index={idx}
                        currentPage={currentPage}
                        pageSize={pageSize}
                        className="py-3 px-2 text-center font-medium text-stone-500 tabular-nums"
                      />
                      <td className="py-3 px-3">
                        <div className="h-16 w-14 rounded-lg border border-stone-200 bg-stone-50 overflow-hidden">
                          {item.image?.url ? (
                            <MediaAssetPreview
                              url={getMediaUrl(item.image.url)}
                              alt={item.caption || item.clientName || 'Happy Client'}
                              mode="thumb"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[10px] text-stone-400">
                              No Img
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <p className="font-semibold text-stone-900 truncate">
                          {item.clientName || 'Happy Client'}
                        </p>
                        {item.caption && (
                          <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                            {item.caption}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 max-w-[200px]">
                        {item.linkUrl ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#8b6f4e] truncate max-w-full">
                            <HiOutlineLink className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{item.linkUrl}</span>
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <span className="font-semibold text-stone-700 tabular-nums w-6 text-center">
                            {item.order || fullIdx + 1}
                          </span>
                          {canReorder && (
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={fullIdx === 0}
                                onClick={() => handleMoveOrder(fullIdx, -1)}
                                title="Move up"
                                className="p-1 rounded-md border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                              >
                                <HiOutlineArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={fullIdx === items.length - 1}
                                onClick={() => handleMoveOrder(fullIdx, 1)}
                                title="Move down"
                                className="p-1 rounded-md border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                              >
                                <HiOutlineArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch
                          checked={item.status === 'active'}
                          onChange={() => handleToggleStatus(item)}
                          size="sm"
                          ariaLabel={`Toggle photo ${fullIdx + 1}`}
                        />
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <RowActions
                          onEdit={() => handleOpenEdit(item)}
                          onDelete={() => handleDelete(item)}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <MobileGridList
          loading={loading}
          loadingText="Loading Happy Clients photos..."
          isEmpty={paginatedItems.length === 0}
          emptyText="No client photos uploaded yet."
          items={paginatedItems}
          showSelectAll
          allSelected={allSelected}
          onSelectAll={toggleSelectAll}
          renderCard={(item) => (
            <div
              key={item._id}
              onClick={() => handleOpenEdit(item)}
              className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-3 cursor-pointer hover:border-stone-300 transition-colors"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-14 w-12 shrink-0 rounded-lg border border-stone-200 bg-stone-50 overflow-hidden">
                    {item.image?.url && (
                      <MediaAssetPreview
                        url={getMediaUrl(item.image.url)}
                        alt={item.caption || item.clientName || 'Happy Client'}
                        mode="thumb"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">
                      {item.clientName || 'Happy Client'}
                    </p>
                    {item.caption && (
                      <p className="text-xs text-stone-500 line-clamp-1">{item.caption}</p>
                    )}
                  </div>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <ToggleSwitch
                    checked={item.status === 'active'}
                    onChange={() => handleToggleStatus(item)}
                    size="sm"
                  />
                </div>
              </div>
              <div
                className="flex justify-end pt-2 border-t border-stone-100"
                onClick={(e) => e.stopPropagation()}
              >
                <RowActions
                  onEdit={() => handleOpenEdit(item)}
                  onDelete={() => handleDelete(item)}
                />
              </div>
            </div>
          )}
        />

        {totalItems > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </div>

      {/* ─── Multi-Image Batch Upload Modal ─────────────────────────────────── */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={handleCloseBatchModal}
        title="Upload Happy Client Photos"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveBatch} className="space-y-4">
          {/* Dropzone / Multi-file picker */}
          <input
            id="happy-clients-batch-input"
            ref={batchInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              handleBatchFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <div
            onClick={() => {
              if (!uploadingBatch) batchInputRef.current?.click();
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleBatchFilesSelected(e.dataTransfer.files);
            }}
            {...getUploadTriggerProps(() => batchInputRef.current?.click(), {
              disabled: uploadingBatch,
              fileInputId: 'happy-clients-batch-input',
            })}
            className="border-2 border-dashed border-stone-300 hover:border-[#8b6f4e] rounded-2xl p-6 text-center bg-stone-50/70 transition-colors cursor-pointer"
          >
            <HiOutlineUpload className="w-8 h-8 mx-auto text-[#8b6f4e] mb-2" />
            <p className="text-sm font-semibold text-stone-800">
              {uploadingBatch
                ? 'Compressing & uploading photos...'
                : 'Click or drag & drop multiple client photos here'}
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Supports selecting multiple images, videos, or media files at once
            </p>
          </div>

          {/* Queued Uploaded Images with Optional Metadata */}
          {queuedItems.length > 0 && (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {queuedItems.map((item, idx) => (
                <div
                  key={item.tempId}
                  className="flex flex-col sm:flex-row gap-3 p-3 rounded-xl border border-stone-200 bg-white relative"
                >
                  <button
                    type="button"
                    onClick={() => handleRemoveQueuedItem(item.tempId)}
                    title="Remove photo"
                    className="absolute top-2 right-2 p-1 rounded-full bg-stone-100 text-stone-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                  >
                    <HiOutlineX className="w-4 h-4" />
                  </button>

                  <div className="w-20 h-24 shrink-0 rounded-lg border border-stone-200 overflow-hidden bg-stone-50">
                    <MediaAssetPreview
                      url={getMediaUrl(item.imageUrl)}
                      alt={`Queued ${idx + 1}`}
                      mode="thumb"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-6">
                    <input
                      type="text"
                      value={item.clientName}
                      onChange={(e) =>
                        updateQueuedField(item.tempId, 'clientName', e.target.value)
                      }
                      placeholder="Client Name (optional)"
                      className="px-3 py-2 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#8b6f4e]"
                    />
                    <input
                      type="text"
                      value={item.linkUrl}
                      onChange={(e) =>
                        updateQueuedField(item.tempId, 'linkUrl', e.target.value)
                      }
                      placeholder="Product / Collection URL (optional, e.g. /shop)"
                      className="px-3 py-2 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#8b6f4e]"
                    />
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) =>
                        updateQueuedField(item.tempId, 'caption', e.target.value)
                      }
                      placeholder="Caption / Alt text (optional)"
                      className="sm:col-span-2 px-3 py-2 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#8b6f4e]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={handleCloseBatchModal}
              disabled={uploadingBatch || savingBatch}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploadingBatch || savingBatch || queuedItems.length === 0}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white hover:brightness-95 disabled:opacity-50 cursor-pointer"
            >
              {savingBatch
                ? 'Saving...'
                : `Save ${queuedItems.length > 0 ? queuedItems.length : ''} Photo${queuedItems.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── Edit Single Photo Modal ────────────────────────────────────────── */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        title="Edit Happy Client Photo"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-24 h-28 shrink-0 rounded-xl border border-stone-200 overflow-hidden bg-stone-50">
              {editForm.imageUrl && (
                <MediaAssetPreview
                  url={getMediaUrl(editForm.imageUrl)}
                  alt="Preview"
                  mode="thumb"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="space-y-2">
              <input
                id="happy-clients-single-input"
                ref={singleInputRef}
                type="file"
                className="hidden"
                onChange={handleSingleImageUpload}
              />
              <button
                type="button"
                disabled={uploadingSingle}
                onClick={() => singleInputRef.current?.click()}
                {...getUploadTriggerProps(() => singleInputRef.current?.click(), {
                  disabled: uploadingSingle,
                  fileInputId: 'happy-clients-single-input',
                })}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                <HiOutlineUpload className="w-4 h-4" />
                <span>{uploadingSingle ? 'Uploading...' : 'Replace Photo'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Client Name (optional)
              </label>
              <input
                type="text"
                value={editForm.clientName}
                onChange={(e) => setEditForm((p) => ({ ...p, clientName: e.target.value }))}
                placeholder="e.g. Sarah M."
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#8b6f4e]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Display Order
              </label>
              <input
                type="number"
                min={1}
                value={editForm.order}
                onChange={(e) => setEditForm((p) => ({ ...p, order: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#8b6f4e]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Caption / Alt Text (optional)
            </label>
            <input
              type="text"
              value={editForm.caption}
              onChange={(e) => setEditForm((p) => ({ ...p, caption: e.target.value }))}
              placeholder="e.g. Oval diamond engagement ring in Paris"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#8b6f4e]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Product / Collection Link URL (optional)
            </label>
            <input
              type="text"
              value={editForm.linkUrl}
              onChange={(e) => setEditForm((p) => ({ ...p, linkUrl: e.target.value }))}
              placeholder="e.g. /shop?search=oval or https://..."
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#8b6f4e]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={handleCloseEditModal}
              disabled={savingEdit || uploadingSingle}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit || uploadingSingle}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white hover:brightness-95 disabled:opacity-50 cursor-pointer"
            >
              {savingEdit ? 'Saving...' : 'Update Photo'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
