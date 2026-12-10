import { useState, useEffect, useRef, useMemo } from 'react';
import {
  HiOutlineSparkles,
  HiOutlineCheckCircle,
  HiOutlineBan,
  HiOutlineUpload,
  HiOutlineTrash,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { seasonalEffectsAPI } from '../../api/services';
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

const RENDER_STYLE_OPTIONS = [
  { value: 'custom', label: 'Custom Symbol / Uploaded Icon' },
  { value: 'snow', label: 'Vector: Snowflakes' },
  { value: 'diwali', label: 'Vector: Diwali Diyas & Sparks' },
  { value: 'dhanteras', label: 'Vector: Dhanteras Gold Coins' },
  { value: 'navratri', label: 'Vector: Navratri Marigold Blooms' },
  { value: 'ganesh', label: 'Vector: Ganesh Sacred Lotus' },
  { value: 'holi', label: 'Vector: Holi Color Splashes' },
  { value: 'eid', label: 'Vector: Eid Crescent & Star' },
  { value: 'christmas', label: 'Vector: Christmas Pine & Ornaments' },
  { value: 'newyear', label: 'Vector: New Year Stars' },
  { value: 'hearts', label: 'Vector: Hearts' },
  { value: 'petals', label: 'Vector: Rose Petals' },
  { value: 'rakhi', label: 'Vector: Raksha Bandhan Rakhi' },
  { value: 'sankranti', label: 'Vector: Sankranti Festive Kites' },
  { value: 'patriot', label: 'Vector: Tricolor Ribbons' },
  { value: 'sparkles', label: 'Vector: Diamond Sparkles' },
  { value: 'stars', label: 'Vector: Celestial Stars' },
  { value: 'confetti', label: 'Vector: Party Confetti' },
];

const INITIAL_FORM = {
  name: '',
  key: '',
  tag: '',
  effectType: 'custom',
  icon: '❄',
  imageUrl: '',
  imageKey: '',
  defaultColor: '#8b77f2',
  status: 'active',
};

function slugify(val = '') {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function SeasonalEffectsView() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [keyTouched, setKeyTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileInputRef = useRef(null);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await seasonalEffectsAPI.getAll({
        limit: 200,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setItems(list);
      if (res.data?.stats) {
        setStats(res.data.stats);
      } else {
        const active = list.filter((i) => i.status === 'active').length;
        setStats({ total: list.length, active, inactive: list.length - active });
      }
    } catch (err) {
      console.error('Failed to fetch seasonal effects:', err);
      toast.error(err.response?.data?.message || 'Failed to load seasonal effects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      fetchItems();
    }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  const {
    currentPage,
    pageSize,
    paginatedItems,
    totalItems,
    setCurrentPage,
    setPageSize,
  } = usePagination(items);

  const allSelected = useMemo(
    () => paginatedItems.length > 0 && paginatedItems.every((i) => selectedIds.includes(i._id)),
    [paginatedItems, selectedIds]
  );

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedItems.map((i) => i._id));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setKeyTouched(false);
    setFormData(INITIAL_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setKeyTouched(true);
    setFormData({
      name: item.name || '',
      key: item.key || '',
      tag: item.tag || '',
      effectType: item.effectType || 'custom',
      icon: item.icon || '❄',
      imageUrl: item.image?.url || '',
      imageKey: item.image?.key || '',
      defaultColor: item.defaultColor || '#8b77f2',
      status: item.status === 'inactive' ? 'inactive' : 'active',
    });
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImg(true);
      const { url, key } = await uploadWithPresignedUrl(file, 'Settings/SeasonalEffects');
      setFormData((prev) => ({
        ...prev,
        imageUrl: url,
        imageKey: key || prev.imageKey,
      }));
      toast.success('Particle icon uploaded');
    } catch (err) {
      console.error('Failed to upload seasonal icon:', err);
      toast.error(err.response?.data?.message || 'Failed to upload image');
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Please enter festival or effect name');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      key: slugify(formData.key || formData.name),
      tag: formData.tag.trim(),
      effectType: formData.effectType || 'custom',
      icon: formData.icon.trim() || '❄',
      image: {
        url: formData.imageUrl.trim(),
        key: formData.imageKey || '',
      },
      defaultColor: formData.defaultColor || '#8b77f2',
      status: formData.status,
    };

    try {
      setSaving(true);
      if (editingItem) {
        await seasonalEffectsAPI.update(editingItem._id, payload);
        toast.success('Seasonal effect updated');
      } else {
        await seasonalEffectsAPI.create(payload);
        toast.success('Seasonal effect added');
      }
      setIsModalOpen(false);
      fetchItems();
    } catch (err) {
      console.error('Failed to save seasonal effect:', err);
      toast.error(err.response?.data?.message || 'Failed to save seasonal effect');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      await seasonalEffectsAPI.toggleStatus(item._id);
      toast.success(
        `${item.name} is now ${item.status === 'active' ? 'inactive' : 'active'}`
      );
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: 'Delete Seasonal Effect',
      message: `Are you sure you want to delete "${item.name}"?`,
      confirmText: 'Delete',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await seasonalEffectsAPI.delete(item._id);
      toast.success('Seasonal effect deleted');
      setSelectedIds((prev) => prev.filter((id) => id !== item._id));
      fetchItems();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete seasonal effect');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ok = await confirm({
      title: 'Delete Selected Seasonal Effects',
      message: `Delete ${selectedIds.length} selected seasonal effect(s)?`,
      confirmText: 'Delete All',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await seasonalEffectsAPI.bulkDelete(selectedIds);
      toast.success('Selected seasonal effects deleted');
      setSelectedIds([]);
      fetchItems();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete selected effects');
    }
  };

  const renderPreviewBadge = (item) => {
    if (item.image?.url) {
      return (
        <img
          src={getMediaUrl(item.image.url)}
          alt={item.name}
          className="h-9 w-9 rounded-lg border border-stone-200 bg-white object-contain p-1"
        />
      );
    }
    return (
      <span
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-lg leading-none"
        style={{ color: item.defaultColor || '#8b77f2' }}
      >
        {item.icon || '❄'}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Seasonal Effects"
        subtitle="Manage festival and seasonal particle presets shown in Storefront Settings."
        onAdd={handleOpenAdd}
        addLabel="Add Seasonal Effect"
      />

      <StatCards
        cards={[
          {
            label: 'Total Presets',
            value: stats.total,
            icon: HiOutlineSparkles,
            color: 'bronze',
            onClick: () => setStatusFilter(''),
            active: statusFilter === '',
          },
          {
            label: 'Active Presets',
            value: stats.active,
            icon: HiOutlineCheckCircle,
            color: 'green',
            onClick: () => setStatusFilter(statusFilter === 'active' ? '' : 'active'),
            active: statusFilter === 'active',
          },
          {
            label: 'Inactive Presets',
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
        searchPlaceholder="Search by festival name, key, or occasion..."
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

      {/* Data Table Card */}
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
                <th className="py-3 px-3">Effect</th>
                <th className="py-3 px-3">Occasion / Tag</th>
                <th className="py-3 px-3">Renderer Style</th>
                <th className="py-3 px-3">Default Tint</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400">
                    Loading seasonal effects...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400">
                    No seasonal effects found.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => (
                  <tr
                    key={item._id}
                    className="hover:bg-stone-50/70 transition-colors"
                  >
                    <td className="py-3 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item._id)}
                        onChange={() => toggleSelectRow(item._id)}
                        className="h-4 w-4 rounded border-stone-300 text-[#8b6f4e] cursor-pointer"
                      />
                    </td>
                    <TableSrNo
                      currentPage={currentPage}
                      pageSize={pageSize}
                      index={idx}
                      className="py-3 px-2 text-center text-xs font-semibold text-stone-500 whitespace-nowrap"
                    />
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        {renderPreviewBadge(item)}
                        <div>
                          <p className="font-semibold text-stone-900">{item.name}</p>
                          <p className="font-mono text-[10px] text-stone-400">{item.key}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-stone-600">{item.tag || '—'}</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[10px] text-stone-700">
                        {item.effectType || 'custom'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="inline-flex items-center gap-2">
                        <span
                          className="h-4 w-4 rounded border border-stone-200"
                          style={{ backgroundColor: item.defaultColor || '#8b77f2' }}
                        />
                        <span className="font-mono text-[11px] uppercase text-stone-600">
                          {item.defaultColor || '#8b77f2'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <ToggleSwitch
                        checked={item.status === 'active'}
                        onChange={() => handleToggleStatus(item)}
                      />
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right">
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

        <MobileGridList
          loading={loading}
          isEmpty={paginatedItems.length === 0}
          emptyText="No seasonal effects found."
          items={paginatedItems}
          showSelectAll
          allSelected={allSelected}
          onSelectAll={toggleSelectAll}
          renderCard={(item) => (
            <div
              key={item._id}
              className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2.5 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {renderPreviewBadge(item)}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-stone-500 truncate">{item.tag || item.key}</p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={item.status === 'active'}
                  onChange={() => handleToggleStatus(item)}
                />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <div className="flex items-center gap-2 text-[11px] text-stone-500">
                  <span
                    className="h-3.5 w-3.5 rounded border border-stone-200"
                    style={{ backgroundColor: item.defaultColor || '#8b77f2' }}
                  />
                  <span>{item.effectType}</span>
                </div>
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
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemLabel="effects"
        />
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Seasonal Effect' : 'Add Seasonal Effect'}
        subtitle="Configure festival preset details selectable inside Storefront Settings."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Effect / Festival Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData((prev) => ({
                    ...prev,
                    name: val,
                    key: !keyTouched ? slugify(val) : prev.key,
                  }));
                }}
                placeholder="e.g. Akshaya Tritiya"
                className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Unique Key *
              </label>
              <input
                type="text"
                value={formData.key}
                onChange={(e) => {
                  setKeyTouched(true);
                  setFormData((prev) => ({ ...prev, key: slugify(e.target.value) }));
                }}
                placeholder="e.g. akshaya-tritiya"
                className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Occasion / Tag
              </label>
              <input
                type="text"
                value={formData.tag}
                onChange={(e) => setFormData((prev) => ({ ...prev, tag: e.target.value }))}
                placeholder="e.g. Gold & Prosperity"
                className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Particle Renderer Style
              </label>
              <Dropdown
                value={formData.effectType}
                onChange={(val) => setFormData((prev) => ({ ...prev, effectType: val }))}
                options={RENDER_STYLE_OPTIONS}
                portal
                size="sm"
                buttonClassName="w-full h-9 rounded-lg text-xs bg-white border-stone-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Emoji / Symbol
              </label>
              <input
                type="text"
                maxLength={16}
                value={formData.icon}
                onChange={(e) => setFormData((prev) => ({ ...prev, icon: e.target.value }))}
                placeholder="e.g. 🪔, 🪙, ❄"
                className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Upload Custom Icon (PNG / SVG)
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/svg+xml,image/webp,image/jpeg"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImg}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
                >
                  <HiOutlineUpload className="w-3.5 h-3.5" />
                  <span>{uploadingImg ? 'Uploading…' : 'Upload'}</span>
                </button>
                {formData.imageUrl && (
                  <>
                    <img
                      src={getMediaUrl(formData.imageUrl)}
                      alt="Icon"
                      className="h-8 w-8 rounded border border-stone-200 object-contain bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, imageUrl: '', imageKey: '' }))
                      }
                      className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Default Tint
              </label>
              <div className="flex items-center gap-2 h-9 px-2.5 rounded-lg border border-stone-200 bg-white">
                <input
                  type="color"
                  value={formData.defaultColor || '#8b77f2'}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, defaultColor: e.target.value }))
                  }
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] uppercase text-stone-600">
                  {formData.defaultColor || '#8b77f2'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Status
              </label>
              <div className="flex items-center justify-between h-9 px-3 rounded-lg border border-stone-200 bg-white">
                <span className="text-xs text-stone-700 capitalize">{formData.status}</span>
                <ToggleSwitch
                  checked={formData.status === 'active'}
                  onChange={(checked) =>
                    setFormData((prev) => ({ ...prev, status: checked ? 'active' : 'inactive' }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="h-9 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="h-9 px-5 rounded-xl text-xs font-bold text-white hover:brightness-95 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving…' : editingItem ? 'Update Effect' : 'Create Effect'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
