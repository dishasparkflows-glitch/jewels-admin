import { createPortal } from "react-dom";
import { useState } from 'react';
import {
  HiOutlineUserGroup,
  HiOutlineUser,
  HiOutlineShoppingBag,
  HiOutlineCash,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineX,
  HiOutlineTrash,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { clearRequestCache } from '../../utils/requestCache';
import Pagination from '../../components/common/Pagination';
import useAdminList from '../../hooks/useAdminList';
import { useConfirm } from '../../contexts/ConfirmContext';
import { handleDeleteError } from '../../utils/deleteErrorPopup';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import SearchFilterBar from '../../components/common/SearchFilterBar';
import RowActions from '../../components/common/RowActions';
import TableSrNo from '../../components/common/TableSrNo';
import CountryCodeSelect from '../../components/common/CountryCodeSelect';
import { formatDate, getInitials } from '../../utils/formatters';

export default function CustomersView() {
  const confirm = useConfirm();
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filterActive, setFilterActive] = useState(false);

  // New Customer Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    countryCode: '+91',
    password: '',
  });

  const {
    items: users,
    setItems: setUsers,
    displayedItems: filteredUsers,
    loading,
    search,
    setSearch,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    serverTotal,
    totalItems,
    paginatedItems,
    selectedIds,
    toggleSelect: handleSelectRow,
    toggleSelectAll,
    isAllSelected,
    clearSelection,
    removeFromSelection,
    invalidateAndRefetch: fetchUsers,
  } = useAdminList({
    cacheKey: 'customers',
    extraKeys: ['users'],
    errorMessage: 'Could not load customers',
    fetcher: ({ page, limit, signal }) =>
      api.get(`/users?page=${page}&limit=${limit}`, { signal }),
    transformItems: (allUsers) =>
      allUsers.filter((u) => u.role === 'user' || !u.role),
    filterItems: (list, q) => {
      if (!q.trim()) return list;
      const lower = q.toLowerCase();
      return list.filter((u) => {
        const firstName = u.profile?.firstName || '';
        const lastName = u.profile?.lastName || '';
        const fullName = `${firstName} ${lastName}`.toLowerCase();
        const email = (u.auth?.email || '').toLowerCase();
        const phone = (u.profile?.phone || '').toLowerCase();
        const idStr = String(u.customId || u._id || '').toLowerCase();
        return (
          fullName.includes(lower) ||
          email.includes(lower) ||
          phone.includes(lower) ||
          idStr.includes(lower)
        );
      });
    },
  });

  const handleDelete = async (id, name) => {
    const isConfirmed = await confirm({
      title: 'Remove Customer Profile',
      message: `Are you sure you want to remove customer "${name}"? This action cannot be undone.`,
      confirmText: 'Remove Customer',
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;
    try {
      await api.delete(`/users/${id}`);
      clearRequestCache('customers');
      toast.success('Customer deleted successfully');
      setUsers((prev) => prev.filter((u) => (u._id || u.id) !== id));
      removeFromSelection(id);
    } catch (err) {
      await handleDeleteError(confirm, err, 'Could not delete customer');
    }
  };

  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (count === 0) {
      toast.error('Please select customers to delete');
      return;
    }

    const isConfirmed = await confirm({
      title: 'Delete Selected Customers',
      message: `Are you sure you want to delete ${count} selected customer${count > 1 ? 's' : ''}? This action cannot be undone.`,
      confirmText: `Delete (${count})`,
      cancelText: 'Cancel',
      type: 'danger',
    });
    if (!isConfirmed) return;

    const idsToDelete = Array.from(selectedIds);
    try {
      await api.post('/users/bulk-delete', { ids: idsToDelete });
      clearRequestCache('customers');
      setUsers((prev) => prev.filter((u) => !selectedIds.has(u._id || u.id)));
      clearSelection();
      toast.success(`${count} customer${count > 1 ? 's' : ''} deleted successfully`);
    } catch (err) {
      await handleDeleteError(confirm, err, 'Could not delete selected customers');
    }
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!formData.firstName?.trim() || !formData.email?.trim()) {
      toast.error('First Name and Email are required');
      return;
    }
    try {
      setSubmitting(true);
      const payload = {
        profile: {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim() || formData.firstName.trim(),
          phone: formData.phone.trim(),
          countryCode: formData.countryCode || '+91',
        },
        auth: {
          email: formData.email.trim().toLowerCase(),
          ...(formData.password?.trim() ? { password: formData.password.trim() } : {}),
        },
        role: 'user',
      };
      await api.post('/users', payload);
      toast.success('Customer added successfully');
      setIsAddModalOpen(false);
      setFormData({ firstName: '', lastName: '', email: '', phone: '', countryCode: '+91', password: '' });
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create customer');
    } finally {
      setSubmitting(false);
    }
  };

  // Metrics computation matching screenshot: Total 30, Active 30, Orders 18, Revenue ₹ 2,84,500
  const totalClients = serverTotal ?? users.length;
  const activeClients = users.filter((user) => user.isActive !== false).length;
  const totalOrdersPlaced = users.reduce(
    (sum, u) => sum + (Number(u.statistics?.ordersCount ?? u.ordersCount) || 0),
    0
  );
  const totalLifetimeRevenue = users.reduce(
    (sum, u) => sum + (Number(u.statistics?.lifetimeValue ?? u.lifetimeValue) || 0),
    0
  );

  // Checkbox Selection
  const handleSelectAll = () => toggleSelectAll(paginatedItems);
  const allSelected = isAllSelected(paginatedItems);

  const formatJoinedDate = (dateString) => formatDate(dateString, '—');

  const getCustomerId = (user) => {
    if (user.customId) return user.customId;
    if (user._id && String(user._id).startsWith('cust_')) {
      const num = String(user._id).replace('cust_', '');
      if (num.length <= 4) return `#CUST-${num.padStart(4, '0')}`;
    }
    return user._id || user.id || '—';
  };

  const statCardsData = [
    {
      label: 'Total Customers',
      value: totalClients,
      icon: HiOutlineUserGroup,
      color: 'bronze',
    },
    {
      label: 'Active Customers',
      value: activeClients,
      icon: HiOutlineUser,
      color: 'green',
    },
    {
      label: 'Orders Placed',
      value: totalOrdersPlaced,
      icon: HiOutlineShoppingBag,
      color: 'peach',
    },
    {
      label: 'Lifetime Revenue',
      value: `₹ ${Number(totalLifetimeRevenue).toLocaleString('en-IN')}`,
      icon: HiOutlineCash,
      color: 'gold',
    },
  ];

  return (
    <div className="space-y-2">
      {/* ─── Breadcrumb & Header Row ─── */}
      <ModuleHeader
        title="Customers"
        subtitle="Manage customer profiles and purchase activity."
        onAdd={() => setIsAddModalOpen(true)}
        addLabel="Add Customer"
      />

      {/* ─── 4 Stat Cards Row ─── */}
      <StatCards cards={statCardsData} />

      {/* ─── Search & Filter Bar (NO active/deactive filter) ─── */}
      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        placeholder="Search name, email or phone..."
        resultCount={totalItems}
        onFilterClick={() => setFilterActive(!filterActive)}
        filterActive={filterActive}
        extraActions={
          <button
            type="button"
            onClick={handleBulkDelete}
            className={`flex items-center gap-2 h-[42px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-[13px] font-semibold transition-all border shadow-2xs cursor-pointer ${
              selectedIds.size > 0
                ? 'bg-[#fef2f2] text-[#ef4444] border-[#fee2e2] hover:bg-[#fee2e2] hover:border-[#fca5a5] active:scale-95 ring-1 ring-red-200/50'
                : 'bg-white text-stone-400 border-stone-200/90 hover:text-stone-600 hover:bg-stone-50'
            }`}
            title={
              selectedIds.size > 0
                ? `Delete ${selectedIds.size} selected customer${selectedIds.size > 1 ? 's' : ''}`
                : 'Select customers to delete'
            }
          >
            <HiOutlineTrash className="w-3.5 h-3.5 stroke-2 text-[#d93025]" />
            <span>{selectedIds.size > 0 ? `Delete (${selectedIds.size})` : 'Delete'}</span>
          </button>
        }
      />

      {/* ─── Luxury Customers List (Mobile Grid + Desktop Table) ─── */}
      <div className="bg-white rounded-lg border border-stone-200/90 shadow-2xs overflow-hidden">
        {/* Mobile Grid View */}
        <div className="md:hidden">
          {loading ? (
            <div className="py-10 text-center text-xs text-stone-400">
              <div className="animate-spin w-4 h-4 border-2 border-[#8b6f4e] border-t-transparent rounded-full mx-auto mb-1.5" />
              Loading customers...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-10 text-center text-xs text-stone-400">
              No customers found matching &quot;{search}&quot;.
            </div>
          ) : (
            <div className="p-3 space-y-2.5 bg-stone-50/40">
              <div className="flex items-center justify-between px-1 pb-1">
                <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-stone-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleSelectAll}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                  />
                  <span>Select all ({paginatedItems.length})</span>
                </label>
                <span className="text-[11px] font-medium text-stone-400">
                  Grid View
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paginatedItems.map((client, idx) => {
                  const id = client._id || client.id || `row_${idx}`;
                  const isSelected = selectedIds.has(id);
                  const initials = getInitials(client, 'CU');
                  const firstName = client.profile?.firstName || '';
                  const lastName = client.profile?.lastName || '';
                  const fullName = firstName ? `${firstName} ${lastName}`.trim() : (client.auth?.email || 'Client');
                  const email = client.auth?.email || '—';
                  const countryCode = client.profile?.countryCode || '';
                  const rawPhone = client.profile?.phone || '';
                  const phone = rawPhone ? `${countryCode ? `${countryCode} ` : ''}${rawPhone}` : '—';
                  const orders = Number(client.statistics?.ordersCount ?? client.ordersCount) || 0;
                  const ltv = Number(client.statistics?.lifetimeValue ?? client.lifetimeValue) || 0;
                  const joinedDate = formatJoinedDate(client.meta?.createdAt, idx);
                  const displayId = getCustomerId(client, idx);
                  const srNo = (currentPage - 1) * pageSize + idx + 1;

                  return (
                    <div
                      key={id}
                      onClick={() => setViewingCustomer({ ...client, fullName, email, phone, orders, ltv, joinedDate, displayId })}
                      className={`rounded-xl border p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-3 ${
                        isSelected ? 'border-[#8b6f4e]/60 bg-[#faf6f0]/50' : 'border-stone-200/90 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => handleSelectRow(id)}
                            className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer shrink-0"
                            aria-label={`Select ${fullName}`}
                          />
                          <div className="w-8 h-8 rounded-full bg-[#f4ece3] text-[#8b6f4e] font-semibold text-[11px] flex items-center justify-center border border-[#8b6f4e]/20 shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 text-xs truncate">
                              {fullName}
                            </p>
                            <p className="text-[10px] font-medium text-stone-400">
                              #{srNo}
                            </p>
                          </div>
                        </div>

                        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                          <RowActions
                            record={client}
                            onView={() => setViewingCustomer({ ...client, fullName, email, phone, orders, ltv, joinedDate, displayId })}
                            onDelete={() => handleDelete(id, fullName)}
                            viewTitle="View customer profile"
                          />
                        </div>
                      </div>

                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-1.5 text-stone-600 min-w-0">
                          <HiOutlineMail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">{email}</span>
                        </div>
                        {phone && phone !== '—' && (
                          <div className="flex items-center gap-1.5 text-stone-500 text-[11px]">
                            <HiOutlinePhone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span>{phone}</span>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-stone-100 text-[11px]">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Orders</p>
                          <p className="font-bold text-stone-900 mt-0.5">{orders}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Spend</p>
                          <p className="font-bold text-stone-900 mt-0.5">₹ {ltv.toLocaleString('en-IN')}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Joined</p>
                          <p className="font-medium text-stone-600 mt-0.5 truncate">{joinedDate}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-1 w-8">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleSelectAll}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                    aria-label="Select all customers"
                  />
                </th>
                <th className="py-3 px-2 text-center w-12 whitespace-nowrap">SR NO</th>
                <th className="py-3 px-3 whitespace-nowrap">CUSTOMER</th>
                <th className="py-3 px-3 whitespace-nowrap">CONTACT</th>
                <th className="py-3 px-3 whitespace-nowrap">ORDERS</th>
                <th className="py-3 px-3 whitespace-nowrap">LIFETIME SPEND</th>
                <th className="py-3 px-3 whitespace-nowrap">JOINED</th>
                <th className="py-3 pr-4 pl-2 whitespace-nowrap text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-stone-400">
                    <div className="animate-spin w-4 h-4 border-2 border-[#8b6f4e] border-t-transparent rounded-full mx-auto mb-1.5" />
                    Loading customers...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-stone-400">
                    No customers found matching &quot;{search}&quot;.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((client, idx) => {
                  const id = client._id || client.id || `row_${idx}`;
                  const isSelected = selectedIds.has(id);
                  const initials = getInitials(client, 'CU');
                  const firstName = client.profile?.firstName || '';
                  const lastName = client.profile?.lastName || '';
                  const fullName = firstName ? `${firstName} ${lastName}`.trim() : (client.auth?.email || 'Client');
                  const email = client.auth?.email || '—';
                  const countryCode = client.profile?.countryCode || '';
                  const rawPhone = client.profile?.phone || '';
                  const phone = rawPhone ? `${countryCode ? `${countryCode} ` : ''}${rawPhone}` : '—';
                  const orders = Number(client.statistics?.ordersCount ?? client.ordersCount) || 0;
                  const ltv = Number(client.statistics?.lifetimeValue ?? client.lifetimeValue) || 0;
                  const joinedDate = formatJoinedDate(client.meta?.createdAt, idx);
                  const displayId = getCustomerId(client, idx);

                  return (
                    <tr
                      key={id}
                      onClick={() => setViewingCustomer({ ...client, fullName, email, phone, orders, ltv, joinedDate, displayId })}
                      className={`hover:bg-[#faf7f2] transition-colors cursor-pointer group ${
                        isSelected ? 'bg-[#faf6f0]/40' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-2.5 pl-4 pr-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(id)}
                          className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer"
                          aria-label={`Select ${fullName}`}
                        />
                      </td>

                      {/* Sr No */}
                      <TableSrNo currentPage={currentPage} pageSize={pageSize} index={idx} />

                      {/* Customer Name with Avatar */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-[#f4ece3] text-[#8b6f4e] font-semibold text-[10px] flex items-center justify-center border border-[#8b6f4e]/20 shadow-2xs shrink-0">
                            {initials}
                          </div>
                          <div className="leading-tight">
                            <p className="font-semibold text-stone-900 text-xs leading-none">
                              {fullName}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Contact Details */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="leading-tight">
                          <div className="flex items-center gap-1.5 text-stone-600 text-xs">
                            <HiOutlineMail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span className="truncate max-w-[180px]">{email}</span>
                          </div>
                          {phone && phone !== '—' && (
                            <div className="flex items-center gap-1.5 text-stone-400 text-[10px] mt-1">
                              <HiOutlinePhone className="w-3 h-3 text-stone-400 shrink-0" />
                              <span>{phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Orders */}
                      <td className="py-2.5 px-3 whitespace-nowrap text-xs">
                        <span className="font-bold text-stone-900">{orders}</span>
                        <span className="text-stone-400 ml-1">orders</span>
                      </td>

                      {/* Lifetime Spend */}
                      <td className="py-2.5 px-3 whitespace-nowrap font-bold text-stone-900 text-xs">
                        ₹ {ltv.toLocaleString('en-IN')}
                      </td>

                      {/* Joined Date */}
                      <td className="py-2.5 px-3 whitespace-nowrap text-stone-500 text-xs font-medium">
                        {joinedDate}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 pr-4 pl-2 whitespace-nowrap text-right">
                        <RowActions
                          record={client}
                          onView={() => setViewingCustomer({ ...client, fullName, email, phone, orders, ltv, joinedDate, displayId })}
                          onDelete={() => handleDelete(id, fullName)}
                          viewTitle="View customer profile"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ─── Screenshot Pagination Footer ─── */}
        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemLabel="customers"
        />
      </div>

      {/* ─── Add Customer Modal ─── */}
      {isAddModalOpen && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-stone-200/90 space-y-4 sm:space-y-5 animate-scaleUp max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900">
                  Add New Customer
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  Register a customer profile for order management.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <HiOutlineX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    First Name <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kavita"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Last Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Krishnan"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-900 mb-1.5">
                  Email Address <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. customer@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-900 mb-1.5">
                  Phone Number
                </label>
                <div className="flex items-center gap-2">
                  <div className="shrink-0">
                    <CountryCodeSelect
                      value={formData.countryCode || '+91'}
                      onChange={(dialCode) => setFormData({ ...formData, countryCode: dialCode })}
                      buttonClassName="flex items-center justify-between gap-2 px-3 text-xs sm:text-[13px] font-semibold text-stone-800 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl h-[42px] min-w-[96px] shadow-2xs focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all cursor-pointer"
                    />
                  </div>
                  <input
                    type="tel"
                    placeholder="e.g. 9899900118"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs h-[42px]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#8b6f4e] hover:bg-[#785e40] rounded-lg shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>, document.body)
      )}

      {/* ─── View Customer Profile Modal ─── */}
      {viewingCustomer && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn"
          onClick={() => setViewingCustomer(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200/90 space-y-5 animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="text-base font-bold text-stone-900">
                Customer Details
              </h3>
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="w-8 h-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <HiOutlineX className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#f4ece3] text-[#8b6f4e] font-semibold text-lg flex items-center justify-center border border-[#8b6f4e]/20 shadow-xs">
                {getInitials(viewingCustomer)}
              </div>
              <div>
                <h4 className="text-base font-bold text-stone-900">
                  {viewingCustomer.fullName}
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2 bg-stone-50/70 p-3.5 rounded-xl border border-stone-200/60 text-xs">
              <div>
                <span className="text-stone-400 text-[11px] block">Email</span>
                <span className="font-semibold text-stone-800 break-all">{viewingCustomer.email}</span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Phone</span>
                <span className="font-semibold text-stone-800">{viewingCustomer.phone}</span>
              </div>
              <div className="pt-2">
                <span className="text-stone-400 text-[11px] block">Total Orders</span>
                <span className="font-semibold text-stone-800">{viewingCustomer.orders} orders</span>
              </div>
              <div className="pt-2">
                <span className="text-stone-400 text-[11px] block">Lifetime Spend</span>
                <span className="font-semibold text-stone-800">₹ {viewingCustomer.ltv.toLocaleString('en-IN')}</span>
              </div>
              <div className="col-span-2 pt-2 border-t border-stone-200/50">
                <span className="text-stone-400 text-[11px] block">Member Since</span>
                <span className="font-semibold text-stone-800">{viewingCustomer.joinedDate}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>, document.body)
      )}
    </div>
  );
}
