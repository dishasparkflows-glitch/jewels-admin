import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineOfficeBuilding,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineViewGrid,
  HiOutlineTrash,
  HiOutlineDatabase,
  HiOutlineSearch,
  HiOutlineShieldCheck,
  HiOutlineGlobeAlt,
  HiOutlineCheck,
  HiOutlineRefresh,
  HiOutlineExclamation,
  HiOutlineLink,
  HiOutlinePlus,
  HiOutlineEye,
  HiOutlineExternalLink,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { tenantsAPI, frontendsAPI, themesAPI } from '../../api/services';
import { VITE_FRONT_URL } from '../../config/env';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import { useAuth } from '../../contexts/AuthContext';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import RowActions from '../../components/common/RowActions';
import TableSrNo from '../../components/common/TableSrNo';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import MobileGridList from '../../components/common/MobileGridList';
import Dropdown from '../../components/common/Dropdown';
import usePagination from '../../hooks/usePagination';
import { useAdminPageSize } from '../../utils/adminPagination';
import { getFirstAllowedPath } from '../../utils/moduleAccess';

function extractDatabaseName(url = '') {
  const raw = String(url || '').trim();
  if (!raw) return '—';
  const withoutQuery = raw.split('?')[0].replace(/\/+$/, '');
  const match = withoutQuery.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/]+)$/i);
  if (match?.[1]) return match[1];
  const hostMatch = withoutQuery.match(/^mongodb(?:\+srv)?:\/\/(?:[^@]+@)?([^/]+)$/i);
  if (hostMatch?.[1]) return hostMatch[1];
  return '—';
}

function slugifyDbName(name = '') {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 63);
}

function getMissingModuleDependencies(selectedIds = [], moduleMap = new Map()) {
  const selectedSet = new Set(selectedIds);
  const missingBySource = [];
  const missingTargetsMap = new Map();

  for (const modId of selectedIds) {
    const mod = moduleMap.get(modId);
    if (!mod || !Array.isArray(mod.dependsOn) || mod.dependsOn.length === 0) continue;

    const missingDeps = mod.dependsOn.filter((dep) => dep?.id && !selectedSet.has(dep.id));
    if (missingDeps.length === 0) continue;

    const groupBuckets = new Map();
    for (const dep of missingDeps) {
      const targetMod = moduleMap.get(dep.id);
      const depTitle = dep.title || targetMod?.title || dep.id;
      const depGroup = dep.group || targetMod?.group || 'Other';

      if (!groupBuckets.has(depGroup)) {
        groupBuckets.set(depGroup, []);
      }
      groupBuckets.get(depGroup).push({
        id: dep.id,
        title: depTitle,
        group: depGroup,
        model: dep.model || '',
        reason: dep.reason || '',
      });

      if (!missingTargetsMap.has(dep.id)) {
        missingTargetsMap.set(dep.id, {
          id: dep.id,
          title: depTitle,
          group: depGroup,
          requiredBy: [],
        });
      }
      missingTargetsMap.get(dep.id).requiredBy.push({
        id: mod.id,
        title: mod.title,
        model: dep.model || '',
        reason: dep.reason || '',
      });
    }

    missingBySource.push({
      sourceId: mod.id,
      sourceTitle: mod.title,
      sourceGroup: mod.group,
      missingDeps,
      missingGroups: Array.from(groupBuckets.entries()).map(([groupName, deps]) => ({
        groupName,
        deps,
      })),
    });
  }

  return {
    missingBySource,
    missingTargetsMap,
    allMissingIds: Array.from(missingTargetsMap.keys()),
  };
}

function groupModulesList(modulesList = []) {
  const order = [];
  const map = {};
  modulesList.forEach((mod) => {
    const grp = mod.group || 'General';
    if (!map[grp]) {
      order.push(grp);
      map[grp] = { group: grp, modules: [] };
    }
    map[grp].modules.push(mod);
  });
  return order.map((g) => map[g]);
}

