import { createPortal } from "react-dom";
import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlineSparkles,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineExclamation,
  HiOutlinePhone,
  HiOutlineX,
  HiOutlineCheck,
  HiOutlineSearch,
  HiOutlineBan,
  HiOutlineTrash,
  HiOutlineEye,
  HiOutlineExternalLink,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import { useImagePreview } from '../../contexts/ImagePreviewContext';
import { DeleteActionButton } from '../../components/common/RowActions';
import TableSrNo from '../../components/common/TableSrNo';
import { useAdminPageSize } from '../../utils/adminPagination';
import StatCards from '../../components/common/StatCards';
import ModuleHeader from '../../components/common/ModuleHeader';
import Pagination from '../../components/common/Pagination';
import MobileGridList from '../../components/common/MobileGridList';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_ACTION_CONFIG = {
  confirmed: {
    title: 'Confirm Inquiry',
    message: 'Confirm this custom design inquiry request?',
    confirmLabel: 'CONFIRM',
    successMessage: 'Custom inquiry confirmed successfully',
    iconBg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    btnClass: 'bg-emerald-700 hover:bg-emerald-800 shadow-emerald-900/20',
    Icon: HiOutlineCheck,
  },
  completed: {
    title: 'Mark Inquiry Completed',
    message: 'Mark this custom design inquiry as completed?',
    confirmLabel: 'COMPLETE',
    successMessage: 'Custom inquiry marked as completed',
    iconBg: 'bg-blue-50 border-blue-200 text-blue-700',
    btnClass: 'bg-blue-700 hover:bg-blue-800 shadow-blue-900/20',
    Icon: HiOutlineCheckCircle,
  },
  cancelled: {
    title: 'Cancel Inquiry',
    message: 'Are you sure you want to cancel this custom design inquiry request?',
    confirmLabel: 'CANCEL INQUIRY',
    successMessage: 'Custom inquiry cancelled',
    iconBg: 'bg-red-50 border-red-200 text-red-700',
    btnClass: 'bg-red-700 hover:bg-red-800 shadow-red-900/20',
    Icon: HiOutlineBan,
  },
};

