import { useState, useEffect, useRef, useMemo } from 'react';
import {
  HiOutlineNewspaper,
  HiOutlineCheckCircle,
  HiOutlineBan,
  HiOutlineUpload,
  HiOutlineTrash,
  HiOutlineExternalLink,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { featuredInAPI } from '../../api/services';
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
import { uploadWithPresignedUrl } from '../../utils/uploadWithPresignedUrl';
import { getMediaUrl } from '../../utils/imageUrl';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';
import MediaAssetPreview from '../../components/common/MediaAssetPreview';

const INITIAL_FORM = {
  name: '',
  logoUrl: '',
  logoKey: '',
  linkUrl: '',
  status: 'active',
};

function normalizePreviewUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function FeaturedInView() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  // Storefront visibility toggle stored in Settings (settings.featuredIn.showOnStorefront)
  const [showOnStorefront, setShowOnStorefront] = useState(true);
  const [togglingStorefront, setTogglingStorefront] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef(null);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await featuredInAPI.getAll({ limit: 100 });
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
      toast.error(err.response?.data?.message || 'Failed to load Featured In publications');
    } finally {
      setLoading(false);
    }
  };

  const fetchStorefrontVisibility = async () => {
    try {
      const res = await api.get('/settings');
      const data = res.data?.data || {};
      setShowOnStorefront(data?.featuredIn?.showOnStorefront !== false);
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
      await api.put('/settings', { featuredIn: { showOnStorefront: nextVal } });
      setShowOnStorefront(nextVal);
      toast.success(
        nextVal
          ? 'Featured In section is now enabled on Home & Product Details pages'
          : 'Featured In section is now hidden from the storefront'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update storefront display setting');
    } finally {
      setTogglingStorefront(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return String(item.name || '').toLowerCase().includes(q);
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
  } = usePagination(filteredItems, 10);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData(INITIAL_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      logoUrl: item.logo?.url || '',
      logoKey: item.logo?.key || '',
      linkUrl: item.linkUrl || '',
      status: item.status === 'inactive' ? 'inactive' : 'active',
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (saving || uploadingLogo) return;
    setIsModalOpen(false);
    setEditingItem(null);
    setFormData(INITIAL_FORM);
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setUploadingLogo(true);
      const { url, key } = await uploadWithPresignedUrl(file, 'brand-logos');
      setFormData((prev) => ({
        ...prev,
        logoUrl: url,
        logoKey: key || '',
      }));
      toast.success('Publication logo uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload logo image');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedUrl = formData.logoUrl.trim();

    if (!trimmedName) {
      toast.error('Please enter publication / brand name');
      return;
    }
    if (!trimmedUrl) {
      toast.error('Please upload or provide a logo image');
      return;
    }

    const payload = {
      name: trimmedName,
      logo: {
        url: trimmedUrl,
        key: formData.logoKey || '',
      },
      linkUrl: String(formData.linkUrl || '').trim(),
      status: formData.status,
    };

    try {
      setSaving(true);
      if (editingItem?._id) {
        await featuredInAPI.update(editingItem._id, payload);
        toast.success('Publication updated successfully');
      } else {
        await featuredInAPI.create(payload);
        toast.success('Publication created successfully');
      }
      setIsModalOpen(false);
      setEditingItem(null);
      setFormData(INITIAL_FORM);
      await fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save publication');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      await featuredInAPI.toggleStatus(item._id);
      toast.success(`Publication ${item.status === 'active' ? 'deactivated' : 'activated'}`);
      await fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: 'Delete Publication Logo',
      message: `Are you sure you want to delete "${item.name}"?`,
      confirmText: 'Delete',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await featuredInAPI.delete(item._id);
      toast.success('Publication deleted successfully');
      setSelectedIds((prev) => prev.filter((id) => id !== item._id));
      await fetchItems();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete publication');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ok = await confirm({
      title: 'Delete Selected Publications',
      message: `Delete ${selectedIds.length} selected item(s)?`,
      confirmText: 'Delete Selected',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await featuredInAPI.bulkDelete(selectedIds);
      toast.success('Selected publications deleted');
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

  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Featured In"
        subtitle="Manage press & publication logos displayed on the Home page and Product Details page."
        onAdd={handleOpenAdd}
        addLabel="Add Featured Logo"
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
              title={showOnStorefront ? 'Click to hide from storefront' : 'Click to display on storefront'}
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
            label: 'Total Logos',
            value: stats.total,
            icon: HiOutlineNewspaper,
            color: 'bronze',
            onClick: () => setStatusFilter(''),
            active: statusFilter === '',
          },
          {
            label: 'Active Logos',
            value: stats.active,
            icon: HiOutlineCheckCircle,
            color: 'green',
            onClick: () => setStatusFilter(statusFilter === 'active' ? '' : 'active'),
            active: statusFilter === 'active',
          },
          {
            label: 'Inactive Logos',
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
        searchPlaceholder="Search by publication name..."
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
                <th className="py-3 px-3">Logo Preview</th>
                <th className="py-3 px-3">Publication Name</th>
                <th className="py-3 px-3">Link</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    Loading Featured In publications...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    No publication logos added yet.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => (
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
                      <div className="inline-flex h-10 w-28 items-center justify-center rounded-lg border border-stone-200 bg-stone-50/70 px-2.5 py-1 overflow-hidden">
                        {item.logo?.url ? (
                          <MediaAssetPreview
                            url={getMediaUrl(item.logo.url)}
                            alt={item.name}
                            mode="thumb"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-stone-400">No Logo</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-stone-900">{item.name}</td>
                    <td className="py-3 px-3 max-w-[220px]" onClick={(e) => e.stopPropagation()}>
                      {item.linkUrl ? (
                        <a
                          href={normalizePreviewUrl(item.linkUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 max-w-full text-[#8b6f4e] hover:underline"
                          title={item.linkUrl}
                        >
                          <span className="truncate">{item.linkUrl}</span>
                          <HiOutlineExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <ToggleSwitch
                        checked={item.status === 'active'}
                        onChange={() => handleToggleStatus(item)}
                        size="sm"
                        ariaLabel={`Toggle ${item.name}`}
                      />
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <RowActions
                        onEdit={() => handleOpenEdit(item)}
                        onDelete={() => handleDelete(item)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <MobileGridList
          loading={loading}
          loadingText="Loading Featured In publications..."
          isEmpty={paginatedItems.length === 0}
          emptyText="No publication logos added yet."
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
                  <div className="h-10 w-24 shrink-0 flex items-center justify-center rounded-lg border border-stone-200 bg-stone-50 px-2 overflow-hidden">
                    {item.logo?.url && (
                      <MediaAssetPreview
                        url={getMediaUrl(item.logo.url)}
                        alt={item.name}
                        mode="thumb"
                        className="max-h-full max-w-full object-contain"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">{item.name}</p>
                    {item.linkUrl && (
                      <a
                        href={normalizePreviewUrl(item.linkUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-[11px] text-[#8b6f4e] hover:underline max-w-[180px]"
                      >
                        <span className="truncate">{item.linkUrl}</span>
                        <HiOutlineExternalLink className="w-3 h-3 shrink-0" />
                      </a>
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
              <div className="flex justify-end pt-2 border-t border-stone-100" onClick={(e) => e.stopPropagation()}>
                <RowActions
                  onEdit={() => handleOpenEdit(item)}
                  onDelete={() => handleDelete(item)}
                />
              </div>
            </div>
          )}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemLabel="publications"
        />
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingItem ? `Edit ${editingItem.name}` : 'Add Featured In Publication'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Publication / Brand Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Forbes, HELLO!, ELLE, Vogue"
              className="w-full h-10 px-3 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-[#8b6f4e]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Publication Logo <span className="text-rose-500">*</span>
            </label>

            <div className="flex items-center gap-3">
              <div className="flex h-16 w-40 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 p-2 overflow-hidden">
                {formData.logoUrl ? (
                  <MediaAssetPreview
                    url={getMediaUrl(formData.logoUrl)}
                    alt="Logo preview"
                    mode="thumb"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-stone-400">Preview</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <input
                  id="featured-in-logo-input"
                  ref={logoInputRef}
                  type="file"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingLogo}
                  {...getUploadTriggerProps(() => logoInputRef.current?.click(), {
                    disabled: uploadingLogo,
                    fileInputId: 'featured-in-logo-input',
                  })}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/30 focus:border-[#8b6f4e] disabled:opacity-50 cursor-pointer"
                >
                  <HiOutlineUpload className="w-4 h-4" />
                  <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo Image'}</span>
                </button>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-stone-700">
                Article / Redirect Link <span className="font-normal text-stone-400">(Optional)</span>
              </label>
              {formData.linkUrl?.trim() && (
                <a
                  href={normalizePreviewUrl(formData.linkUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8b6f4e] hover:underline"
                >
                  Test Link <HiOutlineExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="text"
              value={formData.linkUrl}
              onChange={(e) => setFormData((prev) => ({ ...prev, linkUrl: e.target.value }))}
              placeholder="https://forbes.com/article-url or /collections"
              className="w-full h-10 px-3 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-[#8b6f4e]"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-semibold text-stone-800">Active Status</p>
              <p className="text-[11px] text-stone-500">
                Only active logos appear in the storefront Featured In strip.
              </p>
            </div>
            <ToggleSwitch
              checked={formData.status === 'active'}
              onChange={(checked) =>
                setFormData((prev) => ({ ...prev, status: checked ? 'active' : 'inactive' }))
              }
              size="sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingLogo}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white hover:brightness-95 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : editingItem ? 'Update Publication' : 'Create Publication'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
