import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import {
  IoClose,
  IoPricetagOutline,
  IoCheckmarkCircleOutline,
} from 'react-icons/io5';
import { ornateAPI } from '../../api/services';
import { money } from '../../utils/formatters';

export default function OrnateMarkupModal({
  isOpen,
  onClose,
  selectedIds = [],
  selectionType = 'groups', // 'groups' | 'products'
  onComplete,
}) {
  const [markupPercentage, setMarkupPercentage] = useState('40');
  const [mrpMarkupPercentage, setMrpMarkupPercentage] = useState('');
  const [mrpMode, setMrpMode] = useState('keep_existing'); // 'keep_existing' | 'apply_all'
  const [scope, setScope] = useState('selected'); // 'selected' | 'all'
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');

  const selectedCount = Array.isArray(selectedIds) ? selectedIds.length : 0;
  const busy = applying;

  useEffect(() => {
    if (!isOpen) return undefined;
    setError('');
    setMrpMode('keep_existing');
    setScope(selectedCount > 0 ? 'selected' : 'all');

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedCount, busy, onClose]);

  if (!isOpen) return null;

  const parsedPct = Number(markupPercentage);
  const isValidPct =
    markupPercentage !== '' &&
    Number.isFinite(parsedPct) &&
    parsedPct >= 0 &&
    parsedPct <= 1000;

  const hasMrpPct = mrpMarkupPercentage !== '';
  const parsedMrpPct = hasMrpPct ? Number(mrpMarkupPercentage) : 0;
  const isMrpRequiredAndMissing = mrpMode === 'apply_all' && !hasMrpPct;
  const isValidMrpPct =
    !isMrpRequiredAndMissing &&
    (!hasMrpPct || (Number.isFinite(parsedMrpPct) && parsedMrpPct >= 0 && parsedMrpPct <= 1000));

  const sampleSalesValue = 1000;
  const sampleSalePrice = isValidPct
    ? sampleSalesValue + Math.round((sampleSalesValue * parsedPct) / 100)
    : sampleSalesValue;
  const sampleMrpPrice =
    isValidMrpPct && hasMrpPct && parsedMrpPct > 0
      ? Math.round(sampleSalePrice * (1 + parsedMrpPct / 100))
      : sampleSalePrice;

  const buildPayload = () => {
    const useSelected = scope === 'selected' && selectedCount > 0;
    return {
      markupPercentage: parsedPct,
      ...(hasMrpPct ? { mrpMarkupPercentage: parsedMrpPct } : {}),
      overwriteExistingMrpMarkup: mrpMode === 'apply_all',
      previewOnly: false,
      ...(useSelected
        ? selectionType === 'products'
          ? { productIds: selectedIds }
          : { groupIds: selectedIds }
        : {}),
    };
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!isValidPct) {
      setError('Enter a valid Markup % between 0 and 1000');
      return;
    }
    if (!isValidMrpPct) {
      setError('Enter the MRP Markup % to apply to all products (or select Keep Existing)');
      return;
    }
    if (busy) return;

    setError('');
    setApplying(true);
    toast.loading(`Updating Ornate product prices (+${parsedPct}%)...`, {
      id: 'ornate-markup-apply',
    });
    try {
      const res = await ornateAPI.applyMarkupPrices(buildPayload());
      const data = res.data?.data || {};
      toast.success(
        res.data?.message ||
          `Updated ${data.updatedCount || 0} Ornate product(s) with ${parsedPct}% markup`,
        { id: 'ornate-markup-apply' }
      );
      onComplete?.(data);
      onClose?.();
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || 'Failed to update Ornate markup prices';
      setError(msg);
      toast.error(msg, { id: 'ornate-markup-apply' });
    } finally {
      setApplying(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm"
        onClick={() => !busy && onClose?.()}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ornate-markup-title"
        className="relative w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#f4ece0] text-[#8b6f4e] flex items-center justify-center shrink-0">
              <IoPricetagOutline size={20} />
            </div>
            <div className="min-w-0">
              <h2 id="ornate-markup-title" className="text-base font-bold text-stone-900">
                Ornate Markup Price Update
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Fetches Ornate ERP <code className="font-mono">TodaysSalesValue</code> by{' '}
                <code className="font-mono">LabelNo</code> and applies Sale &amp; MRP markup %.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close markup modal"
            className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
          >
            <IoClose size={20} />
          </button>
        </header>

        {/* Body */}
        <form onSubmit={handleApplySubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Markup % & MRP Markup % Inputs */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                  Markup % (on TodaysSalesValue) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="1000"
                    step="0.01"
                    required
                    disabled={busy}
                    value={markupPercentage}
                    onChange={(e) => {
                      setMarkupPercentage(e.target.value);
                      setError('');
                    }}
                    placeholder="e.g. 40"
                    className="w-full h-10 pl-3.5 pr-9 text-sm font-bold rounded-xl border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                    %
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                  MRP Markup % (on Sale Price)
                  {mrpMode === 'apply_all' && <span className="text-rose-500 ml-1">*</span>}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="1000"
                    step="0.01"
                    required={mrpMode === 'apply_all'}
                    disabled={busy}
                    value={mrpMarkupPercentage}
                    onChange={(e) => {
                      setMrpMarkupPercentage(e.target.value);
                      setError('');
                    }}
                    placeholder={
                      mrpMode === 'apply_all'
                        ? 'e.g. 20 (applied to all)'
                        : 'e.g. 20 (fills missing only)'
                    }
                    className="w-full h-10 pl-3.5 pr-9 text-sm font-bold rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                    %
                  </span>
                </div>
              </div>
            </div>

            {/* MRP Markup % Option Selector: Keep as-is vs Apply Same to All */}
            <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2">
              <p className="text-xs font-semibold text-stone-800">
                MRP Markup % Action
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    mrpMode === 'keep_existing'
                      ? 'border-[#8b6f4e] bg-[#faf5ee]/60'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="ornate-mrp-mode"
                    value="keep_existing"
                    checked={mrpMode === 'keep_existing'}
                    onChange={() => {
                      setMrpMode('keep_existing');
                      setError('');
                    }}
                    className="mt-0.5 accent-[#8b6f4e]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-stone-900">Keep Existing Field Value</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Keeps each product&apos;s existing <code className="font-mono">mrpMarkupPercentage</code>; fills entered % only where missing.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    mrpMode === 'apply_all'
                      ? 'border-[#8b6f4e] bg-[#faf5ee]/60'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="ornate-mrp-mode"
                    value="apply_all"
                    checked={mrpMode === 'apply_all'}
                    onChange={() => {
                      setMrpMode('apply_all');
                      setError('');
                    }}
                    className="mt-0.5 accent-[#8b6f4e]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-stone-900">Apply Same to All Products</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Applies the entered MRP Markup % above to all matched Ornate products.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-[#8b6f4e]/25 bg-white px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-stone-500">
                Formula Example (Base {money(sampleSalesValue)})
              </span>
              <span className="font-bold text-stone-900 tabular-nums">
                Sale: <span className="text-[#8b6f4e]">{money(sampleSalePrice)}</span>
                <span className="mx-2 text-stone-300">|</span>
                MRP:{' '}
                {mrpMode === 'apply_all' ? (
                  <span className="text-[#8b6f4e]">
                    {hasMrpPct ? money(sampleMrpPrice) : 'Enter MRP Markup %'}
                  </span>
                ) : hasMrpPct ? (
                  <span className="text-[#8b6f4e]">
                    {money(sampleMrpPrice)}{' '}
                    <span className="text-[10px] font-normal text-stone-400">
                      (only missing; keeps existing)
                    </span>
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-stone-600">
                    Uses each product&apos;s existing MRP Markup %
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Scope Selector */}
          <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-2.5">
            <p className="text-xs font-semibold text-stone-800">Update Scope</p>
            {selectedCount > 0 && (
              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-stone-200 cursor-pointer hover:bg-stone-50">
                <input
                  type="radio"
                  name="ornate-markup-scope"
                  value="selected"
                  checked={scope === 'selected'}
                  onChange={() => setScope('selected')}
                  className="mt-0.5 accent-[#8b6f4e]"
                />
                <div className="text-xs">
                  <p className="font-semibold text-stone-900">
                    Only Selected Items ({selectedCount}{' '}
                    {selectionType === 'products' ? 'product' : 'group'}
                    {selectedCount === 1 ? '' : 's'})
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Updates only the checked Ornate products in your current selection.
                  </p>
                </div>
              </label>
            )}

            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-stone-200 cursor-pointer hover:bg-stone-50">
              <input
                type="radio"
                name="ornate-markup-scope"
                value="all"
                checked={scope === 'all'}
                onChange={() => setScope('all')}
                className="mt-0.5 accent-[#8b6f4e]"
              />
              <div className="text-xs">
                <p className="font-semibold text-stone-900">
                  Existing Ornate Products Matched by LabelNo
                </p>
                <p className="text-[11px] text-stone-500">
                  Matches each synced Ornate product in DB one-by-one via Ornate{' '}
                  <code className="font-mono">LabelNo</code>. Unmatched or non-Ornate products are
                  untouched, and no new products are created.
                </p>
              </div>
            </label>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-stone-100">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !isValidPct || !isValidMrpPct}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#8b6f4e] hover:bg-[#785e40] text-xs font-semibold text-white shadow-xs cursor-pointer disabled:opacity-40"
            >
              <IoCheckmarkCircleOutline size={15} />
              <span>{applying ? 'Updating Prices...' : 'Apply Markup & Update'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body
  );
}