export default function CustomInquiriesView() {
  const confirm = useConfirm();
  const { openImagePreview } = useImagePreview();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals
  const [statusModalState, setStatusModalState] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [viewingInquiry, setViewingInquiry] = useState(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(null);

  // Fetch inquiries from backend
  const fetchInquiries = async (page = currentPage, limit = pageSize, activeStatus = statusFilter, activeSearch = search) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (activeStatus && activeStatus !== 'all') {
        params.set('status', activeStatus);
      }
      if (activeSearch && activeSearch.trim()) {
        params.set('search', activeSearch.trim());
      }
      const res = await api.get(`/custom-inquiries?${params.toString()}`);
      const data = res.data?.data?.items || res.data?.data || [];
      if (Array.isArray(data)) {
        setInquiries(data);
      }
      if (res.data?.pagination?.totalDocs !== undefined) {
        setServerTotal(res.data.pagination.totalDocs);
      }
    } catch (err) {
      console.error('Failed to load inquiries:', err);
      toast.error('Failed to load inquiries from server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInquiries(currentPage, pageSize, statusFilter, search);
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [currentPage, pageSize, statusFilter, search]);

  useEffect(() => {
    setSelectedIds([]);
  }, [currentPage, pageSize, statusFilter, search]);

  // Action: Update inquiry status (confirmed / completed / cancelled)
  const handleStatusUpdate = async () => {
    if (!statusModalState?.inquiry || !statusModalState?.targetStatus) return;
    const { inquiry, targetStatus } = statusModalState;
    const id = inquiry._id || inquiry.id;
    const actionCfg = STATUS_ACTION_CONFIG[targetStatus];
    try {
      setUpdatingStatus(true);
      await api.put(`/custom-inquiries/${id}`, { status: targetStatus });
      toast.success(actionCfg?.successMessage || `Inquiry marked as ${targetStatus}`);
      setInquiries((prev) =>
        prev.map((i) => ((i._id || i.id) === id ? { ...i, status: targetStatus } : i))
      );
      if (viewingInquiry && (viewingInquiry._id || viewingInquiry.id) === id) {
        setViewingInquiry((prev) => ({ ...prev, status: targetStatus }));
      }
    } catch (err) {
      console.error(`Status update (${targetStatus}) failed:`, err);
      toast.error(err.response?.data?.message || `Failed to update inquiry status`);
    } finally {
      setUpdatingStatus(false);
      setStatusModalState(null);
    }
  };

  // Action: Delete inquiry
  const handleDelete = async (id, name) => {
    const isConfirmed = await confirm({
      title: 'Delete Custom Inquiry',
      message: `Are you sure you want to delete inquiry for "${name || 'Client'}"? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await api.delete(`/custom-inquiries/${id}`);
      toast.success('Inquiry deleted successfully');
      setInquiries((prev) => prev.filter((i) => (i._id || i.id) !== id));
      setSelectedIds((prev) => prev.filter((i) => i !== id));
      if (serverTotal !== null) {
        setServerTotal((prev) => Math.max(0, prev - 1));
      }
      if (viewingInquiry && (viewingInquiry._id || viewingInquiry.id) === id) {
        setViewingInquiry(null);
      }
    } catch (err) {
      console.error('Delete request failed:', err);
      await handleDeleteError(confirm, err, 'Failed to delete inquiry');
    }
  };

  // Action: Bulk Delete Inquiries
  const handleBulkDelete = async () => {
    const count = selectedIds.length;
    if (count === 0) {
      toast.error('Please select inquiries to delete');
      return;
    }

    const isConfirmed = await confirm({
      title: `Delete ${count} Custom Inquiry${count > 1 ? 's' : ''}`,
      message: `Are you sure you want to permanently delete ${count} selected inquiry${count > 1 ? 's' : ''}? This action cannot be undone.`,
      confirmText: `Delete ${count} Inquiry${count > 1 ? 's' : ''}`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await api.post('/custom-inquiries/bulk-delete', { ids: selectedIds });
      toast.success(`${count} custom inquiry${count > 1 ? 's' : ''} deleted successfully`);
      setInquiries((prev) => prev.filter((i) => !selectedIds.includes(i._id || i.id)));
      if (serverTotal !== null) {
        setServerTotal((prev) => Math.max(0, prev - count));
      }
      if (viewingInquiry && selectedIds.includes(viewingInquiry._id || viewingInquiry.id)) {
        setViewingInquiry(null);
      }
      setSelectedIds([]);
    } catch (err) {
      console.error('Failed to bulk delete custom inquiries:', err);
      await handleDeleteError(confirm, err, 'Failed to delete selected inquiries');
    }
  };

  // Metrics
  const totalInquiries = inquiries.length;
  const totalPending = inquiries.filter((i) => (i.status || '').toLowerCase() === 'pending').length;
  const totalConfirmed = inquiries.filter((i) => (i.status || '').toLowerCase() === 'confirmed').length;
  const totalCompleted = inquiries.filter((i) => (i.status || '').toLowerCase() === 'completed').length;
  const totalCancelled = inquiries.filter((i) => (i.status || '').toLowerCase() === 'cancelled').length;

  // Filtered List based on Status and Search
  const filteredInquiries = useMemo(() => {
    let list = inquiries;
    if (statusFilter && statusFilter !== 'all') {
      list = list.filter((i) => (i.status || '').toLowerCase() === statusFilter.toLowerCase());
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((i) => {
        const name = (i.customer?.name || '').toLowerCase();
        const email = (i.customer?.email || '').toLowerCase();
        const phone = (i.customer?.phone?.number || '').toLowerCase();
        const countryCode = (i.customer?.phone?.countryCode || '91').toString().toLowerCase();
        const formattedPhone = formatPhone(i.customer?.phone).toLowerCase();
        const stone = (i.requirements?.stoneType || '').toLowerCase();
        const metal = (i.requirements?.metalType || '').toLowerCase();
        const jTypes = Array.isArray(i.requirements?.jewelryTypes)
          ? i.requirements.jewelryTypes.join(' ').toLowerCase()
          : '';
        return (
          name.includes(q) ||
          email.includes(q) ||
          phone.includes(q) ||
          formattedPhone.includes(q) ||
          countryCode.includes(q) ||
          stone.includes(q) ||
          metal.includes(q) ||
          jTypes.includes(q)
        );
      });
    }
    return list;
  }, [inquiries, statusFilter, search]);

  // Paginated List
  const totalItems = filteredInquiries.length;
  const paginatedItems = useMemo(() => {
    if (serverTotal !== null) {
      return filteredInquiries;
    }
    const start = (currentPage - 1) * pageSize;
    return filteredInquiries.slice(start, start + pageSize);
  }, [filteredInquiries, currentPage, pageSize, serverTotal]);

  // Checkbox handlers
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

  const allSelected =
    paginatedItems.length > 0 &&
    paginatedItems.every((i) => selectedIds.includes(i._id || i.id));

  // Helper format budget
  const formatBudget = (req) => {
    if (!req) return '—';
    if (req.budget) return req.budget;
    if (req.estimatedBudget) {
      if (typeof req.estimatedBudget === 'number') {
        return `₹${req.estimatedBudget.toLocaleString('en-IN')}`;
      }
      return req.estimatedBudget;
    }
    return 'Above ₹5,00,000+';
  };

  // Helper format phone with country code
  const formatPhone = (phoneObj) => {
    if (!phoneObj) return '—';
    if (typeof phoneObj === 'string') {
      const trimmed = phoneObj.trim();
      if (!trimmed) return '—';
      return trimmed.startsWith('+') ? trimmed : `+91 ${trimmed}`;
    }
    const number = (phoneObj.number || '').toString().trim();
    if (!number) return '—';
    if (number.startsWith('+')) return number;
    const rawCc = (phoneObj.countryCode || '91').toString().trim();
    const cleanCc = rawCc.replace(/^\+/, '') || '91';
    return `+${cleanCc} ${number}`;
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* ─── Header Row ─── */}
      <ModuleHeader
        title="Custom Design Inquiries"
        subtitle="Manage and view custom jewelry design request submissions from your storefront."
      />

      {/* ─── 4 Stat Cards Row ─── */}
      <StatCards
        cards={[
          {
            label: 'Total Inquiries',
            value: totalInquiries,
            icon: HiOutlineSparkles,
            color: 'bronze',
            onClick: () => {
              setStatusFilter('all');
              setCurrentPage(1);
            },
            active: statusFilter === 'all',
          },
          {
            label: 'Total Pending',
            value: totalPending,
            icon: HiOutlineClock,
            color: 'peach',
            onClick: () => {
              setStatusFilter('pending');
              setCurrentPage(1);
            },
            active: statusFilter === 'pending',
          },
          {
            label: 'Total Completed',
            value: totalCompleted,
            icon: HiOutlineCheckCircle,
            color: 'green',
            onClick: () => {
              setStatusFilter('completed');
              setCurrentPage(1);
            },
            active: statusFilter === 'completed',
          },
          {
            label: 'Total Cancelled',
            value: totalCancelled,
            icon: HiOutlineExclamation,
            color: 'rose',
            onClick: () => {
              setStatusFilter('cancelled');
              setCurrentPage(1);
            },
            active: statusFilter === 'cancelled',
          },
        ]}
      />

      {/* ─── Status Filter Tabs & Search Bar Row ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Left: Filter Tabs & Bulk Delete */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none shrink-0 flex-wrap">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            const count =
              tab.value === 'all'
                ? totalInquiries
                : tab.value === 'pending'
                ? totalPending
                : tab.value === 'confirmed'
                ? totalConfirmed
                : tab.value === 'completed'
                ? totalCompleted
                : totalCancelled;

            const badgeColor =
              tab.value === 'pending'
                ? 'text-amber-600 bg-amber-50'
                : tab.value === 'confirmed'
                ? 'text-emerald-600 bg-emerald-50'
                : tab.value === 'completed'
                ? 'text-blue-600 bg-blue-50'
                : tab.value === 'cancelled'
                ? 'text-rose-600 bg-rose-50'
                : 'text-stone-500 bg-stone-100';

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setCurrentPage(1);
                }}
                style={
                  isActive
                    ? { backgroundColor: 'var(--theme-primary, #8b6f4e)', color: '#ffffff' }
                    : undefined
                }
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                  isActive
                    ? 'shadow-2xs hover:brightness-95'
                    : 'bg-white border border-stone-200/90 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md min-w-[18px] text-center ${
                    isActive ? 'bg-white/20 text-white' : badgeColor
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {/* Bulk Delete Button */}
          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={selectedIds.length === 0}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border shadow-2xs whitespace-nowrap ${
              selectedIds.length > 0
                ? 'bg-[#fef2f2] text-[#ef4444] border-[#fee2e2] hover:bg-[#fee2e2] hover:border-[#fca5a5] active:scale-95 ring-1 ring-red-200/50 cursor-pointer'
                : 'bg-white text-stone-300 border-stone-200/90 cursor-not-allowed opacity-60'
            }`}
            title={
              selectedIds.length > 0
                ? `Delete ${selectedIds.length} selected inquiry${selectedIds.length > 1 ? 's' : ''}`
                : 'Select inquiries to delete'
            }
          >
            <HiOutlineTrash
              className={`w-3.5 h-3.5 shrink-0 ${
                selectedIds.length > 0 ? 'text-[#ef4444]' : 'text-stone-300'
              }`}
            />
            <span>Delete{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
          </button>
        </div>

        {/* Right: Search Input */}
        <div className="relative w-full sm:w-80 md:w-96 shrink-0">
          <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search client name or contact..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-stone-200/90 text-xs font-medium text-stone-800 placeholder-stone-400 outline-none shadow-2xs transition-all focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)]"
          />
        </div>
      </div>

      {/* ─── Luxury Inquiries Table (Mobile Grid + Desktop Table) ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        <MobileGridList
          loading={loading}
          loadingText="Loading custom design inquiries..."
          isEmpty={paginatedItems.length === 0}
          emptyText="No custom design inquiries found."
          items={paginatedItems}
          showSelectAll
          allSelected={allSelected}
          onSelectAll={handleSelectAll}
          renderCard={(inq, idx) => {
            const id = inq._id || inq.id;
            const isSelected = selectedIds.includes(id);
            const clientName = inq.customer?.name || '—';
            const clientEmail = inq.customer?.email || '—';
            const phoneNum = formatPhone(inq.customer?.phone);
            const stone = inq.requirements?.stoneType || '—';
            const metal = inq.requirements?.metalType || '—';
            const budgetStr = formatBudget(inq.requirements);
            const statusVal = (inq.status || 'pending').toLowerCase();
            const srNo = (currentPage - 1) * pageSize + idx + 1;

            return (
              <div
                key={id}
                onClick={() => setViewingInquiry(inq)}
                className={`rounded-xl border p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5 ${
                  isSelected ? 'border-[#8b6f4e]/60 bg-[#faf6f0]/50' : 'border-stone-200/90 hover:border-stone-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handleSelectItem(id)}
                      style={{ accentColor: "var(--theme-primary, #8b6f4e)" }}
                      className="w-3.5 h-3.5 rounded border-stone-300 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 text-xs truncate">{clientName}</p>
                      <p className="text-[10px] text-stone-400 truncate">#{srNo} · {clientEmail}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-stone-100 text-stone-700 shrink-0">
                    {statusVal}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-100 text-[11px]">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Contact</p>
                    <p className="font-mono font-semibold text-stone-700 mt-0.5 truncate">{phoneNum}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Budget</p>
                    <p className="font-bold text-stone-900 mt-0.5 truncate">{budgetStr}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Design</p>
                    <p className="text-stone-600 mt-0.5 truncate">{stone} · {metal}</p>
                  </div>
                </div>

                <div
                  className="flex items-center justify-end gap-1.5 pt-2 border-t border-stone-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  {statusVal === 'pending' && (
                    <button
                      type="button"
                      onClick={() => setStatusModalState({ inquiry: inq, targetStatus: 'confirmed' })}
                      className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Confirm
                    </button>
                  )}
                  {(statusVal === 'pending' || statusVal === 'confirmed') && (
                    <button
                      type="button"
                      onClick={() => setStatusModalState({ inquiry: inq, targetStatus: 'completed' })}
                      className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Complete
                    </button>
                  )}
                  {(statusVal === 'pending' || statusVal === 'confirmed') && (
                    <button
                      type="button"
                      onClick={() => setStatusModalState({ inquiry: inq, targetStatus: 'cancelled' })}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <DeleteActionButton
                    onClick={() => handleDelete(id, clientName)}
                    title="Delete Inquiry"
                  />
                </div>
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
                    checked={allSelected}
                    onChange={handleSelectAll}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3 text-center whitespace-nowrap w-12 text-stone-500 font-bold">
                  SR NO
                </th>
                <th className="py-3 px-4 whitespace-nowrap">CLIENT INFO</th>
                <th className="py-3 px-4 whitespace-nowrap">CONTACT</th>
                <th className="py-3 px-4 whitespace-nowrap">DESIGN DETAILS</th>
                <th className="py-3 px-4 whitespace-nowrap">BUDGET</th>
                <th className="py-3 px-4 whitespace-nowrap text-center">STATUS</th>
                <th className="py-3 pr-4 pl-2 whitespace-nowrap text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-stone-400">
                    <div className="animate-spin w-5 h-5 border-2 border-t-transparent rounded-full mx-auto mb-2" style={{ borderColor: "var(--theme-primary, #8b6f4e)", borderTopColor: "transparent" }} />
                    Loading custom design inquiries...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-stone-400">
                    No custom design inquiries found.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((inq, idx) => {
                  const id = inq._id || inq.id;
                  const isSelected = selectedIds.includes(id);
                  const clientName = inq.customer?.name || '—';
                  const clientEmail = inq.customer?.email || '—';
                  const phoneNum = formatPhone(inq.customer?.phone);

                  const stone = inq.requirements?.stoneType || '—';
                  const metal = inq.requirements?.metalType || '—';
                  const jTypes = Array.isArray(inq.requirements?.jewelryTypes)
                    ? inq.requirements.jewelryTypes.join(', ')
                    : '—';

                  const budgetStr = formatBudget(inq.requirements);
                  const statusVal = (inq.status || 'pending').toLowerCase();

                  return (
                    <tr
                      key={id}
                      onClick={() => setViewingInquiry(inq)}
                      className={`hover:bg-[#faf7f2] transition-colors cursor-pointer group ${
                        isSelected ? 'bg-[#faf6f0]/50' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectItem(id)}
                          style={{ accentColor: "var(--theme-primary, #8b6f4e)" }} className="w-3.5 h-3.5 rounded border-stone-300 cursor-pointer"
                        />
                      </td>

                      {/* Sr No */}
                      <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} className="py-3 px-3 text-center text-xs font-semibold text-stone-500 whitespace-nowrap" />

                      {/* Client Info */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="leading-tight">
                          <p className="font-bold text-stone-900 text-xs">
                            {clientName}
                          </p>
                          <p className="text-[11px] text-stone-400 font-normal mt-0.5 max-w-[190px] truncate">
                            {clientEmail}
                          </p>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-stone-100 flex items-center justify-center text-stone-400">
                            <HiOutlinePhone className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-semibold text-stone-700 text-xs font-mono">
                            {phoneNum}
                          </span>
                        </div>
                      </td>

                      {/* Design Details */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="leading-tight">
                          <p className="font-bold text-stone-900 text-xs">
                            {stone} <span className="font-normal text-stone-400">·</span> {metal}
                          </p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mt-0.5">
                            {jTypes}
                          </p>
                        </div>
                      </td>

                      {/* Budget */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-stone-800 text-xs">
                          {budgetStr}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3 px-4 whitespace-nowrap text-center">
                        {statusVal === 'pending' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/80">
                            PENDING
                          </span>
                        )}
                        {statusVal === 'confirmed' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200/80">
                            CONFIRMED
                          </span>
                        )}
                        {statusVal === 'completed' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                            COMPLETED
                          </span>
                        )}
                        {statusVal === 'cancelled' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200/80">
                            CANCELLED
                          </span>
                        )}
                      </td>

                      {/* Actions: View Details, Confirm, Complete, Cancel, Delete */}
                      <td className="py-3 pr-5 pl-2 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View Details Eye Button */}
                          <button
                            type="button"
                            onClick={() => setViewingInquiry(inq)}
                            title="View Inquiry Details"
                            data-tooltip="View Details"
                            className="w-7 h-7 rounded-lg border border-stone-200/80 bg-stone-50 text-stone-600 hover:bg-stone-100 hover:text-stone-900 hover:border-stone-300 active:scale-95 flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                          >
                            <HiOutlineEye className="w-3.5 h-3.5" />
                          </button>

                          {/* Confirm Button */}
                          {statusVal === 'pending' && (
                            <button
                              type="button"
                              onClick={() => setStatusModalState({ inquiry: inq, targetStatus: 'confirmed' })}
                              title="Confirm Inquiry"
                              data-tooltip="Confirm"
                              className="w-7 h-7 rounded-lg border border-emerald-200/80 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 active:scale-95 flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                            >
                              <HiOutlineCheck className="w-3.5 h-3.5 stroke-2" />
                            </button>
                          )}

                          {/* Complete Button */}
                          {(statusVal === 'pending' || statusVal === 'confirmed') && (
                            <button
                              type="button"
                              onClick={() => setStatusModalState({ inquiry: inq, targetStatus: 'completed' })}
                              title="Mark as Completed"
                              data-tooltip="Complete"
                              className="w-7 h-7 rounded-lg border border-blue-200/80 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:border-blue-300 active:scale-95 flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                            >
                              <HiOutlineCheckCircle className="w-3.5 h-3.5 stroke-2" />
                            </button>
                          )}

                          {/* Cancel Button */}
                          {(statusVal === 'pending' || statusVal === 'confirmed') && (
                            <button
                              type="button"
                              onClick={() => setStatusModalState({ inquiry: inq, targetStatus: 'cancelled' })}
                              title="Cancel Inquiry"
                              data-tooltip="Cancel"
                              className="w-7 h-7 rounded-lg border border-rose-200/80 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:border-rose-300 active:scale-95 flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                            >
                              <HiOutlineBan className="w-3.5 h-3.5 stroke-2" />
                            </button>
                          )}

                          {/* Delete Trash Button */}
                          <DeleteActionButton
                            onClick={() => handleDelete(id, clientName)}
                            title="Delete Inquiry"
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

        {/* Luxury Pagination */}
        <Pagination
          currentPage={currentPage}
          totalItems={serverTotal ?? totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          itemLabel="inquiries"
        />
      </div>

      {/* ─── Status Confirmation Modal (Confirmed / Completed / Cancelled) ─── */}
      {statusModalState && (() => {
        const cfg = STATUS_ACTION_CONFIG[statusModalState.targetStatus] || STATUS_ACTION_CONFIG.confirmed;
        const ActionIcon = cfg.Icon;
        return createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-fadeIn"
            onClick={() => !updatingStatus && setStatusModalState(null)}
          >
            <div
              className="bg-white rounded-3xl max-w-sm w-full p-8 shadow-2xl border border-stone-100 space-y-4 text-center relative animate-scaleUp"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => setStatusModalState(null)}
                className="absolute top-5 right-5 text-stone-300 hover:text-stone-600 transition-colors cursor-pointer"
              >
                <HiOutlineX className="w-5 h-5" />
              </button>

              <div className={`w-14 h-14 rounded-2xl border mx-auto flex items-center justify-center shadow-2xs ${cfg.iconBg}`}>
                <ActionIcon className="w-7 h-7 stroke-2" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-stone-900 tracking-tight">
                  {cfg.title}
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  {cfg.message}
                </p>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => setStatusModalState(null)}
                  className="flex-1 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
                >
                  NO, KEEP IT
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={handleStatusUpdate}
                  className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60 ${cfg.btnClass}`}
                >
                  {updatingStatus ? 'UPDATING...' : cfg.confirmLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

      {/* ─── View Details Modal ─── */}
      {viewingInquiry && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => setViewingInquiry(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-100 space-y-4 animate-scaleUp max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Custom Jewelry Inquiry Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingInquiry(null)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/60 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-stone-400 font-semibold">Client Name</span>
                  <span className="font-bold text-stone-900">{viewingInquiry.customer?.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-400 font-semibold">Email</span>
                  <span className="font-medium text-stone-800">{viewingInquiry.customer?.email}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-400 font-semibold">Phone</span>
                  <span className="font-medium text-stone-800 font-mono">
                    {formatPhone(viewingInquiry.customer?.phone)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-stone-200/50">
                  <span className="text-stone-400 font-semibold">Status</span>
                  <span className="font-bold uppercase tracking-wider" style={{ color: "var(--theme-primary, #8b6f4e)" }}>
                    {viewingInquiry.status || 'pending'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/60 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-stone-400 font-semibold">Stone Type</span>
                  <span className="font-bold text-stone-900">{viewingInquiry.requirements?.stoneType}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-400 font-semibold">Metal Type</span>
                  <span className="font-bold text-stone-900">{viewingInquiry.requirements?.metalType}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-400 font-semibold">Jewelry Type</span>
                  <span className="font-bold text-stone-900">
                    {Array.isArray(viewingInquiry.requirements?.jewelryTypes)
                      ? viewingInquiry.requirements.jewelryTypes.join(', ')
                      : '—'}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-stone-200/50">
                  <span className="text-stone-400 font-semibold">Target Budget</span>
                  <span
                    className="font-bold text-sm"
                    style={{ color: 'var(--theme-primary, #8b6f4e)' }}
                  >
                    {formatBudget(viewingInquiry.requirements)}
                  </span>
                </div>
              </div>

              {Array.isArray(viewingInquiry.referenceImages) && viewingInquiry.referenceImages.length > 0 && (() => {
                const allImageUrls = viewingInquiry.referenceImages
                  .map((img) => img.url || (typeof img === 'string' ? img : ''))
                  .filter(Boolean);

                return (
                  <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className="block text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: 'var(--theme-primary, #8b6f4e)' }}
                      >
                        Uploaded Reference Images ({allImageUrls.length})
                      </span>
                      {allImageUrls.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            openImagePreview(allImageUrls[0], {
                              gallery: allImageUrls,
                              title: `${viewingInquiry.customer?.name || 'Inquiry'} - Reference Gallery`,
                              initialIndex: 0,
                            })
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
                        >
                          <HiOutlineEye className="w-3.5 h-3.5" />
                          <span>Preview All</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                      {allImageUrls.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className="aspect-square rounded-xl overflow-hidden border border-stone-200 hover:border-[#8b6f4e] hover:shadow-xs transition-all group relative bg-white"
                        >
                          <img
                            src={imgUrl}
                            alt={`Reference ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />

                          {/* Hover Overlay with Centered Preview Button & Open in New Tab */}
                          <div
                            onClick={() =>
                              openImagePreview(imgUrl, {
                                gallery: allImageUrls,
                                title: `${viewingInquiry.customer?.name || 'Inquiry'} - Reference Image ${idx + 1}`,
                                initialIndex: idx,
                              })
                            }
                            className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-2 cursor-pointer"
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openImagePreview(imgUrl, {
                                  gallery: allImageUrls,
                                  title: `${viewingInquiry.customer?.name || 'Inquiry'} - Reference Image ${idx + 1}`,
                                  initialIndex: idx,
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 text-stone-900 text-[11px] font-bold shadow-md hover:bg-white hover:text-[#8b6f4e] hover:scale-105 active:scale-95 transition-all cursor-pointer"
                            >
                              <HiOutlineEye className="w-3.5 h-3.5 text-[#8b6f4e]" />
                              <span>Preview</span>
                            </button>

                            <a
                              href={imgUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[10px] text-white/90 hover:text-white hover:underline flex items-center gap-1"
                              title="Open original image in new tab"
                            >
                              <span>Open tab</span>
                              <HiOutlineExternalLink className="w-3 h-3" />
                            </a>
                          </div>

                          {/* Subtle Preview badge in corner for quick touch/click */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openImagePreview(imgUrl, {
                                gallery: allImageUrls,
                                title: `${viewingInquiry.customer?.name || 'Inquiry'} - Reference Image ${idx + 1}`,
                                initialIndex: idx,
                              });
                            }}
                            className="absolute bottom-1.5 right-1.5 p-1 rounded-md bg-black/60 text-white hover:bg-[#8b6f4e] transition-colors cursor-pointer group-hover:hidden"
                            title="Preview image"
                          >
                            <HiOutlineEye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {viewingInquiry.requirements?.comments && (
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1">
                  <span
                    className="block text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--theme-primary, #8b6f4e)' }}
                  >
                    Client Design Notes
                  </span>
                  <p className="text-xs text-stone-700 italic leading-relaxed">
                    &quot;{viewingInquiry.requirements.comments}&quot;
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {(viewingInquiry.status || 'pending').toLowerCase() === 'pending' && (
                <button
                  type="button"
                  onClick={() => {
                    const inq = viewingInquiry;
                    setViewingInquiry(null);
                    setStatusModalState({ inquiry: inq, targetStatus: 'confirmed' });
                  }}
                  className="flex-1 min-w-[110px] py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer text-center shadow-xs"
                >
                  Confirm
                </button>
              )}
              {['pending', 'confirmed'].includes((viewingInquiry.status || 'pending').toLowerCase()) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const inq = viewingInquiry;
                      setViewingInquiry(null);
                      setStatusModalState({ inquiry: inq, targetStatus: 'completed' });
                    }}
                    className="flex-1 min-w-[110px] py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer text-center shadow-xs"
                  >
                    Completed
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const inq = viewingInquiry;
                      setViewingInquiry(null);
                      setStatusModalState({ inquiry: inq, targetStatus: 'cancelled' });
                    }}
                    className="flex-1 min-w-[110px] py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer text-center shadow-xs"
                  >
                    Cancel
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setViewingInquiry(null)}
                className="px-5 py-2.5 border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>, document.body)
      )}
    </div>
  );
}
