import { createPortal } from 'react-dom';
import { useCallback, useEffect, useState } from 'react';
import {
  HiOutlineCheckCircle,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineClock,
  HiOutlineExternalLink,
  HiOutlineEye,
  HiOutlineRefresh,
  HiOutlineTrash,
  HiOutlineTruck,
  HiOutlineX,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import OrderDetailsModal, { getOrderItemThumb } from '../../components/orders/OrderDetailsModal';
import { openProductPreview } from '../../utils/productPreview';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import Dropdown from '../../components/common/Dropdown';
import TableSrNo from '../../components/common/TableSrNo';
import MobileGridList from '../../components/common/MobileGridList';
import RowActions from '../../components/common/RowActions';
import Pagination from '../../components/common/Pagination';
import { useConfirm } from '../../contexts/ConfirmContext';
import { useAdminPageSize } from '../../utils/adminPagination';
import { formatDateParts } from '../../utils/formatters';
import { handleDeleteError } from '../../utils/deleteErrorPopup';

const RETURN_STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'requested', label: 'Requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'received', label: 'Received' },
  { value: 'inspected', label: 'Inspected' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const RETURN_EDIT_STATUS_OPTIONS = RETURN_STATUS_OPTIONS.filter((o) => o.value !== 'all');

const REFUND_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'processed', label: 'Processed' },
  { value: 'failed', label: 'Failed' },
  { value: 'not_applicable', label: 'Not Applicable' },
];

const STATUS_BADGE_MAP = {
  requested: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-sky-50 text-sky-800 border-sky-200',
  pickup_scheduled: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  in_transit: 'bg-blue-50 text-blue-800 border-blue-200',
  received: 'bg-teal-50 text-teal-800 border-teal-200',
  inspected: 'bg-purple-50 text-purple-800 border-purple-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-stone-100 text-stone-600 border-stone-200',
};

