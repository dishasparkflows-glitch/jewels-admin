import { createPortal } from "react-dom";
import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlineCheck,
  HiOutlineSearch,
  HiOutlineX,
} from 'react-icons/hi';
import { TbCoins } from 'react-icons/tb';
import { IoSparklesOutline } from 'react-icons/io5';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import ModuleHeader from '../../components/common/ModuleHeader';
import StatCards from '../../components/common/StatCards';
import Pagination from '../../components/common/Pagination';
import RowActions from '../../components/common/RowActions';
import { SrNoBadge } from '../../components/common/TableSrNo';
import MobileGridList from '../../components/common/MobileGridList';
import usePagination from '../../hooks/usePagination';

const METAL_DOT_STYLES = {
  Gold: 'bg-gradient-to-br from-[#f3d078] to-[#b8862d] ring-amber-200/80',
  Platinum: 'bg-gradient-to-br from-slate-200 to-slate-400 ring-slate-300/80',
  Silver: 'bg-gradient-to-br from-stone-100 to-stone-300 ring-stone-300/80',
};

export default function MetalRatesView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Base Rates State matching GoldPrice Model
  const [base24KRate, setBase24KRate] = useState('');
  const [platinumRate, setPlatinumRate] = useState('');
  const [silverRate, setSilverRate] = useState('');

  // Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Form state for modal
  const [form24K, setForm24K] = useState('');
  const [formPlatinum, setFormPlatinum] = useState('');
  const [formSilver, setFormSilver] = useState('');

  // Fetch current metal rates from backend
  const fetchRates = async () => {
    try {
      setLoading(true);
      const res = await api.get('/gold-rates');
      const data = res.data?.data;
      if (data) {
        const g24 = Number(data.base24KRate) || 0;
        const pt = Number(data.platinumRate) || 0;
        const ag = Number(data.silverRate) || 0;
        setBase24KRate(g24);
        setPlatinumRate(pt);
        setSilverRate(ag);
        setForm24K(String(g24));
        setFormPlatinum(String(pt));
        setFormSilver(String(ag));
      }
    } catch (err) {
      console.error('Failed to load metal rates:', err);
      toast.error('Failed to fetch metal rates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  // Format currency helper
  const formatINR = (val) => {
    const amount = Number(val);
    if (!Number.isFinite(amount) || amount <= 0) return '—';
    return amount.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    });
  };

  // Build 8 standardized metal rate records
  const metalRecords = useMemo(() => {
    const b24 = Number(base24KRate) || 0;
    const pt = Number(platinumRate) || 0;
    const ag = Number(silverRate) || 0;

    return [
      {
        id: '24k-gold',
        name: '24K Gold (Base)',
        category: 'Gold',
        karat: 24,
        purity: '99.9%',
        ratePerGram: b24,
        formula: null,
        badgeLabel: 'Base',
        formulaNote: 'Base Reference',
        status: 'active',
      },
      {
        id: '22k-gold',
        name: '22K Gold',
        category: 'Gold',
        karat: 22,
        purity: '91.6%',
        ratePerGram: (22 / 24) * b24,
        formula: `(22/24) × ₹${formatINR(b24)}`,
        status: 'active',
      },
      {
        id: '18k-gold',
        name: '18KT Gold',
        category: 'Gold',
        karat: 18,
        purity: '75.0%',
        ratePerGram: (18 / 24) * b24,
        formula: `(18/24) × ₹${formatINR(b24)}`,
        status: 'active',
      },
      {
        id: '14k-gold',
        name: '14KT Gold',
        category: 'Gold',
        karat: 14,
        purity: '58.3%',
        ratePerGram: (14 / 24) * b24,
        formula: `(14/24) × ₹${formatINR(b24)}`,
        status: 'active',
      },
      {
        id: '10k-gold',
        name: '10KT Gold',
        category: 'Gold',
        karat: 10,
        purity: '41.7%',
        ratePerGram: (10 / 24) * b24,
        formula: `(10/24) × ₹${formatINR(b24)}`,
        status: 'active',
      },
      {
        id: '9k-gold',
        name: '9KT Gold',
        category: 'Gold',
        karat: 9,
        purity: '37.5%',
        ratePerGram: (9 / 24) * b24,
        formula: `(9/24) × ₹${formatINR(b24)}`,
        status: 'active',
      },
      {
        id: 'platinum-950',
        name: 'Platinum Rate',
        category: 'Platinum',
        karat: null,
        purity: '95.0%',
        ratePerGram: pt,
        formula: null,
        badgeLabel: 'Direct',
        formulaNote: 'Manual Rate',
        status: 'active',
      },
      {
        id: 'silver-925',
        name: 'Silver Rate',
        category: 'Silver',
        karat: null,
        purity: '92.5%',
        ratePerGram: ag,
        formula: null,
        badgeLabel: 'Direct',
        formulaNote: 'Manual Rate',
        status: 'active',
      },
    ];
  }, [base24KRate, platinumRate, silverRate]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return metalRecords.filter((item) => {
      const matchesCat =
        categoryFilter === 'all' ||
        (categoryFilter === 'gold' && item.category === 'Gold') ||
        (categoryFilter === 'other' && item.category !== 'Gold');
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.purity.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [metalRecords, search, categoryFilter]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    paginatedItems,
  } = usePagination(filteredRecords, 10);

  // Open Edit Modal
  const openEditModal = () => {
    setForm24K(String(base24KRate));
    setFormPlatinum(String(platinumRate));
    setFormSilver(String(silverRate));
    setIsEditModalOpen(true);
  };

  // Save changes
  const handleSaveRates = async (e) => {
    e?.preventDefault();
    try {
      setSaving(true);
      const payload = {
        base24KRate: Number(form24K) || 0,
        platinumRate: Number(formPlatinum) || 0,
        silverRate: Number(formSilver) || 0,
      };

      const res = await api.put('/gold-rates', payload);
      const updated = res.data?.data;
      if (updated) {
        setBase24KRate(Number(updated.base24KRate) || 0);
        setPlatinumRate(Number(updated.platinumRate) || 0);
        setSilverRate(Number(updated.silverRate) || 0);
      } else {
        setBase24KRate(payload.base24KRate);
        setPlatinumRate(payload.platinumRate);
        setSilverRate(payload.silverRate);
      }

      setIsEditModalOpen(false);
      toast.success('Metal rates updated and synchronized successfully!');
    } catch (err) {
      console.error('Failed to update metal rates:', err);
      toast.error(err.response?.data?.message || 'Failed to update rates');
    } finally {
      setSaving(false);
    }
  };

  const statCardsData = [
    {
      label: '24K Gold Base',
      value: `₹${formatINR(base24KRate)}`,
      icon: TbCoins,
      color: 'gold',
    },
    {
      label: 'Platinum Rate',
      value: `₹${formatINR(platinumRate)}`,
      icon: IoSparklesOutline,
      color: 'blue',
    },
    {
      label: 'Silver Rate',
      value: `₹${formatINR(silverRate)}`,
      icon: TbCoins,
      color: 'peach',
    },
    {
      label: 'Formula Engine',
      value: 'Live',
      icon: HiOutlineCheck,
      color: 'green',
    },
  ];

  // Modal live calculations
  const temp24 = Number(form24K) || 0;
  const temp22K = (22 / 24) * temp24;
  const temp18KT = (18 / 24) * temp24;
  const temp14KT = (14 / 24) * temp24;
  const temp10KT = (10 / 24) * temp24;
  const temp9KT = (9 / 24) * temp24;

  return (
    <div className="space-y-4">
      {/* ─── Breadcrumb & Header Row ─── */}
      <ModuleHeader
        title="Metal Rates"
        subtitle="Formula-based pricing and real-time metal rates for all jewelry variants."
        onAdd={openEditModal}
        addLabel="Update Metal Rates"
      />

      {/* ─── 4 Stat Cards Row ─── */}
      <StatCards cards={statCardsData} />

      {/* ─── Search & Filter Bar ─── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-xs">
          <HiOutlineSearch className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search metal or purity..."
            className="w-full h-9 pl-9 pr-8 rounded-xl border border-stone-200/90 bg-white text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#8b6f4e] shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <HiOutlineX className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-stone-200/80 shadow-2xs">
          {[
            { key: 'all', label: 'All (8)' },
            { key: 'gold', label: 'Gold (6)' },
            { key: 'other', label: 'Platinum & Silver (2)' },
          ].map((tab) => {
            const active = categoryFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setCategoryFilter(tab.key);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#8b6f4e] text-white shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Table Container (Mobile Grid + Desktop Table) ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden">
        <MobileGridList
          loading={loading}
          loadingText="Loading metal rates..."
          isEmpty={paginatedItems.length === 0}
          emptyText="No matching metal rates found."
          items={paginatedItems}
          renderCard={(item, idx) => {
            const srNo = (currentPage - 1) * pageSize + idx + 1;
            const dotClass = METAL_DOT_STYLES[item.category] || METAL_DOT_STYLES.Gold;

            return (
              <div
                key={item.id}
                onClick={openEditModal}
                className="rounded-xl border border-stone-200/90 hover:border-stone-300 p-3.5 bg-white shadow-2xs transition-all cursor-pointer space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-3 h-3 rounded-full ring-2 shrink-0 ${dotClass}`} />
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 text-xs truncate">{item.name}</p>
                      <p className="text-[10.5px] text-stone-400 truncate">#{srNo} · Purity {item.purity}</p>
                    </div>
                  </div>
                  <span className="font-bold text-stone-900 text-xs tabular-nums shrink-0">
                    ₹{formatINR(item.ratePerGram)}
                    <span className="text-[10px] text-stone-400 font-normal">/g</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[11px]">
                  <span className="text-stone-500 font-mono truncate">
                    {item.formula || item.formulaNote}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                </div>
              </div>
            );
          }}
        />

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200/80 bg-[#eef2f6] text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                <th className="py-3 pl-5 pr-2 text-center w-14 whitespace-nowrap">SR NO</th>
                <th className="py-3 px-4 whitespace-nowrap">METAL / VARIANT</th>
                <th className="py-3 px-4 whitespace-nowrap">PURITY</th>
                <th className="py-3 px-4 whitespace-nowrap">RATE (₹/G)</th>
                <th className="py-3 px-4 whitespace-nowrap">CALCULATION / FORMULA</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">STATUS</th>
                <th className="py-3 pr-5 pl-2 text-right whitespace-nowrap">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-stone-300 border-t-[#8b6f4e] rounded-full animate-spin" />
                      <span className="text-[11px] font-bold tracking-wider uppercase text-stone-400">
                        LOADING METAL RATES...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-stone-400 text-xs">
                    No matching metal rates found
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const srNo = (currentPage - 1) * pageSize + idx + 1;
                  const dotClass = METAL_DOT_STYLES[item.category] || METAL_DOT_STYLES.Gold;

                  return (
                    <tr
                      key={item.id}
                      onClick={openEditModal}
                      className="hover:bg-[#faf7f2] transition-colors cursor-pointer group"
                    >
                      {/* Sr No */}
                      <td className="py-3 pl-5 pr-2 text-center whitespace-nowrap">
                        <SrNoBadge value={srNo} />
                      </td>

                      {/* Item / Record */}
                      <td className="py-3 px-4 font-semibold text-stone-900 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-full ring-2 shrink-0 ${dotClass}`} />
                          <span>{item.name}</span>
                          {item.badgeLabel && (
                            <span className="text-[9.5px] font-bold tracking-wider uppercase bg-[#faf5ee] text-[#8b6f4e] border border-[#e8d9c2] px-1.5 py-0.5 rounded">
                              {item.badgeLabel}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Purity */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold font-mono bg-stone-100 text-stone-700 border border-stone-200/70">
                          {item.purity}
                        </span>
                      </td>

                      {/* Rate (₹/g) */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs font-bold text-stone-900 tabular-nums">
                        ₹{formatINR(item.ratePerGram)}
                        <span className="text-[10px] text-stone-400 font-normal ml-0.5 font-sans">/g</span>
                      </td>

                      {/* Calculation / Formula */}
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {item.formula ? (
                          <span className="inline-flex items-center font-mono bg-[#faf5ee] text-[#8b6f4e] border border-[#e8d9c2] px-2.5 py-0.5 rounded-md text-[11px] font-semibold">
                            {item.formula}
                          </span>
                        ) : (
                          <span className="inline-flex items-center bg-stone-100 text-stone-500 border border-stone-200/70 px-2.5 py-0.5 rounded-md text-[10.5px] font-medium">
                            {item.formulaNote}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3 pr-5 pl-2 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <RowActions
                          record={item}
                          onEdit={openEditModal}
                          editTitle="Edit Rates"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ─── Compact Pagination ─── */}
        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemLabel="records"
        />
      </div>

      {/* ─── Modal: Update Metal Rates ─── */}
      {isEditModalOpen && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn cursor-pointer"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full border border-stone-200 shadow-2xl overflow-hidden animate-scaleUp cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-[#faf8f5]/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#faf5ee] border border-[#e8d9c2] flex items-center justify-center text-[#8b6f4e]">
                  <TbCoins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-base leading-tight">
                    Update Metal Rates
                  </h3>
                  <p className="text-[10.5px] text-stone-500 mt-0.5">
                    Synchronize real-time base rates and derived karat pricing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="w-7 h-7 rounded-full border border-stone-200 bg-white text-stone-400 hover:text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <HiOutlineX className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveRates} className="p-5 space-y-4">
              {/* 24K Gold Base */}
              <div>
                <label className="block text-xs font-bold text-stone-900 mb-1.5">
                  24K Gold Base Rate (per gram in ₹) <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-stone-400 font-medium text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={form24K}
                    onChange={(e) => setForm24K(e.target.value)}
                    className="w-full pl-7 pr-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                  />
                </div>
              </div>

              {/* Platinum & Silver Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Platinum Rate (₹/g) <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-stone-400 font-medium text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={formPlatinum}
                      onChange={(e) => setFormPlatinum(e.target.value)}
                      className="w-full pl-7 pr-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-900 mb-1.5">
                    Silver Rate (₹/g) <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-stone-400 font-medium text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={formSilver}
                      onChange={(e) => setFormSilver(e.target.value)}
                      className="w-full pl-7 pr-3.5 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-[#d6cfc2] hover:border-[#bdae99] rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all placeholder:text-stone-400 shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Real-time Formula Calculation Preview in Modal */}
              <div className="p-3.5 bg-[#faf7f2]/90 border border-[#ebdccb]/80 rounded-xl space-y-2">
                <span className="text-[10px] font-bold tracking-wider text-stone-500 uppercase block">
                  Calculated Formula Preview
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                  <div className="bg-white p-2 rounded-lg border border-stone-200/70 shadow-2xs">
                    <span className="text-[10px] text-stone-400 font-bold block">22K</span>
                    <span className="font-bold text-stone-900 text-xs tabular-nums">₹{formatINR(temp22K)}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-stone-200/70 shadow-2xs">
                    <span className="text-[10px] text-stone-400 font-bold block">18KT</span>
                    <span className="font-bold text-stone-900 text-xs tabular-nums">₹{formatINR(temp18KT)}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-stone-200/70 shadow-2xs">
                    <span className="text-[10px] text-stone-400 font-bold block">14KT</span>
                    <span className="font-bold text-stone-900 text-xs tabular-nums">₹{formatINR(temp14KT)}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-stone-200/70 shadow-2xs">
                    <span className="text-[10px] text-stone-400 font-bold block">10KT</span>
                    <span className="font-bold text-stone-900 text-xs tabular-nums">₹{formatINR(temp10KT)}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-stone-200/70 shadow-2xs col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-stone-400 font-bold block">9KT</span>
                    <span className="font-bold text-stone-900 text-xs tabular-nums">₹{formatINR(temp9KT)}</span>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-stone-200 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white rounded-xl text-xs font-bold tracking-wider uppercase transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save & Sync Rates'}
                </button>
              </div>
            </form>
          </div>
        </div>, document.body)
      )}
    </div>
  );
}
