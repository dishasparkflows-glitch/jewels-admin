import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlineEye,
  HiOutlineCalendar,
  HiOutlineLink,
  HiOutlinePlus,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineCheck,
  HiOutlineTrash,
  HiOutlineSpeakerphone,
  HiOutlineCheckCircle,
  HiOutlinePause,
  HiOutlineGlobeAlt,
} from 'react-icons/hi';
import { MdDragIndicator } from 'react-icons/md';
import toast from 'react-hot-toast';
import { topAnnouncementsAPI } from '../../api/services';
import { useConfirm } from '../../contexts/ConfirmContext';
import { getCachedOrFetch, clearRequestCache } from '../../utils/requestCache';
import Modal from '../../components/common/Modal';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import DatePicker from '../../components/common/DatePicker';
import RowActions from '../../components/common/RowActions';
import { SrNoBadge } from '../../components/common/TableSrNo';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import MobileGridList from '../../components/common/MobileGridList';
import { VITE_FRONT_URL } from '../../config/env';
import { formatDate, toInputDate } from '../../utils/formatters';
import { handleDeleteError } from '../../utils/deleteErrorPopup';

const formatSchedule = (item) => {
  const start = formatDate(item.date?.start || item.startDate) || formatDate(new Date());
  if (item.hasNoEndDate || !(item.date?.end || item.endDate)) {
    return `${start} - No end`;
  }
  const end = formatDate(item.date?.end || item.endDate);
  return `${start} - ${end}`;
};

