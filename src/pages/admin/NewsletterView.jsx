import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  HiOutlineMail,
  HiOutlineCheckCircle,
  HiOutlineBan,
  HiOutlineCalendar,
  HiOutlineDownload,
  HiOutlineRefresh,
  HiOutlineTrash,
  HiOutlineTicket,
} from 'react-icons/hi';
import { FaWhatsapp } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { newsletterAPI } from '../../api/services';
import { useConfirm } from '../../contexts/ConfirmContext';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import Pagination from '../../components/common/Pagination';
import { useAdminPageSize } from '../../utils/adminPagination';
import TableSrNo from '../../components/common/TableSrNo';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import { EditActionButton, DeleteActionButton } from '../../components/common/RowActions';
import MobileGridList from '../../components/common/MobileGridList';
import Modal from '../../components/common/Modal';
import Dropdown from '../../components/common/Dropdown';
import CountryCodeSelect from '../../components/common/CountryCodeSelect';
import { downloadBlob } from '../../utils/fileDownload';
import { handleDeleteError } from '../../utils/deleteErrorPopup';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'subscribed', label: 'Subscribed' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
];

const SOURCE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'footer', label: 'Footer' },
  { value: 'popup', label: 'Popup' },
  { value: 'checkout', label: 'Checkout' },
  { value: 'landing', label: 'Landing' },
  { value: 'other', label: 'Other' },
];

const SOURCE_FILTER_OPTIONS = [
  { value: 'all', label: 'All Sources' },
  ...SOURCE_OPTIONS,
];

