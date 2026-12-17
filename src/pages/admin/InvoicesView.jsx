import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  HiOutlineDocumentText,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineCash,
  HiOutlineDocumentDownload,
  HiOutlineTrash,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { invoicesAPI } from '../../api/services';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadBlob } from '../../utils/fileDownload';
import { useAdminPageSize } from '../../utils/adminPagination';
import useDebounce from '../../hooks/useDebounce';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import Dropdown from '../../components/common/Dropdown';
import Pagination from '../../components/common/Pagination';
import TableSrNo from '../../components/common/TableSrNo';
import MobileGridList from '../../components/common/MobileGridList';
import { ViewActionButton, EditActionButton, DeleteActionButton } from '../../components/common/RowActions';
import InvoiceFormModal from '../../components/invoices/InvoiceFormModal';
import InvoicePreviewModal from '../../components/invoices/InvoicePreviewModal';

const STATUS_BADGE_MAP = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  issued: 'bg-blue-50 text-blue-700 border-blue-200',
  draft: 'bg-amber-50 text-amber-700 border-amber-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'issued', label: 'Issued' },
  { value: 'paid', label: 'Paid' },
  { value: 'draft', label: 'Draft' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function InvoicesView() {
  const confirm = useConfirm();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [pagination, setPagination] = useState({ totalDocs: 0, totalPages: 1 });
  const [summary, setSummary] = useState({
    totalInvoices: 0,
    totalBilled: 0,
    paidCount: 0,
    issuedCount: 0,
    draftCount: 0,
  });

  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      const res = await invoicesAPI.getAll({
        page: currentPage,
        limit: pageSize,
        search: debouncedSearch || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      const list = Array.isArray(res?.data?.data) ? res.data.data : [];
      setItems(list);
      if (res?.data?.pagination) {
        setPagination(res.data.pagination);
      }
      if (res?.data?.summary) {
        setSummary(res.data.summary);
      }
    } catch (err) {
      console.error('Failed to load invoices:', err);
      toast.error(err.response?.data?.message || 'Could not load invoices');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleOpenCreate = () => {
    setEditingInvoice(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = async (inv) => {
    try {
      const res = await invoicesAPI.getById(inv._id);
      setPreviewInvoice(null);
      setEditingInvoice(res?.data?.data || inv);
      setIsFormOpen(true);
    } catch {
      setEditingInvoice(inv);
      setIsFormOpen(true);
    }
  };

  const handleDownloadPdf = async (inv) => {
    try {
      setDownloadingId(inv._id);
      const res = await invoicesAPI.downloadPdf(inv._id);
      const safeNum = String(inv.invoiceNumber || 'INVOICE').replace(/[^a-zA-Z0-9_-]/g, '_');
      downloadBlob(res.data, `INVOICE_${safeNum}.pdf`, 'application/pdf');
      toast.success('Invoice PDF downloaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not download invoice PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (inv) => {
    const ok = await confirm({
      title: 'Delete Invoice',
      message: `Are you sure you want to delete invoice "${inv.invoiceNumber}"? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await invoicesAPI.delete(inv._id);
      toast.success('Invoice deleted successfully');
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(inv._id);
        return next;
      });
      fetchInvoices();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete invoice');
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    const ok = await confirm({
      title: 'Delete Selected Invoices',
      message: `Are you sure you want to delete ${ids.length} selected invoice(s)?`,
      confirmText: `Delete (${ids.length})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await invoicesAPI.bulkDelete(ids);
      toast.success(`${ids.length} invoice(s) deleted`);
      setSelectedIds(new Set());
      fetchInvoices();
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete selected invoices');
    }
  };

  const allOnPageSelected = items.length > 0 && items.every((it) => selectedIds.has(it._id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        items.forEach((it) => next.delete(it._id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        items.forEach((it) => next.add(it._id));
        return next;
      });
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const statCards = useMemo(
    () => [
      {
        title: 'Total Invoices',
        value: String(summary.totalInvoices || 0),
        icon: HiOutlineDocumentText,
        color: 'bronze',
      },
      {
        title: 'Total Billed',
        value: formatCurrency(summary.totalBilled || 0),
        icon: HiOutlineCash,
        color: 'gold',
      },
      {
        title: 'Paid Invoices',
        value: String(summary.paidCount || 0),
        icon: HiOutlineCheckCircle,
        color: 'green',
      },
      {
        title: 'Issued / Draft',
        value: String((summary.issuedCount || 0) + (summary.draftCount || 0)),
        icon: HiOutlineClock,
        color: 'blue',
      },
    ],
    [summary]
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <ModuleHeader
        title="Invoices"
        subtitle="Create GST product invoices with Gold price breakup, Silver MRP pricing, bank details & terms."
        onAdd={handleOpenCreate}
        addLabel="Create Invoice"
      />

      <StatCards cards={statCards} />

      <SearchFilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setCurrentPage(1);
        }}
        placeholder="Search invoice no., customer, phone, GSTIN, or product..."
        extraActions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 h-[42px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-xs hover:bg-rose-700 cursor-pointer"
              >
                <HiOutlineTrash className="w-4 h-4" />
                <span>Delete ({selectedIds.size})</span>
              </button>
            )}
              <div className="w-40">
              <Dropdown
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val || 'all');
                  setCurrentPage(1);
                }}
                options={STATUS_OPTIONS}
                buttonClassName="!h-[42px] !rounded-xl !text-xs"
              />
            </div>
          </div>
        }
      />

      {/* Mobile Card List */}
      <MobileGridList
        items={items}
        loading={loading}
        emptyMessage="No invoices created yet."
        renderCard={(inv, idx) => (
          <div key={inv._id} className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2.5 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-bold text-stone-900">
                  #{(currentPage - 1) * pageSize + idx + 1} · {inv.invoiceNumber}
                </p>
                <p className="text-xs font-semibold text-stone-700 mt-0.5">{inv.customer?.name}</p>
                <p className="text-[11px] text-stone-500">{formatDate(inv.invoiceDate)}</p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                  STATUS_BADGE_MAP[inv.status] || STATUS_BADGE_MAP.issued
                }`}
              >
                {inv.status}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              <span className="font-mono text-sm font-bold text-stone-900">
                {formatCurrency(inv.pricing?.grandTotal || 0, { includeDecimals: true })}
              </span>
              <div className="flex items-center gap-1.5">
                <ViewActionButton onClick={() => setPreviewInvoice(inv)} />
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(inv)}
                  disabled={downloadingId === inv._id}
                  title="Download PDF"
                  className="w-7 h-7 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 inline-flex items-center justify-center cursor-pointer"
                >
                  <HiOutlineDocumentDownload className="w-3.5 h-3.5" />
                </button>
                <EditActionButton onClick={() => handleOpenEdit(inv)} />
                <DeleteActionButton onClick={() => handleDelete(inv)} />
              </div>
            </div>
          </div>
        )}
      />

      {/* Desktop Table */}
      <div className="hidden md:block rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left border-collapse">
            <thead>
              <tr className="bg-stone-50/80 border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-stone-300 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2 text-center w-14">Sr No</th>
                <th className="py-3 px-3">Invoice No.</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Products</th>
                <th className="py-3 px-3">GSTIN</th>
                <th className="py-3 px-3 text-right">Grand Total</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 pr-4 pl-3 text-right w-40">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-stone-400 font-medium">
                    Loading invoices...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-stone-400 font-medium">
                    No invoices found. Click &quot;Create Invoice&quot; to generate your first product invoice.
                  </td>
                </tr>
              ) : (
                items.map((inv, idx) => {
                  const goldCount = (inv.items || []).filter((it) => it.productType === 'gold').length;
                  const silverCount = (inv.items || []).filter((it) => it.productType === 'silver').length;
                  return (
                    <tr key={inv._id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(inv._id)}
                          onChange={() => toggleSelectRow(inv._id)}
                          className="rounded border-stone-300 cursor-pointer"
                        />
                      </td>
                      <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} className="py-3 px-2 text-center" />
                      <td className="py-3 px-3">
                        <div className="font-mono font-bold text-stone-900">{inv.invoiceNumber}</div>
                        <div className="text-[11px] text-stone-500">
                          {formatDate(inv.invoiceDate)}
                          {inv.orderNumber ? ` · ${inv.orderNumber}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-stone-900">{inv.customer?.name}</div>
                        <div className="text-[11px] text-stone-500">
                          {[inv.customer?.phone, inv.customer?.email].filter(Boolean).join(' · ') || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="font-semibold text-stone-800">{inv.items?.length || 0} item(s)</span>
                          {goldCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                              {goldCount} Gold
                            </span>
                          )}
                          {silverCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                              {silverCount} Silver
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-stone-700">
                        {inv.seller?.gstNumber || '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-stone-900">
                        {formatCurrency(inv.pricing?.grandTotal || 0, { includeDecimals: true })}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            STATUS_BADGE_MAP[inv.status] || STATUS_BADGE_MAP.issued
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 pl-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <ViewActionButton onClick={() => setPreviewInvoice(inv)} title="View Invoice" />
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(inv)}
                            disabled={downloadingId === inv._id}
                            title="Download A4 PDF"
                            className="w-7 h-7 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 inline-flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
                          >
                            <HiOutlineDocumentDownload className="w-3.5 h-3.5" />
                          </button>
                          <EditActionButton onClick={() => handleOpenEdit(inv)} title="Edit Invoice" />
                          <DeleteActionButton onClick={() => handleDelete(inv)} title="Delete Invoice" />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={pagination.totalPages || 1}
        totalDocs={pagination.totalDocs || 0}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setCurrentPage(1);
        }}
      />

      <InvoiceFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingInvoice(null);
        }}
        editingInvoice={editingInvoice}
        onSaved={fetchInvoices}
      />

      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        onDownloadPdf={handleDownloadPdf}
        downloadingPdf={Boolean(previewInvoice && downloadingId === previewInvoice._id)}
        onEdit={handleOpenEdit}
      />
    </div>
  );
}
