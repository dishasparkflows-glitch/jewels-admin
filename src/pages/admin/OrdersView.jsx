import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import api from '../../api/axios';
import { getCachedData, setCachedData, clearRequestCache, isAbortError } from '../../utils/requestCache';
import toast from 'react-hot-toast';
import {
  HiOutlineShoppingBag,
  HiOutlineEye,
  HiOutlineTrash,
  HiOutlineRefresh,
  HiOutlineClock,
  HiOutlineCheck,
  HiOutlineX,
  HiOutlineTruck,
  HiOutlineCheckCircle,
  HiOutlineDocumentDownload,
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineXCircle,
  HiOutlineReply,
  HiOutlineSearch,
} from 'react-icons/hi';
import { ShiprocketDispatchModal, ShiprocketTrackingModal } from '../../components/common/ShiprocketModals';
import OrderDetailsModal, { MarkDeliveredModal } from '../../components/orders/OrderDetailsModal';
import Pagination from '../../components/common/Pagination';
import TableSrNo from '../../components/common/TableSrNo';
import usePagination from '../../hooks/usePagination';
import useDebounce from '../../hooks/useDebounce';
import { useAdminPageSize } from '../../utils/adminPagination';
import { downloadBlob } from '../../utils/fileDownload';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import { useTheme } from '../../contexts/ThemeContext';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import { getMediaUrl } from '../../utils/imageUrl';

const ORDER_TABS = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'returned', label: 'Returned' },
];

