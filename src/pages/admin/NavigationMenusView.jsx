import { useEffect, useRef, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  HiOutlinePlus,
  HiOutlineChevronRight,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineSearch,
  HiOutlineEye,
  HiOutlineX,
  HiOutlinePhotograph,
  HiOutlineCheck,
  HiOutlineUpload,
  HiOutlineTag,
  HiOutlineTemplate,
} from 'react-icons/hi';
import api from '../../api/axios';
import { fetchNextOrder } from '../../utils/nextOrder';
import toast from 'react-hot-toast';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import Dropdown from '../../components/common/Dropdown';
import ModuleHeader from '../../components/common/ModuleHeader';
import { EditActionButton, DeleteActionButton } from '../../components/common/RowActions';
import { deleteUploadedFile, uploadWithPresignedUrl } from '../../utils/uploadWithPresignedUrl';
import AdminImage from '../../components/common/AdminImage';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import { VITE_FRONT_URL } from '../../config/env';

// Preset luxury jewelry icons for 1-click selection
const PRESET_ICONS = [
  {
    id: 'ring',
    name: 'Ring',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="7"/><path d="M9 4l3-2 3 2-1.5 3h-3L9 4z"/></svg>`,
  },
  {
    id: 'earrings',
    name: 'Earrings',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="3"/><path d="M8 11v4a3 3 0 006 0v-4"/><circle cx="16" cy="8" r="3"/></svg>`,
  },
  {
    id: 'pendant',
    name: 'Pendant',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6c4 8 12 8 16 0"/><circle cx="12" cy="16" r="3"/><path d="M12 11v2"/></svg>`,
  },
  {
    id: 'bangle',
    name: 'Bangle',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="9" ry="6"/><circle cx="12" cy="6" r="1.5" fill="#85583f"/></svg>`,
  },
  {
    id: 'gold-bar',
    name: 'Gold Bar',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l4-9h10l4 9H3z"/><path d="M7 8l2-4h6l2 4"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
  },
  {
    id: 'diamond',
    name: 'Diamond',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 7-10 11L2 10l4-7z"/><path d="M2 10h20"/><path d="M12 21L8 10l4-7 4 7-4 11z"/></svg>`,
  },
  {
    id: 'sparkle',
    name: 'Sparkle',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4L12 2z"/><path d="M19 17l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z"/></svg>`,
  },
  {
    id: 'necklace',
    name: 'Necklace',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#85583f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8c2 9 16 9 18 0"/><path d="M8 14l4 5 4-5"/><circle cx="12" cy="19" r="1.5" fill="#85583f"/></svg>`,
  },
];

// Reusable micro-components
function DragHandle({ className = '', ...props }) {
  return (
    <span
      title="Drag to reorder"
      className={`inline-flex items-center justify-center p-1 rounded hover:bg-stone-200/50 text-stone-400 hover:text-[#85583f] cursor-grab active:cursor-grabbing shrink-0 transition-colors ${className}`}
      {...props}
    >
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="8" cy="5" r="1.8" />
        <circle cx="16" cy="5" r="1.8" />
        <circle cx="8" cy="12" r="1.8" />
        <circle cx="16" cy="12" r="1.8" />
        <circle cx="8" cy="19" r="1.8" />
        <circle cx="16" cy="19" r="1.8" />
      </svg>
    </span>
  );
}