const formatReturnStatusLabel = (status = 'requested') =>
  String(status)
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export default function ReturnsView() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [totalDocs, setTotalDocs] = useState(0);
  const [selectedIds, setSelectedIds] = useState([]);

  // Detail / Status Edit Modal
  const [activeReturn, setActiveReturn] = useState(null);
  const [editStatus, setEditStatus] = useState('requested');
  const [editRefundStatus, setEditRefundStatus] = useState('pending');
  const [editAdminNotes, setEditAdminNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Create Return Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    orderId: '',
    reason: '',
    refundAmount: '',
    adminNotes: '',
  });
  const [creating, setCreating] = useState(false);

  // Image Lightbox Preview & Order Details state
  const [previewImages, setPreviewImages] = useState([]);
  const [previewImageIdx, setPreviewImageIdx] = useState(-1);
  const [viewingOrder, setViewingOrder] = useState(null);
  const [loadingOrderDetails, setLoadingOrderDetails] = useState(false);

  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: pageSize,
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const res = await api.get('/returns', { params });
      const list = res.data?.data?.items || res.data?.data || [];
      setItems(Array.isArray(list) ? list : []);
      const total = res.data?.pagination?.totalDocs ?? res.data?.data?.pagination?.totalDocs ?? list.length;
      setTotalDocs(Number(total) || 0);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load returns');
      setItems([]);
      setTotalDocs(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter, search]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  useEffect(() => {
    setSelectedIds([]);
  }, [currentPage, pageSize, statusFilter, search]);

  const openManageModal = (item) => {
    setActiveReturn(item);
    setEditStatus(item.status || 'requested');
    setEditRefundStatus(item.refund?.status || 'pending');
    setEditAdminNotes(item.adminNotes || '');
  };

  const openImagePreview = (imagesList, idx) => {
    const urls = (Array.isArray(imagesList) ? imagesList : [])
      .map((img) => (typeof img === 'string' ? img : img?.url))
      .filter(Boolean);
    if (urls.length === 0) return;
    setPreviewImages(urls);
    setPreviewImageIdx(Math.min(Math.max(0, idx), urls.length - 1));
  };

  const closeImagePreview = () => {
    setPreviewImages([]);
    setPreviewImageIdx(-1);
  };

  const handleOpenOrderDetails = async (returnItem) => {
    const orderRef = returnItem?.orderId;
    const orderId = typeof orderRef === 'object' ? (orderRef?._id || orderRef?.id) : orderRef;
    if (!orderId) {
      toast.error('Linked order record not found');
      return;
    }

    try {
      setLoadingOrderDetails(true);
      const res = await api.get(`/orders/${orderId}`);
      const fullOrder = res.data?.data || res.data?.order || res.data;
      if (fullOrder && (fullOrder._id || fullOrder.orderNumber)) {
        setViewingOrder(fullOrder);
      } else if (orderRef && typeof orderRef === 'object') {
        setViewingOrder(orderRef);
      } else {
        toast.error('Could not load order details');
      }
    } catch (err) {
      if (orderRef && typeof orderRef === 'object' && orderRef.orderNumber) {
        setViewingOrder(orderRef);
      } else {
        toast.error(err.response?.data?.message || 'Failed to load order details');
      }
    } finally {
      setLoadingOrderDetails(false);
    }
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!activeReturn?._id) return;
    try {
      setSavingStatus(true);
      await api.patch(`/returns/${activeReturn._id}/status`, {
        status: editStatus,
        refundStatus: editRefundStatus,
        adminNotes: editAdminNotes,
      });
      toast.success('Return request updated');
      setActiveReturn(null);
      await fetchReturns();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update return status');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleCreateReturn = async (e) => {
    e.preventDefault();
    if (!createForm.orderId.trim()) {
      toast.error('Please enter a valid Order ID');
      return;
    }
    try {
      setCreating(true);
      const payload = {
        orderId: createForm.orderId.trim(),
        reason: createForm.reason.trim() || 'Admin initiated return request',
        adminNotes: createForm.adminNotes.trim(),
      };
      if (createForm.refundAmount !== '' && Number.isFinite(Number(createForm.refundAmount))) {
        payload.refundAmount = Number(createForm.refundAmount);
      }
      await api.post('/returns', payload);
      toast.success('Return request created');
      setIsCreateOpen(false);
      setCreateForm({ orderId: '', reason: '', refundAmount: '', adminNotes: '' });
      setCurrentPage(1);
      await fetchReturns();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create return request');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (item) => {
    const id = item?._id || item?.id || item;
    if (!id) return;
    const ok = await confirm({
      title: 'Delete Return Request',
      message: `Delete return ${item?.returnNumber || id}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await api.delete(`/returns/${id}`);
      toast.success('Return deleted successfully');
      await fetchReturns();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete return');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) {
      toast.error('Please select return records to delete');
      return;
    }
    const ok = await confirm({
      title: 'Delete Selected Returns',
      message: `Delete ${selectedIds.length} selected return record${selectedIds.length > 1 ? 's' : ''}?`,
      confirmText: `Delete (${selectedIds.length})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await api.post('/returns/bulk-delete', { ids: selectedIds });
      toast.success(`${selectedIds.length} return(s) deleted`);
      setSelectedIds([]);
      await fetchReturns();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete selected returns');
    }
  };

  const allSelected = items.length > 0 && items.every((r) => selectedIds.includes(r._id));
  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? [] : items.map((r) => r._id));
  };
  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pendingCount = items.filter((r) => r.status === 'requested').length;
  const activePickupCount = items.filter((r) => ['approved', 'pickup_scheduled', 'in_transit'].includes(r.status)).length;
  const completedCount = items.filter((r) => r.status === 'completed').length;

  const statCards = [
    { label: 'Total Returns', value: totalDocs, icon: HiOutlineRefresh, color: 'bronze' },
    { label: 'New Requests (Page)', value: pendingCount, icon: HiOutlineClock, color: 'peach' },
    { label: 'In Progress (Page)', value: activePickupCount, icon: HiOutlineTruck, color: 'gold' },
    { label: 'Completed (Page)', value: completedCount, icon: HiOutlineCheckCircle, color: 'green' },
  ];

  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Returns & Exchanges"
        subtitle="Review customer return requests, coordinate pickups, and manage refund statuses."
        onAdd={() => setIsCreateOpen(true)}
        addLabel="Create Return"
      />

      <StatCards cards={statCards} />

      <SearchFilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setCurrentPage(1);
        }}
        placeholder="Search by return #, order #, customer name, phone or AWB..."
        resultCount={totalDocs}
        extraActions={
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Dropdown
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
              options={RETURN_STATUS_OPTIONS}
              size="md"
              className="flex-1 sm:flex-none sm:!w-44"
              buttonClassName="h-[42px] px-3.5 text-xs font-medium bg-white border border-stone-200 rounded-xl shadow-2xs text-stone-700"
            />
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={selectedIds.length === 0}
              className={`inline-flex items-center gap-1.5 h-[42px] px-3.5 rounded-xl border text-xs font-semibold transition-all shrink-0 whitespace-nowrap ${
                selectedIds.length > 0
                  ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer'
                  : 'bg-white border-stone-200 text-stone-400 opacity-70 cursor-not-allowed'
              }`}
            >
              <HiOutlineTrash className="w-4 h-4" />
              <span>{selectedIds.length > 0 ? `Delete (${selectedIds.length})` : 'Delete'}</span>
            </button>
          </div>
        }
      />

      <div className="bg-white rounded-xl border border-stone-200/90 shadow-2xs overflow-hidden">
        <MobileGridList
          isEmpty={!loading && items.length === 0}
          emptyText="No return requests found."
          items={items}
          showSelectAll
          allSelected={allSelected}
          onToggleSelectAll={toggleSelectAll}
          renderCard={(row, idx) => {
            const { date } = formatDateParts(row.meta?.createdAt || row.createdAt);
            const customerName = `${row.customer?.firstName || ''} ${row.customer?.lastName || ''}`.trim() || 'Customer';
            return (
              <div
                key={row._id}
                onClick={() => openManageModal(row)}
                className="rounded-xl border border-stone-200/90 p-3.5 bg-white shadow-2xs space-y-2 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(row._id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleSelectOne(row._id)}
                      className="mt-0.5 w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e]"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 text-xs truncate">
                        {row.returnNumber} · {row.orderNumber}
                      </p>
                      <p className="text-[11px] text-stone-500 truncate">
                        #{(currentPage - 1) * pageSize + idx + 1} · {customerName}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                      STATUS_BADGE_MAP[row.status] || STATUS_BADGE_MAP.requested
                    }`}
                  >
                    {formatReturnStatusLabel(row.status)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-[11px]" onClick={(e) => e.stopPropagation()}>
                  <span className="text-stone-500">
                    Refund: <strong>₹{Number(row.refund?.amount || 0).toLocaleString('en-IN')}</strong> · {date}
                  </span>
                  <RowActions
                    record={row}
                    onView={() => openManageModal(row)}
                    onEdit={() => openManageModal(row)}
                    onDelete={() => handleDelete(row)}
                  />
                </div>
              </div>
            );
          }}
        />

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all returns"
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2 text-center w-12">SR NO</th>
                <th className="py-3 px-4">Return / Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Refund</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right pr-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-10 text-center text-stone-400">
                    Loading return requests...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-stone-400">
                    No return requests found.
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => {
                  const { date, time } = formatDateParts(row.meta?.createdAt || row.createdAt);
                  const customerName = `${row.customer?.firstName || ''} ${row.customer?.lastName || ''}`.trim() || 'Customer';
                  return (
                    <tr
                      key={row._id}
                      onClick={() => openManageModal(row)}
                      className="hover:bg-[#faf7f2] transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row._id)}
                          onChange={() => toggleSelectOne(row._id)}
                          className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] cursor-pointer"
                        />
                      </td>
                      <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} />
                      <td className="py-3 px-4">
                        <p className="font-semibold text-stone-900">{row.returnNumber}</p>
                        <p className="font-mono text-[11px] text-stone-400">{row.orderNumber}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-stone-800">{customerName}</p>
                        <p className="text-[11px] text-stone-400">{row.customer?.phone || row.customer?.email || '—'}</p>
                      </td>
                      <td className="py-3 px-4 max-w-[220px]">
                        <p className="truncate text-stone-600" title={row.reason}>{row.reason || '—'}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-stone-900">
                          ₹{Number(row.refund?.amount || 0).toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] uppercase text-stone-400">{row.refund?.status || 'pending'}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            STATUS_BADGE_MAP[row.status] || STATUS_BADGE_MAP.requested
                          }`}
                        >
                          {formatReturnStatusLabel(row.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="text-xs text-stone-800">{date}</p>
                        <p className="text-[10px] text-stone-400">{time}</p>
                      </td>
                      <td className="py-3 px-4 text-right pr-5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <RowActions
                          record={row}
                          onView={() => openManageModal(row)}
                          onEdit={() => openManageModal(row)}
                          onDelete={() => handleDelete(row)}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalDocs > 0 && (
          <div className="border-t border-stone-200 px-4 py-3 bg-stone-50/60">
            <Pagination
              currentPage={currentPage}
              totalItems={totalDocs}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
              itemLabel="returns"
            />
          </div>
        )}
      </div>

      {/* View & Update Status Modal */}
      {activeReturn &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs" onClick={() => setActiveReturn(null)}>
            <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-stone-200 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-stone-900">{activeReturn.returnNumber}</h3>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {formatDateParts(activeReturn.meta?.createdAt || activeReturn.createdAt).date}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenOrderDetails(activeReturn)}
                    disabled={loadingOrderDetails}
                    title="Open full order details"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2d3bd] bg-[#faf5ed] px-2.5 py-1.5 text-xs font-semibold text-[#8b6f4e] hover:bg-[#f3e9d8] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <HiOutlineEye className="w-3.5 h-3.5" />
                    <span>
                      {loadingOrderDetails
                        ? 'Loading Order...'
                        : `Order ${activeReturn.orderNumber || activeReturn.orderId?.orderNumber || ''}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveReturn(null)}
                    className="w-8 h-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-400 hover:text-stone-700 shrink-0 cursor-pointer"
                  >
                    <HiOutlineX className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-3.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Customer &amp; Return Reason</p>
                  <p>
                    <strong>Customer:</strong>{' '}
                    {`${activeReturn.customer?.firstName || ''} ${activeReturn.customer?.lastName || ''}`.trim() || 'Customer'}{' '}
                    ({activeReturn.customer?.phone || '—'})
                  </p>
                  <p>
                    <strong>Reason:</strong> {activeReturn.reason || '—'}
                  </p>
                  <p>
                    <strong>Refund Amount:</strong>{' '}
                    <span className="font-bold text-[#8b6f4e]">
                      ₹{Number(activeReturn.refund?.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-3.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Pickup Address</p>
                  <p className="text-stone-700 leading-relaxed">
                    {[
                      activeReturn.pickupAddress?.addressLine,
                      activeReturn.pickupAddress?.city,
                      activeReturn.pickupAddress?.state,
                      activeReturn.pickupAddress?.postalCode,
                    ]
                      .filter(Boolean)
                      .join(', ') || '—'}
                  </p>
                </div>
              </div>

              {/* Returned Items with Product Image & Details */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Returned Items ({(activeReturn.items || []).length})
                </p>
                <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 bg-white overflow-hidden">
                  {(activeReturn.items || []).length === 0 ? (
                    <div className="p-3.5 text-xs text-stone-400">No items attached to this return request.</div>
                  ) : (
                    (activeReturn.items || []).map((it, idx) => {
                      const orderItems = Array.isArray(activeReturn.orderId?.items)
                        ? activeReturn.orderId.items
                        : [];
                      const prodDoc =
                        it?.productId && typeof it.productId === 'object' ? it.productId : null;
                      const prodId = String(prodDoc?._id || it?.productId || '').trim();
                      const matchedOrderItem =
                        orderItems.find((oi) => {
                          const oiId = String(oi?.refId?._id || oi?.refId || '').trim();
                          if (prodId && oiId && oiId === prodId) return true;
                          return Boolean(it?.sku && oi?.sku && String(oi.sku).trim() === String(it.sku).trim());
                        }) || null;

                      const refDoc = prodDoc || (matchedOrderItem?.refId && typeof matchedOrderItem.refId === 'object' ? matchedOrderItem.refId : null);
                      const merged = { ...(matchedOrderItem || {}), ...it, refId: refDoc };
                      const thumbUrl = getOrderItemThumb(merged);
                      const sku = it.sku || matchedOrderItem?.sku || refDoc?.basicInfo?.sku || refDoc?.sku || '';
                      const title = it.title || matchedOrderItem?.title || refDoc?.basicInfo?.title || 'Jewellery Item';
                      const qty = Number(it.quantity) || 1;
                      const itemPrice = Number(it.price || matchedOrderItem?.price || 0) * qty;
                      const selectedMetal = matchedOrderItem?.selectedMetal || '';
                      const selectedSize = matchedOrderItem?.selectedSize || '';
                      const previewTarget = refDoc
                        ? {
                            ...refDoc,
                            title: refDoc.basicInfo?.title || title,
                            slug: refDoc.basicInfo?.slug || refDoc.slug,
                          }
                        : {
                            _id: prodId || matchedOrderItem?.refId || it._id,
                            title,
                            sku,
                          };

                      return (
                        <div
                          key={it._id || idx}
                          onClick={() => openProductPreview(previewTarget)}
                          title="Open product on storefront"
                          className="group p-3.5 flex items-center gap-3.5 hover:bg-stone-50/80 transition-colors cursor-pointer"
                        >
                          <div className="w-16 h-16 rounded-xl bg-[#faf6f0] border border-stone-200/80 p-1 overflow-hidden flex items-center justify-center shrink-0">
                            {thumbUrl ? (
                              <img src={thumbUrl} alt={title} className="w-full h-full object-contain rounded-lg" />
                            ) : (
                              <span className="text-lg">💍</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-stone-900 group-hover:text-[#8b6f4e] group-hover:underline text-xs leading-snug line-clamp-2 transition-colors">
                              <span>{title}</span>
                              <HiOutlineExternalLink className="inline-block w-3.5 h-3.5 ml-1.5 -mt-0.5 text-stone-400 group-hover:text-[#8b6f4e]" />
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-stone-600 mt-1.5">
                              {sku && (
                                <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium border border-stone-200/70">
                                  SKU: {sku}
                                </span>
                              )}
                              {selectedMetal && (
                                <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium border border-stone-200/70">
                                  {selectedMetal}
                                </span>
                              )}
                              {selectedSize && (
                                <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium border border-stone-200/70">
                                  Size: {selectedSize}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-md bg-[#faf5ed] text-[#8b6f4e] font-semibold border border-[#e7dac6]">
                                Qty: {qty}
                              </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="block text-[10px] text-stone-400">Item Price</span>
                            <span className="font-bold text-xs sm:text-sm text-[#8b6f4e] tabular-nums">
                              ₹{itemPrice.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {Array.isArray(activeReturn.images) && activeReturn.images.length > 0 && (
                <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-3.5 space-y-2 text-xs">
                  <p className="font-semibold text-stone-800">Customer Uploaded Images:</p>
                  <div className="flex flex-wrap gap-2.5">
                    {activeReturn.images.map((img, idx) => {
                      const imgUrl = typeof img === 'string' ? img : img?.url;
                      if (!imgUrl) return null;
                      return (
                        <div
                          key={img?.key || imgUrl || idx}
                          className="group relative h-20 w-20 rounded-xl overflow-hidden border border-stone-200 bg-white shadow-2xs"
                        >
                          <img
                            src={imgUrl}
                            alt={`Return photo ${idx + 1}`}
                            onClick={() => openImagePreview(activeReturn.images, idx)}
                            className="h-full w-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-200"
                          />
                          <button
                            type="button"
                            onClick={() => openImagePreview(activeReturn.images, idx)}
                            title="Preview image"
                            className="absolute inset-x-1 bottom-1 inline-flex items-center justify-center gap-1 rounded-md bg-stone-900/80 hover:bg-stone-900 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs transition-colors cursor-pointer"
                          >
                            <HiOutlineEye className="w-3 h-3" />
                            <span>Preview</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveStatus} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">Return Status</label>
                    <Dropdown
                      value={editStatus}
                      onChange={setEditStatus}
                      options={RETURN_EDIT_STATUS_OPTIONS}
                      size="md"
                      buttonClassName="w-full h-10 px-3 text-xs font-medium bg-white border border-stone-200 rounded-xl text-stone-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">Refund Status</label>
                    <Dropdown
                      value={editRefundStatus}
                      onChange={setEditRefundStatus}
                      options={REFUND_STATUS_OPTIONS}
                      size="md"
                      buttonClassName="w-full h-10 px-3 text-xs font-medium bg-white border border-stone-200 rounded-xl text-stone-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">Admin Notes</label>
                  <textarea
                    rows={3}
                    value={editAdminNotes}
                    onChange={(e) => setEditAdminNotes(e.target.value)}
                    placeholder="Inspection outcome, pickup schedule notes, or refund transaction details..."
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setActiveReturn(null)} className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50">
                    Cancel
                  </button>
                  <button type="submit" disabled={savingStatus} className="px-4 py-2 rounded-xl bg-[#8b6f4e] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60">
                    {savingStatus ? 'Saving...' : 'Save Status'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Create Return Modal */}
      {isCreateOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs" onClick={() => setIsCreateOpen(false)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <h3 className="text-base font-bold text-stone-900">Create Return Request</h3>
                <button type="button" onClick={() => setIsCreateOpen(false)} className="w-8 h-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-400 hover:text-stone-700">
                  <HiOutlineX className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateReturn} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Order ID *</label>
                  <input
                    type="text"
                    required
                    value={createForm.orderId}
                    onChange={(e) => setCreateForm((p) => ({ ...p, orderId: e.target.value }))}
                    placeholder="24-char MongoDB Order ID"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Reason</label>
                  <input
                    type="text"
                    value={createForm.reason}
                    onChange={(e) => setCreateForm((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="e.g. Size exchange or transit defect"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Refund Amount Override (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={createForm.refundAmount}
                    onChange={(e) => setCreateForm((p) => ({ ...p, refundAmount: e.target.value }))}
                    placeholder="Optional (defaults to order items total)"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Admin Notes</label>
                  <textarea
                    rows={2}
                    value={createForm.adminNotes}
                    onChange={(e) => setCreateForm((p) => ({ ...p, adminNotes: e.target.value }))}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600">
                    Cancel
                  </button>
                  <button type="submit" disabled={creating} className="px-4 py-2 rounded-xl bg-[#8b6f4e] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60">
                    {creating ? 'Creating...' : 'Create Return'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Customer Return Photo Preview Lightbox */}
      {previewImageIdx >= 0 && previewImages[previewImageIdx] &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-sm"
            onClick={closeImagePreview}
          >
            <div
              className="relative max-w-3xl w-full bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100 bg-stone-50/80">
                <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
                  <span>Customer Return Photo</span>
                  <span className="rounded-full bg-white border border-stone-200 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                    {previewImageIdx + 1} / {previewImages.length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={previewImages[previewImageIdx]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                  >
                    <HiOutlineExternalLink className="w-3.5 h-3.5" />
                    <span>Open Original</span>
                  </a>
                  <button
                    type="button"
                    onClick={closeImagePreview}
                    className="w-8 h-8 rounded-lg border border-stone-200 bg-white flex items-center justify-center text-stone-500 hover:text-stone-800 hover:bg-stone-100 cursor-pointer"
                    aria-label="Close preview"
                  >
                    <HiOutlineX className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative bg-stone-900 flex items-center justify-center min-h-[320px] max-h-[75vh] p-4">
                <img
                  src={previewImages[previewImageIdx]}
                  alt={`Return preview ${previewImageIdx + 1}`}
                  className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg"
                />
                {previewImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImageIdx((i) => (i - 1 + previewImages.length) % previewImages.length)
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-stone-800 shadow-lg flex items-center justify-center cursor-pointer"
                      aria-label="Previous photo"
                    >
                      <HiOutlineChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewImageIdx((i) => (i + 1) % previewImages.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-stone-800 shadow-lg flex items-center justify-center cursor-pointer"
                      aria-label="Next photo"
                    >
                      <HiOutlineChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Shared Order Details Modal */}
      <OrderDetailsModal
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
        onOrderUpdated={(updatedOrder, shouldRefreshOnly) => {
          if (!shouldRefreshOnly && updatedOrder) {
            setViewingOrder(updatedOrder);
          }
          fetchReturns();
        }}
      />
    </div>
  );
}