export default function TenantsView() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { startTenantPreview } = useAuth();

  const [tenants, setTenants] = useState([]);
  const [frontendsList, setFrontendsList] = useState([]);
  const [systemModules, setSystemModules] = useState([]);
  const [moduleGroups, setModuleGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState(new Set());

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTenant, seteditingTenant] = useState(null);
  const [viewingTenant, setviewingTenant] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formWebsiteUrl, setFormWebsiteUrl] = useState('');
  const [formDbName, setFormDbName] = useState('');
  const [dbNameManuallyEdited, setDbNameManuallyEdited] = useState(false);
  const [formSelectedFrontend, setFormSelectedFrontend] = useState('frontend-a');
  const [themesList, setThemesList] = useState([]);
  const [formThemeId, setFormThemeId] = useState('');
  const [formStatus, setFormStatus] = useState('active');
  const [formAllowedModules, setFormAllowedModules] = useState([]);
  const [isModulePickerOpen, setIsModulePickerOpen] = useState(false);
  const [isDependencyDetailsOpen, setIsDependencyDetailsOpen] = useState(false);
  const [draftAllowedModules, setDraftAllowedModules] = useState([]);
  const [moduleSearch, setModuleSearch] = useState('');

  const fetchModules = useCallback(async () => {
    try {
      const [modRes, feRes, thRes] = await Promise.all([
        tenantsAPI.getModules(),
        frontendsAPI.getAll({ status: 'active' }).catch(() => null),
        themesAPI.getAll({ status: 'active' }).catch(() => null),
      ]);
      const data = modRes.data?.data || {};
      const mods = Array.isArray(data.modules) ? data.modules : [];
      const groups = Array.isArray(data.groups) && data.groups.length > 0
        ? data.groups
        : groupModulesList(mods);
      setSystemModules(mods);
      setModuleGroups(groups);
      const feList = feRes?.data?.data;
      if (Array.isArray(feList)) {
        setFrontendsList(feList);
      }
      const thList = thRes?.data?.data?.items || thRes?.data?.data;
      if (Array.isArray(thList)) {
        setThemesList(thList);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load modules from database');
      setSystemModules([]);
      setModuleGroups([]);
    }
  }, []);

  const fetchTenants = useCallback(async (page = currentPage, limit = pageSize) => {
    try {
      setLoading(true);
      const res = await tenantsAPI.getAll({ page, limit });
      const items = res.data?.data?.items || res.data?.data || [];
      setTenants(Array.isArray(items) ? items : []);
      if (res.data?.pagination?.totalDocs !== undefined) {
        setServerTotal(res.data.pagination.totalDocs);
      }
    } catch (err) {
      console.error('Failed to load tenants:', err);
      toast.error(err.response?.data?.message || 'Failed to load Tenants');
      setTenants([]);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize]);

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  useEffect(() => {
    fetchTenants(currentPage, pageSize);
  }, [fetchTenants, currentPage, pageSize]);

  const moduleTitleMap = useMemo(() => {
    const map = {};
    systemModules.forEach((m) => {
      map[m.id] = m.title;
    });
    return map;
  }, [systemModules]);

  const moduleMap = useMemo(() => {
    return new Map(systemModules.map((m) => [m.id, m]));
  }, [systemModules]);

  const draftDependencyReport = useMemo(
    () => getMissingModuleDependencies(draftAllowedModules, moduleMap),
    [draftAllowedModules, moduleMap]
  );

  const formDependencyReport = useMemo(
    () => getMissingModuleDependencies(formAllowedModules, moduleMap),
    [formAllowedModules, moduleMap]
  );

  const filteredTenants = useMemo(() => {
    let result = tenants;
    if (statusFilter !== 'all') {
      result = result.filter((o) => o.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) =>
          (o.name || '').toLowerCase().includes(q) ||
          (o.websiteUrl || '').toLowerCase().includes(q) ||
          (o.databaseUrl || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [tenants, search, statusFilter]);

  const { totalItems, paginatedItems } = usePagination(filteredTenants, pageSize, serverTotal);

  const activeCount = useMemo(() => tenants.filter((o) => o.status === 'active').length, [tenants]);
  const inactiveCount = useMemo(() => tenants.filter((o) => o.status === 'inactive').length, [tenants]);

  const statCardsData = [
    {
      label: 'Total Tenants',
      value: serverTotal ?? tenants.length,
      icon: HiOutlineOfficeBuilding,
      color: 'bronze',
      active: statusFilter === 'all',
      onClick: () => setStatusFilter('all'),
    },
    {
      label: 'Active Clients',
      value: activeCount,
      icon: HiOutlineCheckCircle,
      color: 'green',
      active: statusFilter === 'active',
      onClick: () => setStatusFilter((prev) => (prev === 'active' ? 'all' : 'active')),
    },
    {
      label: 'Inactive Clients',
      value: inactiveCount,
      icon: HiOutlineXCircle,
      color: 'peach',
      active: statusFilter === 'inactive',
      onClick: () => setStatusFilter((prev) => (prev === 'inactive' ? 'all' : 'inactive')),
    },
    {
      label: 'System Modules',
      value: systemModules.length,
      icon: HiOutlineViewGrid,
      color: 'gold',
    },
  ];

  // Open Add Modal
  const handleOpenAdd = () => {
    seteditingTenant(null);
    setviewingTenant(null);
    setIsModulePickerOpen(false);
    setFormName('');
    setFormWebsiteUrl('');
    setFormDbName('');
    setDbNameManuallyEdited(false);
    setFormSelectedFrontend('frontend-a');
    setFormThemeId('');
    setFormStatus('active');
    setFormAllowedModules(systemModules.map((m) => m.id));
    setModuleSearch('');
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (tenant) => {
    seteditingTenant(tenant);
    setviewingTenant(null);
    setIsModulePickerOpen(false);
    setFormName(tenant.name || '');
    setFormWebsiteUrl(tenant.websiteUrl || '');
    setFormDbName(tenant.databaseName || extractDatabaseName(tenant.databaseUrl));
    setDbNameManuallyEdited(true);
    setFormSelectedFrontend(tenant.selectedFrontend?.key || tenant.selectedFrontend || 'frontend-a');
    setFormThemeId(tenant.themeId?._id || tenant.themeId || '');
    setFormStatus(tenant.status || 'active');
    setFormAllowedModules(Array.isArray(tenant.allowedModules) ? [...tenant.allowedModules] : []);
    setModuleSearch('');
    setIsModalOpen(true);
  };

  // Open dedicated module selection popup
  const handleOpenModulePicker = () => {
    setDraftAllowedModules([...formAllowedModules]);
    setModuleSearch('');
    setIsModulePickerOpen(true);
  };

  // Toggle single module inside popup draft
  const toggleModule = (modId) => {
    setDraftAllowedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  // Toggle all modules in a group inside popup draft
  const toggleGroupModules = (groupMods) => {
    const groupIds = groupMods.map((m) => m.id);
    const allSelectedInGroup = groupIds.every((id) => draftAllowedModules.includes(id));

    if (allSelectedInGroup) {
      setDraftAllowedModules((prev) => prev.filter((id) => !groupIds.includes(id)));
    } else {
      setDraftAllowedModules((prev) => Array.from(new Set([...prev, ...groupIds])));
    }
  };

  const handleSelectAllModules = () => {
    setDraftAllowedModules(systemModules.map((m) => m.id));
  };

  const handleClearAllModules = () => {
    setDraftAllowedModules([]);
  };

  const handleEnableDraftDependencies = (depIds = []) => {
    if (!Array.isArray(depIds) || depIds.length === 0) return;
    setDraftAllowedModules((prev) => Array.from(new Set([...prev, ...depIds])));
  };

  const handleEnableFormDependencies = (depIds = []) => {
    if (!Array.isArray(depIds) || depIds.length === 0) return;
    setFormAllowedModules((prev) => Array.from(new Set([...prev, ...depIds])));
    toast.success(`Added ${depIds.length} connected dependency module${depIds.length > 1 ? 's' : ''}`);
  };

  const handleApplyModuleSelection = () => {
    const missingCount = draftDependencyReport.allMissingIds.length;
    setFormAllowedModules([...draftAllowedModules]);
    setIsModulePickerOpen(false);
    if (missingCount > 0) {
      toast(
        `${missingCount} linked dependency module${missingCount > 1 ? 's' : ''} not selected — some dropdowns may appear empty.`,
        { icon: '⚠️' }
      );
    }
  };

  // Save tenant
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('Please enter Tenant / Client Name');
      return;
    }
    const cleanDbName = formDbName.trim();
    if (!editingTenant?._id) {
      if (!cleanDbName) {
        toast.error('Please enter database name');
        return;
      }
      if (!/^[a-zA-Z0-9_-]{1,63}$/.test(cleanDbName)) {
        toast.error('Database name can only contain letters, numbers, "_" and "-" (max 63 chars)');
        return;
      }
    }

    try {
      setSaving(true);
      const payload = {
        name: formName.trim(),
        websiteUrl: formWebsiteUrl.trim(),
        ...(editingTenant?._id ? {} : { db_name: cleanDbName }),
        selectedFrontend: formSelectedFrontend || 'frontend-a',
        themeId: formThemeId || null,
        status: formStatus,
        allowedModules: formAllowedModules,
      };

      if (editingTenant?._id) {
        const res = await tenantsAPI.update(editingTenant._id, payload);
        const sync = res?.data?.data?.moduleSync;
        if (sync?.synced) {
          toast.success(
            `tenant "${payload.name}" updated & synced ${sync.activeCount} active / ${sync.inactiveCount ?? 0} inactive modules to "${sync.database}"`
          );
        } else if (sync?.reason) {
          toast.success(`tenant "${payload.name}" updated (${sync.reason})`);
        } else {
          toast.success(`tenant "${payload.name}" updated successfully`);
        }
      } else {
        const res = await tenantsAPI.create(payload);
        const sync = res?.data?.data?.moduleSync;
        if (sync?.synced) {
          toast.success(
            `tenant "${payload.name}" added & synced ${sync.activeCount} active / ${sync.inactiveCount ?? 0} inactive modules to "${sync.database}"`
          );
        } else {
          toast.success(`tenant "${payload.name}" added successfully`);
        }
      }

      setIsModalOpen(false);
      fetchTenants(currentPage, pageSize);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save tenant');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Status
  const handleToggleStatus = async (tenant) => {
    const nextStatus = tenant.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await tenantsAPI.update(tenant._id, { status: nextStatus });
      const sync = res?.data?.data?.moduleSync;
      setTenants((prev) =>
        prev.map((o) => (o._id === tenant._id ? { ...o, status: nextStatus } : o))
      );
      if (sync?.synced) {
        toast.success(
          `${tenant.name} marked as ${nextStatus} (synced ${sync.activeCount} active / ${sync.inactiveCount ?? 0} inactive modules)`
        );
      } else {
        toast.success(`${tenant.name} marked as ${nextStatus}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  // Delete single tenant
  const handleDelete = async (tenant) => {
    const isConfirmed = await confirm({
      title: `Delete ${tenant.name}`,
      message: `Are you sure you want to remove "${tenant.name}"? Their configured database entry and module permissions will be removed.`,
      confirmText: 'Delete tenant',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await tenantsAPI.delete(tenant._id);
      toast.success(`"${tenant.name}" deleted`);
      setTenants((prev) => prev.filter((o) => o._id !== tenant._id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(tenant._id);
        return next;
      });
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to delete tenant');
    }
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (count === 0) {
      toast.error('Please select tenants to delete');
      return;
    }

    const isConfirmed = await confirm({
      title: 'Delete Selected Tenants',
      message: `Are you sure you want to delete ${count} selected tenant${count > 1 ? 's' : ''}?`,
      confirmText: `Delete (${count})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await tenantsAPI.bulkDelete(Array.from(selectedIds));
      toast.success(`${count} tenant${count > 1 ? 's' : ''} deleted`);
      setTenants((prev) => prev.filter((o) => !selectedIds.has(o._id)));
      setSelectedIds(new Set());
    } catch (err) {
      await handleDeleteError(confirm, err, 'Failed to Delete Selected Tenants');
    }
  };

  // Seed Categories & Master Data modal state
  const [seedingTenantId, setseedingTenantId] = useState(null);
  const [seedModalTenant, setseedModalTenant] = useState(null);
  const [seedPreviewLoading, setSeedPreviewLoading] = useState(false);
  const [seedPreview, setSeedPreview] = useState(null);
  const [selectedSeedCollections, setSelectedSeedCollections] = useState(new Set());
  const [activeSeedCollection, setActiveSeedCollection] = useState('');

  const handleOpenSeedModal = async (tenant) => {
    setseedModalTenant(tenant);
    setSeedPreview(null);
    setSelectedSeedCollections(new Set());
    setActiveSeedCollection('');
    setSeedPreviewLoading(true);
    try {
      const res = await tenantsAPI.getSeedPreview(tenant._id);
      const data = res.data?.data || res.data || {};
      const tables = Array.isArray(data.tables) ? data.tables : [];
      setSeedPreview(data);
      setSelectedSeedCollections(
        new Set(tables.filter((t) => t.centralCount > 0).map((t) => t.collection))
      );
      if (tables.length > 0) {
        setActiveSeedCollection(tables[0].collection);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load central DB master data');
    } finally {
      setSeedPreviewLoading(false);
    }
  };

  const handleConfirmSeedData = async () => {
    if (!seedModalTenant) return;
    const collections = Array.from(selectedSeedCollections);
    if (collections.length === 0) {
      toast.error('Please select at least one master table to seed');
      return;
    }

    try {
      setseedingTenantId(seedModalTenant._id);
      const res = await tenantsAPI.seedData(seedModalTenant._id, collections);
      const data = res.data?.data || {};
      const countMsg = data.totalDocuments ? ` (${data.totalDocuments} records synced)` : '';
      toast.success(`Categories & master data seeded for "${seedModalTenant.name}"${countMsg}`);
      setseedModalTenant(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to seed categories & master data');
    } finally {
      setseedingTenantId(null);
    }
  };

  const handlePreviewAccess = (tenant) => {
    if (tenant.status !== 'active') {
      toast.error('Activate this tenant before previewing client access');
      return;
    }
    const allowed = Array.isArray(tenant.allowedModules) ? tenant.allowedModules : [];
    const targetPath = getFirstAllowedPath(allowed);
    if (!targetPath) {
      toast.error('Select at least one module for this tenant before previewing');
      return;
    }
    startTenantPreview(tenant);
    toast.success(`Previewing "${tenant.name}" (${allowed.length} modules)`);
    navigate(targetPath);
  };

  const FRONTEND_DEV_PORTS = {
    'frontend-a': '5173',
    'frontend-b': '5176',
  };

  const isUrlReachable = async (originUrl, timeoutMs = 600) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      await fetch(originUrl, { method: 'GET', mode: 'no-cors', signal: controller.signal });
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  };

  const handleOpenStorefront = async (tenant) => {
    if (tenant.status !== 'active') {
      toast.error('Activate this tenant before opening its storefront');
      return;
    }

    const adminHost = typeof window !== 'undefined' ? window.location.hostname : '';
    const adminProtocol = typeof window !== 'undefined' ? window.location.protocol : 'http:';
    const isLocalAdmin =
      !adminHost ||
      adminHost === 'localhost' ||
      adminHost === '127.0.0.1' ||
      /^192\.168\./.test(adminHost) ||
      /^10\./.test(adminHost);

    const firstDomain = String(tenant.websiteUrl || '')
      .split(/[\s,;|\n]+/)
      .map((d) => d.trim())
      .find(Boolean);

    if (!isLocalAdmin && firstDomain) {
      const liveUrl = /^https?:\/\//i.test(firstDomain) ? firstDomain : `https://${firstDomain}`;
      window.open(liveUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const frontendKey =
      typeof tenant.selectedFrontend === 'object'
        ? tenant.selectedFrontend?.key || ''
        : tenant.selectedFrontend || '';

    const params = new URLSearchParams({
      previewTenant: tenant._id,
      previewTenantName: tenant.name || '',
    });
    if (frontendKey) {
      params.set('previewFrontend', frontendKey);
    }

    // Open synchronously inside click gesture to avoid popup blockers
    const previewWindow = window.open('about:blank', '_blank');
    if (previewWindow) {
      previewWindow.opener = null;
    }

    const preferredPort = FRONTEND_DEV_PORTS[frontendKey] || '5173';
    const configuredFront = (VITE_FRONT_URL || '').replace(/\/+$/, '');
    const candidateHosts = [];

    if (isLocalAdmin) {
      const host = adminHost || 'localhost';
      const orderedPorts = Array.from(new Set([preferredPort, '5173', '5176', '5174']));
      orderedPorts.forEach((port) => candidateHosts.push(`${adminProtocol}//${host}:${port}`));
    }
    if (configuredFront && !candidateHosts.includes(configuredFront)) {
      candidateHosts.push(configuredFront);
    }

    let matchedBase = null;
    for (const base of candidateHosts) {
      if (await isUrlReachable(base)) {
        matchedBase = base;
        break;
      }
    }

    if (!matchedBase) {
      previewWindow?.close();
      toast.error(
        `Storefront server is not running on port ${preferredPort} (checked 5173/5174/5176). Start new-jewels-frontend-02 with "npm run dev" or "npm run dev:all".`
      );
      return;
    }

    const targetUrl = `${matchedBase}?${params.toString()}`;
    if (previewWindow) {
      previewWindow.location.replace(targetUrl);
    } else {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }

    const matchedPort = new URL(matchedBase).port;
    if (frontendKey && matchedPort && matchedPort !== preferredPort) {
      toast(
        `${frontendKey} (port ${preferredPort}) is not running — opened ${tenant.name} on running storefront (port ${matchedPort}).`,
        { icon: 'ℹ️' }
      );
    }
  };

  const allSelected =
    paginatedItems.length > 0 && paginatedItems.every((item) => selectedIds.has(item._id));

  const handleSelectAllRows = (e) => {
    if (e.target.checked) {
      setSelectedIds(new Set(paginatedItems.map((i) => i._id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectRow = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Filter module groups inside modal
  const filteredModuleGroups = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return moduleGroups;
    return moduleGroups
      .map((grp) => {
        const groupMatches = grp.group.toLowerCase().includes(q);
        const mods = groupMatches
          ? grp.modules
          : grp.modules.filter(
              (m) =>
                m.title.toLowerCase().includes(q) ||
                m.id.toLowerCase().includes(q) ||
                (m.path || '').toLowerCase().includes(q)
            );
        if (mods.length === 0) return null;
        return { ...grp, modules: mods };
      })
      .filter(Boolean);
  }, [moduleGroups, moduleSearch]);

  return (
    <div className="space-y-4">
      <ModuleHeader
        title="Tenants"
        subtitle="Manage client websites, database connections, and module-level access permissions."
        onAdd={handleOpenAdd}
        addLabel="Add Tenant"
      />

      <StatCards cards={statCardsData} />

      <SearchFilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setCurrentPage(1);
        }}
        placeholder="Search by client name, website URL, or database name..."
        resultCount={serverTotal ?? totalItems}
        extraActions={
          <button
            type="button"
            onClick={handleBulkDelete}
            className={`flex items-center gap-2 h-[42px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold transition-all border shadow-2xs cursor-pointer ${
              selectedIds.size > 0
                ? 'bg-[#fef2f2] text-[#ef4444] border-[#fee2e2] hover:bg-[#fee2e2] hover:border-[#fca5a5] active:scale-95 ring-1 ring-red-200/50'
                : 'bg-white text-stone-400 border-stone-200/90 hover:text-stone-600 hover:bg-stone-50'
            }`}
          >
            <HiOutlineTrash className="w-3.5 h-3.5 stroke-2 text-[#d93025]" />
            <span>{selectedIds.size > 0 ? `Delete (${selectedIds.size})` : 'Delete'}</span>
          </button>
        }
      />

      {/* tenants Table (Mobile Grid + Desktop Table) */}
      <div className="bg-white rounded-xl border border-stone-200/90 shadow-2xs overflow-hidden">
        <MobileGridList
          loading={loading}
          loadingText="Loading Tenants..."
          isEmpty={filteredTenants.length === 0}
          emptyText={
            search
              ? `No tenants found matching "${search}".`
              : 'No client websites configured yet. Click "Add Tenant" to add your first client.'
          }
          items={paginatedItems}
          showSelectAll
          allSelected={allSelected}
          onSelectAll={handleSelectAllRows}
          renderCard={(tenant, idx) => {
            const id = tenant._id;
            const isSelected = selectedIds.has(id);
            const allowed = Array.isArray(tenant.allowedModules) ? tenant.allowedModules : [];
            const srNo = (currentPage - 1) * pageSize + idx + 1;

            return (
              <div
                key={id}
                onClick={() => handleOpenEdit(tenant)}
                className={`rounded-xl border p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5 ${
                  isSelected ? 'border-[#8b6f4e]/60 bg-[#faf6f0]/50' : 'border-stone-200/90 hover:border-stone-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => handleSelectRow(id)}
                      className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer shrink-0"
                    />
                    <div className="w-8 h-8 rounded-lg bg-[#faf3e8] border border-[#8b6f4e]/20 text-[#8b6f4e] font-bold text-xs flex items-center justify-center shrink-0">
                      {(tenant.name || 'O').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 text-xs truncate">{tenant.name}</p>
                      <p className="text-[10px] text-stone-400 truncate">#{srNo} · {allowed.length} modules</p>
                    </div>
                  </div>
                  <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                    <RowActions
                      onEdit={() => handleOpenEdit(tenant)}
                      onDelete={() => handleDelete(tenant)}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[11px]" onClick={(e) => e.stopPropagation()}>
                  <span className="text-stone-500 truncate">{tenant.websiteUrl || tenant.domain || '—'}</span>
                  <ToggleSwitch
                    checked={tenant.status !== 'inactive'}
                    onChange={() => handleToggleStatus(tenant)}
                    size="sm"
                  />
                </div>
              </div>
            );
          }}
        />

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-1 w-8">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleSelectAllRows}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                    aria-label="Select all tenants"
                  />
                </th>
                <th className="py-3 px-2 text-center w-12 whitespace-nowrap">SR NO</th>
                <th className="py-3 px-3 whitespace-nowrap">CLIENT / tenant</th>
                <th className="py-3 px-3 whitespace-nowrap">DATABASE</th>
                <th className="py-3 px-3 whitespace-nowrap">ALLOWED MODULES</th>
                <th className="py-3 px-3 whitespace-nowrap text-center">STATUS</th>
                <th className="py-3 pr-4 pl-2 whitespace-nowrap text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-stone-400">
                    <div className="animate-spin w-5 h-5 border-2 border-[#8b6f4e] border-t-transparent rounded-full mx-auto mb-2" />
                    Loading Tenants...
                  </td>
                </tr>
              ) : filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-stone-400">
                    {search
                      ? `No tenants found matching "${search}".`
                      : 'No client websites configured yet. Click "Add Tenant" to add your first client.'}
                  </td>
                </tr>
              ) : (
                paginatedItems.map((tenant, idx) => {
                  const id = tenant._id;
                  const isSelected = selectedIds.has(id);
                  const dbName = tenant.databaseName || extractDatabaseName(tenant.databaseUrl);
                  const allowed = Array.isArray(tenant.allowedModules) ? tenant.allowedModules : [];

                  return (
                    <tr
                      key={id}
                      onClick={() => handleOpenEdit(tenant)}
                      className={`hover:bg-[#faf7f2] transition-colors cursor-pointer group ${
                        isSelected ? 'bg-[#faf6f0]/50' : ''
                      }`}
                    >
                      <td className="py-3 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(id)}
                          className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                        />
                      </td>

                      <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} className="py-3 px-2 text-center whitespace-nowrap" />

                      {/* Client / tenant Name & Website URL */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#faf3e8] border border-[#8b6f4e]/20 text-[#8b6f4e] font-bold text-xs flex items-center justify-center shrink-0">
                            {(tenant.name || 'O').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-stone-900 text-xs leading-tight">
                                {tenant.name}
                              </p>
                              <span className="rounded bg-stone-100 border border-stone-200 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-stone-600">
                                {tenant.selectedFrontend?.name ||
                                  frontendsList.find(
                                    (f) => f.key === (tenant.selectedFrontend?.key || tenant.selectedFrontend)
                                  )?.name ||
                                  tenant.selectedFrontend?.key ||
                                  tenant.selectedFrontend ||
                                  'frontend-a'}
                              </span>
                            </div>
                            {tenant.websiteUrl && (
                              <p className="text-[10.5px] text-stone-400 flex items-center gap-1 mt-0.5 truncate max-w-[200px]">
                                <HiOutlineGlobeAlt className="w-3 h-3 shrink-0" />
                                <span className="truncate">{tenant.websiteUrl}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Database Name */}
                      <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5 bg-stone-50 border border-stone-200/80 rounded-lg px-2.5 py-1 max-w-[220px]">
                          <HiOutlineDatabase className="w-3.5 h-3.5 text-[#8b6f4e] shrink-0" />
                          <span className="font-mono text-[11px] font-semibold text-stone-700 truncate">
                            {dbName}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenSeedModal(tenant)}
                            disabled={seedingTenantId === id}
                            title="Seed Categories & Master Data"
                            aria-label="Seed Categories & Master Data"
                            className="p-0.5 text-stone-400 hover:text-[#8b6f4e] disabled:opacity-50 cursor-pointer shrink-0"
                          >
                            <HiOutlineRefresh className={`w-3.5 h-3.5 ${seedingTenantId === id ? 'animate-spin text-[#8b6f4e]' : ''}`} />
                          </button>
                        </div>
                      </td>

                      {/* Allowed Modules */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#faf3e8] text-[#8b6f4e] border border-[#8b6f4e]/20 whitespace-nowrap">
                          {allowed.length} / {systemModules.length || allowed.length} Modules
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch
                          checked={tenant.status === 'active'}
                          onChange={() => handleToggleStatus(tenant)}
                          size="sm"
                          ariaLabel={`Toggle status for ${tenant.name}`}
                        />
                      </td>

                      {/* Actions */}
                      <td className="py-3 pr-4 pl-2 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenStorefront(tenant)}
                            data-tooltip="Open Tenant Storefront"
                            data-tooltip-position="top"
                            aria-label="Open Tenant Storefront"
                            className="w-7 h-7 rounded-lg border border-amber-200 bg-[#faf3e8] text-[#8b6f4e] hover:bg-[#f4e7d3] hover:border-[#8b6f4e]/40 active:scale-95 inline-flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                          >
                            <HiOutlineExternalLink className="w-3.5 h-3.5 stroke-[2]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePreviewAccess(tenant)}
                            data-tooltip="Preview Client Module Access"
                            data-tooltip-position="top"
                            aria-label="Preview Client Module Access"
                            className="w-7 h-7 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 active:scale-95 inline-flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                          >
                            <HiOutlineShieldCheck className="w-3.5 h-3.5 stroke-[2]" />
                          </button>
                          <RowActions
                            record={tenant}
                            onView={() => setviewingTenant(tenant)}
                            onEdit={() => handleOpenEdit(tenant)}
                            onDelete={() => handleDelete(tenant)}
                            viewTitle="View tenant & modules"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={serverTotal ?? totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          itemLabel="tenants"
        />
      </div>

      {/* ─── Add / Edit Tenant Modal ─── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          if (!isModulePickerOpen) setIsModalOpen(false);
        }}
        title={editingTenant ? `Edit Tenant — ${editingTenant.name}` : 'Add Tenant'}
        subtitle="Configure client details, cluster database name, and select accessible modules."
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="tenant-form"
              disabled={saving}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs hover:brightness-95 disabled:opacity-60 transition-all cursor-pointer"
            >
              {saving ? 'Saving...' : editingTenant ? 'Update Tenant' : 'Create Tenant'}
            </button>
          </>
        }
      >
        <form id="tenant-form" onSubmit={handleSubmit} className="space-y-5">
          {/* tenant Basic Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-50/70 p-4 rounded-2xl border border-stone-200/80">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Tenant / Client Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formName}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setFormName(nextName);
                  if (!editingTenant && !dbNameManuallyEdited) {
                    setFormDbName(slugifyDbName(nextName));
                  }
                }}
                placeholder="e.g. Jewels Store"
                required
                className="w-full h-10 px-3.5 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-900 focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Website URL <span className="text-stone-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                autoComplete="off"
                value={formWebsiteUrl}
                onChange={(e) => setFormWebsiteUrl(e.target.value)}
                placeholder="e.g. https://clientwebsite.com"
                className="w-full h-10 px-3.5 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-900 focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Database Name (db_name) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <HiOutlineDatabase className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoComplete="off"
                  value={formDbName}
                  onChange={(e) => {
                    if (!editingTenant) {
                      setDbNameManuallyEdited(true);
                      setFormDbName(e.target.value.replace(/\s+/g, '_'));
                    }
                  }}
                  readOnly={Boolean(editingTenant)}
                  disabled={Boolean(editingTenant)}
                  placeholder="e.g. disha_jewels"
                  required={!editingTenant}
                  className={`w-full h-10 pl-10 pr-3.5 rounded-xl border font-mono text-xs ${
                    editingTenant
                      ? 'border-stone-200 bg-stone-100 text-stone-500 cursor-not-allowed'
                      : 'border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20'
                  }`}
                />
              </div>
              <p className="text-[11px] text-stone-500 mt-1">
                {editingTenant
                  ? 'Database name is locked after creation.'
                  : 'Automatically creates and connects this database on your configured MongoDB cluster.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Client Status
              </label>
              <div className="h-10 px-3.5 rounded-xl border border-stone-200 bg-stone-50/60 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-700">
                  {formStatus === 'active' ? 'Module access enabled' : 'Module access paused'}
                </span>
                <ToggleSwitch
                  checked={formStatus === 'active'}
                  onChange={(val) => setFormStatus(val ? 'active' : 'inactive')}
                  showStatusText
                  activeText="Active"
                  inactiveText="Inactive"
                />
              </div>
              <p className="text-[11px] text-stone-500 mt-1">
                Inactive clients will have module access paused.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Storefront Frontend Design
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {frontendsList.length === 0 ? (
                  <p className="col-span-full text-xs text-stone-500 py-1.5">
                    No active storefront designs found in database.
                  </p>
                ) : (
                  frontendsList.map((tpl) => {
                    const selected = formSelectedFrontend === tpl.key;
                    return (
                      <button
                        key={tpl._id || tpl.key}
                        type="button"
                        onClick={() => setFormSelectedFrontend(tpl.key)}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                          selected
                            ? 'border-[#8b6f4e] bg-[#faf3e8] ring-1 ring-[#8b6f4e]'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <span
                          className="h-7 w-7 rounded-lg border border-stone-200 shrink-0 flex items-center justify-center"
                          style={{ backgroundColor: tpl.previewBg || '#fbf9f5' }}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: tpl.previewAccent || '#8b6f4e' }}
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-stone-900 truncate">{tpl.name}</span>
                            <span className="font-mono text-[10px] text-stone-500">{tpl.key}</span>
                          </div>
                          <p className="text-[10.5px] text-stone-500 truncate">{tpl.tagline}</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Storefront Theme
              </label>
              <Dropdown
                value={formThemeId}
                onChange={(val) => setFormThemeId(val)}
                placeholder="Select Theme (Optional)"
                options={[
                  { value: '', label: 'Default / Unassigned' },
                  ...themesList.map((t) => ({
                    value: t._id,
                    label: t.name || t.title || t.key || t._id,
                  })),
                ]}
                buttonClassName="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-800 bg-white shadow-2xs hover:border-[#8b6f4e]"
                menuClassName="z-[90]"
              />
            </div>
          </div>

          {/* Module Selection Trigger & Summary */}
          <div className="rounded-2xl border border-stone-200/90 bg-stone-50/70 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-stone-900 flex flex-wrap items-center gap-2">
                  <span>Module Access Permissions</span>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                    style={{
                      backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.1)',
                      color: 'var(--theme-primary, #8b6f4e)',
                      borderColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.25)',
                    }}
                  >
                    {formAllowedModules.length} / {systemModules.length} Selected
                  </span>
                </h4>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Open the module selector popup to easily view and toggle permissions by group.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenModulePicker}
                style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs hover:brightness-95 transition-all cursor-pointer shrink-0 w-full sm:w-auto"
              >
                <HiOutlineShieldCheck className="w-4 h-4" />
                <span>View & Select Modules</span>
              </button>
            </div>

            {formDependencyReport.allMissingIds.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <HiOutlineExclamation className="w-4 h-4 text-amber-600 shrink-0" />
                  <p className="text-xs font-semibold text-amber-900">
                    {formDependencyReport.allMissingIds.length} connected table dependency
                    {formDependencyReport.allMissingIds.length > 1 ? ' modules are' : ' module is'} missing
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDependencyDetailsOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <HiOutlineEye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* ─── Connected Dependency Details Popup ─── */}
      <Modal
        isOpen={isDependencyDetailsOpen}
        onClose={() => setIsDependencyDetailsOpen(false)}
        title={`Missing Connected Dependencies (${formDependencyReport.allMissingIds.length})`}
        subtitle="Enable these linked modules so related dropdowns and table references work properly."
        maxWidth="max-w-2xl"
        footer={
          <div className="flex items-center justify-between w-full gap-3">
            <span className="text-xs text-stone-500">
              {formDependencyReport.allMissingIds.length} module
              {formDependencyReport.allMissingIds.length === 1 ? '' : 's'} needed across{' '}
              {formDependencyReport.missingBySource.length} section
              {formDependencyReport.missingBySource.length === 1 ? '' : 's'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDependencyDetailsOpen(false)}
                className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Close
              </button>
              {formDependencyReport.allMissingIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    handleEnableFormDependencies(formDependencyReport.allMissingIds);
                    setIsDependencyDetailsOpen(false);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <HiOutlinePlus className="w-3.5 h-3.5" />
                  <span>Enable Missing ({formDependencyReport.allMissingIds.length})</span>
                </button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {formDependencyReport.missingBySource.map((item) => (
            <div
              key={item.sourceId}
              className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-800">
                  Required by <span className="text-amber-800">{item.sourceTitle}</span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100/80 text-amber-900 border border-amber-200">
                    {item.missingDeps.length} missing
                  </span>
                  <button
                    type="button"
                    onClick={() => handleEnableFormDependencies(item.missingDeps.map((d) => d.id))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 hover:bg-amber-50 text-[11px] font-semibold cursor-pointer"
                  >
                    <HiOutlinePlus className="w-3 h-3" />
                    <span>Enable</span>
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                {item.missingGroups.map((grp) => (
                  <div key={grp.groupName} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-stone-500 mr-0.5">{grp.groupName}:</span>
                    {grp.deps.map((dep) => (
                      <span
                        key={dep.id}
                        className="px-2 py-0.5 rounded-md bg-white text-amber-900 border border-amber-200/80 font-medium"
                      >
                        {dep.title}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* ─── Module Access Permissions Popup ─── */}
      <Modal
        isOpen={isModulePickerOpen}
        onClose={() => setIsModulePickerOpen(false)}
        title="Module Access Permissions"
        subtitle={
          formName.trim()
            ? `Select accessible admin modules for "${formName.trim()}"`
            : 'Select which modules this client website is allowed to access.'
        }
        maxWidth="max-w-5xl"
        zIndex="z-[1050]"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsModulePickerOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyModuleSelection}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs hover:brightness-95 transition-all cursor-pointer"
            >
              <HiOutlineCheck className="w-4 h-4 stroke-[2.5]" />
              <span>Save Selection ({draftAllowedModules.length} / {systemModules.length})</span>
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {/* Toolbar: Search, Selected Counter & Bulk Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-stone-50/80 p-3 rounded-2xl border border-stone-200/80">
            <div className="relative flex-1 min-w-0">
              <HiOutlineSearch className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={moduleSearch}
                onChange={(e) => setModuleSearch(e.target.value)}
                placeholder="Filter modules by name, group, or route path..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                className="px-2.5 py-1 rounded-full text-[11px] font-bold border"
                style={{
                  backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.1)',
                  color: 'var(--theme-primary, #8b6f4e)',
                  borderColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.25)',
                }}
              >
                {draftAllowedModules.length} / {systemModules.length} Selected
              </span>
              <button
                type="button"
                onClick={handleSelectAllModules}
                className="px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.08)',
                  color: 'var(--theme-primary, #8b6f4e)',
                  borderColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.3)',
                }}
              >
                Select All
              </button>
              <button
                type="button"
                onClick={handleClearAllModules}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 text-xs font-semibold hover:bg-stone-50 transition-colors cursor-pointer"
              >
                Clear All
              </button>
            </div>
          </div>

          {/* Connected Model / Table Dependency Alert */}
          {draftDependencyReport.allMissingIds.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                    <HiOutlineLink className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-amber-950">
                      Connected Module Permissions Needed ({draftDependencyReport.allMissingIds.length})
                    </h5>
                    <p className="text-[11px] text-amber-800/90">
                      Selected modules reference dropdowns and tables from the unselected modules below. Grant permissions so dropdowns work properly.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleEnableDraftDependencies(draftDependencyReport.allMissingIds)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <HiOutlinePlus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Enable All Missing ({draftDependencyReport.allMissingIds.length})</span>
                </button>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {draftDependencyReport.missingBySource.map((item) => (
                  <div
                    key={item.sourceId}
                    className="rounded-xl bg-white/90 border border-amber-200/80 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="text-[11px] text-stone-700 leading-relaxed min-w-0">
                      {item.missingGroups.map((grp, idx) => (
                        <span key={grp.groupName}>
                          {idx > 0 && ' & '}
                          <span className="font-bold text-amber-900">{grp.groupName}</span>{' '}
                          <span className="text-stone-600">
                            ({grp.deps.map((d) => d.title).join(', ')})
                          </span>
                        </span>
                      ))}{' '}
                      {item.missingDeps.length > 1 ? 'are' : 'is'} used in{' '}
                      <span className="font-bold text-stone-900">{item.sourceTitle}</span> — give permission so dropdowns work.
                    </div>

                    <div className="flex flex-wrap items-center gap-1 shrink-0">
                      {item.missingDeps.map((dep) => (
                        <button
                          key={`${item.sourceId}-${dep.id}`}
                          type="button"
                          onClick={() => handleEnableDraftDependencies([dep.id])}
                          title={dep.reason || `Enable ${dep.title}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold transition-colors cursor-pointer"
                        >
                          <HiOutlinePlus className="w-3 h-3" />
                          <span>{dep.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Spacious Grouped Modules Grid */}
          {filteredModuleGroups.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/40">
              <p className="text-xs font-semibold text-stone-500">
                No modules match &ldquo;{moduleSearch}&rdquo;.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredModuleGroups.map((grp) => {
                const selectedInGroup = grp.modules.filter((m) =>
                  draftAllowedModules.includes(m.id)
                ).length;
                const allGroupSelected =
                  grp.modules.length > 0 && selectedInGroup === grp.modules.length;

                return (
                  <div
                    key={grp.group}
                    className="rounded-xl border border-stone-200/90 bg-white overflow-hidden flex flex-col"
                  >
                    <div className="px-3.5 py-2.5 bg-stone-50 border-b border-stone-200/80 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold text-stone-800 truncate">
                          {grp.group}
                        </span>
                        <span className="text-[10px] font-semibold text-stone-500 bg-white border border-stone-200 px-1.5 py-0.5 rounded-full shrink-0">
                          {selectedInGroup}/{grp.modules.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleGroupModules(grp.modules)}
                        style={{ color: 'var(--theme-primary, #8b6f4e)' }}
                        className="text-[11px] font-bold hover:underline cursor-pointer shrink-0"
                      >
                        {allGroupSelected ? 'Unselect All' : 'Select All'}
                      </button>
                    </div>

                    <div className="p-2.5 grid grid-cols-1 gap-1.5">
                      {grp.modules.map((mod) => {
                        const checked = draftAllowedModules.includes(mod.id);
                        const sourceMissing = checked
                          ? draftDependencyReport.missingBySource.find((s) => s.sourceId === mod.id)
                          : null;
                        const requiredBySelected = !checked
                          ? draftDependencyReport.missingTargetsMap.get(mod.id)
                          : null;
                        const tooltipParts = [];
                        if (mod.dependsOn?.length) {
                          tooltipParts.push(`Uses: ${mod.dependsOn.map((d) => d.title).join(', ')}`);
                        }
                        if (mod.usedBy?.length) {
                          tooltipParts.push(`Used in: ${mod.usedBy.map((u) => u.title).join(', ')}`);
                        }

                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => toggleModule(mod.id)}
                            title={tooltipParts.join(' | ') || undefined}
                            className={`w-full px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              checked
                                ? 'text-stone-900'
                                : requiredBySelected
                                  ? 'bg-amber-50/50 border-amber-300 text-stone-800 hover:bg-amber-50'
                                  : 'bg-white border-stone-100 text-stone-600 hover:bg-stone-50'
                            }`}
                            style={
                              checked
                                ? {
                                    backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.08)',
                                    borderColor: sourceMissing
                                      ? '#f59e0b'
                                      : 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.35)',
                                  }
                                : undefined
                            }
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                  checked
                                    ? 'text-white'
                                    : requiredBySelected
                                      ? 'bg-white border-amber-400'
                                      : 'bg-white border-stone-300'
                                }`}
                                style={
                                  checked
                                    ? {
                                        backgroundColor: 'var(--theme-primary, #8b6f4e)',
                                        borderColor: 'var(--theme-primary, #8b6f4e)',
                                      }
                                    : undefined
                                }
                              >
                                {checked && <HiOutlineCheck className="w-3 h-3 stroke-[3]" />}
                              </span>
                              <div className="min-w-0">
                                <span className="text-xs font-semibold truncate block">
                                  {mod.title}
                                </span>
                                {sourceMissing && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                                    <HiOutlineExclamation className="w-3 h-3 shrink-0" />
                                    Needs {sourceMissing.missingDeps.length} linked module
                                    {sourceMissing.missingDeps.length > 1 ? 's' : ''}
                                  </span>
                                )}
                                {requiredBySelected && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                                    <HiOutlineLink className="w-3 h-3 shrink-0" />
                                    Used in{' '}
                                    {requiredBySelected.requiredBy
                                      .slice(0, 2)
                                      .map((r) => r.title)
                                      .join(', ')}
                                    {requiredBySelected.requiredBy.length > 2
                                      ? ` +${requiredBySelected.requiredBy.length - 2}`
                                      : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-stone-400 shrink-0 hidden sm:inline truncate max-w-[120px]">
                              {mod.path}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      {/* ─── View tenant Modal ─── */}
      <Modal
        isOpen={Boolean(viewingTenant)}
        onClose={() => setviewingTenant(null)}
        title={viewingTenant?.name || 'tenant Details'}
        subtitle="Client database configuration & assigned system modules"
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setviewingTenant(null)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                if (viewingTenant) handleOpenStorefront(viewingTenant);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#8b6f4e]/30 bg-[#faf3e8] text-xs font-bold text-[#8b6f4e] hover:bg-[#f4e7d3] cursor-pointer"
            >
              <HiOutlineExternalLink className="w-3.5 h-3.5" />
              <span>Open Frontend</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const target = viewingTenant;
                setviewingTenant(null);
                if (target) handleOpenEdit(target);
              }}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
            >
              Edit Modules
            </button>
          </>
        }
      >
        {viewingTenant && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-stone-50 p-4 rounded-xl border border-stone-200/80">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Client Name</p>
                <p className="text-sm font-bold text-stone-900 mt-0.5">{viewingTenant.name}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Status</p>
                <span
                  className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    viewingTenant.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-stone-100 text-stone-500 border border-stone-200'
                  }`}
                >
                  {viewingTenant.status}
                </span>
              </div>
              {viewingTenant.websiteUrl && (
                <div className="sm:col-span-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Website URL</p>
                  <p className="font-medium text-stone-800 mt-0.5">{viewingTenant.websiteUrl}</p>
                </div>
              )}
              <div className="sm:col-span-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Database</p>
                <div className="mt-1 inline-flex items-center gap-2 bg-white border border-stone-200 rounded-lg px-3 py-1.5">
                  <HiOutlineDatabase className="w-3.5 h-3.5 text-[#8b6f4e] shrink-0" />
                  <code className="font-mono text-xs font-semibold text-stone-800">
                    {viewingTenant.databaseName || extractDatabaseName(viewingTenant.databaseUrl)}
                  </code>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-stone-800 mb-2">
                Accessible Modules ({viewingTenant.allowedModules?.length || 0})
              </p>
              {viewingTenant.allowedModules?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {viewingTenant.allowedModules.map((modId) => (
                    <span
                      key={modId}
                      className="px-2.5 py-1 rounded-lg bg-[#faf3e8] border border-[#8b6f4e]/20 text-[#8b6f4e] text-[11px] font-semibold"
                    >
                      {moduleTitleMap[modId] || modId}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-stone-400 italic">No modules selected for this tenant.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ─── Seed Categories & Master Data Modal ─── */}
      <Modal
        isOpen={Boolean(seedModalTenant)}
        onClose={() => !seedingTenantId && setseedModalTenant(null)}
        title={`Seed Categories & Master Data${seedModalTenant ? ` — ${seedModalTenant.name}` : ''}`}
        subtitle="Preview records from our central database and select master tables to seed into this tenant's database."
        maxWidth="max-w-5xl"
        footer={
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <span className="text-xs text-stone-500 whitespace-nowrap">
              <strong className="text-stone-800">{selectedSeedCollections.size}</strong> of{' '}
              {seedPreview?.tables?.length || 0} tables selected
              {seedPreview ? (
                <>
                  {' · '}Central Total:{' '}
                  <strong className="text-stone-800">{seedPreview.totalCentralRecords}</strong> records
                </>
              ) : null}
            </span>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={() => setseedModalTenant(null)}
                disabled={Boolean(seedingTenantId)}
                className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSeedData}
                disabled={seedPreviewLoading || Boolean(seedingTenantId) || selectedSeedCollections.size === 0}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--theme-primary,#8b6f4e)] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap shadow-xs transition-opacity"
              >
                <HiOutlineRefresh className={`w-3.5 h-3.5 shrink-0 ${seedingTenantId ? 'animate-spin' : ''}`} />
                <span>{seedingTenantId ? 'Seeding...' : 'Seed Selected Data'}</span>
              </button>
            </div>
          </div>
        }
      >
        {seedPreviewLoading ? (
          <div className="py-16 text-center text-xs text-stone-500">
            Loading central database master tables...
          </div>
        ) : !seedPreview?.tables?.length ? (
          <div className="py-16 text-center text-xs text-stone-400">
            No master table data available to preview.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] gap-4 min-h-[400px]">
            {/* Left Sidebar: Master Tables & Total Counts */}
            <div className="border border-stone-200 rounded-xl bg-stone-50/70 flex flex-col overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-stone-200 bg-white flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600">
                  Master Tables ({seedPreview.tables.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const all = seedPreview.tables.filter((t) => t.centralCount > 0).map((t) => t.collection);
                    setSelectedSeedCollections((prev) =>
                      prev.size === all.length ? new Set() : new Set(all)
                    );
                  }}
                  className="text-[11px] font-semibold text-[var(--theme-primary,#8b6f4e)] hover:underline cursor-pointer"
                >
                  {selectedSeedCollections.size ===
                  seedPreview.tables.filter((t) => t.centralCount > 0).length
                    ? 'Deselect All'
                    : 'Select All'}
                </button>
              </div>
              <div className="flex-1 overflow-y-auto max-h-[380px] divide-y divide-stone-100">
                {seedPreview.tables.map((tbl) => {
                  const isActive = activeSeedCollection === tbl.collection;
                  const isChecked = selectedSeedCollections.has(tbl.collection);
                  return (
                    <div
                      key={tbl.collection}
                      onClick={() => setActiveSeedCollection(tbl.collection)}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer transition-colors border-l-2 ${
                        isActive
                          ? 'bg-[#faf3e8]/80 border-[var(--theme-primary,#8b6f4e)]'
                          : 'border-transparent hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={tbl.centralCount === 0}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() =>
                            setSelectedSeedCollections((prev) => {
                              const next = new Set(prev);
                              if (next.has(tbl.collection)) next.delete(tbl.collection);
                              else next.add(tbl.collection);
                              return next;
                            })
                          }
                          className="h-3.5 w-3.5 rounded border-stone-300 accent-[var(--theme-primary,#8b6f4e)] cursor-pointer shrink-0"
                        />
                        <span
                          className={`text-xs truncate ${
                            isActive
                              ? 'font-bold text-[var(--theme-primary,#8b6f4e)]'
                              : 'font-medium text-stone-700'
                          }`}
                        >
                          {tbl.label}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-stone-200 text-stone-600 shrink-0">
                        {tbl.centralCount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Pane: Selected Master Table Records */}
            {(() => {
              const activeTbl =
                seedPreview.tables.find((t) => t.collection === activeSeedCollection) ||
                seedPreview.tables[0];
              if (!activeTbl) return null;
              return (
                <div className="border border-stone-200 rounded-xl bg-white flex flex-col overflow-hidden min-w-0">
                  <div className="px-4 py-3 border-b border-stone-200 bg-stone-50/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <h4 className="text-sm font-bold text-stone-900">{activeTbl.label}</h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#faf3e8] text-[#8b6f4e] border border-[#8b6f4e]/20">
                        Central DB: {activeTbl.centralCount}
                      </span>
                      {activeTbl.targetCount !== null && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                          Tenant DB: {activeTbl.targetCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-stone-400">
                      Image fields excluded automatically
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto max-h-[380px]">
                    {activeTbl.items.length === 0 ? (
                      <div className="py-16 text-center text-xs text-stone-400">
                        No records in central database for {activeTbl.label}.
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-stone-50 border-b border-stone-200 text-[10px] font-bold uppercase text-stone-500 sticky top-0">
                          <tr>
                            <th className="py-2.5 px-3 w-12 text-center">#</th>
                            <th className="py-2.5 px-3">Name / Value</th>
                            <th className="py-2.5 px-3">Code / Slug</th>
                            <th className="py-2.5 px-3 text-right w-24">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {activeTbl.items.map((row, idx) => (
                            <tr key={row._id || idx} className="hover:bg-stone-50/70">
                              <td className="py-2 px-3 text-center text-stone-400">{idx + 1}</td>
                              <td className="py-2 px-3 font-medium text-stone-800">{row.primary}</td>
                              <td className="py-2 px-3 font-mono text-[11px] text-stone-500">
                                {row.secondary || '—'}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    row.status === 'active'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-stone-100 text-stone-600'
                                  }`}
                                >
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>
    </div>
  );
}