const EMPTY_FORM = {
  name: '',
  email: '',
  whatsappCountryCode: '+91',
  whatsappNumber: '',
  source: 'admin',
  welcomeCouponCode: '',
  status: 'subscribed',
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatWhatsApp = (wa) => {
  if (!wa?.number) return '';
  const cc = String(wa.countryCode || '91').replace(/^\+/, '');
  return `+${cc} ${wa.number}`;
};

export default function NewsletterView() {
  const confirm = useConfirm();

  const [subscribers, setSubscribers] = useState([]);
  const [stats, setStats] = useState({ total: 0, subscribed: 0, unsubscribed: 0, recent30Days: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [totalItems, setTotalItems] = useState(0);
  const [selectedIds, setSelectedIds] = useState([]);

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubscriber, setEditingSubscriber] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await newsletterAPI.getStats();
      const s = data?.data || data || {};
      setStats({
        total: Number(s.total || 0),
        subscribed: Number(s.subscribed || 0),
        unsubscribed: Number(s.unsubscribed || 0),
        recent30Days: Number(s.recent30Days || 0),
      });
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchSubscribers = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: pageSize,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (sourceFilter !== 'all') params.source = sourceFilter;

      const res = await newsletterAPI.getAll(params);
      const body = res?.data;
      const list = Array.isArray(body?.data)
        ? body.data
        : Array.isArray(body?.data?.items)
          ? body.data.items
          : [];
      setSubscribers(list);

      const total =
        body?.pagination?.totalDocs ??
        body?.pagination?.total ??
        body?.total ??
        list.length;
      setTotalItems(Number(total || 0));
    } catch (err) {
      console.error('Failed to fetch newsletter subscribers:', err);
      toast.error(err?.response?.data?.message || 'Failed to load subscribers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, pageSize, debouncedSearch, statusFilter, sourceFilter]);

  useEffect(() => {
    fetchSubscribers();
  }, [fetchSubscribers]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSubscribers();
    fetchStats();
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (sourceFilter !== 'all') params.source = sourceFilter;

      const res = await newsletterAPI.exportCsv(params);
      const filename = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
      downloadBlob(res.data, filename, 'text/csv;charset=utf-8;');
      toast.success('Exported subscribers CSV');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingSubscriber(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sub) => {
    setEditingSubscriber(sub);
    const rawCc = String(sub?.whatsapp?.countryCode || '91').replace(/^\+/, '');
    setFormData({
      name: sub?.name || '',
      email: sub?.email || '',
      whatsappCountryCode: `+${rawCc || '91'}`,
      whatsappNumber: sub?.whatsapp?.number || '',
      source: sub?.source || 'footer',
      welcomeCouponCode: sub?.welcomeCouponCode || '',
      status: sub?.status || 'subscribed',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = formData.email.trim().toLowerCase();
    const waDigits = formData.whatsappNumber.replace(/\D/g, '');
    const waCountryDigits = String(formData.whatsappCountryCode || '+91').replace(/\D/g, '') || '91';

    if (!email && !waDigits) {
      toast.error('Please enter at least an email address or WhatsApp number');
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (waDigits && (waDigits.length < 7 || waDigits.length > 15)) {
      toast.error('WhatsApp number must be between 7 and 15 digits');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      email,
      whatsapp: {
        countryCode: waCountryDigits,
        number: waDigits,
      },
      source: formData.source || 'admin',
      welcomeCouponCode: formData.welcomeCouponCode.trim().toUpperCase(),
      status: formData.status,
    };

    try {
      setSubmitting(true);
      if (editingSubscriber) {
        await newsletterAPI.update(editingSubscriber._id, payload);
        toast.success('Subscriber updated successfully');
      } else {
        const res = await newsletterAPI.subscribe(payload);
        const msg = res?.data?.message || 'Subscriber added successfully';
        toast.success(msg);
      }
      setIsModalOpen(false);
      fetchSubscribers();
      fetchStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save subscriber');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (sub) => {
    const nextStatus = sub.status === 'subscribed' ? 'unsubscribed' : 'subscribed';
    try {
      await newsletterAPI.update(sub._id, { status: nextStatus });
      toast.success(`Subscriber marked as ${nextStatus}`);
      setSubscribers((prev) =>
        prev.map((item) => (item._id === sub._id ? { ...item, status: nextStatus } : item))
      );
      fetchStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (sub) => {
    const label = sub.email || formatWhatsApp(sub.whatsapp) || sub.name || 'this subscriber';
    const ok = await confirm({
      title: 'Delete Subscriber',
      message: `Are you sure you want to remove ${label} from newsletter subscribers?`,
      confirmText: 'Delete',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await newsletterAPI.delete(sub._id);
      toast.success('Subscriber deleted');
      setSelectedIds((prev) => prev.filter((id) => id !== sub._id));
      fetchSubscribers();
      fetchStats();
    } catch (err) {
      handleDeleteError(err, 'subscriber');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ok = await confirm({
      title: 'Delete Selected Subscribers',
      message: `Remove ${selectedIds.length} selected subscriber(s)?`,
      confirmText: 'Delete All',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await newsletterAPI.bulkDelete(selectedIds);
      toast.success(`${selectedIds.length} subscriber(s) deleted`);
      setSelectedIds([]);
      fetchSubscribers();
      fetchStats();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk delete failed');
    }
  };

  const allOnPageSelected =
    subscribers.length > 0 && subscribers.every((s) => selectedIds.includes(s._id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      const pageSet = new Set(subscribers.map((s) => s._id));
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...subscribers.map((s) => s._id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const statCardsData = useMemo(
    () => [
      {
        label: 'Total Subscribers',
        value: stats.total,
        icon: HiOutlineMail,
        color: 'bronze',
        onClick: () => {
          setStatusFilter('all');
          setCurrentPage(1);
        },
        active: statusFilter === 'all',
      },
      {
        label: 'Subscribed',
        value: stats.subscribed,
        icon: HiOutlineCheckCircle,
        color: 'green',
        onClick: () => {
          setStatusFilter('subscribed');
          setCurrentPage(1);
        },
        active: statusFilter === 'subscribed',
      },
      {
        label: 'Unsubscribed',
        value: stats.unsubscribed,
        icon: HiOutlineBan,
        color: 'rose',
        onClick: () => {
          setStatusFilter('unsubscribed');
          setCurrentPage(1);
        },
        active: statusFilter === 'unsubscribed',
      },
      {
        label: 'Last 30 Days',
        value: stats.recent30Days,
        icon: HiOutlineCalendar,
        color: 'blue',
      },
    ],
    [stats, statusFilter]
  );

  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Newsletter Subscribers"
        subtitle="Manage storefront email & WhatsApp subscribers, signup sources, and welcome coupons"
        onAdd={handleOpenAdd}
        addLabel="Add Subscriber"
        extraActions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 h-9 sm:h-[42px] px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <HiOutlineDownload className="w-4 h-4 text-[#8b6f4e]" />
              <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center justify-center w-9 h-9 sm:w-[42px] sm:h-[42px] rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
              title="Refresh subscribers"
            >
              <HiOutlineRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        }
      />

      <StatCards cards={statCardsData} />

      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs p-3 sm:p-4 space-y-3">
        <SearchFilterBar
          search={search}
          onSearchChange={setSearch}
          placeholder="Search by email, WhatsApp, name, or coupon..."
          extraActions={
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              {/* Status Filter Pills */}
              <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50/70 p-1">
                {STATUS_TABS.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => {
                        setStatusFilter(tab.value);
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Source Filter */}
              <div className="w-36">
                <Dropdown
                  value={sourceFilter}
                  onChange={(val) => {
                    setSourceFilter(val);
                    setCurrentPage(1);
                  }}
                  options={SOURCE_FILTER_OPTIONS}
                  buttonClassName="w-full h-[38px] px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 flex items-center justify-between cursor-pointer"
                />
              </div>

              {/* Bulk Delete */}
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={selectedIds.length === 0}
                className={`inline-flex items-center gap-1.5 h-[38px] px-3 rounded-xl text-xs font-semibold border transition-all ${
                  selectedIds.length > 0
                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer'
                    : 'border-stone-200 bg-stone-50 text-stone-300 cursor-not-allowed'
                }`}
              >
                <HiOutlineTrash className="w-4 h-4" />
                <span>Delete{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
              </button>
            </div>
          }
        />

        {/* Mobile Cards */}
        <MobileGridList
          items={subscribers}
          loading={loading}
          isEmpty={subscribers.length === 0}
          emptyText="No newsletter subscribers found"
          showSelectAll={subscribers.length > 0}
          allSelected={allOnPageSelected}
          onSelectAll={toggleSelectAll}
          renderCard={(sub, idx) => {
            const srNo = (currentPage - 1) * pageSize + idx + 1;
            const waText = formatWhatsApp(sub.whatsapp);
            const isSelected = selectedIds.includes(sub._id);
            return (
              <div
                key={sub._id}
                className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectRow(sub._id)}
                      className="mt-1 w-3.5 h-3.5 rounded border-stone-300 accent-[#8b6f4e] cursor-pointer"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {sub.name || sub.email || waText || 'Subscriber'}
                      </p>
                      {sub.email && (
                        <p className="text-[11px] text-stone-600 truncate">{sub.email}</p>
                      )}
                      {waText && (
                        <p className="text-[11px] text-emerald-700 flex items-center gap-1 mt-0.5">
                          <FaWhatsapp className="w-3 h-3 shrink-0" />
                          <span>{waText}</span>
                        </p>
                      )}
                      <p className="text-[10px] text-stone-400 mt-0.5">
                        #{srNo} · {formatDate(sub.subscribedAt || sub.meta?.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <EditActionButton onClick={() => handleOpenEdit(sub)} />
                    <DeleteActionButton onClick={() => handleDelete(sub)} />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-stone-100 text-stone-700">
                      {sub.source || 'footer'}
                    </span>
                    {sub.welcomeCouponCode && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
                        <HiOutlineTicket className="w-3 h-3" />
                        {sub.welcomeCouponCode}
                      </span>
                    )}
                  </div>
                  <ToggleSwitch
                    checked={sub.status === 'subscribed'}
                    onChange={() => handleToggleStatus(sub)}
                    size="sm"
                    ariaLabel={`Toggle status for ${sub.email || sub.name || 'subscriber'}`}
                  />
                </div>
              </div>
            );
          }}
        />

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-stone-200/80">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 px-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    className="w-3.5 h-3.5 rounded border-stone-300 accent-[#8b6f4e] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3 text-center w-16 whitespace-nowrap">Sr No</th>
                <th className="py-3 px-4 whitespace-nowrap">Subscriber</th>
                <th className="py-3 px-4 whitespace-nowrap">WhatsApp</th>
                <th className="py-3 px-4 whitespace-nowrap">Source</th>
                <th className="py-3 px-4 whitespace-nowrap">Welcome Coupon</th>
                <th className="py-3 px-4 whitespace-nowrap">Subscribed</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs sm:text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-stone-400">
                    Loading subscribers...
                  </td>
                </tr>
              ) : subscribers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-stone-400">
                    No newsletter subscribers found. Click <strong>Add Subscriber</strong> to add one.
                  </td>
                </tr>
              ) : (
                subscribers.map((sub, idx) => {
                  const waText = formatWhatsApp(sub.whatsapp);
                  const isSelected = selectedIds.includes(sub._id);
                  return (
                    <tr
                      key={sub._id}
                      className={`hover:bg-stone-50/70 transition-colors ${
                        isSelected ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      <td className="py-3.5 px-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(sub._id)}
                          className="w-3.5 h-3.5 rounded border-stone-300 accent-[#8b6f4e] cursor-pointer"
                        />
                      </td>
                      <TableSrNo index={idx} currentPage={currentPage} pageSize={pageSize} />
                      <td className="py-3.5 px-4">
                        <div className="min-w-0">
                          {sub.name && (
                            <p className="font-semibold text-stone-900 truncate">{sub.name}</p>
                          )}
                          {sub.email ? (
                            <p className={`truncate ${sub.name ? 'text-xs text-stone-500' : 'font-semibold text-stone-900'}`}>
                              {sub.email}
                            </p>
                          ) : (
                            !sub.name && <span className="text-stone-400 italic">WhatsApp only</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {waText ? (
                          <span className="inline-flex items-center gap-1.5 text-stone-700 font-medium">
                            <FaWhatsapp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{waText}</span>
                          </span>
                        ) : (
                          <span className="text-stone-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide bg-stone-100 text-stone-700 border border-stone-200/70">
                          {sub.source || 'footer'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {sub.welcomeCouponCode ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                            <HiOutlineTicket className="w-3.5 h-3.5 shrink-0" />
                            {sub.welcomeCouponCode}
                          </span>
                        ) : (
                          <span className="text-stone-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 whitespace-nowrap">
                        {formatDate(sub.subscribedAt || sub.meta?.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <ToggleSwitch
                            checked={sub.status === 'subscribed'}
                            onChange={() => handleToggleStatus(sub)}
                            size="sm"
                            ariaLabel={`Set ${sub.email || sub.name || 'subscriber'} ${
                              sub.status === 'subscribed' ? 'unsubscribed' : 'subscribed'
                            }`}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <EditActionButton onClick={() => handleOpenEdit(sub)} />
                          <DeleteActionButton onClick={() => handleDelete(sub)} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalItems > 0 && (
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
        )}
      </div>

      {/* Add / Edit Subscriber Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !submitting && setIsModalOpen(false)}
        title={editingSubscriber ? 'Edit Subscriber' : 'Add Newsletter Subscriber'}
        subtitle="Add an email address and/or WhatsApp number to receive newsletter updates"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-0.5">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Full Name <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Aarav Mehta"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full h-10 px-3 text-xs sm:text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Email Address <span className="text-stone-400 font-normal">(email or WhatsApp required)</span>
            </label>
            <input
              type="email"
              placeholder="e.g. customer@example.com"
              value={formData.email}
              onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              className="w-full h-10 px-3 text-xs sm:text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              WhatsApp Number <span className="text-stone-400 font-normal">(optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="w-32 shrink-0">
                <CountryCodeSelect
                  value={formData.whatsappCountryCode}
                  onChange={(code) =>
                    setFormData((prev) => ({ ...prev, whatsappCountryCode: code }))
                  }
                  buttonClassName="w-full h-10 px-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-800"
                />
              </div>
              <input
                type="tel"
                inputMode="numeric"
                placeholder="e.g. 9876543210"
                value={formData.whatsappNumber}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    whatsappNumber: e.target.value.replace(/[^\d\s-]/g, ''),
                  }))
                }
                className="flex-1 h-10 px-3 text-xs sm:text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Signup Source
            </label>
            <Dropdown
              value={formData.source}
              onChange={(val) => setFormData((prev) => ({ ...prev, source: val }))}
              options={SOURCE_OPTIONS}
              buttonClassName="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-800 flex items-center justify-between cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Welcome Coupon <span className="text-stone-400 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. WELCOME10"
                value={formData.welcomeCouponCode}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    welcomeCouponCode: e.target.value.toUpperCase(),
                  }))
                }
                className="w-full h-10 px-3 text-xs sm:text-sm font-mono uppercase border border-stone-200 rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Subscription Status
              </label>
              <div className="h-10 px-3.5 rounded-xl border border-stone-200 bg-white shadow-2xs flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800 capitalize">
                  {formData.status}
                </span>
                <ToggleSwitch
                  checked={formData.status === 'subscribed'}
                  onChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      status: checked ? 'subscribed' : 'unsubscribed',
                    }))
                  }
                  size="sm"
                  ariaLabel="Subscription Status"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-stone-100">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-5 py-2 text-xs font-bold text-white rounded-xl shadow-xs hover:brightness-95 transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : editingSubscriber
                  ? 'Update Subscriber'
                  : 'Add Subscriber'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
