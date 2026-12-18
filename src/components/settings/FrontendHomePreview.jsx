import { useState } from 'react';
import {
  HiOutlineChevronDown,
  HiOutlineHeart,
  HiOutlineSearch,
  HiOutlineShoppingBag,
  HiOutlineSparkles,
  HiOutlineUser,
  HiOutlineVideoCamera,
} from 'react-icons/hi';
import { isIndigoFrontendKey } from './settingsConstants';

const SAMPLE_CATEGORIES = ['Rings', 'Necklaces', 'Earrings', 'Bracelets'];
const SAMPLE_PRODUCTS = [
  { name: 'Blue Flower Diamond Pendant', price: '₹25,962', badge: '★★★★★ 13' },
  { name: 'Oval Lattice Earrings Set', price: '₹1,03,852', badge: '★★★★★ 2' },
  { name: 'Solitaire Halo Gold Ring', price: '₹48,490', badge: '★★★★★ 9' },
];

export default function FrontendHomePreview({
  selectedFrontend,
  frontendLabel,
  themeColors,
  companyName,
}) {
  const [showMegaMenu, setShowMegaMenu] = useState(false);
  const [viewportMode, setViewportMode] = useState('desktop');
  const isIndigoLayout = isIndigoFrontendKey(selectedFrontend);
  const brand = String(companyName || 'NEIRAH').trim() || 'NEIRAH';

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-100/80 overflow-hidden shadow-2xs">
      {/* Preview Chrome Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 py-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="truncate font-semibold text-stone-700">
            {frontendLabel || (isIndigoLayout ? 'Indigo Atelier' : 'Neirah Classic')} — Home UI Live Preview
          </span>
          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-500 shrink-0">
            {selectedFrontend || 'frontend-a'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowMegaMenu((v) => !v)}
            className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition cursor-pointer ${
              showMegaMenu
                ? 'border-[var(--theme-primary,#8b6f4e)] bg-[rgba(var(--theme-primary-rgb,139,111,78),0.1)] text-[var(--theme-primary,#8b6f4e)]'
                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
            }`}
          >
            {showMegaMenu ? 'Hide Mega Menu' : 'Preview Mega Menu'}
          </button>
          <div className="inline-flex rounded-md border border-stone-200 bg-stone-50 p-0.5">
            {['desktop', 'mobile'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewportMode(mode)}
                className={`rounded px-2 py-0.5 text-[10px] font-semibold capitalize transition cursor-pointer ${
                  viewportMode === mode
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Storefront Home Simulation Frame */}
      <div className="p-2.5 sm:p-3 flex justify-center bg-stone-200/50">
        <div
          className={`w-full rounded-lg border border-black/10 overflow-hidden shadow-md transition-all duration-300 ${
            viewportMode === 'mobile' ? 'max-w-[360px]' : 'max-w-full'
          }`}
          style={{
            backgroundColor: themeColors.homeBgColor,
            color: themeColors.homeTextColor,
          }}
        >
          {/* 1. Top Announcement Bar */}
          <div
            style={{
              backgroundColor: themeColors.topBarBgColor,
              color: themeColors.topBarTextColor,
            }}
            className="px-3 py-1 flex items-center justify-between gap-2 text-[9.5px] transition-colors"
          >
            <span className="inline-flex items-center gap-1 opacity-85 truncate">
              <HiOutlineVideoCamera className="w-3 h-3 shrink-0" />
              {isIndigoLayout ? 'Free Secure Shipping on All Orders' : 'Virtual Appointment'}
            </span>
            <span className="font-medium tracking-wide truncate text-center">
              BIS Hallmarked &amp; Certified Jewellery
            </span>
            <span className="hidden sm:inline opacity-85 whitespace-nowrap">+91 84600-91955</span>
          </div>

          {/* 2. Main Header */}
          <div
            style={{
              backgroundColor: themeColors.headerBgColor,
              color: themeColors.headerTextColor,
            }}
            className="px-3 sm:px-4 py-2.5 border-b border-black/10 transition-colors"
          >
            {isIndigoLayout ? (
              <div className="flex items-center justify-between gap-2">
                <div className="hidden sm:flex items-center gap-2 text-[9.5px] font-medium opacity-85">
                  <span>Virtual Appointment</span>
                  <span className="opacity-40">|</span>
                  <span>Stores</span>
                </div>
                <span className="font-serif font-semibold tracking-[0.22em] text-sm uppercase">
                  {brand}
                </span>
                <div className="flex items-center gap-2">
                  {viewportMode !== 'mobile' && (
                    <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-current/20 px-2.5 py-0.5 text-[9.5px] opacity-75">
                      <HiOutlineSearch className="w-3 h-3" />
                      Search rings, diamonds...
                    </span>
                  )}
                  <HiOutlineHeart className="w-3.5 h-3.5 opacity-85" />
                  <span className="relative inline-flex items-center">
                    <HiOutlineShoppingBag className="w-3.5 h-3.5 opacity-85" />
                    <span
                      style={{
                        backgroundColor: themeColors.primaryAccentBgColor,
                        color: themeColors.primaryAccentTextColor,
                      }}
                      className="ml-0.5 rounded-full px-1 text-[8px] font-bold leading-tight"
                    >
                      3
                    </span>
                  </span>
                  <HiOutlineUser className="w-3.5 h-3.5 opacity-85" />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif font-bold tracking-[0.2em] text-xs sm:text-sm uppercase">
                  {brand}
                </span>
                {viewportMode !== 'mobile' && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1 text-[9.5px] opacity-75">
                    <HiOutlineSearch className="w-3 h-3" />
                    Search jewellery, diamonds...
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <HiOutlineHeart className="w-3.5 h-3.5 opacity-85" />
                  <HiOutlineShoppingBag className="w-3.5 h-3.5 opacity-85" />
                  <button
                    type="button"
                    style={{
                      backgroundColor: themeColors.primaryAccentBgColor,
                      color: themeColors.primaryAccentTextColor,
                    }}
                    className="rounded-md px-2 py-0.5 text-[9.5px] font-semibold"
                  >
                    Explore
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Category Nav Bar + Optional Mega Menu Drawer */}
          <div className="relative">
            <div
              style={{
                backgroundColor: themeColors.navBgColor,
                color: themeColors.navTextColor,
              }}
              className="px-3 py-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[9.5px] font-medium uppercase tracking-[0.12em] border-b border-black/10 transition-colors"
            >
              <span>Rings</span>
              <span>Pendant &amp; Necklaces</span>
              <span className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-4">
                Collection
                <HiOutlineChevronDown className="w-2.5 h-2.5" />
              </span>
              {viewportMode !== 'mobile' && <span>Earrings</span>}
              {viewportMode !== 'mobile' && <span>Silver</span>}
            </div>

            {showMegaMenu && (
              <div
                style={{
                  backgroundColor: themeColors.megaMenuBgColor,
                  color: themeColors.megaMenuTextColor,
                }}
                className="border-b border-black/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors shadow-sm"
              >
                <div className="grid grid-cols-2 gap-6 text-[10px]">
                  <div className="space-y-1">
                    <div className="text-[9px] font-bold uppercase tracking-wider opacity-65">
                      Featured Styles
                    </div>
                    <div className="opacity-90">Solitaire Engagement</div>
                    <div className="opacity-90">Floral Diamond Pendants</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[9px] font-bold uppercase tracking-wider opacity-65">
                      Shop By Metal
                    </div>
                    <div className="opacity-90">14KT Rose &amp; Yellow Gold</div>
                    <div className="font-bold underline text-[9.5px]">Explore All →</div>
                  </div>
                </div>
                <div className="rounded-lg border border-current/15 px-3 py-1.5 text-[9.5px] opacity-80">
                  ✦ Curated Collection Card
                </div>
              </div>
            )}
          </div>

          {/* 4. Home Page Body: Hero + Vision Categories + Featured Products */}
          <div className="space-y-3 p-3 sm:p-4">
            {/* Hero Banner Section */}
            <div
              style={{
                backgroundColor: themeColors.sectionBgColor,
                color: themeColors.sectionTextColor,
              }}
              className={`rounded-xl border border-black/10 p-4 sm:p-5 flex ${
                viewportMode === 'mobile' ? 'flex-col items-start' : 'flex-row items-center justify-between'
              } gap-3 transition-colors`}
            >
              <div className="space-y-1.5 max-w-md">
                <div
                  style={{ color: themeColors.primaryAccentBgColor }}
                  className="text-[9px] font-bold uppercase tracking-[0.2em] inline-flex items-center gap-1"
                >
                  <HiOutlineSparkles className="w-3 h-3" />
                  {isIndigoLayout ? 'Bespoke Lab-Grown Atelier' : 'Heritage Fine Jewellery'}
                </div>
                <h5
                  style={{ color: themeColors.sectionTextColor }}
                  className="font-serif text-base sm:text-lg font-medium leading-snug"
                >
                  Crafted for Timeless Brilliance
                </h5>
                <p
                  style={{ color: themeColors.homeTextColor }}
                  className="text-[10.5px] opacity-75 leading-relaxed"
                >
                  {isIndigoLayout
                    ? 'Discover floral diamond pendants, solitaire rings, and custom gemstone creations.'
                    : 'Explore BIS hallmarked gold, IGI certified diamonds, and bridal collections.'}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <span
                    style={{
                      backgroundColor: themeColors.primaryAccentBgColor,
                      color: themeColors.primaryAccentTextColor,
                    }}
                    className={`inline-flex items-center px-3 py-1 text-[9.5px] font-semibold uppercase tracking-wider ${
                      isIndigoLayout ? 'rounded-full' : 'rounded-md'
                    }`}
                  >
                    Shop Collection
                  </span>
                  <span
                    style={{
                      borderColor: themeColors.primaryAccentBgColor,
                      color: themeColors.primaryAccentBgColor,
                    }}
                    className={`inline-flex items-center border px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-wider ${
                      isIndigoLayout ? 'rounded-full' : 'rounded-md'
                    }`}
                  >
                    Custom Design
                  </span>
                </div>
              </div>

              <div
                className={`${
                  viewportMode === 'mobile' ? 'w-full h-16' : 'w-28 h-24 shrink-0'
                } rounded-lg border border-black/10 flex items-center justify-center text-[9.5px] font-medium uppercase tracking-widest opacity-80`}
                style={{
                  backgroundColor: themeColors.homeBgColor,
                  color: themeColors.primaryAccentBgColor,
                }}
              >
                Hero Visual
              </div>
            </div>

            {/* Category Showcase Row */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span
                  style={{ color: themeColors.homeTextColor }}
                  className="font-serif text-xs font-semibold tracking-wide"
                >
                  {isIndigoLayout ? 'Your Vision. Our Craftsmanship' : 'Shop by Category'}
                </span>
                <span
                  style={{ color: themeColors.primaryAccentBgColor }}
                  className="text-[9.5px] font-semibold underline underline-offset-2"
                >
                  View All
                </span>
              </div>
              <div
                className={`grid gap-2 ${
                  viewportMode === 'mobile' ? 'grid-cols-2' : 'grid-cols-4'
                }`}
              >
                {SAMPLE_CATEGORIES.map((cat) => (
                  <div
                    key={cat}
                    style={{
                      backgroundColor: themeColors.sectionBgColor,
                      color: themeColors.sectionTextColor,
                    }}
                    className="rounded-lg border border-black/8 p-2 text-center transition-colors"
                  >
                    <div
                      className="mx-auto mb-1.5 h-8 w-8 rounded-full border border-current/15 flex items-center justify-center text-[10px]"
                      style={{ color: themeColors.primaryAccentBgColor }}
                    >
                      ◆
                    </div>
                    <div className="text-[9.5px] font-semibold uppercase tracking-wider truncate">
                      {cat}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Featured Products Row */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span
                  style={{ color: themeColors.homeTextColor }}
                  className="font-serif text-xs font-semibold tracking-wide"
                >
                  {isIndigoLayout ? 'Gemstone & Signature Collection' : 'Most Loved Jewellery'}
                </span>
                <span className="text-[9px] opacity-60">Live card preview</span>
              </div>
              <div
                className={`grid gap-2 ${
                  viewportMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'
                }`}
              >
                {SAMPLE_PRODUCTS.slice(0, viewportMode === 'mobile' ? 2 : 3).map((prod) => (
                  <div
                    key={prod.name}
                    style={{
                      backgroundColor: themeColors.sectionBgColor,
                      color: themeColors.sectionTextColor,
                    }}
                    className="rounded-lg border border-black/8 p-2.5 flex flex-col justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-[9px] font-medium text-amber-500">{prod.badge}</span>
                      <HiOutlineHeart
                        className="w-3 h-3 shrink-0 opacity-70"
                        style={{ color: themeColors.primaryAccentBgColor }}
                      />
                    </div>
                    <div>
                      <div
                        style={{ color: themeColors.homeTextColor }}
                        className="text-[10px] font-medium truncate"
                      >
                        {prod.name}
                      </div>
                      <div
                        style={{ color: themeColors.sectionTextColor }}
                        className="text-[10.5px] font-bold mt-0.5"
                      >
                        {prod.price}
                      </div>
                    </div>
                    <div
                      style={{
                        backgroundColor: themeColors.primaryAccentBgColor,
                        color: themeColors.primaryAccentTextColor,
                      }}
                      className={`w-full py-1 text-center text-[9px] font-semibold uppercase tracking-wider ${
                        isIndigoLayout ? 'rounded-full' : 'rounded-md'
                      }`}
                    >
                      Add to Bag
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Coupon Banner Strip */}
          <div
            style={{
              backgroundColor: themeColors.couponBgColor,
              color: themeColors.couponTextColor,
            }}
            className="px-3 py-1.5 flex items-center justify-center text-center text-[9.5px] font-medium tracking-wider border-t border-black/10 transition-colors"
          >
            🏷️ USE CODE &apos;FLAT500&apos; GET 500 RS OFF
          </div>

          {/* 6. Footer */}
          <div
            style={{
              backgroundColor: themeColors.footerBgColor,
              color: themeColors.footerTextColor,
            }}
            className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[9.5px] transition-colors"
          >
            <div>
              <span className="font-serif font-semibold tracking-wider uppercase">{brand} FINE JEWELLERY</span>
              <span className="hidden sm:inline opacity-70 ml-2">• IGI / GIA Certified • Lifetime Exchange</span>
            </div>
            <span className="opacity-75">© {new Date().getFullYear()} {brand}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
