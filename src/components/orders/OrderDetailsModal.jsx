import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import {
  HiOutlineCheck,
  HiOutlineX,
  HiOutlineTruck,
  HiOutlineCheckCircle,
  HiOutlineExternalLink,
  HiOutlineDocumentDownload,
  HiOutlineDocumentText,
  HiOutlineMail,
  HiOutlinePaperAirplane,
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineClock,
} from 'react-icons/hi';
import { IoLogoWhatsapp } from 'react-icons/io5';
import api from '../../api/axios';
import { clearRequestCache } from '../../utils/requestCache';
import { ShiprocketDispatchModal, ShiprocketTrackingModal } from '../common/ShiprocketModals';
import { downloadBlob } from '../../utils/fileDownload';
import { openProductPreview } from '../../utils/productPreview';
import { useConfirm } from '../../contexts/ConfirmContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getMediaUrl } from '../../utils/imageUrl';

function formatPaymentMethod(method) {
  const key = String(method || 'online').toLowerCase();
  return key === 'cod' ? 'COD' : 'Online';
}

function formatOrderDate(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getOrderItemThumb(item) {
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

/**
 * Typed confirmation modal for marking an order as Delivered.
 */
export function MarkDeliveredModal({
  order,
  typedConfirmText,
  setTypedConfirmText,
  updating,
  onClose,
  onConfirm,
}) {
  if (!order) return null;

  const normalizedTyped = typedConfirmText.trim().toLowerCase();
  const isDeliveredTypedValid =
    normalizedTyped === 'mark as delivered' ||
    normalizedTyped === 'mark as deliveded' ||
    normalizedTyped === 'mark as delived';

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      className="fixed inset-0 z-[100002] flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs transition-opacity duration-200 animate-fadeIn"
      onClick={() => {
        if (!updating) onClose();
      }}
    >
      <div
        className="relative w-full max-w-[440px] bg-white rounded-2xl sm:rounded-3xl border border-stone-200 shadow-2xl p-6 sm:p-7 text-left transition-all transform duration-200 animate-scaleUp overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={updating}
          title="Close"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-1 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-full transition-colors cursor-pointer disabled:opacity-30"
        >
          <HiOutlineX className="w-5 h-5 stroke-[2]" />
        </button>

        <div className="flex items-center gap-3.5 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shrink-0">
            <HiOutlineCheckCircle className="w-7 h-7 stroke-[2]" />
          </div>
          <div>
            <h3 className="font-sans font-bold text-lg text-stone-900 tracking-tight leading-snug">
              Mark Order as Delivered
            </h3>
            <span className="font-mono text-xs font-bold text-[#8b6f4e] bg-[#faf5ed] border border-[#8b6f4e]/30 px-2 py-0.5 rounded shadow-2xs inline-block mt-0.5">
              {order.orderNumber || 'Order'}
            </span>
          </div>
        </div>

        <p className="text-xs text-stone-600 leading-relaxed mb-4">
          This action will permanently set the order status to{' '}
          <span className="font-bold text-emerald-700">Delivered</span>, record delivery timestamp, and complete this order.
        </p>

        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 mb-5 space-y-2">
          <label className="block text-xs font-semibold text-stone-800">
            Please type{' '}
            <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 select-all">
              mark as delivered
            </span>{' '}
            to confirm:
          </label>
          <input
            type="text"
            autoFocus
            value={typedConfirmText}
            onChange={(e) => setTypedConfirmText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && isDeliveredTypedValid && !updating) {
                onConfirm();
              }
            }}
            placeholder="type: mark as delivered"
            disabled={updating}
            className="w-full h-10 px-3.5 bg-white rounded-lg border border-stone-300 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all font-medium"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 font-sans">
          <button
            type="button"
            onClick={onClose}
            disabled={updating}
            className="h-10 px-4 text-xs font-semibold rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-40 text-center"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={!isDeliveredTypedValid || updating}
            className={`h-10 px-4 text-xs font-bold rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 shadow-xs ${
              isDeliveredTypedValid && !updating
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 cursor-pointer'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed opacity-60'
            }`}
          >
            {updating ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Updating...</span>
              </>
            ) : (
              <>
                <HiOutlineCheck className="w-4 h-4 stroke-2" />
                <span>Confirm Delivered</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Reusable Order Details modal shared by OrdersView and ReturnsView.
 */
export default function OrderDetailsModal({
  order,
  onClose,
  onOrderUpdated,
  onRequestMarkDelivered,
}) {
  const confirm = useConfirm();
  const { companyName } = useTheme();

  const [updatingOrderStatus, setUpdatingOrderStatus] = useState(false);
  const [shiprocketDispatchOpen, setShiprocketDispatchOpen] = useState(false);
  const [shiprocketTrackingOpen, setShiprocketTrackingOpen] = useState(false);
  const [shiprocketTrackingOrderId, setShiprocketTrackingOrderId] = useState(null);
  const [showInvoiceDispatch, setShowInvoiceDispatch] = useState(false);
  const [invoiceMethods, setInvoiceMethods] = useState(['email', 'whatsapp']);
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const [internalMarkDeliveredOrder, setInternalMarkDeliveredOrder] = useState(null);
  const [typedConfirmText, setTypedConfirmText] = useState('');
  const invoiceDispatchRef = useRef(null);

  useEffect(() => {
    setShowInvoiceDispatch(false);
  }, [order?._id]);

  useEffect(() => {
    if (showInvoiceDispatch) {
      window.requestAnimationFrame(() => {
        invoiceDispatchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }, [showInvoiceDispatch]);

  useEffect(() => {
    if (!order) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [order]);

  if (!order) return null;

  const orderId = order._id || order.id;

  const handleClose = () => {
    setShowInvoiceDispatch(false);
    onClose?.();
  };

  const handleUpdateStatus = async (newStatus) => {
    try {
      setUpdatingOrderStatus(true);
      await api.patch(`/orders/${orderId}/status`, { orderStatus: newStatus });
      clearRequestCache('orders:');
      toast.success(`Order updated to ${newStatus}`);

      if (String(newStatus).toLowerCase() === 'delivered') {
        onOrderUpdated?.({ ...order, orderStatus: newStatus, status: newStatus }, true);
        handleClose();
      } else {
        onOrderUpdated?.({ ...order, orderStatus: newStatus, status: newStatus }, false);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
      toast.error(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingOrderStatus(false);
    }
  };

  const handleSendInvoice = async () => {
    if (!orderId) return;
    if (invoiceMethods.length === 0) {
      toast.error('Please select at least one delivery method (Email or WhatsApp).');
      return;
    }

    try {
      setSendingInvoice(true);
      const res = await api.post('/orders/send-invoice', {
        id: orderId,
        methods: invoiceMethods,
      });

      const dispatched = res.data?.data?.dispatched || invoiceMethods;
      toast.success(`Invoice dispatched successfully via ${dispatched.join(' & ')}!`);
      setShowInvoiceDispatch(false);
    } catch (err) {
      console.error('Invoice dispatch failed:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to dispatch invoice');
    } finally {
      setSendingInvoice(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!orderId) return;
    try {
      setDownloadingInvoice(true);
      const res = await api.get(`/orders/${orderId}/invoice`, {
        responseType: 'blob',
      });

      const safeOrderNum = (order.orderNumber || 'ORD').replace(/[^a-zA-Z0-9_-]/g, '_');
      const brandPrefix =
        (companyName || 'Jewels')
          .replace(/[^a-zA-Z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .toUpperCase() || 'JEWELS';
      downloadBlob(res.data, `${brandPrefix}_INVOICE_${safeOrderNum}.pdf`, 'application/pdf');
      toast.success('Invoice downloaded successfully');
    } catch (err) {
      console.error('Failed to download invoice:', err);
      toast.error('Could not download invoice. Please try again.');
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const openMarkDelivered = (targetOrder) => {
    if (onRequestMarkDelivered) {
      onRequestMarkDelivered(targetOrder);
      return;
    }
    setInternalMarkDeliveredOrder(targetOrder);
    setTypedConfirmText('');
  };

  const currentStatusLower = String(order.orderStatus || order.status || '').toLowerCase();

  return (
    <>
      {createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-stone-900/60 backdrop-blur-xs transition-opacity duration-200 animate-fadeIn cursor-pointer"
          onClick={handleClose}
        >
          <div
            className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-2xl flex flex-col overflow-hidden max-h-[92vh] sm:max-h-[90vh] transition-all transform duration-200 animate-scaleUp cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3 border-b border-stone-200/90 flex items-center justify-between gap-3 bg-gradient-to-b from-[#fcfaf6] to-stone-50/80 shrink-0">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="font-mono text-xs sm:text-sm font-bold text-[#8b6f4e] bg-white border border-[#e2d3bd] px-2.5 py-0.5 rounded-lg shadow-2xs shrink-0">
                  {order.orderNumber || 'Order'}
                </span>
                <span
                  className={`capitalize px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border shrink-0 ${
                    currentStatusLower === 'delivered'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : currentStatusLower === 'cancelled'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {order.orderStatus || order.status || 'Pending'}
                </span>
                <span className="text-[11px] text-stone-500 font-medium sm:border-l sm:border-stone-200 sm:pl-2.5 truncate">
                  Placed on {formatOrderDate(order.meta?.createdAt)}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {order.payment?.method && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-stone-200/90 text-[10.5px] font-semibold text-stone-700 shadow-2xs">
                    <span>{formatPaymentMethod(order.payment.method)}</span>
                    {order.payment?.status && (
                      <span className="text-stone-400">· {String(order.payment.status).toUpperCase()}</span>
                    )}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-8 h-8 rounded-full border border-stone-200 bg-white flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer shadow-2xs"
                  aria-label="Close modal"
                >
                  <HiOutlineX className="w-4 h-4 stroke-[2]" />
                </button>
              </div>
            </div>

            {/* Modal Body Scroll */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 luxury-scrollbar">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Column: Delivery Details & Ordered Items */}
                <div className="lg:col-span-8 space-y-4 min-w-0">
                  <div className="p-4 rounded-2xl border border-stone-200/80 bg-white shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#f6efe4] border border-[#e7dac6] flex items-center justify-center text-[#8b6f4e] shrink-0">
                          <HiOutlineLocationMarker className="w-4 h-4" />
                        </span>
                        <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                          Delivery Details
                        </span>
                      </div>
                      {order.shippingAddress?.country && (
                        <span className="text-[11px] font-semibold text-stone-600 bg-stone-100 border border-stone-200/70 px-2.5 py-0.5 rounded-full">
                          {order.shippingAddress.country}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-stone-50/70 border border-stone-200/60 p-3 space-y-1.5">
                        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                          Customer / Recipient
                        </span>
                        <p className="font-bold text-stone-900 text-sm">
                          {order.customer?.firstName
                            ? `${order.customer.firstName} ${order.customer.lastName || ''}`.trim()
                            : order.shippingAddress?.fullName || order.shippingAddress?.firstName || 'Valued Customer'}
                        </p>
                        <div className="space-y-1 text-stone-600 pt-0.5">
                          <p className="flex items-center gap-1.5 text-stone-700">
                            <HiOutlinePhone className="w-3.5 h-3.5 text-[#8b6f4e] shrink-0" />
                            <span>{order.shippingAddress?.phone || order.customer?.phone || 'Not provided'}</span>
                          </p>
                          {(order.shippingAddress?.email || order.customer?.email) && (
                            <p className="flex items-center gap-1.5 text-stone-600 break-all">
                              <HiOutlineMail className="w-3.5 h-3.5 text-[#8b6f4e] shrink-0" />
                              <span>{order.shippingAddress?.email || order.customer?.email}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl bg-stone-50/70 border border-stone-200/60 p-3 space-y-1.5">
                        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                          Order Shipping Address
                        </span>
                        <div className="space-y-0.5 text-stone-700 leading-relaxed">
                          {(order.shippingAddress?.addressLine || order.shippingAddress?.addressLine1 || order.shippingAddress?.address || order.shippingAddress?.street) && (
                            <p className="font-semibold text-stone-900">
                              {order.shippingAddress?.addressLine || order.shippingAddress?.addressLine1 || order.shippingAddress?.address || order.shippingAddress?.street}
                            </p>
                          )}
                          {order.shippingAddress?.apartment && (
                            <p className="text-stone-600">{order.shippingAddress.apartment}</p>
                          )}
                          {(order.shippingAddress?.city || order.shippingAddress?.state || order.shippingAddress?.postalCode) && (
                            <p className="text-stone-600">
                              {[order.shippingAddress?.city, order.shippingAddress?.state].filter(Boolean).join(', ')}
                              {order.shippingAddress?.postalCode ? ` - ${order.shippingAddress.postalCode}` : ''}
                            </p>
                          )}
                          {order.shippingAddress?.country && (
                            <p className="text-[11px] text-stone-400 font-medium pt-0.5">
                              {order.shippingAddress.country}
                            </p>
                          )}
                          {!order.shippingAddress?.addressLine && !order.shippingAddress?.addressLine1 && !order.shippingAddress?.city && (
                            <p className="text-stone-400 italic">No street address provided</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                        Ordered Items ({order.items?.length || 0})
                      </span>
                    </div>
                    <div className="divide-y divide-stone-100 border border-stone-200/80 rounded-2xl overflow-hidden bg-white shadow-2xs">
                      {(order.items || []).map((item, i) => {
                        const refDoc = item.refId;
                        const itemThumb = getOrderItemThumb(item);
                        const previewTarget =
                          refDoc && typeof refDoc === 'object'
                            ? {
                                ...refDoc,
                                title: refDoc.title || refDoc.basicInfo?.title || item.title,
                                slug: refDoc.slug || refDoc.basicInfo?.slug || item.slug,
                              }
                            : {
                                _id: typeof refDoc === 'string' ? refDoc : item.productId || item._id,
                                title: item.title,
                                slug: item.slug,
                              };
                        return (
                          <div
                            key={item._id || i}
                            onClick={() => openProductPreview(previewTarget)}
                            title="Open product on storefront"
                            className="group p-3.5 flex items-center gap-3.5 hover:bg-stone-50/80 transition-colors cursor-pointer"
                          >
                            <div className="w-14 h-14 rounded-xl bg-[#faf6f0] border border-stone-200/80 p-1 overflow-hidden flex items-center justify-center shrink-0">
                              {itemThumb ? (
                                <img src={itemThumb} alt={item.title} className="w-full h-full object-contain rounded-lg" />
                              ) : (
                                <span>💍</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-stone-900 group-hover:text-[#8b6f4e] group-hover:underline text-xs leading-snug line-clamp-2 transition-colors">
                                <span>{item.title || 'Jewellery Item'}</span>
                                <HiOutlineExternalLink className="inline-block w-3.5 h-3.5 ml-1.5 -mt-0.5 text-stone-400 group-hover:text-[#8b6f4e] transition-colors" />
                              </p>
                              <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] text-stone-600 mt-1.5">
                                {item.selectedMetal && (
                                  <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium border border-stone-200/70">
                                    {item.selectedMetal}
                                  </span>
                                )}
                                {item.selectedSize && (
                                  <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium border border-stone-200/70">
                                    Size: {item.selectedSize}
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded-md bg-[#faf5ed] text-[#8b6f4e] font-semibold border border-[#e7dac6]">
                                  Qty: {item.quantity || 1}
                                </span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-bold text-xs sm:text-sm text-[#8b6f4e] tabular-nums">
                                ₹{Number(item.totalItemPrice || item.price || 0).toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Sidebar: Price Breakdown, Shiprocket & Actions */}
                <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-0">
                  <div className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200/80 shadow-2xs space-y-2.5 text-xs">
                    <div className="pb-2 border-b border-stone-200/80">
                      <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                        Price Summary
                      </span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Subtotal</span>
                      <span className="font-semibold text-stone-800 tabular-nums">
                        ₹{Number(order.pricing?.subtotal || order.subtotal || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    {Number(order.pricing?.discount || order.discount || 0) > 0 && (
                      <div className="flex items-center justify-between text-emerald-700 font-semibold">
                        <span className="inline-flex items-center gap-1.5 flex-wrap">
                          <span>Discount</span>
                          {order.coupon?.code && (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                              {order.coupon.code}
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums">-₹{Number(order.pricing?.discount || order.discount).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-stone-600">
                      <span>Estimated Tax (GST 3%)</span>
                      <span className="font-semibold text-stone-800 tabular-nums">
                        ₹{Number(order.pricing?.tax || order.tax || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Shipping</span>
                      <span className="text-emerald-700 font-semibold">
                        {Number(order.pricing?.shipping || order.shipping || 0) === 0
                          ? 'FREE'
                          : `₹${order.pricing?.shipping || order.shipping}`}
                      </span>
                    </div>
                    <div className="mt-1 rounded-lg border border-[#e5d8c5] bg-[#f8f3eb]/80 px-3 py-1.5 flex justify-between items-center font-bold text-xs text-stone-900">
                      <span>Total Paid</span>
                      <span className="text-[13px] text-[#8b6f4e] tabular-nums">
                        ₹{Number(order.pricing?.total ?? 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {!['pending', 'cancelled', 'delivered'].includes(currentStatusLower) && (
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-stone-50 to-stone-100/80 border border-stone-200/90 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <HiOutlineTruck className="w-4 h-4 text-[#8b6f4e]" />
                          <span className="text-xs font-bold text-stone-900">Shiprocket Logistics</span>
                        </div>
                        {order.shiprocketInfo?.awbCode && (
                          <span className="px-2 py-0.5 rounded-md bg-stone-900 text-white font-mono text-[10px] font-bold tracking-wider">
                            AWB: {order.shiprocketInfo.awbCode}
                          </span>
                        )}
                      </div>

                      {!order.shiprocketInfo?.awbCode ? (
                        <button
                          type="button"
                          onClick={() => setShiprocketDispatchOpen(true)}
                          className="w-full h-9 px-3 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-xl shadow-2xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <span>Dispatch via Shiprocket</span>
                        </button>
                      ) : (
                        <div className="pt-2 border-t border-stone-200/70 space-y-2">
                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            <div className="bg-white p-2 rounded-lg border border-stone-200/80">
                              <span className="text-stone-400 block text-[10px]">Courier</span>
                              <span className="font-bold text-stone-800">
                                {order.shiprocketInfo.courierName || 'Shiprocket Partner'}
                              </span>
                            </div>
                            <div className="bg-white p-2 rounded-lg border border-stone-200/80">
                              <span className="text-stone-400 block text-[10px]">Status</span>
                              <span className="font-bold text-emerald-700 capitalize">
                                {order.shiprocketInfo.status || 'Active'}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setShiprocketTrackingOrderId(orderId);
                              setShiprocketTrackingOpen(true);
                            }}
                            className="w-full py-2 bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                          >
                            <HiOutlineExternalLink className="w-3.5 h-3.5" />
                            <span>Live Tracking</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {currentStatusLower === 'pending' && (
                    <div className="p-4 rounded-2xl border border-stone-200/90 bg-stone-50/70 shadow-2xs space-y-3 animate-fadeIn">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-[#f6efe4] border border-[#e7dac6] flex items-center justify-center text-[#8b6f4e] shrink-0 mt-0.5">
                          <HiOutlineClock className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-stone-900 uppercase tracking-wider">
                            Order Action Required
                          </span>
                          <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                            Confirm to move to Processing and unlock shipment dispatch.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const isConfirmed = await confirm({
                              title: `Cancel Order ${order.orderNumber}`,
                              message: `Are you sure you want to cancel order ${order.orderNumber}?`,
                              confirmText: 'Yes, Cancel Order',
                              cancelText: 'Keep Order',
                              type: 'danger',
                            });
                            if (isConfirmed) {
                              await handleUpdateStatus('cancelled');
                            }
                          }}
                          disabled={updatingOrderStatus}
                          className="h-9 px-3 bg-white hover:bg-rose-50 text-rose-600 border border-stone-200 hover:border-rose-200 text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <HiOutlineX className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const isConfirmed = await confirm({
                              title: `Accept Order ${order.orderNumber}`,
                              message: `Accept and move order ${order.orderNumber} to Processing status?`,
                              confirmText: 'Accept Order',
                              cancelText: 'Cancel',
                              type: 'success',
                            });
                            if (isConfirmed) {
                              await handleUpdateStatus('processing');
                            }
                          }}
                          disabled={updatingOrderStatus}
                          className="h-9 px-3 bg-[#8b6f4e] hover:bg-[#725a3f] text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <HiOutlineCheck className="w-3.5 h-3.5 stroke-[2.2]" />
                          <span>Accept</span>
                        </button>
                      </div>
                    </div>
                  )}
                </aside>
              </div>

              {showInvoiceDispatch && (
                <div
                  ref={invoiceDispatchRef}
                  className="rounded-2xl border border-[#e6dccd] bg-gradient-to-b from-[#fcfaf6] to-[#f7f2ea] p-4 shadow-sm space-y-3.5 animate-fadeIn"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#efe5d6] border border-[#e2d3bd] flex items-center justify-center text-[#8b6f4e] shrink-0">
                        <HiOutlineDocumentText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                            Dispatch Tax Invoice
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#8b6f4e] bg-white border border-[#e2d3bd] px-1.5 py-0.5 rounded">
                            {order.orderNumber}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          Choose one or more channels to send the official tax invoice.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowInvoiceDispatch(false)}
                      className="w-7 h-7 rounded-full border border-stone-200/80 bg-white flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
                      title="Close"
                    >
                      <HiOutlineX className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(() => {
                      const emailSelected = invoiceMethods.includes('email');
                      const emailAddr = order.customer?.email || order.shippingAddress?.email || 'N/A';
                      const waSelected = invoiceMethods.includes('whatsapp');
                      const waPhone = order.customer?.phone || order.shippingAddress?.phone || 'N/A';

                      const toggleMethod = (method) => {
                        setInvoiceMethods((prev) =>
                          prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
                        );
                      };

                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleMethod('email')}
                            aria-pressed={emailSelected}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              emailSelected
                                ? 'border-[#8b6f4e] bg-white ring-2 ring-[#8b6f4e]/15 shadow-2xs'
                                : 'border-stone-200/90 bg-white/75 hover:bg-white hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  emailSelected ? 'bg-[#f6efe4] text-[#8b6f4e]' : 'bg-stone-100 text-stone-500'
                                }`}
                              >
                                <HiOutlineMail className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-stone-900">Email</p>
                                <p className="text-[11px] text-stone-500 truncate">{emailAddr}</p>
                              </div>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                emailSelected
                                  ? 'bg-[#8b6f4e] border-[#8b6f4e] text-white'
                                  : 'border-stone-300 bg-white text-transparent'
                              }`}
                            >
                              <HiOutlineCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleMethod('whatsapp')}
                            aria-pressed={waSelected}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              waSelected
                                ? 'border-emerald-600 bg-white ring-2 ring-emerald-500/15 shadow-2xs'
                                : 'border-stone-200/90 bg-white/75 hover:bg-white hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  waSelected ? 'bg-emerald-50 text-emerald-600' : 'bg-stone-100 text-stone-500'
                                }`}
                              >
                                <IoLogoWhatsapp className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-stone-900">WhatsApp</p>
                                <p className="text-[11px] text-stone-500 truncate">{waPhone}</p>
                              </div>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                waSelected
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-stone-300 bg-white text-transparent'
                              }`}
                            >
                              <HiOutlineCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                            </span>
                          </button>
                        </>
                      );
                    })()}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setShowInvoiceDispatch(false)}
                      className="px-3.5 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-xs text-stone-700 font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSendInvoice}
                      disabled={sendingInvoice || invoiceMethods.length === 0}
                      className="px-4 py-1.5 bg-[#8b6f4e] hover:bg-[#725a3f] text-white text-xs font-bold rounded-xl shadow-2xs transition-all disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      {sendingInvoice ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Sending Invoice...</span>
                        </>
                      ) : (
                        <>
                          <HiOutlineCheck className="w-3.5 h-3.5 stroke-2" />
                          <span>Confirm &amp; Send</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 sm:p-4 border-t border-stone-200/90 bg-stone-50/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleDownloadInvoice}
                  disabled={downloadingInvoice}
                  className="px-3.5 py-2 bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs inline-flex items-center gap-1.5"
                  title="Download A4 PDF Tax Invoice"
                >
                  <HiOutlineDocumentDownload className="w-4 h-4 text-[#8b6f4e]" />
                  <span>{downloadingInvoice ? 'Downloading...' : 'Download Invoice'}</span>
                </button>

                {!['pending', 'returned', 'return requested', 'cancelled'].includes(currentStatusLower) && (
                  <button
                    type="button"
                    onClick={() => setShowInvoiceDispatch((prev) => !prev)}
                    className={`px-3.5 py-2 text-xs font-bold tracking-wide rounded-xl transition-all cursor-pointer shadow-2xs inline-flex items-center gap-1.5 ${
                      showInvoiceDispatch
                        ? 'bg-[#8b6f4e] text-white shadow-xs'
                        : 'bg-white hover:bg-[#faf5ed] border border-[#8b6f4e]/40 text-[#8b6f4e]'
                    }`}
                  >
                    <HiOutlinePaperAirplane className="w-3.5 h-3.5 rotate-90" />
                    <span>SEND INVOICE</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {currentStatusLower === 'processing' && (
                  <button
                    type="button"
                    onClick={() => openMarkDelivered(order)}
                    disabled={updatingOrderStatus}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <HiOutlineCheckCircle className="w-4 h-4 stroke-2" />
                    <span>Mark as Delivered</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-2xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      <ShiprocketDispatchModal
        isOpen={shiprocketDispatchOpen}
        onClose={() => setShiprocketDispatchOpen(false)}
        order={order}
        onSuccess={(updatedInfo) => {
          const updated = {
            ...order,
            shiprocketInfo: updatedInfo,
            orderStatus: order.orderStatus === 'pending' ? 'processing' : order.orderStatus,
          };
          clearRequestCache('orders:');
          onOrderUpdated?.(updated, false);
        }}
      />

      <ShiprocketTrackingModal
        isOpen={shiprocketTrackingOpen}
        onClose={() => {
          setShiprocketTrackingOpen(false);
          setShiprocketTrackingOrderId(null);
        }}
        orderId={shiprocketTrackingOrderId}
        awbCode={order?.shiprocketInfo?.awbCode}
      />

      <MarkDeliveredModal
        order={internalMarkDeliveredOrder}
        typedConfirmText={typedConfirmText}
        setTypedConfirmText={setTypedConfirmText}
        updating={updatingOrderStatus}
        onClose={() => {
          setInternalMarkDeliveredOrder(null);
          setTypedConfirmText('');
        }}
        onConfirm={async () => {
          await handleUpdateStatus('delivered');
          setInternalMarkDeliveredOrder(null);
          setTypedConfirmText('');
        }}
      />
    </>
  );
}
