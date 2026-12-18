import {
  HiOutlineRefresh,
  HiOutlineColorSwatch,
  HiOutlineExternalLink,
} from 'react-icons/hi';
import { VITE_FRONT_URL } from '../../config/env';
import {
  DEFAULT_HEADER_FOOTER_COLORS,
  THEME_COLOR_SECTIONS,
} from './settingsConstants';

export default function ThemeColorsModal({
  selectedFrontend,
  setSelectedFrontend,
  frontendsList = [],
  themeColors,
  setThemeColors,
  companyName,
  onResetHeaderFooterDefaults,
  selectedThemeName,
  themesList,
  selectedThemeId,
  settings,
  onManageThemes,
}) {
  return (
    <div className="h-full min-h-0 overflow-y-auto p-4 sm:p-5 lg:p-6 space-y-4 scrollbar-thin">
      {/* ── Section 0: Storefront Frontend Design Selector ── */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
              Storefront Frontend Design
            </h4>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Choose which isolated frontend layout renders for your customers using the common backend APIs.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {frontendsList.length === 0 ? (
            <p className="col-span-full text-xs text-stone-500 py-2">
              No active storefront designs found in database.
            </p>
          ) : (
            frontendsList.map((tpl) => {
              const isSelected = selectedFrontend === tpl.key;
              const previewBase = VITE_FRONT_URL || 'http://localhost:5173';
              return (
                <div
                  key={tpl._id || tpl.key}
                  onClick={() => setSelectedFrontend(tpl.key)}
                  className={`relative rounded-xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[var(--theme-primary,#8b6f4e)] bg-[rgba(var(--theme-primary-rgb,139,111,78),0.06)] ring-1 ring-[var(--theme-primary,#8b6f4e)]'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-9 w-9 rounded-lg border border-stone-200 shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: tpl.previewBg || '#fbf9f5' }}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: tpl.previewAccent || '#8b6f4e' }}
                        />
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-stone-900">{tpl.name}</span>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                            {tpl.key}
                          </span>
                        </div>
                        <p className="text-[10.5px] font-medium text-stone-500">{tpl.tagline}</p>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-200">
                        Selected
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-[11px] leading-relaxed text-stone-500">
                    {tpl.description}
                  </p>

                  <div className="mt-2.5 flex items-center justify-end">
                    <a
                      href={`${previewBase}?previewFrontend=${tpl.key}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 transition"
                    >
                      <HiOutlineExternalLink className="h-3 w-3" />
                      Preview
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Section A2: Header, Nav, Mega Menu, Banner & Footer Colors ── */}
      <div className="rounded-2xl border border-stone-200/80 bg-stone-50/50 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
              Storefront Header, Navigation, Mega Menu & Footer Colors
            </h4>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Customize background and text colors for the top bar, main header, category nav bar, mega menu dropdown, coupon banner, and footer.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetHeaderFooterDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-50 active:scale-95 border border-stone-200 rounded-lg shadow-2xs transition-all cursor-pointer self-start sm:self-auto shrink-0"
            title="Reset header and footer colors to the Warm Gold defaults"
          >
            <HiOutlineRefresh className="w-3.5 h-3.5 text-stone-500" />
            <span>Reset to Default</span>
          </button>
        </div>

        {/* Live Header, Nav, Mega Menu & Footer Preview */}
        <div className="rounded-xl border border-stone-200 overflow-hidden shadow-2xs text-[11px]">
          {/* Top Bar Preview */}
          <div
            style={{ backgroundColor: themeColors.topBarBgColor, color: themeColors.topBarTextColor }}
            className="px-3 py-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 transition-colors"
          >
            <span className="flex items-center gap-1 font-medium text-[10px] whitespace-nowrap">
              <span>🎥</span> Virtual Appointment
            </span>
            <span className="truncate max-w-[200px] text-[10px]">BIS Hallmarked & Certified Jewellery</span>
            <span className="text-[10px] whitespace-nowrap">+91 84600-91955</span>
          </div>

          {/* Main Header Preview */}
          <div
            style={{ backgroundColor: themeColors.headerBgColor, color: themeColors.headerTextColor }}
            className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 transition-colors border-t border-black/10"
          >
            <span className="font-serif font-bold tracking-widest text-xs uppercase truncate">{companyName}</span>
            <span className="hidden sm:inline text-[10px] opacity-75 truncate">Search jewellery, diamonds...</span>
            <button
              type="button"
              style={{ backgroundColor: themeColors.topBarBgColor, color: themeColors.topBarTextColor }}
              className="px-2.5 py-1 rounded-md text-[10px] font-semibold shrink-0"
            >
              Explore
            </button>
          </div>

          {/* Category Nav Bar Preview */}
          <div
            style={{ backgroundColor: themeColors.navBgColor, color: themeColors.navTextColor }}
            className="px-3 py-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[10px] font-medium uppercase tracking-wider border-t border-black/10 transition-colors"
          >
            <span>RINGS</span>
            <span>EARRINGS</span>
            <span>PENDANTS</span>
            <span className="underline underline-offset-4">COLLECTION</span>
          </div>

          {/* Mega Menu Dropdown Preview */}
          <div
            style={{ backgroundColor: themeColors.megaMenuBgColor, color: themeColors.megaMenuTextColor }}
            className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-t border-black/10 transition-colors"
          >
            <div className="space-y-0.5 text-left min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-wider opacity-65">COLLECTION</div>
              <div className="text-[10px] opacity-90">Discover our exclusive collection of handcrafted jewellery.</div>
              <div className="text-[9.5px] font-bold uppercase tracking-widest underline">EXPLORE ALL</div>
            </div>
            <span className="text-[9px] opacity-70 shrink-0">Featured Preview</span>
          </div>

          {/* Coupon Banner Strip Preview */}
          <div
            style={{ backgroundColor: themeColors.couponBgColor, color: themeColors.couponTextColor }}
            className="px-3 py-1.5 flex items-center justify-center gap-1.5 text-center transition-colors border-t border-b border-black/10"
          >
            <span className="font-medium text-[10px] tracking-wide">
              🏷️ USE CODE &apos;FLAT500&apos; GET 500 RS OFF
            </span>
          </div>

          {/* Footer Preview */}
          <div
            style={{ backgroundColor: themeColors.footerBgColor, color: themeColors.footerTextColor }}
            className="px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 transition-colors"
          >
            <span className="font-serif font-semibold text-[10px] uppercase">{companyName} FINE JEWELLERY</span>
            <span className="text-[9px] opacity-75">© {new Date().getFullYear()} {companyName}. All rights reserved.</span>
          </div>
        </div>

        {/* Pickers Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
          {THEME_COLOR_SECTIONS.map((sec) => (
            <div key={sec.key} className="p-3 bg-white rounded-xl border border-stone-200 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-stone-800">{sec.title}</span>
                <button
                  type="button"
                  onClick={() =>
                    setThemeColors((prev) => ({
                      ...prev,
                      [sec.bgKey]: DEFAULT_HEADER_FOOTER_COLORS[sec.bgKey],
                      [sec.textKey]: DEFAULT_HEADER_FOOTER_COLORS[sec.textKey],
                    }))
                  }
                  className="text-[10px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
                  title={sec.resetTitle}
                >
                  Default
                </button>
              </div>
              {[
                { field: sec.bgKey, label: 'Background Color' },
                { field: sec.textKey, label: 'Text Color' },
              ].map(({ field, label }) => {
                const val = themeColors[field] || DEFAULT_HEADER_FOOTER_COLORS[field];
                const pickerVal = /^#[0-9a-f]{6}$/i.test(val)
                  ? val
                  : DEFAULT_HEADER_FOOTER_COLORS[field];
                return (
                  <div key={field}>
                    <label className="block text-[10px] font-medium text-stone-500 mb-1">{label}</label>
                    <div className="flex items-center gap-1.5 h-8 px-2 rounded-lg border border-stone-200 bg-white">
                      <input
                        type="color"
                        value={pickerVal}
                        onChange={(e) => setThemeColors((prev) => ({ ...prev, [field]: e.target.value }))}
                        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => setThemeColors((prev) => ({ ...prev, [field]: e.target.value }))}
                        className="w-full text-[11px] font-mono font-medium text-stone-800 outline-none uppercase"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* ── Section B: Current Storefront Theme ── */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(var(--theme-primary-rgb,139,111,78),0.1)] text-[var(--theme-primary,#8b6f4e)]">
              <HiOutlineColorSwatch className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Current Storefront Theme
              </div>
              <div className="text-base font-bold text-stone-900 flex items-center gap-2 mt-0.5">
                <span>
                  {selectedThemeName ||
                    themesList.find((t) => String(t._id) === String(selectedThemeId))?.name ||
                    (typeof settings?.currentThemeId === 'object' ? settings.currentThemeId?.name : '') ||
                    'Default Theme'}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Active
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onManageThemes}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 hover:border-stone-300 transition-colors"
          >
            <HiOutlineExternalLink className="h-3.5 w-3.5 text-stone-500" />
            Manage in Themes
          </button>
        </div>
      </div>
    </div>
  );
}