const ORDER_STATUS_META = {
  pending: {
    label: 'Pending',
    pill: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  processing: {
    label: 'Processing',
    pill: 'bg-blue-50 text-blue-800 border-blue-200/90',
    dot: 'bg-blue-500',
  },
  accepted: {
    label: 'Accepted',
    pill: 'bg-indigo-50 text-indigo-800 border-indigo-200/90',
    dot: 'bg-indigo-500',
  },
  shipped: {
    label: 'Shipped',
    pill: 'bg-sky-50 text-sky-800 border-sky-200/90',
    dot: 'bg-sky-500',
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    pill: 'bg-purple-50 text-purple-800 border-purple-200/90',
    dot: 'bg-purple-500',
  },
  delivered: {
    label: 'Delivered',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
    dot: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelled',
    pill: 'bg-rose-50 text-rose-800 border-rose-200/90',
    dot: 'bg-rose-500',
  },
  return_requested: {
    label: 'Return Requested',
    pill: 'bg-amber-50 text-amber-800 border-amber-200/90',
    dot: 'bg-amber-500',
  },
  returned: {
    label: 'Returned',
    pill: 'bg-orange-50 text-orange-800 border-orange-200/90',
    dot: 'bg-orange-500',
  },
};

function getOrderStatusMeta(status) {
  const key = String(status || 'pending').toLowerCase();
  return ORDER_STATUS_META[key] || {
    label: key.replace(/_/g, ' '),
    pill: 'bg-stone-100 text-stone-700 border-stone-200',
    dot: 'bg-stone-400',
  };
}

const PAYMENT_STATUS_META = {
  paid: 'text-emerald-700 bg-emerald-50 border-emerald-200/70',
  partially_paid: 'text-amber-700 bg-amber-50 border-amber-200/70',
  refunded: 'text-purple-700 bg-purple-50 border-purple-200/70',
  failed: 'text-rose-700 bg-rose-50 border-rose-200/70',
  pending: 'text-stone-600 bg-stone-100 border-stone-200/80',
};

function getPaymentStatusMeta(status) {
  const key = String(status || 'pending').toLowerCase();
  return {
    label: key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    badgeClass: PAYMENT_STATUS_META[key] || PAYMENT_STATUS_META.pending,
  };
}

function formatPaymentMethod(method) {
  const key = String(method || 'online').toLowerCase();
  return key === 'cod' ? 'COD' : 'Online';
}

function getOrderCustomerName(ord) {
  if (ord?.customer?.firstName) {
    return `${ord.customer.firstName} ${ord.customer.lastName || ''}`.trim();
  }
  return ord?.shippingAddress?.fullName || ord?.shippingAddress?.firstName || 'Customer';
}

function getOrderItemThumbnail(item) {
  const refDoc = item?.refId;
  const colorGroups =
    (Array.isArray(refDoc?.colorImages) && refDoc.colorImages) ||
    (Array.isArray(refDoc?.assets?.colorImages) && refDoc.assets.colorImages) ||
    [];
  const firstColorImage = colorGroups
    .flatMap((group) => (Array.isArray(group?.images) ? group.images : []))
    .find((media) => {
      const url = media?.url || (typeof media === 'string' ? media : '');
      return url && media?.mediaType !== 'video' && !/\.(mp4|webm|mov)(?:[?#]|$)/i.test(url);
    });

  const ornateImage = refDoc?.ornate?.ornateImages?.find?.(
    (img) => img?.url && img?.mediaType !== 'video'
  );

  return getMediaUrl(
    item?.image ||
    item?.thumbnail ||
    firstColorImage?.url ||
    firstColorImage ||
    ornateImage?.url ||
    refDoc?.image?.url ||
    (typeof refDoc?.image === 'string' ? refDoc.image : '') ||
    refDoc?.media?.thumbnail?.url ||
    refDoc?.media ||
    refDoc?.basicInfo?.images?.[0] ||
    ''
  );
}

function formatOrderAmount(amount) {
  return Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export default function OrdersView() {
  const confirm = useConfirm();
  const { companyName } = useTheme();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [orderStatusTab, setOrderStatusTab] = useState('all');
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(null);
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    total: 0,
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  });
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [viewingOrder, setViewingOrder] = useState(null);
  const [rowShiprocketOrder, setRowShiprocketOrder] = useState(null);
  const [updatingOrderStatus, setUpdatingOrderStatus] = useState(false);

  // Shiprocket row states
  const [shiprocketDispatchOpen, setShiprocketDispatchOpen] = useState(false);
  const [shiprocketTrackingOpen, setShiprocketTrackingOpen] = useState(false);
  const [shiprocketTrackingOrderId, setShiprocketTrackingOrderId] = useState(null);

  // Mark as Delivered with Typed Confirmation state
  const [markDeliveredOrder, setMarkDeliveredOrder] = useState(null);
  const [typedConfirmText, setTypedConfirmText] = useState('');
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);

  // Download Invoice Handler
  const handleDownloadInvoice = async (order = viewingOrder) => {
    if (!order?._id) return;
    try {
      setDownloadingInvoice(true);
      const res = await api.get(`/orders/${order._id}/invoice`, {
        responseType: 'blob',
      });

      const safeOrderNum = (order.orderNumber || 'ORD').replace(/[^a-zA-Z0-9_-]/g, '_');
      const brandPrefix = (companyName || 'Jewels').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase() || 'JEWELS';
      downloadBlob(res.data, `${brandPrefix}_INVOICE_${safeOrderNum}.pdf`, 'application/pdf');
      toast.success('Invoice downloaded successfully');
    } catch (err) {
      console.error('Failed to download invoice:', err);
      toast.error('Could not download invoice. Please try again.');
    } finally {
      setDownloadingInvoice(false);
    }
  };

  // Pagination hook with serverTotal
  const {
    currentPage,
    setCurrentPage,
    paginatedItems,
    totalPages,
    totalItems,
  } = usePagination(orders, pageSize, serverTotal);

  const abortControllerRef = useRef(null);
  const prefetchControllerRef = useRef(null);
  const hasLoadedOrdersRef = useRef(false);

  // Fetch orders from API with server-side pagination + AbortController & SWR cache
  const fetchOrders = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const trimmedSearch = debouncedSearch?.trim() || '';
    const cacheKey = `orders:p=${currentPage}:l=${pageSize}:st=${orderStatusTab}:q=${trimmedSearch}`;
    const cached = getCachedData(cacheKey);
    if (cached) {
      setOrders(cached.list);
      setServerTotal(cached.total);
      if (cached.counts) setStatusCounts(cached.counts);
      hasLoadedOrdersRef.current = true;
      setLoading(false);
      setRefreshing(false);
    } else if (!hasLoadedOrdersRef.current) {
      setLoading(true);
      setRefreshing(false);
    } else {
      setRefreshing(true);
    }

    try {
      const params = {
        page: currentPage,
        limit: pageSize,
      };
      if (orderStatusTab && orderStatusTab !== 'all') {
        params.status = orderStatusTab;
      }
      if (trimmedSearch) {
        params.search = trimmedSearch;
      }
      const res = await api.get('/orders', { params, signal: controller.signal });
      if (controller.signal.aborted) return;

      const rawList = res.data?.data?.items || res.data?.data || res.data?.orders || [];
      const list = Array.isArray(rawList) ? rawList : [];
      setOrders(list);

      const pagination = res.data?.data?.pagination || res.data?.pagination;
      const resolvedTotal =
        pagination?.totalDocs !== undefined
          ? pagination.totalDocs
          : pagination?.total !== undefined
            ? pagination.total
            : list.length;
      setServerTotal(resolvedTotal);

      let resolvedCounts = null;
      if (res.data?.data?.counts) {
        resolvedCounts = res.data.data.counts;
        setStatusCounts(resolvedCounts);
      } else if (orderStatusTab === 'all') {
        const counts = { all: list.length, total: list.length, pending: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0, returned: 0 };
        list.forEach((ord) => {
          const st = String(ord.orderStatus || ord.status || '').toLowerCase();
          if (st === 'pending') counts.pending += 1;
          else if (st === 'processing' || st === 'accepted' || st === 'confirmed') counts.processing += 1;
          else if (st === 'shipped' || st === 'out_for_delivery') counts.shipped += 1;
          else if (st === 'delivered') counts.delivered += 1;
          else if (st === 'cancelled') counts.cancelled += 1;
          else if (st === 'returned') counts.returned += 1;
        });
        resolvedCounts = counts;
        setStatusCounts(counts);
      }

      hasLoadedOrdersRef.current = true;
      setCachedData(cacheKey, { list, total: resolvedTotal, counts: resolvedCounts });
    } catch (err) {
      if (isAbortError(err)) return;
      console.error('Failed to load orders:', err);
      if (!hasLoadedOrdersRef.current) {
        toast.error('Failed to load orders from database');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [currentPage, pageSize, orderStatusTab, debouncedSearch]);

  useEffect(() => {
    fetchOrders();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchOrders]);

  // Pre-warm order status tabs for page 1 so tab switches feel instant without dimming/flickering
  useEffect(() => {
    if (debouncedSearch?.trim()) return undefined;
    const timer = setTimeout(() => {
      prefetchControllerRef.current?.abort();
      const controller = new AbortController();
      prefetchControllerRef.current = controller;

      ORDER_TABS.forEach(({ key }) => {
        const cacheKey = `orders:p=1:l=${pageSize}:st=${key}:q=`;
        if (getCachedData(cacheKey)) return;
        const params = { page: 1, limit: pageSize };
        if (key !== 'all') params.status = key;
        api
          .get('/orders', { params, signal: controller.signal })
          .then((res) => {
            if (controller.signal.aborted) return;
            const rawList = res.data?.data?.items || res.data?.data || res.data?.orders || [];
            const list = Array.isArray(rawList) ? rawList : [];
            const pagination = res.data?.data?.pagination || res.data?.pagination;
            const resolvedTotal =
              pagination?.totalDocs !== undefined
                ? pagination.totalDocs
                : pagination?.total !== undefined
                  ? pagination.total
                  : list.length;
            setCachedData(cacheKey, {
              list,
              total: resolvedTotal,
              counts: res.data?.data?.counts || null,
            });
          })
          .catch(() => {});
      });
    }, 180);

    return () => {
      clearTimeout(timer);
      prefetchControllerRef.current?.abort();
    };
  }, [pageSize, debouncedSearch]);

  // 6 status-wise stat cards matching the status tabs
  const statCardsData = useMemo(() => {
    return [
      {
        id: 'pending',
        label: 'Pending',
        value: statusCounts.pending ?? 0,
        icon: HiOutlineClock,
        color: 'gold',
        onClick: () => {
          setOrderStatusTab((prev) => (prev === 'pending' ? 'all' : 'pending'));
          setCurrentPage(1);
        },
        active: orderStatusTab === 'pending',
      },
      {
        id: 'processing',
        label: 'Processing',
        value: statusCounts.processing ?? 0,
        icon: HiOutlineRefresh,
        color: 'blue',
        onClick: () => {
          setOrderStatusTab((prev) => (prev === 'processing' ? 'all' : 'processing'));
          setCurrentPage(1);
        },
        active: orderStatusTab === 'processing',
      },
      {
        id: 'shipped',
        label: 'Shipped',
        value: statusCounts.shipped ?? 0,
        icon: HiOutlineTruck,
        color: 'purple',
        onClick: () => {
          setOrderStatusTab((prev) => (prev === 'shipped' ? 'all' : 'shipped'));
          setCurrentPage(1);
        },
        active: orderStatusTab === 'shipped',
      },
      {
        id: 'delivered',
        label: 'Delivered',
        value: statusCounts.delivered ?? 0,
        icon: HiOutlineCheckCircle,
        color: 'green',
        onClick: () => {
          setOrderStatusTab((prev) => (prev === 'delivered' ? 'all' : 'delivered'));
          setCurrentPage(1);
        },
        active: orderStatusTab === 'delivered',
      },
      {
        id: 'cancelled',
        label: 'Cancelled',
        value: statusCounts.cancelled ?? 0,
        icon: HiOutlineXCircle,
        color: 'rose',
        onClick: () => {
          setOrderStatusTab((prev) => (prev === 'cancelled' ? 'all' : 'cancelled'));
          setCurrentPage(1);
        },
        active: orderStatusTab === 'cancelled',
      },
      {
        id: 'returned',
        label: 'Returned',
        value: statusCounts.returned ?? 0,
        icon: HiOutlineReply,
        color: 'peach',
        onClick: () => {
          setOrderStatusTab((prev) => (prev === 'returned' ? 'all' : 'returned'));
          setCurrentPage(1);
        },
        active: orderStatusTab === 'returned',
      },
    ];
  }, [statusCounts, orderStatusTab, setCurrentPage]);

  // Handle Order Status Update
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      setUpdatingOrderStatus(true);
      await api.patch(`/orders/${orderId}/status`, { orderStatus: newStatus });
      clearRequestCache('orders:');
      toast.success(`Order updated to ${newStatus}`);
      setOrders((prev) =>
        prev.map((ord) => ((ord._id || ord.id) === orderId ? { ...ord, orderStatus: newStatus, status: newStatus } : ord))
      );
      if (viewingOrder && (viewingOrder._id || viewingOrder.id) === orderId) {
        if (String(newStatus).toLowerCase() === 'delivered') {
          setViewingOrder(null);
        } else {
          setViewingOrder((prev) => ({ ...prev, orderStatus: newStatus, status: newStatus }));
        }
      }
      fetchOrders();
    } catch (err) {
      console.error('Failed to update status:', err);
      toast.error(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingOrderStatus(false);
    }
  };

  // Handle Open Mark as Delivered Modal
  const handleOpenMarkDelivered = (order) => {
    setMarkDeliveredOrder(order);
    setTypedConfirmText('');
  };

  // Handle Confirm Mark as Delivered
  const handleConfirmMarkDelivered = async () => {
    if (!markDeliveredOrder) return;
    const orderId = markDeliveredOrder._id || markDeliveredOrder.id;
    await handleUpdateOrderStatus(orderId, 'delivered');
    setMarkDeliveredOrder(null);
    setTypedConfirmText('');
  };

  // Handle Delete Order
  const handleDeleteOrder = async (orderId, orderNo) => {
    const isConfirmed = await confirm({
      title: `Delete Order ${orderNo || ''}`,
      message: `Are you sure you want to permanently delete order ${orderNo || ''}? This action cannot be undone.`,
      confirmText: 'Delete Permanently',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await api.delete(`/orders/${orderId}`);
      clearRequestCache('orders:');
      toast.success('Order deleted successfully');
      setOrders((prev) => prev.filter((ord) => (ord._id || ord.id) !== orderId));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
      if (viewingOrder && (viewingOrder._id || viewingOrder.id) === orderId) {
        setViewingOrder(null);
      }
      fetchOrders();
    } catch (err) {
      console.error('Failed to delete order:', err);
      await handleDeleteError(confirm, err, 'Failed to delete order');
    }
  };

  // Handle Bulk Delete Orders
  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (count === 0) {
      toast.error('Please select orders to delete');
      return;
    }

    const isConfirmed = await confirm({
      title: `Delete ${count} Order${count > 1 ? 's' : ''}`,
      message: `Are you sure you want to permanently delete ${count} selected order${count > 1 ? 's' : ''}? This action cannot be undone.`,
      confirmText: `Delete ${count} Order${count > 1 ? 's' : ''}`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    const idsToDelete = Array.from(selectedIds);
    try {
      await api.post('/orders/bulk-delete', { ids: idsToDelete });
      clearRequestCache('orders:');
      setOrders((prev) => prev.filter((ord) => !selectedIds.has(ord._id || ord.id)));
      if (viewingOrder && selectedIds.has(viewingOrder._id || viewingOrder.id)) {
        setViewingOrder(null);
      }
      setSelectedIds(new Set());
      toast.success(`${count} order${count > 1 ? 's' : ''} deleted successfully`);
      fetchOrders();
    } catch (err) {
      console.error('Failed to bulk delete orders:', err);
      await handleDeleteError(confirm, err, 'Failed to delete selected orders');
    }
  };

  // Format Date Helper
  const formatOrderDate = (dateVal) => {
    if (!dateVal) return '-';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // Selection handlers
  const isAllSelected =
    paginatedItems.length > 0 &&
    paginatedItems.every((ord) => {
      const id = ord._id || ord.id;
      return selectedIds.has(id);
    });

  const handleSelectAll = (e) => {
    const checked = e.target.checked;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      paginatedItems.forEach((ord) => {
        const id = ord._id || ord.id;
        if (id) {
          if (checked) {
            next.add(id);
          } else {
            next.delete(id);
          }
        }
      });
      return next;
    });
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* ─── Header ─── */}
      <ModuleHeader
        title="Orders Management"
        subtitle="View, track, and fulfill real-time customer storefront purchases"
        extraActions={
          <button
            type="button"
            onClick={() => { clearRequestCache('orders:'); fetchOrders(); }}
            title="Refresh List"
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200/90 hover:border-stone-300 rounded-xl text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 transition-all cursor-pointer"
          >
            <HiOutlineRefresh className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* ─── Stat Cards ─── */}
      <StatCards
        cards={statCardsData}
        className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3"
      />

      {/* ─── Status Filter Tabs + Search & Bulk Delete Toolbar ─── */}
      <div className="bg-white rounded-xl border border-stone-200/80 p-2 shadow-2xs flex flex-col 2xl:flex-row 2xl:items-center 2xl:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {ORDER_TABS.map((tab) => {
            const isActive = orderStatusTab === tab.key;
            const countVal = tab.key === 'all' ? (statusCounts.all ?? statusCounts.total ?? 0) : (statusCounts[tab.key] ?? 0);
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setOrderStatusTab(tab.key);
                  setCurrentPage(1);
                }}
                style={
                  isActive
                    ? { backgroundColor: 'var(--theme-primary, #8b6f4e)', borderColor: 'var(--theme-primary, #8b6f4e)' }
                    : undefined
                }
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${isActive
                    ? 'text-white shadow-xs border'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/70 border border-transparent'
                  }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                    }`}
                >
                  {countVal}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 w-full 2xl:w-auto 2xl:justify-end pt-2 border-t border-stone-100 2xl:pt-0 2xl:border-t-0">
          <div className="relative flex-1 2xl:w-72 min-w-[180px]">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by order #, customer, or city..."
              className="w-full h-9 pl-9 pr-8 text-xs rounded-lg bg-stone-50/70 border border-stone-200/90 text-stone-800 placeholder-stone-400 focus:outline-none focus:bg-white focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all font-medium"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer p-0.5"
                title="Clear search"
              >
                <HiOutlineX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {Boolean(String(search || '').trim()) && (
            <span
              aria-live="polite"
              className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.10)',
                borderColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.28)',
                color: 'var(--theme-primary, #8b6f4e)',
              }}
            >
              <span>{Number(totalItems || 0).toLocaleString()}</span>
              <span className="font-semibold opacity-80">
                {Number(totalItems || 0) === 1 ? 'result' : 'results'}
              </span>
            </span>
          )}

          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={selectedIds.size === 0}
            className={`flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold transition-all border whitespace-nowrap shrink-0 ${selectedIds.size > 0
                ? 'bg-[#fef2f2] text-[#ef4444] border-[#fee2e2] hover:bg-[#fee2e2] hover:border-[#fca5a5] active:scale-95 ring-1 ring-red-200/50 cursor-pointer'
                : 'bg-white text-stone-400 border-stone-200/90 cursor-not-allowed opacity-70'
              }`}
          >
            <HiOutlineTrash className={`w-3.5 h-3.5 shrink-0 ${selectedIds.size > 0 ? 'text-[#ef4444]' : 'text-stone-300'}`} />
            <span>{selectedIds.size > 0 ? `Delete (${selectedIds.size})` : 'Delete'}</span>
          </button>
        </div>
      </div>

      {/* ─── Orders Table ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden relative">
        {refreshing && (
          <div className="pointer-events-none absolute top-0 inset-x-0 z-20 h-0.5 bg-stone-200/70 overflow-hidden">
            <div
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="h-full w-1/3 rounded-full animate-pulse"
            />
          </div>
        )}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center text-xs text-stone-400 flex flex-col items-center justify-center gap-2">
              <HiOutlineRefresh className="w-5 h-5 animate-spin text-[#8b6f4e]" />
              <span>Loading orders from database...</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-16 text-center text-xs text-stone-400 flex flex-col items-center justify-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#faf6f0] border border-[#e8d9c2] flex items-center justify-center text-[#8b6f4e]">
                <HiOutlineShoppingBag className="w-5 h-5" />
              </div>
              <p className="font-semibold text-stone-700 text-sm">No orders found</p>
              <p className="text-[11px] text-stone-400">
                {search || orderStatusTab !== 'all' ? 'Try adjusting your filters or search keywords' : 'New customer orders will appear here automatically'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile & Tablet / Compact Order Cards (< xl) */}
              <div className="xl:hidden">
                <div className="px-3.5 py-2.5 bg-[#eef2f6] border-b border-stone-200/80 flex items-center justify-between text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
                    />
                    <span>Select All ({paginatedItems.length})</span>
                  </label>
                  <span>Orders</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-3 md:p-3">
                {paginatedItems.map((ord, idx) => {
                  const orderId = ord._id || ord.id;
                  const orderNo = ord.orderNumber || 'Order';
                  const statusStr = String(ord.orderStatus || ord.status || 'pending').toLowerCase();
                  const statusMeta = getOrderStatusMeta(statusStr);
                  const paymentMeta = getPaymentStatusMeta(ord.payment?.status);
                  const isSelected = selectedIds.has(orderId);
                  const customerName = getOrderCustomerName(ord);

                  return (
                    <div
                      key={`m-${orderId}`}
                      onClick={() => setViewingOrder(ord)}
                      className={`p-3.5 md:rounded-xl md:border md:border-stone-200/90 space-y-2.5 transition-colors cursor-pointer ${isSelected ? 'bg-amber-50/40' : 'hover:bg-stone-50/70'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <div className="pt-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(orderId)}
                              className="w-4 h-4 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
                            />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-bold text-stone-400">
                                #{(currentPage - 1) * pageSize + idx + 1}
                              </span>
                              <span className="font-mono font-bold text-xs text-[#8b6f4e] bg-[#faf5ed] border border-[#8b6f4e]/30 px-2 py-0.5 rounded-md">
                                {orderNo}
                              </span>
                            </div>
                            {ord.meta?.createdAt && (
                              <p className="text-[10.5px] text-stone-500 flex items-center gap-1">
                                <HiOutlineClock className="w-3 h-3 text-stone-400 shrink-0" />
                                <span>{formatOrderDate(ord.meta.createdAt)}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <span
                          className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${statusMeta.pill}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                          <span>{statusMeta.label}</span>
                        </span>
                      </div>

                      {Array.isArray(ord.items) && ord.items.length > 0 && (
                        <div className="space-y-1.5 bg-stone-50/70 rounded-xl p-2 border border-stone-100">
                          {ord.items.slice(0, 1).map((item, i) => {
                            const itemThumb = getOrderItemThumbnail(item);
                            return (
                              <div key={item._id || i} className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/80 overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                                  {itemThumb ? (
                                    <img src={itemThumb} alt={item.title || 'Product'} className="w-full h-full object-contain" />
                                  ) : (
                                    <HiOutlineShoppingBag className="w-4 h-4 text-stone-300" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-semibold text-stone-900 text-xs leading-snug line-clamp-1">
                                    {item.title || 'Jewellery Item'}
                                  </p>
                                  <p className="text-[10.5px] text-stone-500 mt-0.5">
                                    {item.selectedMetal ? `${item.selectedMetal} · ` : ''}Qty: {item.quantity || 1}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                          {ord.items.length > 1 && (
                            <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70 text-[10px] font-bold">
                              +{ord.items.length - 1} more item{ord.items.length - 1 > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900 truncate">{customerName}</p>
                          <p className="text-[10.5px] text-stone-500 truncate">
                            {ord.customer?.phone || ord.shippingAddress?.phone || ord.shippingAddress?.city || ''}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-sm text-stone-900">
                            ₹{formatOrderAmount(ord.pricing?.total ?? 0)}
                          </div>
                          <div className="flex items-center justify-end gap-1 mt-0.5">
                            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                              {formatPaymentMethod(ord.payment?.method)}
                            </span>
                            {ord.payment?.status && (
                              <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-medium border ${paymentMeta.badgeClass}`}>
                                {paymentMeta.label}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-stone-100" onClick={(e) => e.stopPropagation()}>
                        {statusStr === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const isConfirmed = await confirm({
                                  title: `Accept Order ${orderNo}`,
                                  message: `Move order ${orderNo} to Processing status?`,
                                  confirmText: 'Accept Order',
                                  cancelText: 'Cancel',
                                  type: 'success',
                                });
                                if (isConfirmed) handleUpdateOrderStatus(orderId, 'processing');
                              }}
                              disabled={updatingOrderStatus}
                              title="Accept Order"
                              className="h-7 px-2.5 rounded-lg text-emerald-700 hover:bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <HiOutlineCheck className="w-3.5 h-3.5 stroke-2" />
                              <span>Accept</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const isConfirmed = await confirm({
                                  title: `Cancel Order ${orderNo}`,
                                  message: `Cancel order ${orderNo}?`,
                                  confirmText: 'Yes, Cancel Order',
                                  cancelText: 'Keep Order',
                                  type: 'danger',
                                });
                                if (isConfirmed) handleUpdateOrderStatus(orderId, 'cancelled');
                              }}
                              disabled={updatingOrderStatus}
                              title="Cancel Order"
                              className="h-7 px-2 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200/80 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <HiOutlineX className="w-3.5 h-3.5 stroke-2" />
                              <span>Cancel</span>
                            </button>
                          </>
                        )}
                        {['processing', 'accepted'].includes(statusStr) && (
                          ord.shiprocketInfo?.awbCode ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRowShiprocketOrder(ord);
                                setShiprocketTrackingOrderId(orderId);
                                setShiprocketTrackingOpen(true);
                              }}
                              className="h-7 px-2.5 rounded-lg bg-stone-900 text-white font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <HiOutlineTruck className="w-3 h-3" />
                              <span>{ord.shiprocketInfo.awbCode}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRowShiprocketOrder(ord);
                                setShiprocketDispatchOpen(true);
                              }}
                              className="h-7 px-2.5 rounded-lg bg-[#8b6f4e] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <HiOutlineTruck className="w-3.5 h-3.5" />
                              <span>Ship</span>
                            </button>
                          )
                        )}
                        {!['delivered', 'cancelled', 'returned', 'pending'].includes(statusStr) && (
                          <button
                            type="button"
                            onClick={() => handleOpenMarkDelivered(ord)}
                            disabled={updatingOrderStatus}
                            className="h-7 px-2.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                            <span>Deliver</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewingOrder(ord)}
                          title="View Details"
                          className="w-7 h-7 rounded-lg text-stone-600 hover:bg-stone-100 border border-stone-200 inline-flex items-center justify-center cursor-pointer"
                        >
                          <HiOutlineEye className="w-3.5 h-3.5 stroke-2" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(ord)}
                          disabled={downloadingInvoice}
                          title="Download Invoice"
                          className="w-7 h-7 rounded-lg text-[#8b6f4e] hover:bg-[#FAF7F2] border border-[#EFE8DD] inline-flex items-center justify-center cursor-pointer"
                        >
                          <HiOutlineDocumentDownload className="w-3.5 h-3.5 stroke-2" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(orderId, orderNo)}
                          title="Delete Order"
                          className="w-7 h-7 rounded-lg border border-[#fadbd8] bg-[#fdeeed] text-[#d93025] inline-flex items-center justify-center cursor-pointer"
                        >
                          <HiOutlineTrash className="w-3.5 h-3.5 stroke-2 text-[#d93025]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>

              <table className="hidden xl:table w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                    <th className="py-3 pl-3 pr-1 w-8">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                        className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
                        title="Select all on this page"
                      />
                    </th>
                    <th className="py-3 px-1.5 text-center w-10 whitespace-nowrap">SR NO</th>
                    <th className="py-3 px-2 2xl:px-3 whitespace-nowrap">Order</th>
                    <th className="py-3 px-2 2xl:px-3 whitespace-nowrap">Customer</th>
                    <th className="py-3 px-2 2xl:px-3 whitespace-nowrap">Items</th>
                    <th className="py-3 px-2 2xl:px-3 whitespace-nowrap">Amount &amp; Payment</th>
                    <th className="py-3 px-2 2xl:px-3 whitespace-nowrap text-center">Status</th>
                    <th className="py-3 pr-3 pl-1.5 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {paginatedItems.map((ord, idx) => {
                    const orderId = ord._id || ord.id;
                    const orderNo = ord.orderNumber || 'Order';
                    const statusStr = String(ord.orderStatus || ord.status || 'pending').toLowerCase();
                    const statusMeta = getOrderStatusMeta(statusStr);
                    const paymentMeta = getPaymentStatusMeta(ord.payment?.status);
                    const isSelected = selectedIds.has(orderId);
                    const customerName = getOrderCustomerName(ord);

                    return (
                      <tr
                        key={orderId}
                        onClick={() => setViewingOrder(ord)}
                        className={`hover:bg-stone-50/80 transition-colors cursor-pointer group ${isSelected ? 'bg-amber-50/40' : ''
                          }`}
                      >
                        {/* Selection Checkbox */}
                        <td className="py-3.5 pl-3 pr-1 w-8 text-center align-middle" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(orderId)}
                            className="w-4 h-4 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
                          />
                        </td>

                        {/* SR NO */}
                        <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} className="py-3.5 px-1.5 text-center align-middle whitespace-nowrap" />

                        {/* 1. ORDER INFO */}
                        <td className="py-3.5 px-2 2xl:px-3 text-stone-900 text-xs align-middle whitespace-nowrap">
                          <div className="space-y-1">
                            <span className="font-mono font-bold text-[11.5px] 2xl:text-xs text-[#8b6f4e] bg-[#faf5ed] border border-[#8b6f4e]/30 px-2 py-0.5 rounded-md inline-block">
                              {orderNo}
                            </span>
                            {ord.meta?.createdAt && (
                              <div className="text-[11px] text-stone-500 font-medium flex items-center gap-1">
                                <HiOutlineClock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                <span>{formatOrderDate(ord.meta.createdAt)}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* 2. CUSTOMER DETAILS */}
                        <td className="py-3.5 px-2 2xl:px-3 text-stone-600 text-xs align-middle">
                          <div className="w-[130px] 2xl:w-[175px] space-y-0.5">
                            <div className="font-semibold text-stone-900 text-xs truncate">
                              {customerName}
                            </div>
                            {(ord.customer?.phone || ord.shippingAddress?.phone) && (
                              <div className="text-[11px] text-stone-500 flex items-center gap-1 truncate tabular-nums">
                                <HiOutlinePhone className="w-3 h-3 text-stone-400 shrink-0" />
                                <span className="truncate">{ord.customer?.phone || ord.shippingAddress?.phone}</span>
                              </div>
                            )}
                            {ord.shippingAddress?.city && (
                              <div className="text-[10.5px] text-stone-500 flex items-center gap-1 truncate">
                                <HiOutlineLocationMarker className="w-3 h-3 text-stone-400 shrink-0" />
                                <span className="truncate">
                                  {ord.shippingAddress.city}
                                  {ord.shippingAddress.state ? `, ${ord.shippingAddress.state}` : ''}
                                </span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* 3. PRODUCTS COLUMN */}
                        <td className="py-3.5 px-2 2xl:px-3 text-stone-900 text-xs align-middle w-[185px] 2xl:w-[280px] max-w-[185px] 2xl:max-w-[280px]">
                          <div className="w-full space-y-1.5 overflow-hidden">
                            {Array.isArray(ord.items) &&
                              ord.items.slice(0, 1).map((item, i) => {
                                const itemThumb = getOrderItemThumbnail(item);
                                return (
                                  <div key={item._id || i} className="flex items-center gap-2.5">
                                    <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/80 overflow-hidden flex items-center justify-center shrink-0 p-0.5 shadow-2xs">
                                      {itemThumb ? (
                                        <img
                                          src={itemThumb}
                                          alt={item.title || 'Product'}
                                          className="w-full h-full object-contain"
                                          onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                          }}
                                        />
                                      ) : (
                                        <HiOutlineShoppingBag className="w-4 h-4 text-stone-300" />
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <span
                                        className="font-semibold text-stone-900 text-xs block leading-snug truncate group-hover:text-[#8b6f4e] transition-colors"
                                        title={item.title || 'Jewellery Item'}
                                      >
                                        {item.title || 'Jewellery Item'}
                                      </span>
                                      <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-stone-500 mt-0.5">
                                        {item.selectedMetal && (
                                          <span className="px-1.5 py-0.2 rounded bg-stone-100 text-stone-700 font-medium border border-stone-200/70">
                                            {item.selectedMetal}
                                          </span>
                                        )}
                                        {item.selectedSize && (
                                          <span className="text-stone-500 font-medium">
                                            Size: {item.selectedSize}
                                          </span>
                                        )}
                                        <span className="font-medium text-stone-600">
                                          Qty: {item.quantity || 1}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            {Array.isArray(ord.items) && ord.items.length > 1 && (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70 text-[10px] font-bold">
                                +{ord.items.length - 1} more item{ord.items.length - 1 > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 4. PRICING & PAYMENT */}
                        <td className="py-3.5 px-2 2xl:px-3 text-stone-900 text-xs align-middle whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="font-bold text-[13.5px] text-stone-900 tabular-nums">
                              ₹{formatOrderAmount(ord.pricing?.total ?? 0)}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${String(ord.payment?.method).toLowerCase() === 'cod'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                                    : 'bg-stone-100 text-stone-700 border-stone-200/80'
                                  }`}
                              >
                                {formatPaymentMethod(ord.payment?.method)}
                              </span>
                              {ord.payment?.status && (
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${paymentMeta.badgeClass}`}
                                >
                                  {paymentMeta.label}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 5. STATUS BADGE */}
                        <td className="py-3.5 px-2 2xl:px-3 text-center align-middle whitespace-nowrap">
                          <div className="inline-flex flex-col items-center gap-1">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold border ${statusMeta.pill}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                              <span>{statusMeta.label}</span>
                            </span>
                            {ord.shiprocketInfo?.awbCode && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setViewingOrder(ord);
                                  setShiprocketTrackingOrderId(orderId);
                                  setShiprocketTrackingOpen(true);
                                }}
                                title={`Track Shipment (${ord.shiprocketInfo.courierName || 'Courier'})`}
                                className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
                              >
                                <HiOutlineTruck className="w-3 h-3" />
                                <span>{ord.shiprocketInfo.awbCode}</span>
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 6. ACTIONS */}
                        <td className="py-3.5 pr-3 pl-1.5 whitespace-nowrap text-right align-middle" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center justify-end gap-1">
                            {statusStr === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const isConfirmed = await confirm({
                                      title: `Accept Order ${orderNo}`,
                                      message: `Move order ${orderNo} to Processing status?`,
                                      confirmText: 'Accept Order',
                                      cancelText: 'Cancel',
                                      type: 'success',
                                    });
                                    if (isConfirmed) handleUpdateOrderStatus(orderId, 'processing');
                                  }}
                                  disabled={updatingOrderStatus}
                                  title="Accept Order"
                                  className="h-7 px-2 rounded-lg text-emerald-700 hover:bg-emerald-50 border border-emerald-200/90 text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer"
                                >
                                  <HiOutlineCheck className="w-3.5 h-3.5 stroke-2" />
                                  <span>Accept</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={async () => {
                                    const isConfirmed = await confirm({
                                      title: `Cancel Order ${orderNo}`,
                                      message: `Cancel order ${orderNo}?`,
                                      confirmText: 'Yes, Cancel Order',
                                      cancelText: 'Keep Order',
                                      type: 'danger',
                                    });
                                    if (isConfirmed) handleUpdateOrderStatus(orderId, 'cancelled');
                                  }}
                                  disabled={updatingOrderStatus}
                                  title="Cancel Order"
                                  className="h-7 w-7 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50 border border-rose-200/90 inline-flex items-center justify-center transition-all cursor-pointer"
                                >
                                  <HiOutlineX className="w-3.5 h-3.5 stroke-2" />
                                </button>
                              </>
                            )}

                            {['processing', 'accepted'].includes(statusStr) && !ord.shiprocketInfo?.awbCode && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRowShiprocketOrder(ord);
                                  setShiprocketDispatchOpen(true);
                                }}
                                title="Create Shipment via Shiprocket"
                                className="h-7 px-2.5 rounded-lg bg-[#8b6f4e] hover:bg-[#785e40] active:scale-95 text-white text-[11px] font-semibold shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1"
                              >
                                <HiOutlineTruck className="w-3.5 h-3.5" />
                                <span>Ship</span>
                              </button>
                            )}

                            {/* Compact Deliver Action */}
                            {!['delivered', 'cancelled', 'returned', 'pending'].includes(statusStr) && (
                              <button
                                type="button"
                                onClick={() => handleOpenMarkDelivered(ord)}
                                disabled={updatingOrderStatus}
                                title="Mark as Delivered"
                                className="h-7 px-2.5 rounded-lg text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold"
                              >
                                <HiOutlineCheckCircle className="w-3.5 h-3.5 stroke-2" />
                                <span>Deliver</span>
                              </button>
                            )}

                            <div className="inline-flex items-center gap-1 pl-1 border-l border-stone-200/70">
                              <button
                                type="button"
                                onClick={() => setViewingOrder(ord)}
                                title="View Full Order Details"
                                className="w-7 h-7 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100 border border-stone-200/90 inline-flex items-center justify-center transition-all cursor-pointer"
                              >
                                <HiOutlineEye className="w-3.5 h-3.5 stroke-2" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDownloadInvoice(ord)}
                                disabled={downloadingInvoice}
                                title="Download Tax Invoice (PDF)"
                                className="w-7 h-7 rounded-lg text-[#8b6f4e] hover:text-[#6d4a27] hover:bg-[#FAF7F2] border border-[#EFE8DD] inline-flex items-center justify-center transition-all cursor-pointer"
                              >
                                <HiOutlineDocumentDownload className="w-3.5 h-3.5 stroke-2" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(orderId, orderNo)}
                                title="Delete Order Record"
                                className="w-7 h-7 rounded-lg border border-[#fadbd8] bg-[#fdeeed] text-[#d93025] hover:bg-[#fadbd8] hover:border-[#f5b7b1] active:scale-95 inline-flex items-center justify-center transition-all cursor-pointer"
                              >
                                <HiOutlineTrash className="w-3.5 h-3.5 stroke-2 text-[#d93025]" />
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>

        {/* ─── Pagination ─── */}
        {!loading && totalItems > 0 && (
          <div className="p-3 border-t border-stone-100 bg-white">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* ─── Shared Order Details Modal Popup ─── */}
      <OrderDetailsModal
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
        onRequestMarkDelivered={handleOpenMarkDelivered}
        onOrderUpdated={(updatedOrder, shouldRefreshOnly) => {
          const targetId = updatedOrder?._id || updatedOrder?.id;
          if (targetId && !shouldRefreshOnly) {
            setViewingOrder(updatedOrder);
            setOrders((prev) =>
              prev.map((o) => ((o._id || o.id) === targetId ? { ...o, ...updatedOrder } : o))
            );
          }
          clearRequestCache('orders:');
          fetchOrders();
        }}
      />

      {/* Row-level Shiprocket Forward Dispatch Modal */}
      <ShiprocketDispatchModal
        isOpen={shiprocketDispatchOpen}
        onClose={() => {
          setShiprocketDispatchOpen(false);
          setRowShiprocketOrder(null);
        }}
        order={rowShiprocketOrder}
        onSuccess={(updatedInfo) => {
          if (rowShiprocketOrder) {
            const targetId = rowShiprocketOrder._id || rowShiprocketOrder.id;
            setOrders((prev) =>
              prev.map((o) =>
                (o._id || o.id) === targetId
                  ? {
                      ...o,
                      shiprocketInfo: updatedInfo,
                      orderStatus: o.orderStatus === 'pending' ? 'processing' : o.orderStatus,
                    }
                  : o
              )
            );
            clearRequestCache('orders:');
            fetchOrders();
          }
        }}
      />

      {/* Row-level Shiprocket Live Tracking Modal */}
      <ShiprocketTrackingModal
        isOpen={shiprocketTrackingOpen}
        onClose={() => {
          setShiprocketTrackingOpen(false);
          setShiprocketTrackingOrderId(null);
          setRowShiprocketOrder(null);
        }}
        orderId={shiprocketTrackingOrderId}
        awbCode={rowShiprocketOrder?.shiprocketInfo?.awbCode}
      />

      {/* ─── Mark as Delivered Confirmation Modal (Type to Confirm) ─── */}
      <MarkDeliveredModal
        order={markDeliveredOrder}
        typedConfirmText={typedConfirmText}
        setTypedConfirmText={setTypedConfirmText}
        updating={updatingOrderStatus}
        onClose={() => {
          setMarkDeliveredOrder(null);
          setTypedConfirmText('');
        }}
        onConfirm={handleConfirmMarkDelivered}
      />
    </div>
  );
}
