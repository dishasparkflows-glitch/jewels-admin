import { HiOutlineDocumentDownload, HiOutlinePencil } from 'react-icons/hi';
import Modal from '../common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function InvoicePreviewModal({
  invoice,
  onClose,
  onDownloadPdf,
  downloadingPdf = false,
  onEdit,
}) {
  if (!invoice) return null;

  const seller = invoice.seller || {};
  const customer = invoice.customer || {};
  const bank = invoice.bankDetails || {};
  const pricing = invoice.pricing || {};
  const items = Array.isArray(invoice.items) ? invoice.items : [];

  const typeLabel =
    invoice.invoiceType === 'proforma'
      ? 'PROFORMA INVOICE'
      : invoice.invoiceType === 'retail_invoice'
      ? 'RETAIL INVOICE'
      : 'TAX INVOICE';

  return (
    <Modal
      isOpen={Boolean(invoice)}
      onClose={onClose}
      title={`${typeLabel} — ${invoice.invoiceNumber}`}
      subtitle={`Date: ${formatDate(invoice.invoiceDate || invoice.meta?.createdAt)}${
        invoice.orderNumber ? ` • Order: ${invoice.orderNumber}` : ''
      } • Status: ${String(
        invoice.status || 'issued'
      ).toUpperCase()}`}
      maxWidth="max-w-4xl"
      className="p-4 sm:p-6"
    >
      <div className="space-y-4 overflow-y-auto pr-1 flex-1">
        {/* Seller & Buyer Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-3.5 space-y-1 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8b6f4e]">Seller Details</p>
            <p className="text-sm font-bold text-stone-900">{seller.companyName || 'Store'}</p>
            {seller.gstNumber && (
              <p className="font-mono text-[11px] font-semibold text-stone-800">
                GSTIN: {seller.gstNumber}
              </p>
            )}
            {seller.panNumber && (
              <p className="font-mono text-[11px] text-stone-600">PAN: {seller.panNumber}</p>
            )}
            {seller.address && <p className="text-stone-600">{seller.address}</p>}
            {(seller.phone || seller.email) && (
              <p className="text-stone-600">{[seller.phone, seller.email].filter(Boolean).join(' • ')}</p>
            )}
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-1 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8b6f4e]">Billed To</p>
            <p className="text-sm font-bold text-stone-900">{customer.name}</p>
            {customer.gstNumber && (
              <p className="font-mono text-[11px] font-semibold text-stone-800">
                GSTIN: {customer.gstNumber}
              </p>
            )}
            {(customer.phone || customer.email) && (
              <p className="text-stone-600">{[customer.phone, customer.email].filter(Boolean).join(' • ')}</p>
            )}
            {customer.billingAddress && <p className="text-stone-600">{customer.billingAddress}</p>}
            {customer.shippingAddress && customer.shippingAddress !== customer.billingAddress && (
              <p className="text-stone-500 text-[11px]">Ship to: {customer.shippingAddress}</p>
            )}
          </div>
        </div>

        {/* Product Line Items */}
        <div className="rounded-xl border border-stone-200 overflow-hidden">
          <div className="bg-stone-100/80 px-4 py-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-stone-600">
            <span>Product Details ({items.length})</span>
            <span>Amount</span>
          </div>
          <div className="divide-y divide-stone-200">
            {items.map((item, idx) => {
              const isGoldBreakup = item.productType === 'gold' && item.showPriceBreakup && item.priceBreakup;
              const pb = item.priceBreakup || {};
              return (
                <div key={item._id || idx} className="p-3.5 bg-white space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-11 h-11 rounded-lg object-cover border border-stone-200 shrink-0"
                        />
                      )}
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-stone-900">{item.title}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                          <span className="font-semibold uppercase text-[#8b6f4e]">
                            {item.productType === 'silver' ? 'Silver (MRP Only)' : item.productType}
                          </span>
                          {item.sku && <span className="font-mono">SKU: {item.sku}</span>}
                          {item.hsnCode && <span className="font-mono">HSN: {item.hsnCode}</span>}
                          {item.variantLabel && <span>{item.variantLabel}</span>}
                          <span>Qty: {item.quantity}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      {item.productType === 'silver' ? (
                        <div className="space-y-0.5">
                          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-700">
                            MRP: {formatCurrency(item.mrp ?? item.unitPrice, { includeDecimals: true })}
                          </span>
                          <p className="font-mono text-sm font-bold text-stone-900">
                            {formatCurrency(item.lineTotal, { includeDecimals: true })}
                          </p>
                        </div>
                      ) : (
                        <p className="font-mono text-sm font-bold text-stone-900">
                          {formatCurrency(item.lineTotal, { includeDecimals: true })}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Gold Price Breakup Display */}
                  {isGoldBreakup && (
                    <div className="rounded-lg border border-amber-200/80 bg-[#fcf9f2] p-2.5 text-[11px] space-y-1">
                      <p className="font-bold text-amber-900 uppercase tracking-wider text-[10px]">
                        Gold Price Breakup (Per Unit)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-stone-700">
                        <div className="flex justify-between">
                          <span>
                            Metal ({pb.metalWeight || 0}g × {formatCurrency(pb.metalRate || 0, { includeDecimals: true })}/g)
                          </span>
                          <span className="font-mono font-semibold">
                            {formatCurrency(pb.metalCost || 0, { includeDecimals: true })}
                          </span>
                        </div>
                        {Number(pb.centerDiamondCost || 0) > 0 && (
                          <div className="flex justify-between">
                            <span>Center Diamond ({pb.centerDiamondWeight || 0} ct)</span>
                            <span className="font-mono font-semibold">
                              {formatCurrency(pb.centerDiamondCost, { includeDecimals: true })}
                            </span>
                          </div>
                        )}
                        {Number(pb.colorStoneCost || 0) > 0 && (
                          <div className="flex justify-between">
                            <span>Center Color Stone ({pb.colorStoneWeight || 0} ct)</span>
                            <span className="font-mono font-semibold">
                              {formatCurrency(pb.colorStoneCost, { includeDecimals: true })}
                            </span>
                          </div>
                        )}
                        {Number(pb.sideDiamondCost || 0) > 0 && (
                          <div className="flex justify-between">
                            <span>Side Diamonds ({pb.sideDiamondWeight || 0} ct)</span>
                            <span className="font-mono font-semibold">
                              {formatCurrency(pb.sideDiamondCost, { includeDecimals: true })}
                            </span>
                          </div>
                        )}
                        {Number(pb.sideColorStoneCost || 0) > 0 && (
                          <div className="flex justify-between">
                            <span>Side Color Stone ({pb.sideColorStoneWeight || 0} ct)</span>
                            <span className="font-mono font-semibold">
                              {formatCurrency(pb.sideColorStoneCost, { includeDecimals: true })}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>Making / Labour Charge</span>
                          <span className="font-mono font-semibold">
                            {formatCurrency(pb.labourCharge || 0, { includeDecimals: true })}
                          </span>
                        </div>
                        {Number(pb.certificateCharge || 0) > 0 && (
                          <div className="flex justify-between">
                            <span>Certificate Charge</span>
                            <span className="font-mono font-semibold">
                              {formatCurrency(pb.certificateCharge, { includeDecimals: true })}
                            </span>
                          </div>
                        )}
                        {Number(pb.otherAmount || 0) > 0 && (
                          <div className="flex justify-between">
                            <span>Other Charges</span>
                            <span className="font-mono font-semibold">
                              {formatCurrency(pb.otherAmount, { includeDecimals: true })}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>GST ({pb.gstPercentage ?? item.gstPercentage ?? 3}%)</span>
                          <span className="font-mono font-semibold">
                            {formatCurrency(pb.gstAmount || 0, { includeDecimals: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bank Details & Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 text-xs space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8b6f4e]">Bank Details</p>
            {bank.accountHolderName && <p><span className="text-stone-500">A/C Holder:</span> <strong>{bank.accountHolderName}</strong></p>}
            {bank.bankName && <p><span className="text-stone-500">Bank:</span> <strong>{bank.bankName}</strong></p>}
            {bank.accountNumber && <p><span className="text-stone-500">Account No.:</span> <strong className="font-mono">{bank.accountNumber}</strong></p>}
            {bank.ifscCode && <p><span className="text-stone-500">IFSC:</span> <strong className="font-mono">{bank.ifscCode}</strong></p>}
            {bank.branchName && <p><span className="text-stone-500">Branch:</span> <strong>{bank.branchName}</strong></p>}
            {!bank.bankName && !bank.accountNumber && (
              <p className="text-stone-400">No bank details provided on this invoice.</p>
            )}
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-3.5 text-xs space-y-1.5">
            {Number(pricing.goldTaxableSubtotal || 0) > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Gold Taxable Subtotal</span>
                <span className="font-mono font-semibold">{formatCurrency(pricing.goldTaxableSubtotal, { includeDecimals: true })}</span>
              </div>
            )}
            {Number(pricing.silverMrpSubtotal || 0) > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Silver Items (MRP)</span>
                <span className="font-mono font-semibold">{formatCurrency(pricing.silverMrpSubtotal, { includeDecimals: true })}</span>
              </div>
            )}
            {Number(pricing.diamondSubtotal || 0) > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Diamond Subtotal</span>
                <span className="font-mono font-semibold">{formatCurrency(pricing.diamondSubtotal, { includeDecimals: true })}</span>
              </div>
            )}
            {Number(pricing.discount || 0) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono font-semibold">-{formatCurrency(pricing.discount, { includeDecimals: true })}</span>
              </div>
            )}
            {Number(pricing.gstTotal || 0) > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Total GST</span>
                <span className="font-mono font-semibold">{formatCurrency(pricing.gstTotal, { includeDecimals: true })}</span>
              </div>
            )}
            {Number(pricing.shipping || 0) > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Shipping</span>
                <span className="font-mono font-semibold">{formatCurrency(pricing.shipping, { includeDecimals: true })}</span>
              </div>
            )}
            <div className="pt-2 border-t border-stone-200 flex justify-between items-center text-sm font-bold text-stone-900">
              <span>Grand Total</span>
              <span className="font-mono text-base text-[#8b6f4e]">
                {formatCurrency(pricing.grandTotal || 0, { includeDecimals: true })}
              </span>
            </div>
          </div>
        </div>

        {/* Terms & Conditions */}
        {invoice.termsAndConditions && (
          <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 text-xs space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8b6f4e]">Terms &amp; Conditions</p>
            <p className="whitespace-pre-line text-stone-600 leading-relaxed">{invoice.termsAndConditions}</p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-stone-200">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(invoice)}
              className="h-9 px-4 rounded-xl border border-stone-200 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HiOutlinePencil className="w-3.5 h-3.5" />
              Edit
            </button>
          )}
          <button
            type="button"
            onClick={() => onDownloadPdf(invoice)}
            disabled={downloadingPdf}
            style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
            className="h-9 px-4 rounded-xl text-xs font-bold text-white shadow-xs hover:brightness-95 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <HiOutlineDocumentDownload className="w-4 h-4" />
            {downloadingPdf ? 'Generating PDF...' : 'Download A4 PDF'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl border border-stone-200 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
