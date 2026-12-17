import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  HiOutlineX,
  HiOutlineTruck,
  HiOutlineCheck,
  HiOutlineLocationMarker,
  HiOutlineRefresh,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { logisticsAPI } from '../../api/services';

/**
 * Shiprocket Forward Dispatch Modal
 */
export function ShiprocketDispatchModal({
  isOpen,
  onClose,
  order,
  onSuccess,
}) {
  const [loadingRates, setLoadingRates] = useState(false);
  const [couriers, setCouriers] = useState([]);
  const [ratesWarning, setRatesWarning] = useState('');
  const [ratesError, setRatesError] = useState('');
  const [selectedCourierId, setSelectedCourierId] = useState(null);
  const [selectedCourierName, setSelectedCourierName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const orderTargetId = order?._id || order?.id;

  const fetchRates = () => {
    if (!orderTargetId) return;
    setLoadingRates(true);
    setRatesError('');
    setRatesWarning('');
    logisticsAPI
      .getCourierRates(orderTargetId)
      .then((res) => {
        const payload = res?.data?.data || res?.data || {};
        const rawList =
          payload?.availableCouriers ||
          res?.data?.message?.availableCouriers ||
          res?.data?.availableCouriers ||
          (Array.isArray(payload) ? payload : []) ||
          [];

        const warningText = payload?.warning ? String(payload.warning) : '';
        setRatesWarning(warningText);

        // Sort ascending by price (lowest to highest)
        const sorted = [...rawList].sort(
          (a, b) => (Number(a.rate) || 0) - (Number(b.rate) || 0)
        );

        setCouriers(sorted);
        if (sorted.length > 0) {
          setSelectedCourierId(sorted[0].courierId);
          setSelectedCourierName(sorted[0].courierName);
        } else {
          setSelectedCourierId(null);
          setSelectedCourierName('');
        }
      })
      .catch((err) => {
        const msg = err?.response?.data?.message || err?.message || 'Unable to fetch live courier rates.';
        console.warn('Failed to fetch courier rates:', msg);
        setCouriers([]);
        setSelectedCourierId(null);
        setSelectedCourierName('');
        setRatesError(msg);
        toast.error(msg);
      })
      .finally(() => setLoadingRates(false));
  };

  useEffect(() => {
    if (isOpen && orderTargetId) {
      setCouriers([]);
      setSelectedCourierId(null);
      setSelectedCourierName('');
      setRatesError('');
      setRatesWarning('');
      fetchRates();
    }
  }, [isOpen, orderTargetId]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !order) return null;

  const handleDispatch = async () => {
    setIsSubmitting(true);
    try {
      const payload = {
        courierId: selectedCourierId,
        courierName: selectedCourierName,
        length: 10,
        breadth: 10,
        height: 10,
        weight: 0.5,
      };

      const res = await logisticsAPI.createShipment(orderTargetId, payload);
      toast.success(res?.data?.message || 'Shipment & AWB allocated successfully!');
      if (onSuccess) onSuccess(res?.data?.data?.shiprocketInfo || res?.data?.shiprocketInfo);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to dispatch shipment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deliveryCity = order.shippingAddress?.city || 'Destination';
  const deliveryPincode = order.shippingAddress?.postalCode || order.shippingAddress?.pincode || '';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[99999] bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden border border-stone-200/90 animate-scaleUp cursor-default flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200/90 bg-gradient-to-b from-[#fcfaf6] to-stone-50/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#f6efe4] border border-[#e7dac6] flex items-center justify-center text-[#8b6f4e] shadow-2xs shrink-0">
              <HiOutlineTruck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-sm sm:text-base text-stone-900">
                  Shiprocket Dispatch
                </h3>
                {order.orderNumber && (
                  <span className="font-mono text-[11px] font-bold text-[#8b6f4e] bg-white border border-[#e2d3bd] px-2 py-0.5 rounded-md shadow-2xs">
                    {order.orderNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 mt-0.5 truncate">
                Allocate shipment tracking &amp; AWB to {deliveryCity}
                {deliveryPincode ? ` (${deliveryPincode})` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-stone-200 bg-white flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            <HiOutlineX className="w-4 h-4 stroke-[2]" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto luxury-scrollbar">
          {/* Courier Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-800">
                  Courier Partner
                </label>
                <span className="px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200/80 text-[10.5px] font-semibold text-stone-600 tabular-nums">
                  {couriers.length} Serviceable
                </span>
              </div>
              {loadingRates ? (
                <span className="text-[11px] text-[#8b6f4e] font-semibold animate-pulse">
                  Checking live rates...
                </span>
              ) : (
                <button
                  type="button"
                  onClick={fetchRates}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
                >
                  <HiOutlineRefresh className="w-3 h-3" />
                  <span>Refresh Rates</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5 luxury-scrollbar">
              {loadingRates ? (
                <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-6 flex items-center justify-center gap-2.5 text-xs font-medium text-stone-500">
                  <div className="w-4 h-4 border-2 border-stone-300 border-t-[#8b6f4e] rounded-full animate-spin" />
                  <span>Fetching serviceable courier partners...</span>
                </div>
              ) : (
                <>
                  {couriers.map((c, idx) => {
                    const isSelected = selectedCourierId === c.courierId;
                    const isLowest = idx === 0;
                    return (
                      <div
                        key={c.courierId}
                        onClick={() => {
                          setSelectedCourierId(c.courierId);
                          setSelectedCourierName(c.courierName);
                        }}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-wrap items-center justify-between gap-2 ${
                          isSelected
                            ? 'border-[#8b6f4e] bg-[#faf6f0] ring-1 ring-[#8b6f4e]/40 shadow-2xs'
                            : 'border-stone-200 hover:border-stone-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'border-[#8b6f4e] bg-[#8b6f4e] text-white'
                                : 'border-stone-300'
                            }`}
                          >
                            {isSelected && <HiOutlineCheck className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-stone-900 text-xs sm:text-sm">
                                {c.courierName}
                              </span>
                              {isLowest && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px] uppercase tracking-wider">
                                  Lowest Price
                                </span>
                              )}
                              {c.isAir && (
                                <span className="px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-700 font-semibold text-[10px]">
                                  AIR
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-1">
                              <span>★ {c.rating || 4.5}</span>
                              <span>·</span>
                              <span>Est. Delivery: {c.etd}</span>
                              {c.codAvailable && <span>· COD Available</span>}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-sm text-[#8b6f4e] tabular-nums block">
                            ₹{Number(c.rate || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {couriers.length === 0 && (ratesError || ratesWarning) && (
                    <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-4 text-xs text-amber-900 space-y-1">
                      <p className="font-bold">Live Rates Unavailable</p>
                      <p className="text-[11px] leading-relaxed">
                        {ratesError || ratesWarning}
                        {deliveryPincode ? ` (Delivery Pincode: ${deliveryPincode})` : ''}
                      </p>
                    </div>
                  )}

                  {couriers.length === 0 && !ratesError && !ratesWarning && (
                    <div className="rounded-2xl border border-dashed border-stone-200/90 bg-stone-50/60 p-5 flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#f6efe4] border border-[#e7dac6] flex items-center justify-center text-[#8b6f4e] shrink-0">
                        <HiOutlineTruck className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-900">
                          Auto-Allocation Enabled
                        </p>
                        <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                          Standard Shiprocket multi-carrier auto-allocation will select the optimal courier and generate the AWB automatically.
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-stone-50/80 border-t border-stone-200/90 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 px-4 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDispatch}
            disabled={isSubmitting}
            className="h-9 px-4 rounded-xl bg-[#8b6f4e] hover:bg-[#725a3f] text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Allocating AWB...</span>
              </>
            ) : (
              <>
                <HiOutlineTruck className="w-4 h-4" />
                <span>Confirm &amp; Allocate AWB</span>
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
 * Shiprocket Live Tracking Modal
 */
export function ShiprocketTrackingModal({
  isOpen,
  onClose,
  orderId,
  awbCode,
}) {
  const [loading, setLoading] = useState(false);
  const [tracking, setTracking] = useState(null);

  useEffect(() => {
    if (isOpen && (orderId || awbCode)) {
      setLoading(true);
      const request = orderId
        ? logisticsAPI.trackOrder(orderId)
        : logisticsAPI.trackOrder(awbCode);

      request
        .then((res) => {
          setTracking(res?.data?.data || res?.data);
        })
        .catch((err) => {
          toast.error(err.response?.data?.message || err.message || 'Tracking details unavailable');
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, orderId, awbCode]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const scans = tracking?.scans || [];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[99999] bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-stone-200 animate-scale-in cursor-default"
      >
        <div className="px-5 py-4 border-b border-stone-200/90 bg-gradient-to-b from-[#fcfaf6] to-stone-50/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#f6efe4] border border-[#e7dac6] flex items-center justify-center text-[#8b6f4e] shrink-0">
              <HiOutlineLocationMarker className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-stone-900">
                Live Shipment Tracking
              </h3>
              <p className="text-[11px] text-stone-500 font-mono truncate">
                AWB: {tracking?.awb || awbCode || 'Pending'} · {tracking?.courierName || 'Carrier'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-stone-200 bg-white flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            <HiOutlineX className="w-4 h-4 stroke-[2]" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
          {loading ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-7 h-7 border-2 border-stone-300 border-t-[#8b6f4e] rounded-full animate-spin mx-auto" />
              <p className="text-stone-500 font-medium">Fetching real-time scans from courier hub...</p>
            </div>
          ) : tracking ? (
            <>
              {/* Current Status Badge Card */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-[#faf6f0] border border-[#8b6f4e]/30 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-stone-400 block">Current Status</span>
                  <span className="font-bold text-sm text-stone-900 block mt-0.5">
                    {tracking.currentStatus || 'IN TRANSIT'}
                  </span>
                  {tracking.etd && (
                    <span className="text-[11px] text-[#8b6f4e] font-medium block mt-0.5">
                      Estimated Delivery: {tracking.etd}
                    </span>
                  )}
                </div>
                <div className="text-right text-[11px] text-stone-500">
                  <span className="block font-medium">{tracking.origin || 'Warehouse'}</span>
                  <span className="block font-bold text-stone-800">➔ {tracking.destination || 'Customer'}</span>
                </div>
              </div>

              {/* Transit Timeline Scans */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-2">
                  Transit Milestones &amp; Hub Scans
                </span>

                <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-stone-200">
                  {scans.length > 0 ? (
                    scans.map((scan, i) => (
                      <div key={i} className="relative">
                        <div
                          className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                            i === 0
                              ? 'bg-[#8b6f4e] border-white ring-2 ring-[#8b6f4e]'
                              : 'bg-stone-300 border-white'
                          }`}
                        />
                        <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200/80 space-y-0.5">
                          <p className="font-semibold text-stone-900 text-xs">
                            {scan.activity}
                          </p>
                          <div className="flex items-center justify-between text-[10px] text-stone-500">
                            <span>{scan.location || 'Transit Hub'}</span>
                            <span>{new Date(scan.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-4 text-center text-stone-500 text-xs">
                      Shipment is awaiting first carrier hub scan.
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-stone-500">
              No tracking information available yet.
            </div>
          )}
        </div>

        <div className="p-3 bg-stone-50 border-t border-stone-200 text-right">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