export default function TopAnnouncementView() {
  const confirm = useConfirm();
  const [announcements, setAnnouncements] = useState([]);
  const [settings, setSettings] = useState({ isEnabled: true, autoplayInterval: 4000, displayDirection: 'horizontal' });
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Live preview slider index
  const [previewIndex, setPreviewIndex] = useState(0);

  // Drag and drop, filter & selection state
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal form fields
  const [formData, setFormData] = useState({
    message: '',
    link: '',
    status: 'active',
    hasNoEndDate: true,
    date: {
      start: toInputDate(new Date()),
      end: '',
    },
  });

  // Fetch data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [announcementsRes, settingsRes] = await Promise.allSettled([
        topAnnouncementsAPI.getAll({ limit: 100 }),
        getCachedOrFetch('settings:main', async () => {
          const res = await topAnnouncementsAPI.getSettings();
          return res.data?.data || {};
        }, 300_000),
      ]);
      if (announcementsRes.status === 'fulfilled') {
        const items = announcementsRes.value.data?.data || [];
        setAnnouncements(Array.isArray(items) ? items : []);
      }
      if (settingsRes.status === 'fulfilled') {
        const topSetting = settingsRes.value?.topAnnouncement;
        if (topSetting) {
          setSettings((prev) => ({ ...prev, ...topSetting }));
        }
      }
    } catch (err) {
      console.error('Failed to load top announcements:', err);
      toast.error('Failed to load announcements data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter active announcements for the top interactive preview banner
  const activeAnnouncements = useMemo(() => {
    return announcements.filter((a) => a.status === 'active');
  }, [announcements]);

  const inactiveCount = announcements.length - activeAnnouncements.length;
  const canReorder = !searchQuery.trim() && statusFilter === 'all';

  const visibleAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      const msg = (item.message || '').toLowerCase();
      const lnk = (item.link || '').toLowerCase();
      return msg.includes(q) || lnk.includes(q);
    });
  }, [announcements, searchQuery, statusFilter]);

  // Keep preview index in bounds
  useEffect(() => {
    if (previewIndex >= activeAnnouncements.length && activeAnnouncements.length > 0) {
      setPreviewIndex(0);
    }
  }, [activeAnnouncements.length, previewIndex]);

  // Auto-cycle live preview slider
  useEffect(() => {
    if (activeAnnouncements.length <= 1) return;
    const interval = setInterval(() => {
      setPreviewIndex((prev) => (prev + 1) % activeAnnouncements.length);
    }, settings.autoplayInterval || 4000);
    return () => clearInterval(interval);
  }, [activeAnnouncements.length, settings.autoplayInterval]);

  // Handle global toggle "Enable Announcement Bar"
  const handleToggleGlobal = async (nextVal) => {
    try {
      setSavingSettings(true);
      const updated = { ...settings, isEnabled: nextVal };
      setSettings(updated);
      const response = await topAnnouncementsAPI.updateSettings(updated);
      clearRequestCache('settings:');
      const savedTop = response.data?.data?.topAnnouncement;
      if (savedTop) {
        setSettings((prev) => ({ ...prev, ...savedTop }));
      }
      toast.success(nextVal ? 'Announcement bar enabled on website' : 'Announcement bar hidden on website');
    } catch (err) {
      console.error('Failed to update announcement bar setting:', err);
      toast.error('Failed to update setting');
      // Revert on error
      setSettings((prev) => ({ ...prev, isEnabled: !nextVal }));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDisplayDirectionChange = async (displayDirection) => {
    const previous = settings;
    const updated = { ...settings, displayDirection };
    setSettings(updated);
    try {
      setSavingSettings(true);
      const response = await topAnnouncementsAPI.updateSettings(updated);
      clearRequestCache('settings:');
      const savedTop = response.data?.data?.topAnnouncement;
      setSettings(savedTop ? { ...previous, ...savedTop } : updated);
      toast.success(`Announcement display set to ${displayDirection === 'horizontal' ? 'left to right' : 'top to bottom'}`);
    } catch (err) {
      setSettings(previous);
      toast.error(err.response?.data?.message || 'Could not update display direction');
    } finally {
      setSavingSettings(false);
    }
  };

  // Open modal for Add
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({
      message: '',
      link: '',
      status: 'active',
      hasNoEndDate: true,
      date: {
        start: toInputDate(new Date()),
        end: '',
      },
    });
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    const startVal = item.date?.start || item.startDate;
    const endVal = item.date?.end || item.endDate;
    setFormData({
      message: item.message || '',
      link: item.link || '',
      status: item.status,
      hasNoEndDate: item.hasNoEndDate ?? true,
      date: {
        start: toInputDate(startVal) || toInputDate(new Date()),
        end: toInputDate(endVal) || '',
      },
    });
    setIsModalOpen(true);
  };

  // Submit Add or Edit
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.message.trim()) {
      toast.error('Please enter an announcement message');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        message: formData.message.trim(),
        link: formData.link.trim(),
        status: formData.status,
        hasNoEndDate: formData.hasNoEndDate,
        date: {
          start: formData.date?.start ? new Date(formData.date.start) : new Date(),
          end: formData.hasNoEndDate ? null : (formData.date?.end ? new Date(formData.date.end) : null),
        },
      };

      if (editingItem) {
        await topAnnouncementsAPI.update(editingItem._id, payload);
        toast.success('Announcement updated successfully');
      } else {
        await topAnnouncementsAPI.create(payload);
        toast.success('Announcement added successfully');
      }

      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Failed to save announcement:', err);
      toast.error(err.response?.data?.message || 'Failed to save announcement');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle individual announcement active status
  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'active' ? 'inactive' : 'active';
    try {
      // Optimistic update
      setAnnouncements((prev) =>
        prev.map((a) => (a._id === item._id ? { ...a, status: nextStatus } : a))
      );
      await topAnnouncementsAPI.toggleStatus(item._id);
      toast.success(`Announcement set to ${nextStatus}`);
    } catch (err) {
      console.error('Failed to toggle status:', err);
      toast.error('Failed to toggle status');
      // Revert on error
      setAnnouncements((prev) =>
        prev.map((a) => (a._id === item._id ? { ...a, status: item.status } : a))
      );
    }
  };

  // Delete an announcement
  const handleDelete = async (item) => {
    const isConfirmed = await confirm({
      title: 'Delete Announcement',
      message: `Are you sure you want to delete "${item.message}"? This action cannot be undone.`,
      confirmText: 'Delete',
      confirmVariant: 'danger',
      type: 'danger',
    });

    if (!isConfirmed) return;

    try {
      await topAnnouncementsAPI.delete(item._id);
      toast.success('Announcement deleted');
      setAnnouncements((prev) => prev.filter((a) => a._id !== item._id));
      setSelectedIds((prev) => prev.filter((id) => id !== item._id));
    } catch (err) {
      console.error('Failed to delete announcement:', err);
      await handleDeleteError(confirm, err, 'Failed to delete announcement');
    }
  };

  const allSelected =
    visibleAnnouncements.length > 0 &&
    visibleAnnouncements.every((item) => selectedIds.includes(item._id));

  const toggleSelectAll = () => {
    const visibleIds = visibleAnnouncements.map((item) => item._id).filter(Boolean);
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0 || bulkDeleting) return;
    const confirmed = await confirm({
      title: `Delete ${selectedIds.length} Announcement(s)`,
      message: `Are you sure you want to delete ${selectedIds.length} selected announcement(s)? This cannot be undone.`,
      confirmText: 'Delete Selected',
      confirmVariant: 'danger',
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      setBulkDeleting(true);
      const results = await Promise.allSettled(
        selectedIds.map((id) => topAnnouncementsAPI.delete(id))
      );
      const deletedIds = selectedIds.filter((_, idx) => results[idx]?.status === 'fulfilled');
      const firstRejected = results.find((r) => r?.status === 'rejected')?.reason;
      if (deletedIds.length > 0) {
        setAnnouncements((prev) => prev.filter((a) => !deletedIds.includes(a._id)));
        setSelectedIds((prev) => prev.filter((id) => !deletedIds.includes(id)));
        toast.success(`${deletedIds.length} announcement(s) deleted`);
      }
      if (deletedIds.length < selectedIds.length) {
        await handleDeleteError(confirm, firstRejected, 'Some announcements could not be deleted');
      }
    } finally {
      setBulkDeleting(false);
    }
  };

  // Drag and drop reordering (enabled only when unfiltered)
  const handleDragStart = (e, index) => {
    if (!canReorder) {
      e.preventDefault();
      return;
    }
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    if (!canReorder) return;
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const updated = [...announcements];
    const draggedItem = updated[draggedIndex];
    updated.splice(draggedIndex, 1);
    updated.splice(index, 0, draggedItem);

    // Update locally
    setDraggedIndex(index);
    setAnnouncements(updated);
  };

  const handleDragEnd = async () => {
    if (!canReorder || draggedIndex === null) {
      setDraggedIndex(null);
      return;
    }
    setDraggedIndex(null);
    try {
      const itemsToUpdate = announcements.map((it, idx) => ({
        id: it._id,
        order: idx + 1,
      }));
      await topAnnouncementsAPI.reorder(itemsToUpdate);
      toast.success('Order updated');
    } catch (err) {
      console.error('Failed to save reorder:', err);
      toast.error('Failed to save new order');
      fetchData();
    }
  };

  // Quick Emoji chips helper
  const quickEmojis = ['✨', '🚚', '📱', '🎁', '💬', '💎', '💍', '🎉', '🏷️'];
  const insertEmoji = (emoji) => {
    setFormData((prev) => ({
      ...prev,
      message: prev.message + (prev.message && !prev.message.endsWith(' ') ? ' ' : '') + emoji + ' ',
    }));
  };

  // View on website handler
  const handleViewOnWebsite = () => {
    window.open(VITE_FRONT_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-12 font-sans animate-fadeIn">
      {/* ─── Top Page Header ─── */}
      <ModuleHeader
        title="Top Announcement Bar"
        subtitle="Manage promotional header bar messages, slide direction, schedule, and storefront visibility."
        onAdd={handleOpenAdd}
        addLabel="Add Announcement"
        extraActions={
          <button
            type="button"
            onClick={handleViewOnWebsite}
            title="Preview announcement bar on live website"
            className="inline-flex items-center gap-2 h-9 sm:h-[42px] px-3.5 sm:px-4 bg-white hover:bg-[#fbf5ed] border border-stone-200/90 hover:border-[#d8c09e] text-stone-700 hover:text-[#8b6f4e] font-semibold text-xs sm:text-[13px] rounded-xl transition-all shadow-2xs active:scale-98 cursor-pointer whitespace-nowrap"
          >
            <HiOutlineEye className="w-4 h-4 text-[#8b6f4e] shrink-0" />
            <span>View Site</span>
          </button>
        }
      />

      {/* ─── Summary Stats Row ─── */}
      <StatCards
        cards={[
          {
            label: 'Total Messages',
            value: announcements.length,
            icon: HiOutlineSpeakerphone,
            color: 'bronze',
            active: statusFilter === 'all',
            onClick: () => setStatusFilter('all'),
          },
          {
            label: 'Active in Rotation',
            value: activeAnnouncements.length,
            icon: HiOutlineCheckCircle,
            color: 'green',
            active: statusFilter === 'active',
            onClick: () => setStatusFilter((prev) => (prev === 'active' ? 'all' : 'active')),
          },
          {
            label: 'Inactive',
            value: inactiveCount,
            icon: HiOutlinePause,
            color: 'peach',
            active: statusFilter === 'inactive',
            onClick: () => setStatusFilter((prev) => (prev === 'inactive' ? 'all' : 'inactive')),
          },
          {
            label: 'Header Bar',
            value: settings.isEnabled ? 'Live on Site' : 'Hidden',
            icon: HiOutlineGlobeAlt,
            color: settings.isEnabled ? 'gold' : 'rose',
            onClick: () => handleToggleGlobal(!settings.isEnabled),
          },
        ]}
      />

      {/* ─── Live Storefront Preview & Display Settings Card ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200/80 text-[10.5px] font-bold uppercase tracking-wider text-stone-700">
              <span
                className={`w-2 h-2 rounded-full ${
                  settings.isEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-stone-400'
                }`}
              />
              Live Storefront Preview
            </span>
            {activeAnnouncements.length > 0 && (
              <span className="text-xs font-medium text-stone-500">
                Slide {previewIndex + 1} of {activeAnnouncements.length}
                {activeAnnouncements[previewIndex]?.link ? (
                  <span className="ml-2 font-mono text-[11px] text-stone-400">
                    ({activeAnnouncements[previewIndex].link})
                  </span>
                ) : null}
              </span>
            )}
            {!settings.isEnabled && (
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200/80">
                Bar Disabled on Website
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Display Direction Segmented Control */}
            <div className="inline-flex items-center gap-2 bg-stone-50/80 border border-stone-200/90 rounded-xl p-1">
              <span className="text-[11px] font-semibold text-stone-500 pl-2 whitespace-nowrap">
                Direction:
              </span>
              {[
                { value: 'horizontal', label: 'Left to Right' },
                { value: 'vertical', label: 'Top to Bottom' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  disabled={savingSettings}
                  onClick={() => handleDisplayDirectionChange(option.value)}
                  style={
                    settings.displayDirection === option.value
                      ? { backgroundColor: 'var(--theme-primary, #8b6f4e)' }
                      : undefined
                  }
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    settings.displayDirection === option.value
                      ? 'text-white shadow-xs'
                      : 'text-stone-600 hover:bg-stone-200/70'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {/* Enable Announcement Bar Switch */}
            <div className="inline-flex items-center gap-2.5 h-9 px-3 bg-stone-50/80 border border-stone-200/90 rounded-xl">
              <span className="text-xs font-semibold text-stone-700 whitespace-nowrap">
                Show Bar
              </span>
              <ToggleSwitch
                checked={Boolean(settings.isEnabled)}
                onChange={() => handleToggleGlobal(!settings.isEnabled)}
                disabled={savingSettings}
                size="sm"
                ariaLabel="Enable Announcement Bar"
              />
            </div>
          </div>
        </div>

        {/* Simulated Website Header Strip */}
        <div
          className={`bg-[#fbf4eb] border border-[#ecdcc3] rounded-xl px-4 py-2.5 transition-opacity ${
            !settings.isEnabled ? 'opacity-60' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Prev Arrow */}
            <button
              type="button"
              onClick={() => {
                if (activeAnnouncements.length > 0) {
                  setPreviewIndex(
                    (prev) => (prev - 1 + activeAnnouncements.length) % activeAnnouncements.length
                  );
                }
              }}
              disabled={activeAnnouncements.length <= 1}
              className="w-7 h-7 rounded-full flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              title="Previous preview message"
            >
              <HiOutlineChevronLeft className="w-4 h-4" />
            </button>

            {/* Center Announcement Content with Directional Slide Animation */}
            <div className="flex-1 text-center min-h-[22px] overflow-hidden flex items-center justify-center relative">
              {activeAnnouncements.length > 0 ? (
                <div
                  key={`${previewIndex}-${settings.displayDirection}`}
                  className={`inline-flex items-center justify-center gap-1.5 font-medium text-xs sm:text-[13px] text-stone-800 ${
                    settings.displayDirection === 'vertical'
                      ? 'animate-slide-top-to-bottom'
                      : 'animate-slide-left-to-right'
                  }`}
                >
                  <span>{activeAnnouncements[previewIndex]?.message}</span>
                </div>
              ) : (
                <span className="text-xs text-stone-400 italic">
                  No active announcements to display. Add or activate one below.
                </span>
              )}
            </div>

            {/* Right Pagination dots & Next Arrow */}
            <div className="flex items-center gap-2 shrink-0">
              {activeAnnouncements.length > 1 && (
                <div className="hidden sm:flex items-center gap-1">
                  {activeAnnouncements.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setPreviewIndex(dotIdx)}
                      className={`rounded-full transition-all duration-300 cursor-pointer ${
                        dotIdx === previewIndex
                          ? 'w-3 h-1.5 bg-[#8b6f4e]'
                          : 'w-1.5 h-1.5 bg-[#dfcfbb] hover:bg-[#bfa78a]'
                      }`}
                      title={`Slide ${dotIdx + 1}`}
                    />
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (activeAnnouncements.length > 0) {
                    setPreviewIndex((prev) => (prev + 1) % activeAnnouncements.length);
                  }
                }}
                disabled={activeAnnouncements.length <= 1}
                className="w-7 h-7 rounded-full flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                title="Next preview message"
              >
                <HiOutlineChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Main Section: Announcement Messages Table ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs p-4 sm:p-5 space-y-4">
        {/* Search & Bulk Delete Toolbar */}
        <SearchFilterBar
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search messages or destination links..."
          resultCount={visibleAnnouncements.length}
          extraActions={
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={selectedIds.length === 0 || bulkDeleting}
              className={`inline-flex items-center gap-1.5 h-[42px] px-3.5 rounded-xl text-xs font-semibold border transition-all ${
                selectedIds.length > 0
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer shadow-2xs'
                  : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
              }`}
            >
              <HiOutlineTrash className="w-4 h-4" />
              <span>Delete{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
            </button>
          }
        />

        {/* Table / Rows */}
        <div>
          {loading ? (
            <div className="py-16 text-center text-stone-400">
              <div className="w-8 h-8 border-2 border-[#8b6f4e] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm">Loading announcements...</p>
            </div>
          ) : announcements.length === 0 ? (
            <div className="py-16 text-center rounded-xl border border-stone-200/80 bg-stone-50/40">
              <div className="w-12 h-12 bg-stone-100 text-stone-400 rounded-full flex items-center justify-center mx-auto mb-3">
                <HiOutlineSpeakerphone className="w-6 h-6" />
              </div>
              <p className="text-stone-700 font-semibold mb-1">No announcements yet</p>
              <p className="text-xs text-stone-400 max-w-sm mx-auto mb-4">
                Create an announcement to display promotional offers and updates on the storefront header bar.
              </p>
              <button
                type="button"
                onClick={handleOpenAdd}
                style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white hover:brightness-95 transition-all cursor-pointer"
              >
                <HiOutlinePlus className="w-4 h-4" />
                <span>Add First Announcement</span>
              </button>
            </div>
          ) : visibleAnnouncements.length === 0 ? (
            <div className="py-14 text-center rounded-xl border border-stone-200/80 bg-stone-50/40">
              <p className="text-stone-700 font-semibold mb-1">No matching announcements</p>
              <p className="text-xs text-stone-400 mb-3">
                Try clearing your search query or switching the status filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <MobileGridList
                items={visibleAnnouncements}
                showSelectAll={visibleAnnouncements.length > 0}
                allSelected={allSelected}
                onSelectAll={toggleSelectAll}
                renderCard={(item, index) => {
                  const isSelected = selectedIds.includes(item._id);
                  return (
                    <div
                      key={item._id}
                      onClick={() => handleOpenEdit(item)}
                      className={`rounded-xl border p-3.5 shadow-2xs transition-all cursor-pointer space-y-2.5 ${
                        isSelected
                          ? 'border-[#8b6f4e]/60 bg-amber-50/30'
                          : 'border-stone-200/90 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleSelectRow(item._id)}
                            className="mt-0.5 w-3.5 h-3.5 rounded border-stone-300 accent-[#8b6f4e] cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 text-xs line-clamp-2">{item.message}</p>
                            <p className="text-[10px] text-stone-400 truncate mt-0.5">
                              #{index + 1} · {item.link || 'No link'}
                            </p>
                          </div>
                        </div>
                        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                          <RowActions
                            onEdit={() => handleOpenEdit(item)}
                            editTitle="Edit Announcement"
                            onDelete={() => handleDelete(item)}
                            deleteTitle="Delete Announcement"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[11px]" onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch
                          checked={item.status === 'active'}
                          onChange={() => handleToggleStatus(item)}
                          size="sm"
                        />
                        <span className="text-stone-400 truncate">{formatSchedule(item)}</span>
                      </div>
                    </div>
                  );
                }}
              />

              <div className="hidden md:block overflow-x-auto rounded-xl border border-stone-200/80">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                      <th className="py-3.5 pl-3.5 pr-1.5 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleSelectAll}
                          aria-label="Select all announcements"
                          className="w-3.5 h-3.5 rounded border-stone-300 accent-[#8b6f4e] cursor-pointer"
                        />
                      </th>
                      <th className="py-3.5 px-1.5 w-8"></th>
                      <th className="py-3.5 px-2.5 text-center w-16 whitespace-nowrap">Sr No</th>
                      <th className="py-3.5 px-4 min-w-[260px] whitespace-nowrap">Message</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Link</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Schedule</th>
                      <th className="py-3.5 px-4 text-center whitespace-nowrap">Status</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs sm:text-[13px]">
                    {visibleAnnouncements.map((item, index) => {
                      const isDragging = canReorder && draggedIndex === index;
                      const isActive = item.status === 'active';
                      const isSelected = selectedIds.includes(item._id);
                      return (
                        <tr
                          key={item._id}
                          draggable={canReorder}
                          onDragStart={(e) => handleDragStart(e, index)}
                          onDragOver={(e) => handleDragOver(e, index)}
                          onDragEnd={handleDragEnd}
                          onClick={() => handleOpenEdit(item)}
                          className={`group transition-colors cursor-pointer hover:bg-[#faf7f2]/75 ${
                            isDragging
                              ? 'opacity-40 bg-amber-50/40'
                              : isSelected
                                ? 'bg-amber-50/30'
                                : ''
                          }`}
                        >
                          {/* Row Checkbox */}
                          <td className="py-3.5 pl-3.5 pr-1.5 text-center align-middle" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectRow(item._id)}
                              aria-label={`Select announcement ${item.message}`}
                              className="w-3.5 h-3.5 rounded border-stone-300 accent-[#8b6f4e] cursor-pointer"
                            />
                          </td>

                          {/* Drag Handle */}
                          <td className="py-3.5 px-1.5 align-middle" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              disabled={!canReorder}
                              className={`p-1 rounded transition-colors ${
                                canReorder
                                  ? 'text-stone-300 hover:text-stone-600 cursor-grab active:cursor-grabbing'
                                  : 'text-stone-200 cursor-not-allowed'
                              }`}
                              title={canReorder ? 'Drag to reorder' : 'Clear search/filter to reorder'}
                            >
                              <MdDragIndicator className="w-4 h-4" />
                            </button>
                          </td>

                          {/* Sr No */}
                          <td className="py-3.5 px-2.5 text-center align-middle whitespace-nowrap">
                            <SrNoBadge value={index + 1} />
                          </td>

                          {/* Message */}
                          <td className="py-3.5 px-4 align-middle">
                            <p className="font-semibold text-stone-900 group-hover:text-[#7a5d3b] transition-colors line-clamp-2 max-w-lg leading-snug">
                              {item.message}
                            </p>
                          </td>

                          {/* Link */}
                          <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                            {item.link ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100/90 border border-stone-200/70 font-mono text-[11px] font-medium text-stone-700 max-w-[200px]">
                                <HiOutlineLink className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                <span className="truncate">{item.link}</span>
                              </span>
                            ) : (
                              <span className="text-stone-300">—</span>
                            )}
                          </td>

                          {/* Schedule */}
                          <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs text-stone-600 font-medium">
                              <HiOutlineCalendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                              <span>{formatSchedule(item)}</span>
                            </span>
                          </td>

                          {/* Status Toggle */}
                          <td className="py-3.5 px-4 text-center align-middle whitespace-nowrap">
                            <div className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <ToggleSwitch
                                checked={isActive}
                                onChange={() => handleToggleStatus(item)}
                                size="sm"
                                stopPropagation={true}
                                ariaLabel={`Set announcement status ${isActive ? 'Inactive' : 'Active'}`}
                              />
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                                  isActive
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                    : 'bg-stone-100 text-stone-500 border-stone-200/80'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isActive ? 'bg-emerald-500' : 'bg-stone-400'
                                  }`}
                                />
                                {isActive ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right align-middle whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <RowActions
                              onEdit={() => handleOpenEdit(item)}
                              editTitle="Edit Announcement"
                              onDelete={() => handleDelete(item)}
                              deleteTitle="Delete Announcement"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── Add / Edit Announcement Modal ─── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Announcement' : 'Add Announcement'}
        subtitle="Manage the announcement message, link destination, and scheduling."
        maxWidth="max-w-xl"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmitForm}
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2 text-[13px] font-semibold text-white bg-[#8b6f4e] hover:bg-[#785e42] rounded-xl transition-colors shadow-xs disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <HiOutlineCheck className="w-4 h-4" />
                  <span>{editingItem ? 'Update Message' : 'Save Announcement'}</span>
                </>
              )}
            </button>
          </div>
        }
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          {/* Announcement Message */}
          <div>
            <label className="block text-xs font-bold text-stone-900 mb-1.5">
              Message <span className="text-rose-500 font-bold">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="e.g. BIS Hallmarked & Certified Jewellery ✨"
              className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
            />

            {/* Quick emoji helper chips */}
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <span className="text-[11px] text-stone-400 font-medium">Insert:</span>
              {quickEmojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => insertEmoji(emoji)}
                  className="px-2 py-0.5 text-xs bg-stone-100 hover:bg-stone-200 rounded-md transition-colors"
                  title={`Insert ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Link */}
          <div>
            <label className="block text-xs font-bold text-stone-900 mb-1.5">
              Link (Optional)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                <HiOutlineLink className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={formData.link}
                onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                placeholder="e.g. /about-bis or /collections/festive"
                className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
              />
            </div>
            <p className="text-[11px] text-stone-400 mt-1">
              Internal path like /about-bis or full URL starting with https://
            </p>
          </div>

          {/* Status Switch */}
          <div className="flex items-center justify-between p-3.5 bg-stone-50 border border-stone-200/80 rounded-xl">
            <div>
              <span className="text-xs font-bold text-stone-900 block">
                Status
              </span>
              <span className="text-[11px] text-stone-500">
                {formData.status === 'active' ? 'Active and visible on rotating banner' : 'Inactive (hidden from rotation)'}
              </span>
            </div>
            <ToggleSwitch
              checked={formData.status === 'active'}
              onChange={() =>
                setFormData({
                  ...formData,
                  status: formData.status === 'active' ? 'inactive' : 'active',
                })
              }
              size="md"
              ariaLabel="Toggle Announcement Status"
            />
          </div>

          {/* Schedule Configuration */}
          <div className="p-3.5 bg-stone-50 border border-stone-200/80 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-900">
                Schedule & Duration
              </span>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-stone-700">
                <input
                  type="checkbox"
                  checked={formData.hasNoEndDate}
                  onChange={(e) => setFormData({ ...formData, hasNoEndDate: e.target.checked })}
                  className="rounded text-[#8b6f4e] focus:ring-[#8b6f4e] w-4 h-4"
                />
                <span>No End Date (Continuous)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-stone-900 mb-1.5">
                  Start Date
                </label>
                <DatePicker
                  value={formData.date?.start}
                  onChange={(val) => setFormData({ ...formData, date: { ...formData.date, start: val } })}
                  direction="up"
                  placeholder="Select start date"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-900 mb-1.5">
                  End Date {formData.hasNoEndDate && <span className="text-stone-400 font-normal">(Disabled)</span>}
                </label>
                <DatePicker
                  disabled={formData.hasNoEndDate}
                  value={formData.date?.end}
                  onChange={(val) => setFormData({ ...formData, date: { ...formData.date, end: val } })}
                  direction="up"
                  minDate={formData.date?.start}
                  placeholder="Select end date"
                />
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