export default function NavigationMenusView() {
  const confirm = useConfirm();

  // State
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categorySearch, setCategorySearch] = useState('');
  const [loadingCategories, setLoadingCategories] = useState(true);

  // Sections & items for active category
  const [sections, setSections] = useState([]);
  const [itemsBySection, setItemsBySection] = useState({});
  const [loadingContent, setLoadingContent] = useState(false);
  const [expandedSections, setExpandedSections] = useState({});
  const [activeTab, setActiveTab] = useState('sections'); // 'sections' | 'banners' | 'preview'
  const [contentSearch, setContentSearch] = useState('');
  const [quickItemTitles, setQuickItemTitles] = useState({});
  const [quickAddingSectionId, setQuickAddingSectionId] = useState(null);

  // Modals & Popups
  const [sectionModal, setSectionModal] = useState({ open: false, mode: 'create', data: null });
  const [itemModal, setItemModal] = useState({ open: false, mode: 'create', sectionId: null, data: null });
  const [bannerModal, setBannerModal] = useState({ open: false, mode: 'create', index: null, data: null });
  const [activeItemMenu, setActiveItemMenu] = useState(null); // ID of menu item with open popover
  const [savingModal, setSavingModal] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [togglingItemId, setTogglingItemId] = useState(null);
  const [togglingSectionId, setTogglingSectionId] = useState(null);
  const [isUploadingItemIcon, setIsUploadingItemIcon] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [showManualUrlInput, setShowManualUrlInput] = useState(false);
  const itemFileInputRef = useRef(null);
  const bannerFileInputRef = useRef(null);

  async function handleUploadItemIcon(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const prevIcon = itemModal.data?.iconKey || itemModal.data?.iconUrl ? { key: itemModal.data.iconKey, url: itemModal.data.iconUrl } : null;
    setIsUploadingItemIcon(true);
    try {
      const res = await uploadWithPresignedUrl(file, 'navigation-icons');
      const uploadedUrl = res.fileUrl || res.url;
      if (prevIcon) {
        try {
          await deleteUploadedFile(prevIcon);
        } catch {
          // Best-effort cleanup of previous icon
        }
      }
      setItemModal((prev) => ({
        ...prev,
        data: { ...prev.data, iconUrl: uploadedUrl, iconKey: res.key || '' },
      }));
      toast.success('Icon uploaded successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to upload icon image');
    } finally {
      setIsUploadingItemIcon(false);
      if (itemFileInputRef.current) itemFileInputRef.current.value = '';
    }
  }

  async function handleUploadBannerImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const prevBanner = bannerModal.data?.imageKey || bannerModal.data?.imageUrl ? { key: bannerModal.data.imageKey, url: bannerModal.data.imageUrl } : null;
    setIsUploadingBanner(true);
    try {
      const res = await uploadWithPresignedUrl(file, 'promo-banners');
      const uploadedUrl = res.fileUrl || res.url;
      if (prevBanner) {
        try {
          await deleteUploadedFile(prevBanner);
        } catch {
          // Best-effort cleanup of previous banner
        }
      }
      setBannerModal((prev) => ({
        ...prev,
        data: { ...prev.data, imageUrl: uploadedUrl, imageKey: res.key || '' },
      }));
      toast.success('Banner image uploaded successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to upload banner image');
    } finally {
      setIsUploadingBanner(false);
      if (bannerFileInputRef.current) bannerFileInputRef.current.value = '';
    }
  }

  // Drag-and-drop & Reorder states
  const [draggedSectionIdx, setDraggedSectionIdx] = useState(null);
  const [dragOverSectionIdx, setDragOverSectionIdx] = useState(null);
  const [draggedItemInfo, setDraggedItemInfo] = useState(null); // { sectionId, itemIdx }
  const [dragOverItemInfo, setDragOverItemInfo] = useState(null); // { sectionId, itemIdx }
  const [isSavingAll, setIsSavingAll] = useState(false);
  const hasDraggedItemRef = useRef(false);

  // Close popups on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (sectionModal.open) setSectionModal({ open: false, mode: 'create', data: null });
        if (itemModal.open) setItemModal({ open: false, mode: 'create', sectionId: null, data: null });
        if (bannerModal.open) setBannerModal({ open: false, mode: 'create', index: null, data: null });
        if (activeItemMenu) setActiveItemMenu(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sectionModal.open, itemModal.open, bannerModal.open, activeItemMenu]);

  // Close item 3-dots action menu on outside click
  useEffect(() => {
    if (!activeItemMenu) return;
    function handleGlobalClick() {
      setActiveItemMenu(null);
    }
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [activeItemMenu]);

  // Load all categories on mount
  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    setLoadingCategories(true);
    try {
      const res = await api.get('/categories/lookup');
      const rows = res.data?.data || [];
      const list = Array.isArray(rows) ? rows : rows.items || [];
      const sorted = [...list].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
      setCategories(sorted);

      // Select default category (e.g. Bangles & Bracelets if exists, or first)
      if (sorted.length > 0) {
        setSelectedCategory((prev) => {
          if (prev) {
            const found = sorted.find((c) => c._id === prev._id);
            if (found) return found;
          }
          const defaultCat = sorted.find((c) => /bangle|bracelet/i.test(c.name)) || sorted[0];
          return defaultCat;
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load categories');
    } finally {
      setLoadingCategories(false);
    }
  }

  // Whenever selectedCategory changes, load its sections and their items
  useEffect(() => {
    if (!selectedCategory?._id) {
      setSections([]);
      setItemsBySection({});
      return;
    }
    loadSectionsAndItems(selectedCategory._id);
  }, [selectedCategory?._id]);

  async function loadSectionsAndItems(catId) {
    setLoadingContent(true);
    try {
      // 1. Fetch sections for this category
      const secRes = await api.get('/menu-sections', { params: { categoryId: catId, limit: 100 } });
      const secRows = secRes.data?.data || [];
      const secList = Array.isArray(secRows) ? secRows : secRows.items || [];
      const sortedSections = [...secList].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
      setSections(sortedSections);

      // By default open all sections so users immediately see their menu items
      const expandMap = Object.fromEntries(sortedSections.map((section) => [section._id, true]));
      setExpandedSections(expandMap);

      // 2. Fetch items for each section in parallel
      const itemMap = {};
      await Promise.all(
        sortedSections.map(async (sec) => {
          try {
            const itemRes = await api.get('/menu-items', { params: { menuSectionId: sec._id, limit: 100 } });
            const itemRows = itemRes.data?.data || [];
            const itemList = Array.isArray(itemRows) ? itemRows : itemRows.items || [];
            itemMap[sec._id] = [...itemList].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
          } catch {
            itemMap[sec._id] = [];
          }
        })
      );
      setItemsBySection(itemMap);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load sections');
    } finally {
      setLoadingContent(false);
    }
  }

  // Toggle category active/inactive status
  async function handleToggleCategoryStatus() {
    if (!selectedCategory || statusUpdating) return;
    const nextStatus = selectedCategory.status === 'active' ? 'inactive' : 'active';
    setStatusUpdating(true);
    try {
      await api.put(`/categories/${selectedCategory._id}`, { status: nextStatus });
      setSelectedCategory((prev) => ({ ...prev, status: nextStatus }));
      setCategories((prev) =>
        prev.map((c) => (c._id === selectedCategory._id ? { ...c, status: nextStatus } : c))
      );
      toast.success(`Category is now ${nextStatus === 'active' ? 'visible' : 'hidden'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update category status');
    } finally {
      setStatusUpdating(false);
    }
  }

  // ─── Direct On/Off Toggle Handlers ───────────────────────────────────
  // Toggle menu item active/inactive status directly
  async function handleToggleMenuItemStatus(item, sectionId) {
    if (!item || !item._id || togglingItemId === item._id) return;
    const currentStatus = item.status || 'active';
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';

    setTogglingItemId(item._id);

    // Optimistic UI update
    setItemsBySection((prev) => ({
      ...prev,
      [sectionId]: (prev[sectionId] || []).map((it) =>
        it._id === item._id ? { ...it, status: nextStatus } : it
      ),
    }));

    try {
      await api.put(`/menu-items/${item._id}`, { status: nextStatus });
      toast.success(`"${item.title}" is now ${nextStatus === 'active' ? 'Active' : 'Hidden'}`);
    } catch (err) {
      // Revert on error
      setItemsBySection((prev) => ({
        ...prev,
        [sectionId]: (prev[sectionId] || []).map((it) =>
          it._id === item._id ? { ...it, status: currentStatus } : it
        ),
      }));
      toast.error(err.response?.data?.message || 'Failed to update menu item status');
    } finally {
      setTogglingItemId(null);
    }
  }

  // Toggle section active/inactive status directly
  async function handleToggleSectionStatus(section) {
    if (!section || !section._id || togglingSectionId === section._id) return;
    const currentStatus = section.status || 'active';
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';

    setTogglingSectionId(section._id);

    // Optimistic UI update
    setSections((prev) =>
      prev.map((s) => (s._id === section._id ? { ...s, status: nextStatus } : s))
    );

    try {
      await api.put(`/menu-sections/${section._id}`, { status: nextStatus });
      toast.success(`"${section.title}" is now ${nextStatus === 'active' ? 'Active' : 'Hidden'}`);
    } catch (err) {
      // Revert on error
      setSections((prev) =>
        prev.map((s) => (s._id === section._id ? { ...s, status: currentStatus } : s))
      );
      toast.error(err.response?.data?.message || 'Failed to update section status');
    } finally {
      setTogglingSectionId(null);
    }
  }

  // ─── Section Reordering (Move Up / Down & Drag & Drop) ───────────────
  async function handleMoveSection(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= sections.length || fromIdx === toIdx) return;
    const reordered = [...sections];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const updated = reordered.map((sec, idx) => ({ ...sec, order: idx + 1 }));
    setSections(updated);

    try {
      await api.put('/menu-sections/reorder', {
        items: updated.map((sec, idx) => ({ _id: sec._id, order: idx + 1 })),
      });
      toast.success('Section order updated', { id: 'section-reorder-toast' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update section order');
      loadSectionsAndItems(selectedCategory._id);
    }
  }

  function handleSectionDragStart(e, idx) {
    setDraggedSectionIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  }

  function handleSectionDragOver(e, idx) {
    e.preventDefault();
    if (draggedSectionIdx === null) return;
    if (dragOverSectionIdx !== idx) {
      setDragOverSectionIdx(idx);
    }
  }

  function handleSectionDrop(e, targetIdx) {
    e.preventDefault();
    if (draggedSectionIdx === null) return;
    if (draggedSectionIdx !== targetIdx) {
      handleMoveSection(draggedSectionIdx, targetIdx);
    }
    setDraggedSectionIdx(null);
    setDragOverSectionIdx(null);
  }

  function handleSectionDragEnd() {
    setDraggedSectionIdx(null);
    setDragOverSectionIdx(null);
  }

  // ─── Menu Item Reordering (Move Up / Down & Drag & Drop) ──────────────
  async function handleMoveItem(sectionId, fromIdx, toIdx) {
    const currentItems = itemsBySection[sectionId] || [];
    if (toIdx < 0 || toIdx >= currentItems.length || fromIdx === toIdx) return;

    const reordered = [...currentItems];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const updated = reordered.map((item, idx) => ({ ...item, order: idx + 1 }));
    setItemsBySection((prev) => ({
      ...prev,
      [sectionId]: updated,
    }));

    try {
      await api.put('/menu-items/reorder', {
        items: updated.map((it, idx) => ({ _id: it._id, order: idx + 1 })),
      });
      toast.success('Menu item order updated', { id: 'item-reorder-toast' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update item order');
      loadSectionsAndItems(selectedCategory._id);
    }
  }

  function handleItemDragStart(e, sectionId, itemIdx) {
    e.stopPropagation();
    hasDraggedItemRef.current = true;
    setDraggedItemInfo({ sectionId, itemIdx });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ sectionId, itemIdx }));
  }

  function handleItemDragOver(e, sectionId, itemIdx) {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedItemInfo || draggedItemInfo.sectionId !== sectionId) return;
    if (dragOverItemInfo?.itemIdx !== itemIdx) {
      setDragOverItemInfo({ sectionId, itemIdx });
    }
  }

  function handleItemDrop(e, sectionId, targetIdx) {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedItemInfo || draggedItemInfo.sectionId !== sectionId) return;
    if (draggedItemInfo.itemIdx !== targetIdx) {
      handleMoveItem(sectionId, draggedItemInfo.itemIdx, targetIdx);
    }
    setDraggedItemInfo(null);
    setDragOverItemInfo(null);
  }

  function handleItemDragEnd(e) {
    e.stopPropagation();
    setDraggedItemInfo(null);
    setDragOverItemInfo(null);
    setTimeout(() => {
      hasDraggedItemRef.current = false;
    }, 100);
  }

  // ─── Save All Navigation Changes ─────────────────────────────────────
  async function handleSaveAll() {
    setIsSavingAll(true);
    try {
      if (sections.length > 0) {
        await api.put('/menu-sections/reorder', {
          items: sections.map((sec, idx) => ({ _id: sec._id, order: idx + 1 })),
        });
      }

      const itemPromises = Object.values(itemsBySection).map((items) => {
        if (items && items.length > 0) {
          return api.put('/menu-items/reorder', {
            items: items.map((it, idx) => ({ _id: it._id, order: idx + 1 })),
          });
        }
        return Promise.resolve();
      });
      await Promise.all(itemPromises);

      toast.success('All navigation structure and orders saved successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save navigation changes');
    } finally {
      setIsSavingAll(false);
    }
  }

  // Toggle section accordion
  function toggleSectionExpand(sectionId) {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: prev[sectionId] === false ? true : false,
    }));
  }

  const sectionOrderReqRef = useRef(0);
  const itemOrderReqRef = useRef(0);

  // Section CRUD
  function openAddSectionModal() {
    const nextOrder = (sections.length || 0) + 1;
    setSectionModal({
      open: true,
      mode: 'create',
      data: { title: '', order: nextOrder, status: 'active' },
    });
    const reqId = ++sectionOrderReqRef.current;
    fetchNextOrder('menu-sections', {}, nextOrder).then((resolvedOrder) => {
      if (sectionOrderReqRef.current !== reqId) return;
      setSectionModal((prev) =>
        prev.open && prev.mode === 'create'
          ? { ...prev, data: { ...prev.data, order: resolvedOrder } }
          : prev
      );
    });
  }

  function openEditSectionModal(section) {
    sectionOrderReqRef.current += 1;
    setSectionModal({
      open: true,
      mode: 'edit',
      data: { ...section },
    });
  }

  async function handleSaveSection(e) {
    e.preventDefault();
    const { mode, data } = sectionModal;
    if (!data.title?.trim()) {
      return toast.error('Section title is required');
    }
    setSavingModal(true);
    try {
      if (mode === 'create') {
        await api.post('/menu-sections', {
          categoryId: selectedCategory._id,
          title: data.title.trim(),
          order: Number(data.order || 0),
          status: data.status || 'active',
        });
        toast.success('Section created');
      } else {
        await api.put(`/menu-sections/${data._id}`, {
          title: data.title.trim(),
          order: Number(data.order || 0),
          status: data.status || 'active',
        });
        toast.success('Section updated');
      }
      setSectionModal({ open: false, mode: 'create', data: null });
      await loadSectionsAndItems(selectedCategory._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save section');
    } finally {
      setSavingModal(false);
    }
  }

  async function handleDeleteSection(section) {
    const confirmed = await confirm({
      title: `Delete "${section.title}"?`,
      message: 'This section and all its menu items will be soft-deleted.',
      confirmText: 'Delete Section',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/menu-sections/${section._id}`);
      toast.success('Section deleted');
      await loadSectionsAndItems(selectedCategory._id);
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete section');
    }
  }

  async function handleQuickAddMenuItem(sectionId, e) {
    if (e) e.preventDefault();
    const title = String(quickItemTitles[sectionId] || '').trim();
    if (!title || quickAddingSectionId) return;

    const currentItems = itemsBySection[sectionId] || [];
    const nextOrder = currentItems.length + 1;

    setQuickAddingSectionId(sectionId);
    try {
      const res = await api.post('/menu-items', {
        menuSectionId: sectionId,
        title,
        order: nextOrder,
        status: 'active',
        icon: { url: '', key: '' },
      });
      const created = res.data?.data || res.data;
      setQuickItemTitles((prev) => ({ ...prev, [sectionId]: '' }));
      if (created?._id) {
        setItemsBySection((prev) => ({
          ...prev,
          [sectionId]: [...(prev[sectionId] || []), created],
        }));
      } else if (selectedCategory?._id) {
        await loadSectionsAndItems(selectedCategory._id);
      }
      toast.success(`Added "${title}"`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add menu item');
    } finally {
      setQuickAddingSectionId(null);
    }
  }

  // Menu Item CRUD
  function openAddMenuItemModal(sectionId) {
    setShowManualUrlInput(false);
    const currentItems = itemsBySection[sectionId] || [];
    const nextOrder = (currentItems.length || 0) + 1;
    setItemModal({
      open: true,
      mode: 'create',
      sectionId,
      data: {
        title: '',
        menuSectionId: sectionId,
        iconUrl: '',
        order: nextOrder,
        status: 'active',
      },
    });
    const reqId = ++itemOrderReqRef.current;
    fetchNextOrder('menu-items', { menuSectionId: sectionId }, nextOrder).then((resolvedOrder) => {
      if (itemOrderReqRef.current !== reqId) return;
      setItemModal((prev) =>
        prev.open && prev.mode === 'create' && prev.sectionId === sectionId
          ? { ...prev, data: { ...prev.data, order: resolvedOrder } }
          : prev
      );
    });
  }

  function openEditMenuItemModal(item) {
    itemOrderReqRef.current += 1;
    setShowManualUrlInput(false);
    setItemModal({
      open: true,
      mode: 'edit',
      sectionId: item.menuSectionId,
      data: {
        _id: item._id,
        title: item.title || '',
        menuSectionId: item.menuSectionId?._id || item.menuSectionId,
        iconUrl: item.icon?.url || '',
        iconKey: item.icon?.key || '',
        order: item.order ?? 0,
        status: item.status || 'active',
      },
    });
  }

  async function handleSaveMenuItem(e) {
    e.preventDefault();
    const { mode, data } = itemModal;
    if (!data.title?.trim()) {
      return toast.error('Menu item label is required');
    }
    if (!data.menuSectionId) {
      return toast.error('Parent section is required');
    }
    setSavingModal(true);
    try {
      const payload = {
        menuSectionId: data.menuSectionId,
        title: data.title.trim(),
        order: Number(data.order || 0),
        status: data.status || 'active',
      icon: { url: (data.iconUrl || '').trim(), key: data.iconKey || '' },
      };

      if (mode === 'create') {
        await api.post('/menu-items', payload);
        toast.success('Menu item added');
      } else {
        await api.put(`/menu-items/${data._id}`, payload);
        toast.success('Menu item updated');
      }
      setItemModal({ open: false, mode: 'create', sectionId: null, data: null });
      await loadSectionsAndItems(selectedCategory._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save menu item');
    } finally {
      setSavingModal(false);
    }
  }

  async function handleDeleteMenuItem(item) {
    setActiveItemMenu(null);
    const confirmed = await confirm({
      title: `Delete "${item.title}"?`,
      message: 'This menu item will be removed from navigation.',
      confirmText: 'Delete Item',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/menu-items/${item._id}`);
      toast.success('Menu item deleted');
      await loadSectionsAndItems(selectedCategory._id);
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete menu item');
    }
  }

  // Promo Banners for Active Category
  const promoBanners = useMemo(() => {
    return Array.isArray(selectedCategory?.promoBanners) ? selectedCategory.promoBanners : [];
  }, [selectedCategory?.promoBanners]);

  function openAddBannerModal() {
    setBannerModal({
      open: true,
      mode: 'create',
      index: null,
      data: { title: '', imageUrl: '', imageKey: '', order: promoBanners.length + 1 },
    });
  }

  function openEditBannerModal(banner, index) {
    setBannerModal({
      open: true,
      mode: 'edit',
      index,
      data: {
        title: banner.title || '',
        imageUrl: banner.image?.url || (typeof banner.image === 'string' ? banner.image : ''),
        imageKey: banner.image?.key || '',
        order: banner.order ?? index + 1,
      },
    });
  }

  async function handleSavePromoBanner(e) {
    e.preventDefault();
    const { mode, index, data } = bannerModal;
    if (!data.title?.trim()) {
      return toast.error('Banner title is required');
    }
    if (!data.imageUrl?.trim()) {
      return toast.error('Please upload a banner image');
    }
    setSavingModal(true);
    try {
      const bannerItem = {
        title: data.title.trim(),
        image: { url: (data.imageUrl || '').trim(), key: data.imageKey || '' },
        order: Number(data.order || 0),
      };

      let nextBanners = [...promoBanners];
      if (mode === 'create') {
        nextBanners.push(bannerItem);
      } else {
        nextBanners[index] = { ...nextBanners[index], ...bannerItem };
      }

      await api.put(`/categories/${selectedCategory._id}`, { promoBanners: nextBanners });
      setSelectedCategory((prev) => ({ ...prev, promoBanners: nextBanners }));
      setCategories((prev) =>
        prev.map((c) => (c._id === selectedCategory._id ? { ...c, promoBanners: nextBanners } : c))
      );
      toast.success(mode === 'create' ? 'Promo banner added' : 'Promo banner updated');
      setBannerModal({ open: false, mode: 'create', index: null, data: null });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save promo banner');
    } finally {
      setSavingModal(false);
    }
  }

  async function handleDeletePromoBanner(index) {
    const confirmed = await confirm({
      title: 'Delete Promo Banner?',
      message: 'This promotional banner will be removed from this category menu.',
      confirmText: 'Delete Banner',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      const nextBanners = promoBanners.filter((_, idx) => idx !== index);
      await api.put(`/categories/${selectedCategory._id}`, { promoBanners: nextBanners });
      setSelectedCategory((prev) => ({ ...prev, promoBanners: nextBanners }));
      setCategories((prev) =>
        prev.map((c) => (c._id === selectedCategory._id ? { ...c, promoBanners: nextBanners } : c))
      );
      toast.success('Promo banner removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove promo banner');
    }
  }

  // Filtered categories for left sidebar
  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return categories;
    return categories.filter((c) =>
      (c.name || '').toLowerCase().includes(categorySearch.toLowerCase().trim())
    );
  }, [categories, categorySearch]);

  const menuSummary = useMemo(() => {
    const allItems = Object.values(itemsBySection).flat();
    const activeItems = allItems.filter((it) => (it?.status || 'active') === 'active').length;
    const activeSections = sections.filter((s) => (s?.status || 'active') === 'active').length;
    return {
      totalSections: sections.length,
      activeSections,
      totalItems: allItems.length,
      activeItems,
      totalBanners: promoBanners.length,
    };
  }, [sections, itemsBySection, promoBanners.length]);

  const allSectionsExpanded =
    sections.length > 0 && sections.every((s) => expandedSections[s._id] !== false);

  function handleToggleAllSections() {
    const nextVal = !allSectionsExpanded;
    setExpandedSections(Object.fromEntries(sections.map((s) => [s._id, nextVal])));
  }

  return (
    <div className="space-y-5 pb-16 text-stone-800 font-sans animate-fadeIn">
      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 1. TOP HEADER                                                         */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <ModuleHeader
        title="Navigation Menus"
        subtitle="Manage categories, sections, links and promotional banners in one place."
        extraActions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => {
                const url = selectedCategory?.slug
                  ? `${VITE_FRONT_URL}/shop?category=${selectedCategory.slug}`
                  : VITE_FRONT_URL;
                window.open(url, '_blank');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200/90 bg-white px-4 h-9 sm:h-[42px] text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 hover:border-stone-300 transition-all cursor-pointer whitespace-nowrap"
            >
              <HiOutlineEye className="w-4 h-4 text-stone-500" />
              Preview Storefront
            </button>

            <button
              type="button"
              disabled={isSavingAll}
              onClick={handleSaveAll}
              style={{ backgroundColor: 'var(--theme-primary, #85583f)' }}
              className="inline-flex items-center gap-2 rounded-xl px-5 h-9 sm:h-[42px] text-xs sm:text-[13.5px] font-bold text-white shadow-xs hover:brightness-95 active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
            >
              <HiOutlineCheck className="w-4 h-4" />
              {isSavingAll ? 'Saving Changes…' : 'Save Changes'}
            </button>
          </div>
        }
      />

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 2. TWO-COLUMN WORKSPACE LAYOUT (Matches reference design)               */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── LEFT COLUMN: CATEGORIES (3 of 12) ── */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-tight text-stone-900">Categories</h2>
            <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">
              {categories.length}
            </span>
          </div>

          {/* Search Box */}
          <div className="relative">
            <HiOutlineSearch className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search categories..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/60 pl-9 pr-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#85583f] focus:bg-white transition-all"
            />
          </div>

          {/* Categories List */}
          <div className="space-y-1.5 max-h-[680px] overflow-y-auto pr-0.5">
            {loadingCategories ? (
              <div className="py-10 text-center text-xs text-stone-400">Loading categories…</div>
            ) : filteredCategories.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">No categories found.</div>
            ) : (
              filteredCategories.map((cat, idx) => {
                const isSelected = selectedCategory?._id === cat._id;
                const isVisible = (cat.status || 'active') === 'active';
                const bannerCount = Array.isArray(cat.promoBanners) ? cat.promoBanners.length : 0;

                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setContentSearch('');
                    }}
                    style={
                      isSelected
                        ? {
                            borderColor: 'color-mix(in srgb, var(--theme-primary, #85583f) 32%, white)',
                            backgroundColor: 'color-mix(in srgb, var(--theme-primary, #85583f) 7%, white)',
                          }
                        : undefined
                    }
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-all cursor-pointer border ${
                      isSelected
                        ? 'text-stone-900 font-bold shadow-2xs'
                        : 'border-transparent hover:bg-stone-50/90 text-stone-700 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--theme-primary, #85583f)',
                                borderColor: 'var(--theme-primary, #85583f)',
                              }
                            : undefined
                        }
                        className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold border transition-colors ${
                          isSelected
                            ? 'text-white'
                            : 'bg-stone-100 text-stone-600 border-stone-200/80'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="truncate block">{cat.name}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                              isVisible ? 'text-emerald-700' : 'text-stone-400'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isVisible ? 'bg-emerald-500' : 'bg-stone-300'
                              }`}
                            />
                            {isVisible ? 'Visible' : 'Hidden'}
                          </span>
                          {bannerCount > 0 && (
                            <span className="text-[10px] text-stone-400 font-medium">
                              · {bannerCount} banner{bannerCount === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <HiOutlineChevronRight
                      style={isSelected ? { color: 'var(--theme-primary, #85583f)' } : undefined}
                      className={`w-4 h-4 shrink-0 ml-1.5 ${
                        isSelected ? '' : 'text-stone-300'
                      }`}
                    />
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* ── RIGHT COLUMN: ACTIVE CATEGORY CONTENT (9 of 12) ── */}
        <main className="lg:col-span-8 xl:col-span-9 space-y-4">
          {selectedCategory ? (
            <>
              {/* Category Header Card with Live Counts & Status Switch */}
              <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <h2 className="text-lg font-bold text-stone-900 tracking-tight truncate">
                      {selectedCategory.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Organize mega-menu sections, quickly add links inline, or manage promotional banners.
                    </p>
                  </div>

                  {/* Quick Summary Pills */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab('sections')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-50 border border-stone-200/80 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <span className="font-bold text-stone-900">{menuSummary.totalSections}</span>
                      <span>Sections</span>
                      <span className="text-stone-400">({menuSummary.activeSections} active)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('sections')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-50 border border-stone-200/80 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <span className="font-bold text-stone-900">{menuSummary.totalItems}</span>
                      <span>Menu Links</span>
                      <span className="text-stone-400">({menuSummary.activeItems} visible)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('banners')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-50 border border-stone-200/80 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <span className="font-bold text-stone-900">{menuSummary.totalBanners}</span>
                      <span>Promo Banners</span>
                    </button>
                  </div>
                </div>

                {/* Status Toggle Switch */}
                <div className="flex flex-col items-end shrink-0 gap-1">
                  <span className="text-[10px] font-semibold tracking-wider uppercase text-stone-400">
                    Storefront Menu
                  </span>
                  <div className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-1.5">
                    <ToggleSwitch
                      checked={selectedCategory.status === 'active'}
                      onChange={handleToggleCategoryStatus}
                      disabled={statusUpdating}
                      size="md"
                      ariaLabel="Toggle category visibility"
                    />
                    <span className="text-xs font-semibold text-stone-700 w-12 text-left">
                      {selectedCategory.status === 'active' ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tab Navigation Header + Filter & Quick Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {[
                    { id: 'sections', label: `Sections & Links (${sections.length})` },
                    { id: 'banners', label: `Promo Banners (${promoBanners.length})` },
                    { id: 'preview', label: 'Live Menu Preview', icon: HiOutlineTemplate },
                  ].map((tab) => {
                    const isActive = activeTab === tab.id;
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--theme-primary, #85583f)',
                                color: '#ffffff',
                              }
                            : undefined
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'shadow-2xs'
                            : 'bg-white border border-stone-200/80 text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                        }`}
                      >
                        {Icon && <Icon className="w-3.5 h-3.5" />}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeTab === 'sections' && (
                    <>
                      <div className="relative">
                        <HiOutlineSearch className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={contentSearch}
                          onChange={(e) => setContentSearch(e.target.value)}
                          placeholder="Filter sections or links..."
                          className="h-9 w-44 sm:w-52 rounded-xl border border-stone-200 bg-white pl-8 pr-7 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[var(--theme-primary,#85583f)]"
                        />
                        {contentSearch && (
                          <button
                            type="button"
                            onClick={() => setContentSearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                            title="Clear filter"
                          >
                            <HiOutlineX className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {sections.length > 0 && (
                        <button
                          type="button"
                          onClick={handleToggleAllSections}
                          className="h-9 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-600 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {allSectionsExpanded ? 'Collapse All' : 'Expand All'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={openAddSectionModal}
                        style={{ backgroundColor: 'var(--theme-primary, #85583f)' }}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 h-9 text-xs font-bold text-white shadow-2xs hover:brightness-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                      >
                        <HiOutlinePlus className="w-3.5 h-3.5" />
                        Add Section
                      </button>
                    </>
                  )}

                  {activeTab === 'banners' && (
                    <button
                      type="button"
                      onClick={openAddBannerModal}
                      style={{ backgroundColor: 'var(--theme-primary, #85583f)' }}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3.5 h-9 text-xs font-bold text-white shadow-2xs hover:brightness-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                    >
                      <HiOutlinePlus className="w-3.5 h-3.5" />
                      Add Banner
                    </button>
                  )}
                </div>
              </div>

              {/* ──────────────────────────────────────────────────────── */}
              {/* TAB 1: SECTIONS & MENU ITEMS ACCORDION                   */}
              {/* ──────────────────────────────────────────────────────── */}
              {activeTab === 'sections' && (
                <div className="space-y-4">
                  {loadingContent ? (
                    <div className="py-16 text-center text-xs text-stone-400 bg-white rounded-2xl border border-stone-200">
                      Loading sections and links…
                    </div>
                  ) : sections.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center space-y-3">
                      <p className="text-xs text-stone-500 font-medium">
                        No sections created yet for {selectedCategory.name}.
                      </p>
                      <button
                        type="button"
                        onClick={openAddSectionModal}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#85583f] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#724a34]"
                      >
                        <HiOutlinePlus className="w-4 h-4" />
                        Create First Section
                      </button>
                    </div>
                  ) : (
                    sections
                      .map((section, secIdx) => {
                        const rawItems = itemsBySection[section._id] || [];
                        const q = contentSearch.trim().toLowerCase();
                        const sectionTitleMatch = !q || (section.title || '').toLowerCase().includes(q);
                        const visibleItems = q && !sectionTitleMatch
                          ? rawItems.filter((it) => (it.title || '').toLowerCase().includes(q))
                          : rawItems;
                        if (q && !sectionTitleMatch && visibleItems.length === 0) return null;

                        const isExpanded = q ? true : expandedSections[section._id] !== false;
                        const isSecDragging = draggedSectionIdx === secIdx;
                        const isSecDragOver = dragOverSectionIdx === secIdx;
                        const isSectionHidden = section.status === 'inactive';

                        return (
                          <div
                            key={section._id}
                            onDragOver={(e) => handleSectionDragOver(e, secIdx)}
                            onDrop={(e) => handleSectionDrop(e, secIdx)}
                            className={`rounded-2xl border bg-white shadow-xs overflow-hidden transition-all duration-200 ${
                              isSecDragging
                                ? 'opacity-40 border-[#85583f] scale-[0.99] ring-2 ring-[#85583f]/20 shadow-lg'
                                : isSecDragOver
                                ? 'border-[#85583f] ring-2 ring-[#85583f]/30 bg-[#85583f]/5'
                                : 'border-stone-200/90 hover:border-stone-300'
                            }`}
                          >
                            {/* Section Header Bar */}
                            <div
                              draggable
                              onClick={() => toggleSectionExpand(section._id)}
                              onDragStart={(e) => handleSectionDragStart(e, secIdx)}
                              onDragEnd={handleSectionDragEnd}
                              className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-stone-50/70 border-b border-stone-100 cursor-grab active:cursor-grabbing select-none"
                            >
                              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                                <DragHandle onClick={(event) => event.stopPropagation()} />

                                <span
                                  style={{ backgroundColor: 'var(--theme-primary, #85583f)' }}
                                  className="w-6 h-6 rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs"
                                >
                                  {secIdx + 1}
                                </span>

                                <h3 className={`text-sm font-bold truncate min-w-0 ${isSectionHidden ? 'text-stone-400 line-through' : 'text-stone-900'}`}>
                                  {section.title}
                                </h3>

                                <span className="text-[11px] font-semibold text-stone-600 bg-white border border-stone-200/80 px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                                  {rawItems.length} {rawItems.length === 1 ? 'link' : 'links'}
                                </span>

                                {isSectionHidden && (
                                  <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500 bg-stone-200/70 px-2 py-0.5 rounded-full shrink-0">
                                    Hidden
                                  </span>
                                )}
                              </div>

                              <div
                                className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto pt-2 sm:pt-0 border-t border-stone-200/60 sm:border-t-0"
                                onClick={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExpandedSections((prev) => ({ ...prev, [section._id]: true }));
                                    openAddMenuItemModal(section._id);
                                  }}
                                  style={{
                                    borderColor: 'color-mix(in srgb, var(--theme-primary, #85583f) 45%, transparent)',
                                    color: 'var(--theme-primary, #85583f)',
                                    backgroundColor: 'color-mix(in srgb, var(--theme-primary, #85583f) 6%, white)',
                                  }}
                                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg border border-dashed text-xs font-semibold shadow-2xs hover:brightness-95 transition-all cursor-pointer mr-auto sm:mr-1 whitespace-nowrap"
                                  title="Add menu link with custom icon"
                                >
                                  <HiOutlinePlus className="w-3.5 h-3.5 shrink-0" />
                                  <span>Add with Icon</span>
                                </button>

                                <ToggleSwitch
                                  checked={!isSectionHidden}
                                  onChange={() => handleToggleSectionStatus(section)}
                                  disabled={togglingSectionId === section._id}
                                  size="xs"
                                  ariaLabel="Toggle Section Status"
                                />
                                <EditActionButton
                                  title="Edit Section"
                                  onClick={() => openEditSectionModal(section)}
                                />
                                <DeleteActionButton
                                  title="Delete Section"
                                  onClick={() => handleDeleteSection(section)}
                                />
                                <button
                                  type="button"
                                  title={isExpanded ? 'Collapse' : 'Expand'}
                                  onClick={() => toggleSectionExpand(section._id)}
                                  className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg transition-colors cursor-pointer"
                                >
                                  {isExpanded ? (
                                    <HiOutlineChevronUp className="w-4 h-4" />
                                  ) : (
                                    <HiOutlineChevronDown className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Section Content Area (Collapsible) */}
                            {isExpanded && (
                              <div className="p-3 sm:p-4 space-y-3">
                                {visibleItems.length === 0 ? (
                                  <p className="text-center py-3 text-xs text-stone-400 italic">
                                    {q ? 'No links match your filter in this section.' : 'No menu links in this section yet — add one below.'}
                                  </p>
                                ) : (
                                  <div className="divide-y divide-stone-100 rounded-xl border border-stone-100 bg-white">
                                    {visibleItems.map((item, itemIdx) => {
                                      const isItemDragging =
                                        draggedItemInfo?.sectionId === section._id &&
                                        draggedItemInfo.itemIdx === itemIdx;
                                      const isItemDragOver =
                                        dragOverItemInfo?.sectionId === section._id &&
                                        dragOverItemInfo.itemIdx === itemIdx;
                                      const isItemHidden = item.status === 'inactive';

                                      return (
                                        <div
                                          key={item._id}
                                          draggable={!q}
                                          onDragStart={(e) => !q && handleItemDragStart(e, section._id, itemIdx)}
                                          onDragOver={(e) => !q && handleItemDragOver(e, section._id, itemIdx)}
                                          onDrop={(e) => !q && handleItemDrop(e, section._id, itemIdx)}
                                          onDragEnd={handleItemDragEnd}
                                          onClick={() => {
                                            if (hasDraggedItemRef.current) return;
                                            openEditMenuItemModal(item);
                                          }}
                                          className={`group flex items-center justify-between gap-2.5 py-2.5 px-2.5 sm:px-3 transition-all select-none cursor-pointer ${
                                            isItemDragging
                                              ? 'opacity-40 bg-stone-50'
                                              : isItemDragOver
                                              ? 'bg-[#85583f]/5'
                                              : 'hover:bg-stone-50/90'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                                            {!q && <DragHandle onClick={(e) => e.stopPropagation()} />}
                                            <span className="w-5 text-center text-[11px] font-bold text-stone-400 tabular-nums shrink-0">
                                              {itemIdx + 1}
                                            </span>
                                            <div className="w-8 h-8 rounded-lg border border-stone-200/80 bg-stone-50 shrink-0 overflow-hidden flex items-center justify-center">
                                              {item.icon?.url ? (
                                                <AdminImage
                                                  src={item.icon.url}
                                                  alt={item.title || ''}
                                                  className="w-full h-full object-contain p-0.5 rounded-lg"
                                                  containerClassName="w-8 h-8"
                                                  rounded="rounded-lg"
                                                />
                                              ) : (
                                                <HiOutlineTag className="w-3.5 h-3.5 text-stone-400" />
                                              )}
                                            </div>
                                            <span
                                              className={`text-xs font-semibold truncate transition-colors ${
                                                isItemHidden
                                                  ? 'text-stone-400 line-through'
                                                  : 'text-stone-800 group-hover:text-[var(--theme-primary,#85583f)]'
                                              }`}
                                            >
                                              {item.title}
                                            </span>
                                          </div>

                                          <div
                                            className="flex items-center gap-2 sm:gap-3 shrink-0"
                                            onClick={(e) => e.stopPropagation()}
                                            onMouseDown={(e) => e.stopPropagation()}
                                          >
                                            <span
                                              className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                                isItemHidden
                                                  ? 'bg-stone-100 text-stone-500'
                                                  : 'bg-emerald-50 text-emerald-700'
                                              }`}
                                            >
                                              {isItemHidden ? 'Hidden' : 'Visible'}
                                            </span>

                                            <ToggleSwitch
                                              checked={!isItemHidden}
                                              onChange={() => handleToggleMenuItemStatus(item, section._id)}
                                              disabled={togglingItemId === item._id}
                                              size="xs"
                                              ariaLabel="Toggle Item Status"
                                            />

                                            <div className="flex items-center gap-1.5">
                                              <EditActionButton
                                                title="Edit Link"
                                                onClick={() => openEditMenuItemModal(item)}
                                              />
                                              <DeleteActionButton
                                                title="Delete Link"
                                                onClick={() => handleDeleteMenuItem(item)}
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Quick Inline Add Bar */}
                                <form
                                  onSubmit={(e) => handleQuickAddMenuItem(section._id, e)}
                                  className="flex items-center gap-2 pt-1"
                                >
                                  <div className="relative flex-1">
                                    <HiOutlinePlus className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                      type="text"
                                      value={quickItemTitles[section._id] || ''}
                                      onChange={(e) =>
                                        setQuickItemTitles((prev) => ({
                                          ...prev,
                                          [section._id]: e.target.value,
                                        }))
                                      }
                                      placeholder={`Quick add link to "${section.title}" (press Enter)...`}
                                      className="w-full h-9 rounded-xl border border-dashed border-stone-300 bg-stone-50/50 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400 focus:bg-white focus:border-solid focus:border-[var(--theme-primary,#85583f)] focus:outline-none transition-all"
                                    />
                                  </div>
                                  <button
                                    type="submit"
                                    disabled={
                                      quickAddingSectionId === section._id ||
                                      !String(quickItemTitles[section._id] || '').trim()
                                    }
                                    style={{ backgroundColor: 'var(--theme-primary, #85583f)' }}
                                    className="h-9 px-3.5 rounded-xl text-xs font-semibold text-white shadow-2xs hover:brightness-95 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-all whitespace-nowrap"
                                  >
                                    {quickAddingSectionId === section._id ? 'Adding…' : 'Add Link'}
                                  </button>
                                </form>
                              </div>
                            )}
                          </div>
                        );
                      })
                      .filter(Boolean)
                  )}
                </div>
              )}

              {/* ──────────────────────────────────────────────────────── */}
              {/* TAB 2: PROMO BANNERS                                     */}
              {/* ──────────────────────────────────────────────────────── */}
              {activeTab === 'banners' && (
                <div className="rounded-2xl border border-stone-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">
                        Category Promotional Banners
                      </h3>
                      <p className="text-xs text-stone-400 mt-0.5">
                        These image banners are showcased inside the mega-menu dropdown for{' '}
                        {selectedCategory.name}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openAddBannerModal}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#85583f] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#724a34] cursor-pointer"
                    >
                      <HiOutlinePlus className="w-3.5 h-3.5" />
                      Add Banner
                    </button>
                  </div>

                  {promoBanners.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-stone-200 rounded-xl space-y-2">
                      <HiOutlinePhotograph className="w-8 h-8 text-stone-300 mx-auto" />
                      <p className="text-xs text-stone-500 font-medium">No promo banners added yet.</p>
                      <p className="text-[11px] text-stone-400">
                        Add promotional visual cards to delight shoppers exploring this category menu.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {promoBanners.map((banner, index) => {
                        const img =
                          banner.image?.url ||
                          (typeof banner.image === 'string' ? banner.image : '');
                        return (
                          <div
                            key={index}
                            onClick={() => openEditBannerModal(banner, index)}
                            className="rounded-xl border border-stone-200 bg-stone-50/50 p-3 space-y-2.5 relative group overflow-hidden cursor-pointer hover:border-[#85583f]/40 hover:shadow-xs transition-all"
                          >
                            <div className="w-full h-32 rounded-xl overflow-hidden relative">
                              <AdminImage
                                src={img}
                                alt=""
                                className="w-full h-full object-cover rounded-xl group-hover:scale-102 transition-transform duration-300"
                                containerClassName="w-full h-full"
                                rounded="rounded-xl"
                                textClassName="text-xs font-semibold text-stone-400 select-none"
                              />
                            </div>

                            <div>
                              <h4 className="text-xs font-bold text-stone-900 truncate group-hover:text-[#85583f] transition-colors">
                                {banner.title || 'Untitled Banner'}
                              </h4>
                            </div>

                            <div
                              className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-stone-200/60"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <EditActionButton
                                title="Edit Banner"
                                onClick={() => openEditBannerModal(banner, index)}
                              />
                              <DeleteActionButton
                                title="Delete Banner"
                                onClick={() => handleDeletePromoBanner(index)}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ──────────────────────────────────────────────────────── */}
              {/* TAB 3: LIVE MEGA-MENU OVERVIEW (See all columns + banners)*/}
              {/* ──────────────────────────────────────────────────────── */}
              {activeTab === 'preview' && (
                <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">
                        {selectedCategory.name} — Storefront Mega-Menu Overview
                      </h3>
                      <p className="text-[11px] text-stone-500">
                        Visual snapshot of visible sections, links, and promotional banners. Click any item to edit it directly.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={openAddSectionModal}
                        className="px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
                      >
                        + Section
                      </button>
                      <button
                        type="button"
                        onClick={openAddBannerModal}
                        className="px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
                      >
                        + Banner
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <div className={`${promoBanners.length > 0 ? 'xl:col-span-8' : 'xl:col-span-12'} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4`}>
                      {sections.filter((s) => (s.status || 'active') === 'active').length === 0 ? (
                        <div className="col-span-full py-10 text-center text-xs text-stone-400 border border-dashed border-stone-200 rounded-xl">
                          No active sections to display.
                        </div>
                      ) : (
                        sections
                          .filter((s) => (s.status || 'active') === 'active')
                          .map((sec) => {
                            const activeLinks = (itemsBySection[sec._id] || []).filter(
                              (it) => (it.status || 'active') === 'active'
                            );
                            return (
                              <div key={sec._id} className="rounded-xl border border-stone-100 bg-stone-50/50 p-3.5 space-y-2.5">
                                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-200/70">
                                  <button
                                    type="button"
                                    onClick={() => openEditSectionModal(sec)}
                                    className="text-xs font-bold uppercase tracking-wider text-stone-900 hover:text-[var(--theme-primary,#85583f)] text-left truncate cursor-pointer"
                                  >
                                    {sec.title}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openAddMenuItemModal(sec._id)}
                                    className="text-[11px] font-semibold text-[var(--theme-primary,#85583f)] hover:underline shrink-0 cursor-pointer"
                                  >
                                    + Add
                                  </button>
                                </div>
                                {activeLinks.length === 0 ? (
                                  <p className="text-[11px] text-stone-400 italic">No active links</p>
                                ) : (
                                  <ul className="space-y-1.5">
                                    {activeLinks.map((it) => (
                                      <li key={it._id}>
                                        <button
                                          type="button"
                                          onClick={() => openEditMenuItemModal(it)}
                                          className="w-full flex items-center gap-2 text-left text-xs text-stone-700 hover:text-[var(--theme-primary,#85583f)] py-0.5 cursor-pointer"
                                        >
                                          {it.icon?.url ? (
                                            <AdminImage
                                              src={it.icon.url}
                                              alt=""
                                              className="w-4 h-4 object-contain rounded shrink-0"
                                              containerClassName="w-4 h-4 shrink-0"
                                            />
                                          ) : (
                                            <span className="w-1.5 h-1.5 rounded-full bg-stone-300 shrink-0" />
                                          )}
                                          <span className="truncate">{it.title}</span>
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            );
                          })
                      )}
                    </div>

                    {promoBanners.length > 0 && (
                      <div className="xl:col-span-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
                        {promoBanners.map((b, i) => {
                          const bImg = b.image?.url || (typeof b.image === 'string' ? b.image : '');
                          return (
                            <div
                              key={i}
                              onClick={() => openEditBannerModal(b, i)}
                              className="rounded-xl border border-stone-200 overflow-hidden bg-stone-50 cursor-pointer hover:shadow-xs transition-all group"
                            >
                              <div className="h-28 w-full overflow-hidden">
                                <AdminImage
                                  src={bImg}
                                  alt={b.title || ''}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  containerClassName="w-full h-full"
                                />
                              </div>
                              <div className="px-3 py-2 bg-white">
                                <p className="text-xs font-semibold text-stone-800 truncate">{b.title || 'Promo Banner'}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

            </>
          ) : (
            <div className="py-24 text-center text-xs text-stone-400 bg-white rounded-2xl border border-stone-200">
              Select a category on the left to manage its navigation menu.
            </div>
          )}
        </main>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* SECTION MODAL DIALOG (CREATE / EDIT SECTION)                           */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {sectionModal.open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-2xs cursor-pointer"
            onClick={() => setSectionModal({ open: false, mode: 'create', data: null })}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-visible animate-in fade-in zoom-in-95 duration-150 cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <form onSubmit={handleSaveSection}>
                <header className="flex items-center justify-between border-b border-stone-100 p-4 rounded-t-2xl">
                  <h3 className="text-sm font-bold text-stone-900">
                    {sectionModal.mode === 'create' ? 'Add Section' : 'Edit Section'}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSectionModal({ open: false, mode: 'create', data: null })
                    }
                    className="p-1 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
                  >
                    <HiOutlineX className="w-4 h-4" />
                  </button>
                </header>

                <div className="p-4 space-y-3.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-stone-700">Section Title *</span>
                    <input
                      autoFocus
                      required
                      type="text"
                      placeholder="e.g. Featured, Classic Styles, Gemstone"
                      value={sectionModal.data?.title || ''}
                      onChange={(e) =>
                        setSectionModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, title: e.target.value },
                        }))
                      }
                      className="w-full h-[42px] rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs sm:text-[13px] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#85583f] transition-all shadow-2xs"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3 items-start">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-stone-700">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={sectionModal.data?.order ?? 0}
                        onChange={(e) =>
                          setSectionModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, order: e.target.value },
                          }))
                        }
                        className="w-full h-[42px] rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs sm:text-[13px] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#85583f] transition-all shadow-2xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-stone-700">
                        Visibility
                      </label>
                      <div
                        onClick={() =>
                          setSectionModal((prev) => ({
                            ...prev,
                            data: {
                              ...prev.data,
                              status: (prev.data?.status || 'active') === 'active' ? 'inactive' : 'active',
                            },
                          }))
                        }
                        style={{ backgroundColor: '#ffffff' }}
                        className="w-full h-[42px] px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50/80 flex items-center justify-between transition-all cursor-pointer shadow-2xs select-none"
                      >
                        <span className="font-semibold text-xs sm:text-[13px] text-stone-700 truncate">
                          {(sectionModal.data?.status || 'active') === 'active' ? 'Visible' : 'Hidden'}
                        </span>
                        <ToggleSwitch
                          checked={(sectionModal.data?.status || 'active') === 'active'}
                          size="sm"
                          ariaLabel="Toggle section status"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <footer className="flex items-center justify-end gap-2 border-t border-stone-100 p-4 bg-stone-50/50">
                  <button
                    type="button"
                    disabled={savingModal}
                    onClick={() =>
                      setSectionModal({ open: false, mode: 'create', data: null })
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-200/50 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingModal}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#85583f] hover:bg-[#724a34] rounded-xl shadow-xs transition"
                  >
                    {savingModal ? 'Saving…' : 'Save Section'}
                  </button>
                </footer>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* MENU ITEM MODAL DIALOG (CREATE / EDIT ITEM)                            */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {itemModal.open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-2xs cursor-pointer"
            onClick={() =>
              setItemModal({ open: false, mode: 'create', sectionId: null, data: null })
            }
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-visible animate-in fade-in zoom-in-95 duration-150 cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <form onSubmit={handleSaveMenuItem}>
                <header className="flex items-center justify-between border-b border-stone-100 p-4 rounded-t-2xl">
                  <h3 className="text-sm font-bold text-stone-900">
                    {itemModal.mode === 'create' ? 'Add Menu Item' : 'Edit Menu Item'}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setItemModal({ open: false, mode: 'create', sectionId: null, data: null })
                    }
                    className="p-1 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
                  >
                    <HiOutlineX className="w-4 h-4" />
                  </button>
                </header>

                <div className="p-4 space-y-3.5">
                  <div className="space-y-1.5 text-xs">
                    <label className="block font-semibold text-stone-700">Item Label *</label>
                    <input
                      autoFocus
                      required
                      type="text"
                      placeholder="e.g. Bangles, Tennis Bracelets, Cuff Bangles"
                      value={itemModal.data?.title || ''}
                      onChange={(e) =>
                        setItemModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, title: e.target.value },
                        }))
                      }
                      className="w-full h-[42px] rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs sm:text-[13px] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#85583f] transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <Dropdown
                      label="Parent Section"
                      required
                      value={itemModal.data?.menuSectionId || ''}
                      onChange={(val) =>
                        setItemModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, menuSectionId: val },
                        }))
                      }
                      options={sections.map((sec) => ({
                        value: sec._id,
                        label: sec.title,
                      }))}
                      placeholder="Select parent section..."
                      size="field"
                    />
                  </div>

                  {/* Icon / Image Upload & Preset Picker */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-stone-700">Icon / Thumbnail (optional)</span>
                      {itemModal.data?.iconUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteUploadedFile({ key: itemModal.data.iconKey, url: itemModal.data.iconUrl });
                              setItemModal((prev) => ({ ...prev, data: { ...prev.data, iconUrl: '', iconKey: '' } }));
                            } catch (err) { toast.error(err.response?.data?.message || err.message || 'Could not delete image from storage'); }
                          }}
                          className="text-[11px] text-red-500 hover:text-red-700 font-medium cursor-pointer"
                        >
                          Clear Icon
                        </button>
                      )}
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-3 space-y-3">
                      {/* Top Preview & Upload Button Row */}
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl shrink-0 overflow-hidden flex items-center justify-center shadow-2xs">
                          <AdminImage
                            src={itemModal.data?.iconUrl}
                            alt=""
                            className="w-full h-full object-contain rounded-xl"
                            containerClassName="w-12 h-12"
                            rounded="rounded-xl"
                            textClassName="text-[10px] font-semibold text-stone-400 select-none"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <input
                            ref={itemFileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleUploadItemIcon}
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              data-upload-trigger="true"
                              disabled={isUploadingItemIcon}
                              onClick={() => itemFileInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <HiOutlineUpload className="w-3.5 h-3.5 text-[#85583f]" />
                              {isUploadingItemIcon ? 'Uploading…' : itemModal.data?.iconUrl ? 'Upload New Image' : 'Upload Image / Icon'}
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowManualUrlInput((prev) => !prev)}
                              className="text-[11px] text-stone-400 hover:text-stone-700 underline cursor-pointer"
                            >
                              {showManualUrlInput ? 'Hide URL' : 'Paste URL'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Manual URL input toggle */}
                      {showManualUrlInput && (
                        <input
                          type="url"
                          placeholder="https://pub-...r2.dev/icons/bracelet.webp"
                          value={itemModal.data?.iconUrl || ''}
                          onChange={(e) =>
                            setItemModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, iconUrl: e.target.value },
                            }))
                          }
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#85583f]"
                        />
                      )}

                      {/* Curated Jewelry Preset Icons */}
                      <div className="pt-2 border-t border-stone-200/60">
                        <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider block mb-1.5">
                          Or Pick a Preset Icon:
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {PRESET_ICONS.map((preset) => {
                            const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(preset.svg)}`;
                            const isSelected = itemModal.data?.iconUrl === dataUrl;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() =>
                                  setItemModal((prev) => ({
                                    ...prev,
                                    data: { ...prev.data, iconUrl: dataUrl },
                                  }))
                                }
                                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                                  isSelected
                                    ? 'border-[#85583f] bg-[#85583f]/10 text-[#85583f] font-bold shadow-2xs'
                                    : 'border-stone-200 bg-white hover:bg-stone-100/70 text-stone-600'
                                }`}
                              >
                                <div
                                  className="w-4 h-4 shrink-0 flex items-center justify-center"
                                  dangerouslySetInnerHTML={{ __html: preset.svg }}
                                />
                                <span className="text-[11px] truncate">{preset.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-start">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-stone-700">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={itemModal.data?.order ?? 0}
                        onChange={(e) =>
                          setItemModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, order: e.target.value },
                          }))
                        }
                        className="w-full h-[42px] rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs sm:text-[13px] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#85583f] transition-all shadow-2xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-stone-700">
                        Visibility
                      </label>
                      <div
                        onClick={() =>
                          setItemModal((prev) => ({
                            ...prev,
                            data: {
                              ...prev.data,
                              status: (prev.data?.status || 'active') === 'active' ? 'inactive' : 'active',
                            },
                          }))
                        }
                        style={{ backgroundColor: '#ffffff' }}
                        className="w-full h-[42px] px-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50/80 flex items-center justify-between transition-all cursor-pointer shadow-2xs select-none"
                      >
                        <span className="font-semibold text-xs sm:text-[13px] text-stone-700 truncate">
                          {(itemModal.data?.status || 'active') === 'active' ? 'Visible' : 'Hidden'}
                        </span>
                        <ToggleSwitch
                          checked={(itemModal.data?.status || 'active') === 'active'}
                          size="sm"
                          ariaLabel="Toggle item status"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <footer className="flex items-center justify-end gap-2 border-t border-stone-100 p-4 bg-stone-50/50">
                  <button
                    type="button"
                    disabled={savingModal}
                    onClick={() =>
                      setItemModal({ open: false, mode: 'create', sectionId: null, data: null })
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-200/50 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingModal}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#85583f] hover:bg-[#724a34] rounded-xl shadow-xs transition"
                  >
                    {savingModal ? 'Saving…' : 'Save Item'}
                  </button>
                </footer>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* PROMO BANNER MODAL DIALOG                                              */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {bannerModal.open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-2xs cursor-pointer"
            onClick={() =>
              setBannerModal({ open: false, mode: 'create', index: null, data: null })
            }
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-visible animate-in fade-in zoom-in-95 duration-150 cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <form onSubmit={handleSavePromoBanner}>
                <header className="flex items-center justify-between border-b border-stone-100 p-4 rounded-t-2xl">
                  <h3 className="text-sm font-bold text-stone-900">
                    {bannerModal.mode === 'create' ? 'Add Promo Banner' : 'Edit Promo Banner'}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setBannerModal({ open: false, mode: 'create', index: null, data: null })
                    }
                    className="p-1 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
                  >
                    <HiOutlineX className="w-4 h-4" />
                  </button>
                </header>

                <div className="p-4 space-y-3.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-stone-700">Banner Title *</span>
                    <input
                      autoFocus
                      required
                      type="text"
                      placeholder="e.g. Tennis Bracelets Collection"
                      value={bannerModal.data?.title || ''}
                      onChange={(e) =>
                        setBannerModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, title: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs focus:outline-none focus:border-[#85583f]"
                    />
                  </label>

                  {/* Banner Image Upload & Preview */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-stone-700">Banner Image *</span>
                      {bannerModal.data?.imageUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteUploadedFile({ key: bannerModal.data.imageKey, url: bannerModal.data.imageUrl });
                              setBannerModal((prev) => ({ ...prev, data: { ...prev.data, imageUrl: '', imageKey: '' } }));
                            } catch (err) { toast.error(err.response?.data?.message || err.message || 'Could not delete image from storage'); }
                          }}
                          className="text-[11px] text-red-500 hover:text-red-700 font-medium cursor-pointer"
                        >
                          Clear Image
                        </button>
                      )}
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-12 rounded-lg shrink-0 overflow-hidden flex items-center justify-center shadow-2xs">
                          <AdminImage
                            src={bannerModal.data?.imageUrl}
                            alt=""
                            className="w-full h-full object-cover rounded-lg"
                            containerClassName="w-16 h-12"
                            rounded="rounded-lg"
                            textClassName="text-[10px] font-semibold text-stone-400 select-none"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <input
                            ref={bannerFileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleUploadBannerImage}
                          />
                          <button
                            type="button"
                            data-upload-trigger="true"
                            disabled={isUploadingBanner}
                            onClick={() => bannerFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <HiOutlineUpload className="w-3.5 h-3.5 text-[#85583f]" />
                            {isUploadingBanner ? 'Uploading…' : bannerModal.data?.imageUrl ? 'Replace Image' : 'Upload Banner Image'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <footer className="flex items-center justify-end gap-2 border-t border-stone-100 p-4 bg-stone-50/50">
                  <button
                    type="button"
                    disabled={savingModal}
                    onClick={() =>
                      setBannerModal({ open: false, mode: 'create', index: null, data: null })
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-200/50 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingModal}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#85583f] hover:bg-[#724a34] rounded-xl shadow-xs transition"
                  >
                    {savingModal ? 'Saving…' : 'Save Banner'}
                  </button>
                </footer>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
