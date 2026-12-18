import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  HiOutlineTemplate,
  HiOutlineCheckCircle,
  HiOutlineExternalLink,
  HiOutlineSparkles,
  HiOutlinePlus,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { frontendsAPI, settingsAPI } from '../../api/services';
import { clearRequestCache, getCachedOrFetch } from '../../utils/requestCache';
import ModuleHeader from '../../components/common/ModuleHeader';
import Modal from '../../components/common/Modal';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import { EditActionButton, DeleteActionButton } from '../../components/common/RowActions';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import { VITE_FRONT_URL } from '../../config/env';

const EMPTY_FORM = {
  key: '',
  name: '',
  tagline: '',
  description: '',
  previewAccent: '#8b6f4e',
  previewBg: '#fbf9f5',
  status: 'active',
  order: 0,
};

function isDarkHexColor(hex = '') {
  const clean = String(hex || '').trim().replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

const StorefrontDesignsView = () => {
  const confirm = useConfirm();
  const [frontends, setFrontends] = useState([]);
  const [selectedFrontendId, setSelectedFrontendId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activatingKey, setActivatingKey] = useState('');
  const [togglingId, setTogglingId] = useState('');

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const storefrontBaseUrl = (VITE_FRONT_URL || 'http://localhost:5173').replace(/\/+$/, '');

  const fetchDesignsAndSetting = useCallback(async ({ force = false } = {}) => {
    setLoading(true);
    try {
      if (force) {
        clearRequestCache('frontends:');
        clearRequestCache('settings:main');
      }
      const [designsRes, settingsData] = await Promise.all([
        frontendsAPI.getAll({ status: 'all' }),
        getCachedOrFetch(
          'settings:main',
          async () => {
            const res = await settingsAPI.get();
            return res?.data?.data || res?.data || {};
          },
          300_000
        ),
      ]);
      const items = designsRes?.data?.data;
      setFrontends(Array.isArray(items) ? items : []);
      const savedRef = settingsData?.selectedFrontendId;
      const savedId = typeof savedRef === 'object' ? savedRef?._id : savedRef;
      if (savedId) {
        setSelectedFrontendId(savedId);
      }
    } catch (err) {
      console.error('Failed to load storefront designs:', err);
      toast.error(err?.response?.data?.message || 'Failed to load storefront designs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDesignsAndSetting();
  }, [fetchDesignsAndSetting]);

  const activeFrontendDoc = useMemo(
    () => frontends.find((f) => String(f._id) === String(selectedFrontendId)) || null,
    [frontends, selectedFrontendId]
  );

  const openCreateModal = () => {
    const nextOrder = frontends.reduce((max, f) => Math.max(max, Number(f.order) || 0), 0) + 1;
    setEditingItem(null);
    setForm({ ...EMPTY_FORM, order: nextOrder });
    setIsFormOpen(true);
  };

  const openEditModal = (tpl) => {
    setEditingItem(tpl);
    setForm({
      key: tpl.key || '',
      name: tpl.name || '',
      tagline: tpl.tagline || '',
      description: tpl.description || '',
      previewAccent: tpl.previewAccent || '#8b6f4e',
      previewBg: tpl.previewBg || '#fbf9f5',
      status: tpl.status === 'inactive' ? 'inactive' : 'active',
      order: Number.isFinite(Number(tpl.order)) ? Number(tpl.order) : 0,
    });
    setIsFormOpen(true);
  };

  const handleCloseModal = () => {
    if (saving) return;
    setIsFormOpen(false);
    setEditingItem(null);
  };

  const handleSaveDesign = async (e) => {
    e.preventDefault();
    const cleanKey = form.key.trim().toLowerCase();
    const cleanName = form.name.trim();
    if (!cleanKey) {
      toast.error('Please enter a Frontend Key (e.g. frontend-b)');
      return;
    }
    if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/.test(cleanKey)) {
      toast.error('Frontend key may only use lowercase letters, numbers, and hyphens');
      return;
    }
    if (!cleanName) {
      toast.error('Please enter a Design Name');
      return;
    }

    const payload = {
      key: cleanKey,
      name: cleanName,
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      previewAccent: form.previewAccent.trim() || '#8b6f4e',
      previewBg: form.previewBg.trim() || '#fbf9f5',
      status: form.status === 'inactive' ? 'inactive' : 'active',
      order: Number(form.order) || 0,
    };

    setSaving(true);
    try {
      if (editingItem?._id) {
        await frontendsAPI.update(editingItem._id, payload);
        toast.success(`Updated "${cleanName}"`);
      } else {
        await frontendsAPI.create(payload);
        toast.success(`Added "${cleanName}"`);
      }
      clearRequestCache('frontends:');
      setIsFormOpen(false);
      setEditingItem(null);
      await fetchDesignsAndSetting({ force: true });
    } catch (err) {
      console.error('Failed to save storefront design:', err);
      toast.error(err?.response?.data?.message || 'Failed to save storefront design');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (tpl) => {
    if (togglingId) return;
    if (String(selectedFrontendId) === String(tpl._id) && tpl.status === 'active') {
      toast.error('Cannot deactivate the currently live storefront design');
      return;
    }
    const nextStatus = tpl.status === 'active' ? 'inactive' : 'active';
    setTogglingId(tpl._id);
    try {
      await frontendsAPI.update(tpl._id, { status: nextStatus });
      setFrontends((prev) =>
        prev.map((item) => (item._id === tpl._id ? { ...item, status: nextStatus } : item))
      );
      clearRequestCache('frontends:');
      toast.success(`${tpl.name} marked ${nextStatus}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    } finally {
      setTogglingId('');
    }
  };

  const handleDeleteDesign = async (tpl) => {
    if (String(selectedFrontendId) === String(tpl._id)) {
      toast.error('Switch to another storefront design before deleting the live design');
      return;
    }
    const confirmed = await confirm({
      title: 'Delete Storefront Design',
      message: `Are you sure you want to delete "${tpl.name}" (${tpl.key})? This removes its database record.`,
      confirmText: 'Delete Design',
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await frontendsAPI.delete(tpl._id);
      toast.success(`Deleted "${tpl.name}"`);
      clearRequestCache('frontends:');
      await fetchDesignsAndSetting({ force: true });
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete storefront design');
    }
  };

  const handleActivateDesign = async (tpl) => {
    if (activatingKey || String(selectedFrontendId) === String(tpl._id)) return;
    if (tpl.status === 'inactive') {
      toast.error('Activate this design before setting it live on the storefront');
      return;
    }
    setActivatingKey(tpl.key);
    try {
      await settingsAPI.update({ selectedFrontendId: tpl._id });
      setSelectedFrontendId(tpl._id);
      clearRequestCache('settings:main');
      toast.success(`Storefront switched to ${tpl.name}`);
    } catch (err) {
      console.error('Failed to switch storefront design:', err);
      toast.error(err?.response?.data?.message || 'Failed to update storefront design');
    } finally {
      setActivatingKey('');
    }
  };

  const previewDark = isDarkHexColor(form.previewBg);

  return (
    <div className="space-y-5 animate-fadeIn">
      <ModuleHeader
        title="Storefront Designs"
        subtitle="Manage storefront layouts from the database, add new frontend designs, and preview or activate any design."
        onAdd={openCreateModal}
        addLabel="Add Design"
        extraActions={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live: {activeFrontendDoc?.name || 'Default'}
            </span>
            <a
              href={storefrontBaseUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-all"
            >
              <HiOutlineExternalLink className="w-4 h-4" />
              <span>View Storefront</span>
            </a>
          </div>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-72 rounded-2xl border border-stone-200/80 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : frontends.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-500">
            <HiOutlineTemplate className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-900">No Storefront Designs Added</h3>
            <p className="text-xs text-stone-500 mt-1">
              Add your first frontend design template so admins and tenants can select and preview it.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-xs hover:brightness-95 transition cursor-pointer"
          >
            <HiOutlinePlus className="w-4 h-4" />
            <span>Add Storefront Design</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {frontends.map((tpl) => {
            const isActive = String(selectedFrontendId) === String(tpl._id);
            const isActivating = activatingKey === tpl.key;
            const isDarkPreview = isDarkHexColor(tpl.previewBg);
            const isDesignEnabled = tpl.status !== 'inactive';

            return (
              <div
                key={tpl._id || tpl.key}
                className={`group rounded-2xl border bg-white overflow-hidden transition-all duration-200 flex flex-col ${
                  isActive
                    ? 'border-[var(--theme-primary,#8b6f4e)] ring-2 ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] shadow-md'
                    : 'border-stone-200/90 hover:border-stone-300 shadow-xs hover:shadow-md'
                }`}
              >
                {/* Visual Mini Storefront Mockup */}
                <div
                  className="relative h-32 p-3.5 flex flex-col justify-between overflow-hidden border-b border-stone-200/70"
                  style={{ backgroundColor: tpl.previewBg || '#fbf9f5' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold ${
                          isDarkPreview
                            ? 'bg-white/10 text-stone-200 border border-white/15'
                            : 'bg-white/90 text-stone-700 border border-stone-200/80'
                        }`}
                      >
                        {tpl.key}
                      </span>
                      {!isDesignEnabled && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-200/90 text-stone-700">
                          Inactive
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-xs">
                          <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                          Live on Storefront
                        </span>
                      )}
                      <div className="inline-flex items-center gap-1 bg-white/90 backdrop-blur-xs rounded-lg p-0.5 border border-stone-200/80 shadow-2xs">
                        <EditActionButton onClick={() => openEditModal(tpl)} title="Edit design" />
                        <DeleteActionButton
                          onClick={() => handleDeleteDesign(tpl)}
                          title="Delete design"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Abstract Storefront Wireframe */}
                  <div
                    className={`rounded-lg border p-2.5 space-y-1.5 backdrop-blur-xs ${
                      isDarkPreview
                        ? 'bg-white/5 border-white/10'
                        : 'bg-white/85 border-stone-200/80 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: tpl.previewAccent || '#8b6f4e' }}
                        />
                        <div
                          className={`h-1.5 w-16 rounded-full ${
                            isDarkPreview ? 'bg-white/30' : 'bg-stone-300'
                          }`}
                        />
                      </div>
                      <div className="flex gap-1">
                        <div
                          className={`h-1.5 w-6 rounded-full ${
                            isDarkPreview ? 'bg-white/20' : 'bg-stone-200'
                          }`}
                        />
                        <div
                          className={`h-1.5 w-6 rounded-full ${
                            isDarkPreview ? 'bg-white/20' : 'bg-stone-200'
                          }`}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                      {[0, 1, 2].map((box) => (
                        <div
                          key={box}
                          className={`h-6 rounded-md border ${
                            isDarkPreview
                              ? 'bg-white/5 border-white/10'
                              : 'bg-stone-50 border-stone-200/70'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Details & One-Click Actions */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-stone-900 truncate">{tpl.name}</h3>
                      <div className="flex items-center gap-2 shrink-0">
                        {tpl.tagline && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-500">
                            <HiOutlineSparkles
                              className="w-3 h-3"
                              style={{ color: 'var(--theme-primary, #8b6f4e)' }}
                            />
                            {tpl.tagline}
                          </span>
                        )}
                        <ToggleSwitch
                          checked={isDesignEnabled}
                          onChange={() => handleToggleStatus(tpl)}
                          disabled={togglingId === tpl._id}
                          size="sm"
                          ariaLabel={`Toggle ${tpl.name} status`}
                        />
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-stone-600 leading-relaxed line-clamp-2">
                      {tpl.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={isActive || Boolean(activatingKey) || !isDesignEnabled}
                      onClick={() => handleActivateDesign(tpl)}
                      style={
                        isActive
                          ? undefined
                          : { backgroundColor: 'var(--theme-primary, #8b6f4e)' }
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                          : 'text-white shadow-xs hover:brightness-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
                      }`}
                    >
                      <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                      <span>
                        {isActivating
                          ? 'Activating...'
                          : isActive
                          ? 'Active on Storefront'
                          : 'Set as Active Design'}
                      </span>
                    </button>

                    <a
                      href={`${storefrontBaseUrl}?previewFrontend=${tpl.key}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-stone-300 transition-all"
                    >
                      <HiOutlineExternalLink className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Add / Edit Storefront Design Modal ─── */}
      <Modal
        isOpen={isFormOpen}
        onClose={handleCloseModal}
        title={editingItem ? `Edit Design: ${editingItem.name}` : 'Add Storefront Design'}
        subtitle="Configure the frontend key, branding copy, and card preview colors stored in the database."
        maxWidth="max-w-xl"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="frontend-design-form"
              disabled={saving}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-xs hover:brightness-95 transition cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingItem ? 'Update Design' : 'Create Design'}
            </button>
          </div>
        }
      >
        <form id="frontend-design-form" onSubmit={handleSaveDesign} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-800">
                Design Key <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.key}
                onChange={(e) => setForm((p) => ({ ...p, key: e.target.value.toLowerCase() }))}
                placeholder="e.g. frontend-b"
                className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white font-mono text-xs font-semibold text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
              />
              <p className="text-[10.5px] text-stone-400">
                Matches folder under <code className="font-mono">src/frontends/&lt;key&gt;</code>
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-800">
                Design Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Indigo Atelier"
                className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-800">Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                placeholder="e.g. Midnight Indigo & Ivory"
                className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-800">Display Order</label>
              <input
                type="number"
                min="0"
                value={form.order}
                onChange={(e) => setForm((p) => ({ ...p, order: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-800">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe the layout, typography, palette, and storefront features..."
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-900 focus:outline-none focus:border-[#8b6f4e] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-800">Preview Accent Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(form.previewAccent) ? form.previewAccent : '#8b6f4e'}
                  onChange={(e) => setForm((p) => ({ ...p, previewAccent: e.target.value }))}
                  className="h-10 w-11 rounded-lg border border-stone-200 bg-white p-1 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={form.previewAccent}
                  onChange={(e) => setForm((p) => ({ ...p, previewAccent: e.target.value }))}
                  placeholder="#8b6f4e"
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-800">Preview Background</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(form.previewBg) ? form.previewBg : '#fbf9f5'}
                  onChange={(e) => setForm((p) => ({ ...p, previewBg: e.target.value }))}
                  className="h-10 w-11 rounded-lg border border-stone-200 bg-white p-1 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={form.previewBg}
                  onChange={(e) => setForm((p) => ({ ...p, previewBg: e.target.value }))}
                  placeholder="#fbf9f5"
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>
            </div>
          </div>

          {/* Live Mockup Preview */}
          <div
            className="rounded-xl border border-stone-200/80 p-3.5 space-y-2"
            style={{ backgroundColor: form.previewBg || '#fbf9f5' }}
          >
            <div className="flex items-center justify-between">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold ${
                  previewDark
                    ? 'bg-white/10 text-stone-200 border border-white/15'
                    : 'bg-white/90 text-stone-700 border border-stone-200/80'
                }`}
              >
                {form.key || 'frontend-key'}
              </span>
              <span
                className={`text-[11px] font-bold ${
                  previewDark ? 'text-white' : 'text-stone-800'
                }`}
              >
                {form.name || 'Design Preview'}
              </span>
            </div>
            <div
              className={`rounded-lg border p-2.5 flex items-center gap-2 ${
                previewDark ? 'bg-white/5 border-white/10' : 'bg-white/85 border-stone-200/80'
              }`}
            >
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: form.previewAccent || '#8b6f4e' }}
              />
              <span
                className={`h-2 w-24 rounded-full ${
                  previewDark ? 'bg-white/30' : 'bg-stone-300'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5">
            <div>
              <span className="text-xs font-bold text-stone-800 block">Status</span>
              <span className="text-[11px] text-stone-500">
                Active designs can be selected for storefronts and tenants
              </span>
            </div>
            <ToggleSwitch
              checked={form.status !== 'inactive'}
              onChange={(checked) =>
                setForm((p) => ({ ...p, status: checked ? 'active' : 'inactive' }))
              }
              size="md"
              ariaLabel="Frontend Design Status"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StorefrontDesignsView;
