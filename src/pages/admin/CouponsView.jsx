import { createPortal } from "react-dom";
import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineX,
  HiOutlineTicket,
  HiOutlineRefresh,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Pagination from '../../components/common/Pagination';
import usePagination from '../../hooks/usePagination';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import RowActions from '../../components/common/RowActions';
import TableSrNo from '../../components/common/TableSrNo';
import MobileGridList from '../../components/common/MobileGridList';
import Dropdown from '../../components/common/Dropdown';
import DatePicker from '../../components/common/DatePicker';
import { useAdminPageSize } from '../../utils/adminPagination';
import { toInputDate } from '../../utils/formatters';
import useCategoryLookup from '../../hooks/useCategoryLookup';
import MenuItemSelect from '../../components/common/MenuItemSelect';

export default function CouponsView() {
  const confirm = useConfirm();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [validityTab, setValidityTab] = useState('active');
  const [runningCron, setRunningCron] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields matching screenshot modal
  const [couponCode, setCouponCode] = useState('');
  const [headline, setHeadline] = useState('');
  const [discountType, setDiscountType] = useState('Percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [totalUsageLimit, setTotalUsageLimit] = useState('');
  const [limitPerUser, setLimitPerUser] = useState('1');
  const [categoryId, setCategoryId] = useState('');
  const [menuItemIds, setMenuItemIds] = useState([]);
  const { categories, loading: categoriesLoading } = useCategoryLookup();
  const categorySelectOptions = useMemo(() => {
    return [
      { value: '', label: 'All Categories / None (Optional)' },
      ...(categories || []).map((c) => ({ value: c._id, label: c.name })),
    ];
  }, [categories]);

  // Fetch all coupons
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(null);

  const fetchCoupons = async (page = currentPage, limit = pageSize, validity = validityTab) => {
    try {
      setLoading(true);
      const res = await api.get('/coupons', {
        params: { page, limit, validityStatus: validity },
      });
      const items = res.data?.data?.items || (Array.isArray(res.data?.data) ? res.data.data : []);
      setCoupons(items);
      if (res.data?.pagination?.totalDocs !== undefined) {
        setServerTotal(res.data.pagination.totalDocs);
      }
    } catch (err) {
      console.error('Failed to load coupons:', err);
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons(currentPage, pageSize, validityTab);
  }, [currentPage, pageSize, validityTab]);

  const handleRunCron = async () => {
    const isConfirmed = await confirm({
      title: 'Run Expiry Cron Job',
      message:
        'Do you want to run the expiration cron job now? This will immediately scan all coupons and offers, marking any past their validity date as expired.',
      confirmText: 'Run Cron Now',
      cancelText: 'Cancel',
      type: 'info',
    });

    if (!isConfirmed) return;

    try {
      setRunningCron(true);
      const res = await api.post('/coupons/run-cron');
      const message = res.data?.message || 'Expiry cron ran successfully!';
      toast.success(message, { duration: 4500 });
      await fetchCoupons(currentPage, pageSize, validityTab);
    } catch (err) {
      console.error('Failed to run expiration cron:', err);
      toast.error(
        err.response?.data?.message || 'Failed to run expiration cron. Please try again.'
      );
    } finally {
      setRunningCron(false);
    }
  };

  // Filter coupons by search query
  const filteredCoupons = useMemo(() => {
    if (!search.trim()) return coupons;
    const q = search.toLowerCase();
    return coupons.filter(
      (c) =>
        (c.coupon?.code && c.coupon.code.toLowerCase().includes(q)) ||
        (c.coupon?.description && c.coupon.description.toLowerCase().includes(q))
    );
  }, [coupons, search]);

  const {
    totalItems,
    paginatedItems,
  } = usePagination(filteredCoupons, pageSize, serverTotal);

  // Open modal to add coupon
  const handleOpenAdd = () => {
    setEditingCoupon(null);
    setCouponCode('');
    setHeadline('');
    setDiscountType('Percentage');
    setDiscountValue('');
    setMinOrderAmount('');
    setStartDate('');
    setExpiryDate('');
    setTotalUsageLimit('');
    setLimitPerUser('1');
    setCategoryId('');
    setMenuItemIds([]);
    setIsModalOpen(true);
  };

  // Open modal to edit coupon
  const handleOpenEdit = (c) => {
    setEditingCoupon(c);
    setCouponCode(c.coupon?.code || '');
    setHeadline(c.coupon?.description || '');
    setDiscountType(c.discount?.type || 'Percentage');
    setDiscountValue(
      c.discount?.value !== undefined && c.discount?.value !== null
        ? String(c.discount.value)
        : ''
    );
    setMinOrderAmount(
      c.discount?.minimumOrderAmount !== undefined && c.discount?.minimumOrderAmount !== null
        ? String(c.discount.minimumOrderAmount)
        : ''
    );
    setStartDate(toInputDate(c.validity?.startDate));
    setExpiryDate(toInputDate(c.validity?.endDate));
    setTotalUsageLimit(
      c.usage?.usageLimit !== undefined && c.usage?.usageLimit !== null
        ? String(c.usage.usageLimit)
        : ''
    );
    setLimitPerUser(
      c.usage?.perUserLimit !== undefined && c.usage?.perUserLimit !== null
        ? String(c.usage.perUserLimit)
        : '1'
    );
    setCategoryId(typeof c.categoryId === 'object' ? c.categoryId?._id || '' : c.categoryId || '');
    setMenuItemIds(
      Array.isArray(c.menuItemIds)
        ? c.menuItemIds.map((m) => (typeof m === 'object' ? m?._id : m)).filter(Boolean)
        : []
    );
    setIsModalOpen(true);
  };

  // Delete coupon
  const handleDelete = async (id, code) => {
    const isConfirmed = await confirm({
      title: 'Delete Coupon',
      message: `Are you sure you want to delete coupon "${code}"? This action cannot be undone.`,
      confirmText: 'Delete Coupon',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;
    try {
      await api.delete(`/coupons/${id}`);
      toast.success('Coupon deleted successfully');
      setCoupons((prev) => prev.filter((item) => item._id !== id));
      setSelectedIds((prev) => prev.filter((i) => i !== id));
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete coupon');
    }
  };

  // Selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedItems.map((c) => c._id));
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
      toast.error('Please select coupons to delete');
      return;
    }

    const isConfirmed = await confirm({
      title: 'Delete Selected Coupons',
      message: `Are you sure you want to delete ${count} selected coupon${count > 1 ? 's' : ''}? This action cannot be undone.`,
      confirmText: `Delete (${count})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await api.post('/coupons/bulk-delete', { ids: selectedIds });
      setCoupons((prev) => prev.filter((item) => !selectedIds.includes(item._id)));
      setSelectedIds([]);
      toast.success(`${count} coupon${count > 1 ? 's' : ''} deleted successfully`);
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete coupons');
    }
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }
    if (discountValue === '' || isNaN(Number(discountValue)) || Number(discountValue) < 0) {
      toast.error('Please enter a valid discount value');
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        categoryId: categoryId || null,
        menuItemIds: Array.isArray(menuItemIds) ? menuItemIds.filter(Boolean) : [],
        coupon: {
          code: couponCode.trim().toUpperCase(),
          description: headline.trim(),
        },
        discount: {
          type: discountType,
          value: Number(discountValue),
          minimumOrderAmount: minOrderAmount ? Number(minOrderAmount) : 0,
        },
        validity: {
          startDate: startDate ? new Date(startDate).toISOString() : null,
          endDate: expiryDate ? new Date(expiryDate).toISOString() : null,
        },
        usage: {
          usageLimit: totalUsageLimit ? Number(totalUsageLimit) : null,
          usedCount: editingCoupon?.usage?.usedCount || 0,
          perUserLimit: limitPerUser ? Number(limitPerUser) : 1,
        },
      };

      if (editingCoupon?._id) {
        await api.put(`/coupons/${editingCoupon._id}`, payload);
        toast.success(`Coupon ${payload.coupon.code} updated successfully`);
      } else {
        await api.post('/coupons', payload);
        toast.success(`Coupon ${payload.coupon.code} created successfully`);
      }

      setIsModalOpen(false);
      fetchCoupons();
    } catch (err) {
      console.error('Error saving coupon:', err);
      toast.error(err.response?.data?.message || 'Failed to save coupon');
    } finally {
      setSubmitting(false);
    }
  };

  const percentageCount = coupons.filter((c) => c.discount?.type === 'Percentage').length;
  const fixedCount = coupons.filter((c) => c.discount?.type === 'Fixed').length;
  const activeCount = coupons.filter((c) => c.status === 'active').length || coupons.length;

  const statCardsData = [
    {
      label: 'Total Coupons',
      value: coupons.length,
      icon: HiOutlineTicket,
      color: 'bronze',
    },
    {
      label: 'Percentage Promos',
      value: percentageCount,
      icon: HiOutlinePlus,
      color: 'green',
    },
    {
      label: 'Flat Discount Promos',
      value: fixedCount,
      icon: HiOutlineTicket,
      color: 'peach',
    },
    {
      label: 'Active Campaigns',
      value: activeCount,
      icon: HiOutlineTicket,
      color: 'gold',
    },
  ];

  return (
    <div className="space-y-2">
      {/* ─── Breadcrumb & Header Row ─── */}
      <ModuleHeader
        title="Coupons"
        subtitle="Manage promotional discount codes, validity rules and order promotions."
        onAdd={handleOpenAdd}
        addLabel="Add Coupon"
        extraActions={
          <button
            type="button"
            disabled={runningCron || loading}
            onClick={handleRunCron}
            className="flex items-center gap-2 h-[42px] px-3.5 sm:px-4 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 active:scale-[0.98] text-stone-700 hover:text-stone-900 text-xs sm:text-[13px] font-semibold transition-all shadow-2xs hover:shadow-xs cursor-pointer disabled:opacity-50"
            title="Run cron function to immediately check and expire past offers/coupons"
          >
            <HiOutlineRefresh className={`w-4 h-4 text-[#8b6f4e] ${runningCron ? 'animate-spin' : ''}`} />
            <span>{runningCron ? 'Running Cron...' : 'Run Expiry Cron'}</span>
          </button>
        }
        exportData={coupons}
        exportFileName="coupons_export"
      />

      {/* ─── 4 Stat Cards Row ─── */}
      <StatCards cards={statCardsData} />

      <div className="flex items-center gap-2 border-b border-stone-200">
        {[
          { value: 'active', label: 'Active Coupons' },
          { value: 'expired', label: 'Expired Coupons' },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setValidityTab(tab.value);
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            className={`-mb-px border-b-2 px-4 py-2 text-xs font-semibold transition-colors ${validityTab === tab.value
                ? 'border-[#8f6d43] text-[#8f6d43]'
                : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            aria-current={validityTab === tab.value ? 'page' : undefined}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── Search & Filter Bar ─── */}
      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        placeholder="Search coupons by code or description..."
        resultCount={serverTotal ?? totalItems}
        extraActions={
          <button
            type="button"
            onClick={handleBulkDelete}
            className={`flex items-center gap-2 h-[42px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold transition-all border shadow-2xs cursor-pointer ${selectedIds.length > 0
                ? 'bg-[#fef2f2] text-[#ef4444] border-[#fee2e2] hover:bg-[#fee2e2] hover:border-[#fca5a5] active:scale-95 ring-1 ring-red-200/50'
                : 'bg-white text-stone-400 border-stone-200/90 hover:text-stone-600 hover:bg-stone-50'
              }`}
            title={
              selectedIds.length > 0
                ? `Delete ${selectedIds.length} selected coupon${selectedIds.length > 1 ? 's' : ''}`
                : 'Select coupons to delete'
            }
          >
            <HiOutlineTrash className="w-3.5 h-3.5 stroke-2 text-[#d93025]" />
            <span>{selectedIds.length > 0 ? `Delete (${selectedIds.length})` : 'Delete'}</span>
          </button>
        }
      />

      {/* ─── Coupons Table Card (Mobile Grid + Desktop Table) ─── */}
      <div className="bg-white rounded-lg border border-stone-200/90 shadow-2xs overflow-hidden">
        <MobileGridList
          loading={loading}
          loadingText="Loading promotional coupons..."
          isEmpty={filteredCoupons.length === 0}
          emptyText="No promotional coupons found."
          items={paginatedItems}
          showSelectAll
          allSelected={
            paginatedItems.length > 0 &&
            paginatedItems.every((c) => selectedIds.includes(c._id))
          }
          onSelectAll={handleSelectAll}
          renderCard={(c, idx) => {
            const isPercentage = c.discount?.type === 'Percentage';
            const discountVal = c.discount?.value ?? 0;
            const formattedDiscount = isPercentage
              ? `${discountVal}% OFF`
              : `₹${Number(discountVal).toLocaleString('en-IN')} OFF`;
            const formattedExpiryDate = c.validity?.endDate
              ? new Date(c.validity.endDate).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
              : 'No Expiry';
            const srNo = (currentPage - 1) * pageSize + idx + 1;

            return (
              <div
                key={c._id}
                onClick={() => handleOpenEdit(c)}
                className="rounded-xl border border-stone-200/90 hover:border-stone-300 p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(c._id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handleSelectItem(c._id)}
                      className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer shrink-0"
                    />
                    <span className="p-1.5 rounded bg-[#faf5ee] text-[#8f6d43] border border-[#e8d9c2] shrink-0">
                      <HiOutlineTicket className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-xs text-stone-900 truncate">{c.coupon?.code}</p>
                      <p className="text-[10px] font-medium text-stone-400">#{srNo}</p>
                    </div>
                  </div>

                  <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                    <RowActions
                      record={c}
                      onEdit={() => handleOpenEdit(c)}
                      onDelete={() => handleDelete(c._id, c.coupon?.code)}
                    />
                  </div>
                </div>

                {c.coupon?.description && (
                  <p className="text-xs text-stone-600 line-clamp-2">{c.coupon.description}</p>
                )}

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 text-[11px]">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Discount</p>
                    <p className="font-bold text-[#8f6d43] mt-0.5 truncate">{formattedDiscount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Min Order</p>
                    <p className="font-semibold text-stone-800 mt-0.5">
                      {c.discount?.minimumOrderAmount > 0
                        ? `₹${Number(c.discount.minimumOrderAmount).toLocaleString('en-IN')}`
                        : '₹0'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Expires</p>
                    <p className="font-medium text-stone-600 mt-0.5 truncate">{formattedExpiryDate}</p>
                  </div>
                </div>
              </div>
            );
          }}
        />

        {/* Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-1 w-8">
                  <input
                    type="checkbox"
                    checked={
                      paginatedItems.length > 0 &&
                      paginatedItems.every((c) => selectedIds.includes(c._id))
                    }
                    onChange={handleSelectAll}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2 text-center w-12 whitespace-nowrap">SR NO</th>
                <th className="py-3 px-3 whitespace-nowrap">COUPON CODE</th>
                <th className="py-3 px-3 whitespace-nowrap">HEADLINE / DESC</th>
                <th className="py-3 px-3 whitespace-nowrap">DISCOUNT</th>
                <th className="py-3 px-3 whitespace-nowrap">MIN ORDER</th>
                <th className="py-3 px-3 whitespace-nowrap">VALIDITY</th>
                <th className="py-3 px-3 whitespace-nowrap">USAGE</th>
                <th className="py-3 pr-4 pl-2 whitespace-nowrap text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs text-stone-700">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-stone-400">
                    Loading promotional coupons...
                  </td>
                </tr>
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-stone-400">
                    No promotional coupons found.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((c, idx) => {
                  const isPercentage = c.discount?.type === 'Percentage';
                  const discountVal = c.discount?.value ?? 0;
                  const formattedDiscount = isPercentage
                    ? `${discountVal}% OFF`
                    : `₹${Number(discountVal).toLocaleString('en-IN')} OFF`;

                  const formattedStartDate = c.validity?.startDate
                    ? new Date(c.validity.startDate).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                    : 'Anytime';

                  const formattedExpiryDate = c.validity?.endDate
                    ? new Date(c.validity.endDate).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                    : 'No Expiry';

                  return (
                    <tr
                      key={c._id}
                      onClick={() => handleOpenEdit(c)}
                      className="hover:bg-[#faf7f2] transition-colors cursor-pointer group"
                    >
                      <td className="py-2.5 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c._id)}
                          onChange={() => handleSelectItem(c._id)}
                          className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                        />
                      </td>

                      {/* Sr No */}
                      <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} />
                      {/* Coupon Code */}
                      <td className="py-2.5 px-3 whitespace-nowrap font-bold tracking-wider text-stone-900">
                        <div className="flex items-center gap-1.5">
                          <span className="p-1 rounded bg-[#faf5ee] text-[#8f6d43] border border-[#e8d9c2]">
                            <HiOutlineTicket className="w-3 h-3" />
                          </span>
                          <span className="font-mono text-xs">{c.coupon?.code}</span>
                        </div>
                      </td>

                      {/* Headline / Desc */}
                      <td className="py-2.5 px-3 text-stone-600 max-w-xs truncate text-xs">
                        {c.coupon?.description || '—'}
                      </td>

                      {/* Discount - Sleek Luxury Pill with zero wrapping */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap bg-[#faf5ee] text-[#8f6d43] border border-[#e8d9c2] shadow-2xs">
                          {formattedDiscount}
                        </span>
                      </td>

                      {/* Min Order */}
                      <td className="py-2.5 px-3 whitespace-nowrap font-medium text-stone-800 text-xs">
                        {c.discount?.minimumOrderAmount > 0
                          ? `₹${Number(c.discount.minimumOrderAmount).toLocaleString('en-IN')}`
                          : '₹0'}
                      </td>

                      {/* Validity */}
                      <td className="py-2.5 px-3 text-stone-500 whitespace-nowrap">
                        <div className="text-[10px] whitespace-nowrap">
                          <span>{formattedStartDate}</span>
                          <span className="text-stone-300 mx-1">→</span>
                          <span className="font-medium text-stone-700">{formattedExpiryDate}</span>
                        </div>
                      </td>

                      {/* Usage */}
                      <td className="py-2.5 px-3 whitespace-nowrap text-stone-600 text-xs">
                        <span className="font-medium">{c.usage?.usedCount || 0}</span>
                        <span className="text-stone-400">
                          {' / '}
                          {c.usage?.usageLimit ? c.usage.usageLimit : '∞'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 pr-4 pl-2 text-right whitespace-nowrap">
                        <RowActions
                          record={c}
                          onView={() => handleOpenEdit(c)}
                          onEdit={() => handleOpenEdit(c)}
                          onDelete={() => handleDelete(c._id, c.coupon?.code)}
                          viewTitle="View/Edit Coupon"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Luxury Common Pagination */}
        <Pagination
          currentPage={currentPage}
          totalItems={serverTotal ?? totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          itemLabel="coupons"
        />
      </div>

      {/* ─── Add / Edit Coupon Modal (Matches Screenshot Exactly) ─── */}
      {isModalOpen && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full p-5 sm:p-8 shadow-2xl border border-stone-200/90 space-y-5 sm:space-y-6 animate-scaleUp max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-lg tracking-tight">
                {editingCoupon ? 'Edit Coupon' : 'Add Coupon'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded-lg transition-colors cursor-pointer"
              >
                <HiOutlineX className="w-5 h-5 stroke-[2]" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Row 1: Coupon Code & Headline/Desc */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Coupon Code <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. WELCOME10"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium tracking-wider uppercase text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Headline / Description
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Special festive discount"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>
              </div>

              {/* Row 2: Category & Menu Items */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Category <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <Dropdown
                    value={categoryId}
                    onChange={(value) => {
                      if (value !== categoryId) {
                        setMenuItemIds([]);
                      }
                      setCategoryId(value);
                    }}
                    options={categorySelectOptions}
                    placeholder={categoriesLoading ? 'Loading categories…' : 'Select a category (optional)'}
                    disabled={categoriesLoading}
                    portal={true}
                    buttonClassName="h-[42px] w-full rounded-xl text-xs sm:text-[13px] font-medium border border-[#d6cfc2] hover:border-[#bdae99]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Menu Items <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <MenuItemSelect
                    key={categoryId || 'all'}
                    categoryId={categoryId}
                    value={menuItemIds}
                    onChange={setMenuItemIds}
                    placeholder="Select menu items"
                  />
                </div>
              </div>

              {/* Row 3: Discount Type & Discount Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Discount Type <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <Dropdown
                    value={discountType}
                    onChange={(val) => setDiscountType(val)}
                    options={[
                      { value: 'Percentage', label: 'Percentage %' },
                      { value: 'Fixed', label: 'Fixed Amount (₹)' },
                    ]}
                    portal={true}
                    buttonClassName="h-10 rounded-xl text-xs sm:text-[13px] font-medium border border-[#d6cfc2] hover:border-[#bdae99]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Discount Value <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder="e.g. 10 or 500"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>
              </div>

              {/* Row 3: Minimum Order Amount */}
              <div>
                <label className="block text-xs font-bold text-stone-900 mb-1.5">
                  Min Order Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                />
              </div>

              {/* Row 4: Start Date & Expiry Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Start Date
                  </label>
                  <DatePicker
                    value={startDate}
                    onChange={(val) => setStartDate(val)}
                    direction="up"
                    placeholder="Select start date"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Expiry Date
                  </label>
                  <DatePicker
                    value={expiryDate}
                    onChange={(val) => setExpiryDate(val)}
                    direction="up"
                    minDate={startDate}
                    placeholder="Select expiry date"
                  />
                </div>
              </div>

              {/* Row 5: Total Usage Limit & Limit Per User */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Total Usage Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={totalUsageLimit}
                    onChange={(e) => setTotalUsageLimit(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Limit Per User
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={limitPerUser}
                    onChange={(e) => setLimitPerUser(e.target.value)}
                    placeholder="1"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>
              </div>

              {/* Modal Footer Actions (Matches Screenshot) */}
              <div className="pt-4 flex items-center justify-between gap-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-1/2 h-11 border border-stone-300 hover:bg-stone-50 text-stone-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-1/2 h-11 bg-[#8f6d43] hover:bg-[#7b5b33] text-white text-xs font-semibold rounded-lg transition-colors shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingCoupon ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>, document.body)
      )}
    </div>
  );
}
