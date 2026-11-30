import { useState, useEffect, useMemo, useRef } from 'react';
import {
  HiOutlineDocumentText,
  HiOutlineExternalLink,
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineTrash,
  HiOutlineUpload,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { staticPagesAPI } from '../../api/services';
import { useConfirm } from '../../contexts/ConfirmContext';
import { useTheme } from '../../contexts/ThemeContext';
import Modal from '../../components/common/Modal';
import ModuleHeader from '../../components/common/ModuleHeader';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import Pagination from '../../components/common/Pagination';
import usePagination from '../../hooks/usePagination';
import RichTextEditor from '../../components/common/RichTextEditor';
import RowActions from '../../components/common/RowActions';
import MobileGridList from '../../components/common/MobileGridList';
import { VITE_FRONT_URL } from '../../config/env';
import useSelection from '../../hooks/useSelection';
import { slugify, formatDateParts } from '../../utils/formatters';
import { extractListItems } from '../../utils/apiHelpers';
import { uploadWithPresignedUrl } from '../../utils/uploadWithPresignedUrl';

const EMPTY_CERTIFICATE = {
  title: '',
  name: '',
  url: '',
};

const EMPTY_PAGE = {
  title: '',
  slug: '',
  status: 'published',
  seo: {
    metaTitle: '',
    metaDescription: '',
    keywords: '',
  },
  content: '',
  faqs: [],
  certificates: [{ ...EMPTY_CERTIFICATE }],
};

function formatTitleFromFileName(name = '') {
  const withoutExt = String(name).replace(/\.[^/.]+$/, '');
  return withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SAMPLE_FAQS = [
  {
    title: 'Returns',
    question: 'Can I buy online and return to the store?',
    answer: 'Yes, you can visit any of our partner stores or contact our concierge within the eligible return window for inspection and processing.',
  },
  {
    title: 'Shipping & Delivery',
    question: 'Is my jewellery shipment insured during transit?',
    answer: 'Yes, every order is 100% insured during transit in tamper-evident luxury packaging and requires signature verification upon delivery.',
  },
  {
    title: 'Certificates & Purity',
    question: 'Do your diamond and gold pieces come with certificates?',
    answer: 'Yes, all fine gold jewellery is BIS hallmarked and our certified diamonds include recognised gemological grading certificates (IGI / GIA / SGL).',
  },
];

export default function StaticPagesView() {
  const confirm = useConfirm();
  const { companyName } = useTheme();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selection State for Checkboxes & Bulk Actions
  const {
    selectedIds,
    toggleSelect: handleToggleSelect,
    toggleSelectAll,
    isAllSelected: checkAllSelected,
    clearSelection,
    removeFromSelection,
  } = useSelection();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState(() => ({
    ...EMPTY_PAGE,
    certificates: [{ ...EMPTY_CERTIFICATE }],
  }));
  const [activeModalTab, setActiveModalTab] = useState('basic');
  const [uploadingDocIdx, setUploadingDocIdx] = useState(null);
  const slotDocInputRef = useRef(null);
  const uploadTargetIdxRef = useRef(null);

  // Fetch all pages
  const fetchPages = async () => {
    try {
      setLoading(true);
      const res = await staticPagesAPI.getAll();
      setPages(extractListItems(res));
    } catch (err) {
      console.error('Failed to load static pages:', err);
      toast.error('Failed to load static pages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPages();
  }, []);

  // Filtered pages for table
  const filteredPages = useMemo(() => {
    return pages.filter((p) => {
      const q = search.toLowerCase().trim();
      const seoTitle = p.seo?.metaTitle || p.seoTitle || '';
      const seoDescription = p.seo?.metaDescription || p.metaDescription || '';
      const seoKeywords = p.seo?.keywords || p.keywords || '';
      const matchesSearch =
        !q ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q) ||
        seoTitle.toLowerCase().includes(q) ||
        seoDescription.toLowerCase().includes(q) ||
        seoKeywords.toLowerCase().includes(q);

      const isPub = p.status === 'published' || p.status === 'active';
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'published' && isPub) ||
        (statusFilter === 'draft' && !isPub);

      return matchesSearch && matchesStatus;
    });
  }, [pages, search, statusFilter]);

  // Pagination hook (10 items per page)
  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedItems,
    totalPages,
    totalItems,
  } = usePagination(filteredPages, 10);

  // Selection handlers for checkboxes & bulk operations
  const isAllSelected = checkAllSelected(paginatedItems);

  const handleSelectAll = () => toggleSelectAll(paginatedItems);

  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (count === 0) return;

    const isConfirmed = await confirm({
      title: 'Delete Selected Pages',
      message: `Are you sure you want to delete ${count} selected static page${count > 1 ? 's' : ''}? This action cannot be undone.`,
      confirmText: `Delete (${count})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await staticPagesAPI.bulkDelete(Array.from(selectedIds));
      toast.success(`${count} static page${count > 1 ? 's' : ''} deleted successfully`);
      clearSelection();
      await fetchPages();
    } catch (err) {
      console.error('Failed to bulk delete pages:', err);
      toast.error(err.response?.data?.message || 'Failed to delete selected pages');
    }
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setIsCreatingNew(true);
    setSelectedId(null);
    setFormData({
      ...EMPTY_PAGE,
      seo: { ...EMPTY_PAGE.seo },
      faqs: [],
      certificates: [{ ...EMPTY_CERTIFICATE }],
    });
    setActiveModalTab('basic');
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (page) => {
    const existingCerts = Array.isArray(page.certificates)
      ? page.certificates
          .filter((cert) => cert?.url)
          .map((cert) => ({
            ...(cert?._id ? { _id: cert._id } : {}),
            title: cert?.title || '',
            name: cert?.name || cert?.fileName || cert?.url?.split('/').pop()?.split('?')[0] || 'document',
            url: cert?.url || '',
          }))
      : Array.isArray(page.documents)
      ? page.documents
          .filter((doc) => doc?.url)
          .map((doc) => ({
            title: doc?.title || '',
            name: doc?.name || doc?.fileName || doc?.url?.split('/').pop()?.split('?')[0] || 'document',
            url: doc?.url || '',
          }))
      : [];

    setIsCreatingNew(false);
    setSelectedId(page._id);
    setActiveModalTab('basic');
    setFormData({
      title: page.title || '',
      slug: page.slug || '',
      status: page.status === 'draft' ? 'draft' : 'published',
      seo: {
        metaTitle: page.seo?.metaTitle || page.seoTitle || '',
        metaDescription: page.seo?.metaDescription || page.metaDescription || '',
        keywords: page.seo?.keywords || page.keywords || '',
      },
      content: page.content || '',
      faqs: Array.isArray(page.faqs)
        ? page.faqs.map((item) => ({
            title: item?.title || '',
            question: item?.question || '',
            answer: item?.answer || '',
          }))
        : [],
      certificates: existingCerts.length > 0 ? existingCerts : [{ ...EMPTY_CERTIFICATE }],
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setIsCreatingNew(false);
  };

  // Auto-generate slug from title if not manually changed in create mode
  const handleTitleChange = (val) => {
    const updated = { ...formData, title: val };
    if (isCreatingNew || !formData.slug) {
      updated.slug = slugify(val);
    }
    setFormData(updated);
  };

  // Quick Toggle Status from Table Row
  const handleToggleStatus = async (page, e) => {
    e?.stopPropagation();
    const isPub = page.status === 'published' || page.status === 'active';
    const nextStatus = isPub ? 'draft' : 'published';
    try {
      await staticPagesAPI.update(page._id, { status: nextStatus });
      setPages((prev) =>
        prev.map((p) => (p._id === page._id ? { ...p, status: nextStatus } : p))
      );
      toast.success(nextStatus === 'published' ? 'Page published' : 'Page set to draft');
    } catch (err) {
      console.error('Failed to toggle status:', err);
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  // Save / Update Handler
  const handleSave = async (overrideStatus = null) => {
    if (!formData.title.trim()) {
      setActiveModalTab('basic');
      toast.error('Please enter a page title');
      return;
    }
    const cleanSlug = slugify(String(formData.slug || formData.title).replace(/^\/+|\/+$/g, ''));

    if (!cleanSlug) {
      setActiveModalTab('basic');
      toast.error('Please enter a valid URL slug');
      return;
    }

    const rawFaqs = Array.isArray(formData.faqs) ? formData.faqs : [];
    const nonEmptyFaqs = rawFaqs
      .map((item) => ({
        title: String(item?.title || '').trim(),
        question: String(item?.question || '').trim(),
        answer: String(item?.answer || '').trim(),
      }))
      .filter((item) => item.title || item.question || item.answer);

    if (nonEmptyFaqs.some((item) => !item.question || !item.answer)) {
      setActiveModalTab('faqs');
      toast.error('Please enter both Question and Answer for every FAQ item');
      return;
    }

    const rawCertificates = Array.isArray(formData.certificates) ? formData.certificates : [];
    if (rawCertificates.some((cert) => String(cert?.title || '').trim() && !cert?.url)) {
      setActiveModalTab('documents');
      toast.error('Please upload a document for every titled certificate item');
      return;
    }

    const cleanCertificates = rawCertificates
      .filter((cert) => cert?.url)
      .map((cert, idx) => ({
        ...(cert?._id ? { _id: cert._id } : {}),
        url: String(cert.url).trim(),
        name: String(cert?.name || '').trim() || cert.url.split('/').pop()?.split('?')[0] || `certificate-${idx + 1}`,
        title: String(cert?.title || '').trim() || `Certificate ${idx + 1}`,
      }));

    const payload = {
      ...formData,
      slug: cleanSlug,
      status: overrideStatus || formData.status,
      faqs: nonEmptyFaqs,
      certificates: cleanCertificates,
    };

    setSaving(true);
    try {
      if (isCreatingNew) {
        await staticPagesAPI.create(payload);
        toast.success('Static page created successfully!');
      } else {
        await staticPagesAPI.update(selectedId, payload);
        toast.success('Static page updated successfully!');
      }
      setIsModalOpen(false);
      await fetchPages();
    } catch (err) {
      console.error('Failed to save static page:', err);
      const msg = err.response?.data?.message || 'Failed to save static page';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // Delete Handler
  const handleDelete = async (pageId, pageTitle, e) => {
    e?.stopPropagation();
    const isConfirmed = await confirm({
      title: 'Delete Static Page',
      message: `Are you sure you want to delete the static page "${pageTitle}"? This cannot be undone.`,
      confirmText: 'Delete Page',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await staticPagesAPI.delete(pageId);
      toast.success('Page deleted successfully');
      removeFromSelection(pageId);
      await fetchPages();
    } catch (err) {
      console.error('Failed to delete page:', err);
      toast.error(err.response?.data?.message || 'Failed to delete page');
    }
  };

  const buildStorefrontUrl = (slug) => `${VITE_FRONT_URL}/${(slug || '').replace(/^\/+/, '')}`;
  const openStorefrontPage = (slug) => {
    if (!slug) return;
    window.open(buildStorefrontUrl(slug), '_blank', 'noopener,noreferrer');
  };
  const formatPageDateParts = (page) =>
    formatDateParts(page?.meta?.updatedAt || page?.updatedAt || page?.meta?.createdAt || page?.createdAt);

  const isFaqPage =
    /faq/i.test(formData.slug || '') ||
    /faq/i.test(formData.title || '') ||
    (Array.isArray(formData.faqs) && formData.faqs.length > 0);

  const handleAddFaq = () => {
    setFormData((prev) => ({
      ...prev,
      faqs: [...(Array.isArray(prev.faqs) ? prev.faqs : []), { title: '', question: '', answer: '' }],
    }));
  };

  const handleUpdateFaq = (index, field, value) => {
    setFormData((prev) => {
      const next = [...(Array.isArray(prev.faqs) ? prev.faqs : [])];
      if (!next[index]) return prev;
      next[index] = { ...next[index], [field]: value };
      return { ...prev, faqs: next };
    });
  };

  const handleRemoveFaq = (index) => {
    setFormData((prev) => ({
      ...prev,
      faqs: (Array.isArray(prev.faqs) ? prev.faqs : []).filter((_, idx) => idx !== index),
    }));
  };

  const handleLoadSampleFaqs = () => {
    setFormData((prev) => ({
      ...prev,
      faqs: SAMPLE_FAQS,
    }));
  };

  const uploadSingleDocument = async (file) => {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    const isImage = /^image\//i.test(file.type || '') || /\.(png|jpe?g|webp|gif|avif)$/i.test(file.name || '');
    if (!isPdf && !isImage) {
      throw new Error(`Unsupported file "${file.name}". Please upload PDF, PNG, JPG, WEBP, or AVIF.`);
    }

    const uploaded = await uploadWithPresignedUrl(file, 'certificates', null, {
      compress: isImage,
    });

    return {
      url: uploaded.url,
      name: file.name || uploaded.url?.split('/').pop()?.split('?')[0] || 'certificate',
      title: formatTitleFromFileName(file.name) || 'Certificate',
    };
  };

  const handleAddDocumentBox = () => {
    setFormData((prev) => ({
      ...prev,
      certificates: [...(Array.isArray(prev.certificates) ? prev.certificates : []), { ...EMPTY_CERTIFICATE }],
    }));
  };

  const handleTriggerSlotUpload = (index) => {
    uploadTargetIdxRef.current = index;
    slotDocInputRef.current?.click();
  };

  const handleUploadSlotDocument = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const idx = uploadTargetIdxRef.current;
    if (!file || idx === null || idx === undefined) return;

    const hadFile = Boolean(formData.certificates?.[idx]?.url);
    setUploadingDocIdx(idx);
    try {
      const uploadedCert = await uploadSingleDocument(file);
      setFormData((prev) => {
        const next = [...(Array.isArray(prev.certificates) && prev.certificates.length > 0 ? prev.certificates : [{ ...EMPTY_CERTIFICATE }])];
        const existingTitle = String(next[idx]?.title || '').trim();
        next[idx] = {
          ...(next[idx]?._id ? { _id: next[idx]._id } : {}),
          ...uploadedCert,
          title: existingTitle || uploadedCert.title,
        };
        return { ...prev, certificates: next };
      });
      toast.success(hadFile ? 'Certificate replaced successfully' : 'Certificate uploaded successfully');
    } catch (err) {
      console.error('Failed to upload certificate:', err);
      toast.error(err?.response?.data?.message || err?.message || 'Failed to upload file');
    } finally {
      setUploadingDocIdx(null);
      uploadTargetIdxRef.current = null;
    }
  };

  const handleUpdateDocumentTitle = (index, value) => {
    setFormData((prev) => {
      const next = [...(Array.isArray(prev.certificates) && prev.certificates.length > 0 ? prev.certificates : [{ ...EMPTY_CERTIFICATE }])];
      if (!next[index]) next[index] = { ...EMPTY_CERTIFICATE };
      next[index] = { ...next[index], title: value };
      return { ...prev, certificates: next };
    });
  };

  const handleRemoveDocument = (index) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.certificates) ? prev.certificates : [];
      if (current.length <= 1) {
        return { ...prev, certificates: [{ ...EMPTY_CERTIFICATE }] };
      }
      return {
        ...prev,
        certificates: current.filter((_, idx) => idx !== index),
      };
    });
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* ─── Page Header ────────────────────────────────────── */}
      <ModuleHeader
        title="Content Pages"
        subtitle="Manage the content, legal policies, and story pages displayed across your storefront"
        onAdd={handleOpenAdd}
        addLabel="Create Page"
      />

      {/* ─── Search & Filters Toolbar ────────────────────────── */}
      <div className="bg-white p-3.5 rounded-2xl border border-stone-200/90 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <HiOutlineSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search pages by title, slug, or content..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm text-stone-800 placeholder-stone-400 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e] focus:bg-white transition-all font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1 bg-stone-100/80 border border-stone-200/80 rounded-xl p-1 text-xs">
            {['all', 'published', 'draft'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatusFilter(s);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-semibold capitalize transition-all cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {s === 'all' ? 'All' : s === 'published' ? 'Active' : 'Draft'}
              </button>
            ))}
          </div>

          {/* Bulk Delete Button */}
          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={selectedIds.size === 0}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border shadow-2xs whitespace-nowrap ${
              selectedIds.size > 0
                ? 'bg-[#fef2f2] text-[#ef4444] border-[#fee2e2] hover:bg-[#fee2e2] hover:border-[#fca5a5] active:scale-95 ring-1 ring-red-200/50 cursor-pointer'
                : 'bg-white text-stone-300 border-stone-200/90 cursor-not-allowed opacity-60'
            }`}
          >
            <HiOutlineTrash className="w-3.5 h-3.5 shrink-0 text-[#ef4444]" />
            <span>Delete{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}</span>
          </button>

          {/* Count pill */}
          <span className="text-xs font-semibold text-stone-500 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200/80 shrink-0">
            {filteredPages.length} {filteredPages.length === 1 ? 'Page' : 'Pages'}
          </span>
        </div>
      </div>

      {/* ─── Full-Width Records Table / List (Mobile Grid + Desktop Table) ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
        <MobileGridList
          loading={loading}
          loadingText="Loading static pages..."
          isEmpty={filteredPages.length === 0}
          emptyText="No static pages found."
          items={paginatedItems}
          showSelectAll
          allSelected={isAllSelected}
          onSelectAll={handleSelectAll}
          renderCard={(page, idx) => {
            const isSelected = selectedIds.has(page._id);
            const { date } = formatPageDateParts(page);
            const isPub = page.status === 'published' || page.status === 'active';
            const srNo = (currentPage - 1) * pageSize + idx + 1;

            return (
              <div
                key={page._id}
                onClick={() => handleOpenEdit(page)}
                className={`rounded-xl border p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5 ${
                  isSelected ? 'border-[#8b6f4e]/60 bg-[#faf6f0]/90' : 'border-stone-200/90 hover:border-stone-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handleToggleSelect(page._id)}
                      className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 text-xs truncate">{page.title}</p>
                      <p className="font-mono text-[10px] text-stone-400 truncate">#{srNo} · /{page.slug}</p>
                    </div>
                  </div>
                  <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                    <RowActions
                      onOpenWebsite={page.slug ? () => openStorefrontPage(page.slug) : undefined}
                      websiteTitle="View on Storefront"
                      onEdit={() => handleOpenEdit(page)}
                      editTitle="Edit Page"
                      onDelete={(e) => handleDelete(page._id, page.title, e)}
                      deleteTitle="Delete Page"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[11px]" onClick={(e) => e.stopPropagation()}>
                  <ToggleSwitch
                    checked={isPub}
                    onChange={() => handleToggleStatus(page)}
                    size="sm"
                  />
                  <span className="text-stone-400">{date}</span>
                </div>
              </div>
            );
          }}
        />

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm text-stone-700">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3.5 pl-4 pr-1 w-8">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
                    title="Select all on this page"
                  />
                </th>
                <th className="py-3.5 px-3 text-center w-14 whitespace-nowrap">SR NO</th>
                <th className="py-3.5 px-4">Page Title &amp; Slug</th>
                <th className="py-3.5 px-4 hidden md:table-cell">SEO Title &amp; Meta Preview</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 hidden sm:table-cell whitespace-nowrap">Last Updated</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-stone-400">
                    <div className="w-6 h-6 border-2 border-[#8b6f4e] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading static pages...
                  </td>
                </tr>
              ) : filteredPages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-stone-400">
                    No static pages found.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((page, idx) => {
                  const isSelected = selectedIds.has(page._id);
                  const { date, time } = formatPageDateParts(page);
                  const isPub = page.status === 'published' || page.status === 'active';

                  return (
                    <tr
                      key={page._id}
                      onClick={() => handleOpenEdit(page)}
                      className={`hover:bg-[#faf6f0]/70 transition-colors cursor-pointer group ${
                        isSelected ? 'bg-[#faf6f0]/90' : ''
                      }`}
                    >
                      {/* Col 0: Checkbox */}
                      <td className="py-3.5 pl-4 pr-1 w-8" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(page._id)}
                          className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
                        />
                      </td>

                      {/* Col 0.5: SR NO */}
                      <td className="py-3.5 px-3 text-center text-xs text-stone-500 font-mono font-medium whitespace-nowrap">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>

                      {/* Col 1: Page Title & Slug */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-stone-100 border border-stone-200/70 text-stone-600 group-hover:bg-[#faf6f0] group-hover:border-[#8b6f4e]/30 group-hover:text-[#8b6f4e] flex items-center justify-center shrink-0 transition-all">
                            <HiOutlineDocumentText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-stone-900 group-hover:text-[#8b6f4e] transition-colors block text-xs sm:text-sm truncate">
                              {page.title}
                            </span>
                            <span className="font-mono text-[11px] text-stone-400 block mt-0.5">
                              /{page.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Col 2: SEO Details */}
                      <td className="py-3.5 px-4 hidden md:table-cell max-w-xs">
                        {(() => {
                          const metaTitle = page.seo?.metaTitle || page.seoTitle || '';
                          const metaDesc = page.seo?.metaDescription || page.metaDescription || '';
                          return (
                            <>
                              <p className="font-medium text-stone-800 text-xs truncate" title={metaTitle}>
                                {metaTitle || <span className="text-stone-300 italic">No SEO title</span>}
                              </p>
                              <p className="text-[11px] text-stone-400 truncate mt-0.5" title={metaDesc}>
                                {metaDesc || <span className="text-stone-300 italic">No meta description</span>}
                              </p>
                            </>
                          );
                        })()}
                      </td>

                      {/* Col 3: Status Toggle */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handleToggleStatus(page, e)}
                          title="Click to toggle status"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                            isPub
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-stone-100 text-stone-500 border border-stone-200 hover:bg-stone-200'
                          }`}
                        >
                          <span>{isPub ? 'Active' : 'Draft'}</span>
                        </button>
                      </td>

                      {/* Col 4: Last Updated */}
                      <td className="py-3.5 px-4 hidden sm:table-cell whitespace-nowrap">
                        <span className="text-xs font-semibold text-stone-700 block">{date}</span>
                        <span className="text-[10px] text-stone-400 block font-mono mt-0.5">{time}</span>
                      </td>

                      {/* Col 5: Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <RowActions
                          onOpenWebsite={page.slug ? () => openStorefrontPage(page.slug) : undefined}
                          websiteTitle="View on Storefront"
                          onEdit={() => handleOpenEdit(page)}
                          editTitle="Edit Page"
                          onDelete={(e) => handleDelete(page._id, page.title, e)}
                          deleteTitle="Delete Page"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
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
              itemLabel="pages"
            />
          </div>
        )}
      </div>

      {/* ─── Edit / Create Modal ─────────────────────────────── */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        maxWidth="max-w-4xl"
        title={isCreatingNew ? 'Create New Static Page' : `Edit Page: ${formData.title || 'Untitled'}`}
        subtitle={
          isCreatingNew
            ? 'Publish a new content, policy, or story page across your storefront.'
            : `URL Path: /${formData.slug || ''}`
        }
        footer={
          <>
            <button
              type="button"
              onClick={handleCloseModal}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-4 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('published')}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#8b6f4e] hover:bg-[#785e40] rounded-xl shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : isCreatingNew ? 'Publish Page' : 'Save Changes'}
            </button>
          </>
        }
      >
        <div className="space-y-4 pt-1">
          {/* Modal Navigation Tabs */}
          <div className="flex items-center gap-6 border-b border-stone-200 overflow-x-auto scrollbar-none">
            {[
              { id: 'basic', label: '1. Basic Info' },
              { id: 'content', label: '2. Page Content' },
              {
                id: 'documents',
                label: '3. Documents & Images',
                count: (formData.certificates || []).filter((cert) => Boolean(cert?.url)).length,
              },
              { id: 'seo', label: '4. SEO' },
              ...(isFaqPage
                ? [
                    {
                      id: 'faqs',
                      label: '5. FAQs',
                      count: (formData.faqs || []).length,
                    },
                  ]
                : []),
            ].map((tab) => {
              const isActive = activeModalTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveModalTab(tab.id)}
                  style={isActive ? { borderColor: 'var(--theme-primary, #8b6f4e)' } : undefined}
                  className={`inline-flex items-center gap-2 text-xs pb-3 pt-1 shrink-0 transition-all cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-stone-900 font-bold'
                      : 'text-stone-500 hover:text-stone-800 font-semibold border-transparent'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-[#8b6f4e]/15 text-[#8b6f4e]'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ─── TAB 1: BASIC INFO ─── */}
          {activeModalTab === 'basic' && (
            <div className="space-y-4">
              {/* Row 1: Title & URL Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Page Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g. Our Story"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    URL Slug <span className="text-red-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-xs text-stone-400 font-mono font-medium">/</span>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                        })
                      }
                      placeholder="our-story"
                      className="w-full pl-7 pr-3.5 py-2.5 text-xs sm:text-sm text-stone-900 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e] font-mono transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Status Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                <div>
                  <label className="block text-xs font-bold text-stone-800">Publishing Status</label>
                  <p className="text-[11px] text-stone-500">
                    {formData.status === 'published'
                      ? 'Visible on storefront navigation and accessible publicly'
                      : 'Hidden from storefront as a draft'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={formData.status === 'published'}
                    onChange={() =>
                      setFormData({
                        ...formData,
                        status: formData.status === 'published' ? 'draft' : 'published',
                      })
                    }
                    size="md"
                    ariaLabel="Toggle Page Status"
                  />
                  <span className="text-xs font-bold text-stone-700 min-w-[60px]">
                    {formData.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 4: SEO ─── */}
          {activeModalTab === 'seo' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-stone-700">Meta Title</label>
                  </div>
                  <textarea
                    rows={3}
                    value={formData.seo?.metaTitle || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, seo: { ...formData.seo, metaTitle: e.target.value } })
                    }
                    placeholder={`e.g. Our Story | ${companyName} - Handcrafted Luxury Jewellery`}
                    className="w-full px-3.5 py-2 text-xs text-stone-900 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e] transition-all resize-y"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-stone-700">Meta Description</label>
                    <span className="text-[10px] text-stone-400">
                      {(formData.seo?.metaDescription || '').length}/160
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={160}
                    value={formData.seo?.metaDescription || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seo: { ...formData.seo, metaDescription: e.target.value },
                      })
                    }
                    placeholder={`Discover the story behind ${companyName}...`}
                    className="w-full px-3.5 py-2 text-xs text-stone-900 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e] transition-all resize-y"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">SEO Keywords</label>
                <textarea
                  rows={2}
                  value={formData.seo?.keywords || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, seo: { ...formData.seo, keywords: e.target.value } })
                  }
                  placeholder="e.g. fine jewellery, diamond rings, gold jewellery"
                  className="w-full px-3.5 py-2 text-xs text-stone-900 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e] transition-all resize-y"
                />
              </div>
            </div>
          )}

          {/* ─── TAB 2: PAGE CONTENT ─── */}
          {activeModalTab === 'content' && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-2">
                Page Content <span className="text-red-500">*</span>
              </label>
              <div className="border border-stone-200 rounded-xl overflow-hidden shadow-2xs">
                <RichTextEditor
                  value={formData.content}
                  onChange={(val) => setFormData((prev) => ({ ...prev, content: val }))}
                  placeholder="Compose your rich static page content..."
                  minHeight="380px"
                />
              </div>
            </div>
          )}

          {/* ─── TAB 3: DOCUMENTS & IMAGES ─── */}
          {activeModalTab === 'documents' && (() => {
            const documentItems =
              Array.isArray(formData.certificates) && formData.certificates.length > 0
                ? formData.certificates
                : [{ ...EMPTY_CERTIFICATE }];
            const attachedCount = documentItems.filter((cert) => Boolean(cert?.url)).length;

            return (
              <div className="space-y-3">
                <input
                  ref={slotDocInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.avif,application/pdf,image/*"
                  onChange={handleUploadSlotDocument}
                  className="hidden"
                />

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <HiOutlineDocumentText className="w-4 h-4 text-[#8b6f4e] shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wide text-stone-800">
                      Certificate &amp; Compliance Documents (PDF / Image)
                    </span>
                    {attachedCount > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold shrink-0">
                        {attachedCount} Attached
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={uploadingDocIdx !== null}
                    onClick={handleAddDocumentBox}
                    style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                    className="w-8 h-8 rounded-lg text-white flex items-center justify-center hover:brightness-95 transition-all disabled:opacity-50 cursor-pointer shadow-2xs shrink-0"
                    title="Add another document box"
                    aria-label="Add another document box"
                  >
                    <HiOutlinePlus className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {documentItems.map((cert, index) => {
                    const hasFile = Boolean(cert?.url);
                    const isPdf = /\.pdf(\?|$)/i.test(cert.url || cert.name || '');
                    const isUploadingSlot = uploadingDocIdx === index;

                    return (
                      <div
                        key={cert._id || `doc-slot-${index}`}
                        className="rounded-xl border border-[#e7dfd3] bg-[#fdfbf8] p-3.5 space-y-2.5 flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#8b6f4e] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                                {index + 1}
                              </span>
                              <span className="text-xs font-bold text-stone-800">
                                Document {index + 1}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {hasFile && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                  Attached
                                </span>
                              )}
                              {(documentItems.length > 1 || hasFile || Boolean(cert?.title)) && (
                                <button
                                  type="button"
                                  disabled={uploadingDocIdx !== null}
                                  onClick={() => handleRemoveDocument(index)}
                                  className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                                  title={documentItems.length > 1 ? 'Remove box' : 'Clear box'}
                                  aria-label={documentItems.length > 1 ? 'Remove document box' : 'Clear document box'}
                                >
                                  <HiOutlineTrash className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wide text-stone-600 mb-1">
                              Document Title
                            </label>
                            <input
                              type="text"
                              value={cert.title || ''}
                              onChange={(e) => handleUpdateDocumentTitle(index, e.target.value)}
                              placeholder="e.g. Primary BIS Certificate"
                              className="w-full px-3 py-1.5 text-xs text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                            />
                          </div>
                        </div>

                        {!hasFile ? (
                          <div
                            onClick={() => uploadingDocIdx === null && handleTriggerSlotUpload(index)}
                            className="rounded-lg border border-dashed border-stone-300 bg-white hover:bg-stone-50/80 hover:border-[#8b6f4e]/60 p-3.5 text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-2"
                          >
                            <p className="text-[11px] font-medium text-stone-500">
                              {isUploadingSlot ? 'Uploading file...' : 'Upload PDF or image certificate'}
                            </p>
                            <button
                              type="button"
                              disabled={uploadingDocIdx !== null}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTriggerSlotUpload(index);
                              }}
                              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white hover:brightness-95 transition-all disabled:opacity-50 cursor-pointer shadow-2xs"
                            >
                              <HiOutlineUpload className="w-3.5 h-3.5" />
                              <span>{isUploadingSlot ? 'Uploading...' : 'Upload Document'}</span>
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-lg border border-stone-200/80 bg-white p-2.5 space-y-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isPdf ? (
                                <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0">
                                  <HiOutlineDocumentText className="w-4 h-4" />
                                </div>
                              ) : (
                                <img
                                  src={cert.url}
                                  alt={cert.title || cert.name || `Certificate ${index + 1}`}
                                  className="w-10 h-10 rounded-lg object-cover border border-stone-200 bg-stone-50 shrink-0"
                                />
                              )}

                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-semibold text-stone-800 truncate">
                                  {cert.name || cert.url?.split('/').pop()?.split('?')[0] || `certificate-${index + 1}`}
                                </p>
                                <a
                                  href={cert.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline"
                                >
                                  <span>View</span>
                                  <HiOutlineExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-stone-100">
                              <button
                                type="button"
                                disabled={uploadingDocIdx !== null}
                                onClick={() => handleTriggerSlotUpload(index)}
                                className="px-2.5 py-1 rounded-md border border-stone-200 bg-white hover:bg-stone-50 text-[11px] font-semibold text-stone-700 transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                {isUploadingSlot ? 'Uploading...' : 'Change'}
                              </button>
                              <button
                                type="button"
                                disabled={uploadingDocIdx !== null}
                                onClick={() => handleRemoveDocument(index)}
                                className="px-2.5 py-1 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-[11px] font-semibold text-red-600 transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* ─── TAB 4: FAQs (Title, Question & Answer array) ─── */}
          {isFaqPage && activeModalTab === 'faqs' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-bold text-stone-800">
                    FAQ Questions & Answers ({(formData.faqs || []).length})
                  </label>
                  <p className="text-[11px] text-stone-500">
                    Group items by Title (e.g. Returns, Shipping, Sizing). Items sharing the same title appear together.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(formData.faqs || []).length === 0 && (
                    <button
                      type="button"
                      onClick={handleLoadSampleFaqs}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 transition-colors cursor-pointer"
                    >
                      Load Sample FAQs
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddFaq}
                    style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white hover:brightness-95 transition-all cursor-pointer"
                  >
                    <HiOutlinePlus className="w-3.5 h-3.5" />
                    <span>Add FAQ</span>
                  </button>
                </div>
              </div>

              {(formData.faqs || []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-5 text-center text-xs text-stone-500">
                  No FAQ entries added yet. Click <span className="font-semibold text-stone-700">Add FAQ</span> to add a Title, Question, and Answer.
                </div>
              ) : (
                <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {formData.faqs.map((faq, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-stone-200/90 bg-stone-50/50 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                          FAQ #{index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFaq(index)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Remove FAQ"
                        >
                          <HiOutlineTrash className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                            Title / Category
                          </label>
                          <input
                            type="text"
                            value={faq.title || ''}
                            onChange={(e) => handleUpdateFaq(index, 'title', e.target.value)}
                            placeholder="e.g. Returns"
                            className="w-full px-3 py-2 text-xs text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                            Question <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={faq.question || ''}
                            onChange={(e) => handleUpdateFaq(index, 'question', e.target.value)}
                            placeholder="e.g. Can I buy online and return to the store?"
                            className="w-full px-3 py-2 text-xs text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Answer <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          rows={2}
                          value={faq.answer || ''}
                          onChange={(e) => handleUpdateFaq(index, 'answer', e.target.value)}
                          placeholder="e.g. Yes, you can."
                          className="w-full px-3 py-2 text-xs text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e] resize-y"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
