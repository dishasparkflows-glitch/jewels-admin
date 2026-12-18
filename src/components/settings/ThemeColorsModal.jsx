import { useState } from 'react';
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineColorSwatch,
  HiOutlineExternalLink,
  HiOutlineRefresh,
  HiOutlineSparkles,
} from 'react-icons/hi';
import { VITE_FRONT_URL } from '../../config/env';
import FrontendHomePreview from './FrontendHomePreview';
import {
  COLOR_PALETTE_PRESETS,
  THEME_COLOR_SECTIONS,
  getFrontendDefaultColors,
  normalizeThemeColors,
} from './settingsConstants';

const areColorMapsEqual = (a = {}, b = {}) =>
  Object.keys(b).every((k) => String(a[k] || '').toLowerCase() === String(b[k] || '').toLowerCase());

const extractFrontendId = (val) => (typeof val === 'object' && val?._id ? val._id : val || null);

export default function ThemeColorsModal({
  selectedFrontend,
  selectedFrontendId,
  setSelectedFrontendId,
  frontendsList = [],
  frontendConfigs = [],
  setFrontendConfigs,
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
  const [step, setStep] = useState('select'); // 'select' | 'customize'
  const [colorTab, setColorTab] = useState('home'); // 'home' | 'chrome'

  const activeFrontendObj =
    frontendsList.find((tpl) => String(tpl._id) === String(selectedFrontendId)) ||
    frontendsList.find((tpl) => tpl.key === selectedFrontend) ||
    null;
  const activeKey = activeFrontendObj?.key || selectedFrontend || 'frontend-a';
  const activeDefaults = getFrontendDefaultColors(activeKey);
  const homeColorSections = THEME_COLOR_SECTIONS.filter((sec) => sec.group === 'home');
  const chromeColorSections = THEME_COLOR_SECTIONS.filter((sec) => sec.group !== 'home');
  const visibleSections = colorTab === 'home' ? homeColorSections : chromeColorSections;

  const previewBase = VITE_FRONT_URL || 'http://localhost:5173';

  const handleSelectFrontendCard = (tpl) => {
    const nextId = tpl?._id || null;
    const nextKey = tpl?.key || 'frontend-a';
    const prevId = extractFrontendId(selectedFrontendId) || activeFrontendObj?._id || null;

    // Stash current edits under previous frontendId before switching
    const updatedConfigs = Array.isArray(frontendConfigs) ? [...frontendConfigs] : [];
    if (prevId) {
      const prevEntry = { frontendId: prevId, ...themeColors };
      const prevIdx = updatedConfigs.findIndex(
        (cfg) => String(extractFrontendId(cfg?.frontendId)) === String(prevId)
      );
      if (prevIdx >= 0) {
        updatedConfigs[prevIdx] = { ...updatedConfigs[prevIdx], ...prevEntry };
      } else {
        updatedConfigs.push(prevEntry);
      }
      setFrontendConfigs?.(updatedConfigs);
    }

    const savedForTarget = nextId
      ? updatedConfigs.find(
          (cfg) => String(extractFrontendId(cfg?.frontendId)) === String(nextId)
        )
      : null;

    setSelectedFrontendId?.(nextId);
    setThemeColors(
      savedForTarget
        ? normalizeThemeColors(savedForTarget, nextKey)
        : getFrontendDefaultColors(nextKey)
    );
    setStep('customize');
  };

  const renderColorSectionCard = (sec) => (
    <div
      key={sec.key}
      className="p-3 bg-white rounded-xl border border-stone-200 shadow-2xs space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-stone-800">{sec.title}</span>
        <button
          type="button"
          onClick={() =>
            setThemeColors((prev) => ({
              ...prev,
              [sec.bgKey]: activeDefaults[sec.bgKey],
              [sec.textKey]: activeDefaults[sec.textKey],
            }))
          }
          className="text-[10px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer shrink-0"
          title={sec.resetTitle}
        >
          Default
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {[
          { field: sec.bgKey, label: sec.bgLabel || 'Background' },
          { field: sec.textKey, label: sec.textLabel || 'Text' },
        ].map(({ field, label }) => {
          const val = themeColors[field] || activeDefaults[field];
          const pickerVal = /^#[0-9a-f]{6}$/i.test(val) ? val : activeDefaults[field];
          return (
            <div key={field}>
              <label className="block text-[10px] font-medium text-stone-500 mb-1">{label}</label>
              <div className="flex items-center gap-1.5 h-8 px-2 rounded-lg border border-stone-200 bg-white">
                <input
                  type="color"
                  value={pickerVal}
                  onChange={(e) =>
                    setThemeColors((prev) => ({ ...prev, [field]: e.target.value }))
                  }
                  className="w-4.5 h-4.5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                />
                <input
                  type="text"
                  value={val}
                  onChange={(e) =>
                    setThemeColors((prev) => ({ ...prev, [field]: e.target.value }))
                  }
                  className="w-full min-w-0 text-[11px] font-mono font-medium text-stone-800 outline-none uppercase"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="h-full min-h-0 overflow-y-auto p-4 sm:p-5 lg:p-6 space-y-4 scrollbar-thin">
      {/* ── Clean 2-Step Indicator ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-stone-50/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setStep('select')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
              step === 'select'
                ? 'bg-[var(--theme-primary,#8b6f4e)] text-white shadow-2xs'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
            }`}
          >
            <span className="text-[10px] opacity-85">1.</span>
            <span>Select Frontend</span>
          </button>
          <span className="text-stone-400">→</span>
          <button
            type="button"
            disabled={!selectedFrontendId && !activeKey}
            onClick={() => setStep('customize')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              step === 'customize'
                ? 'bg-[var(--theme-primary,#8b6f4e)] text-white shadow-2xs'
                : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-100'
            }`}
          >
            <span className="text-[10px] opacity-85">2.</span>
            <span>
              {activeFrontendObj?.name
                ? `${activeFrontendObj.name} Theme & Colors`
                : 'Customize Theme & Colors'}
            </span>
          </button>
        </div>

        {step === 'select' && (selectedFrontendId || activeKey) && (
          <button
            type="button"
            onClick={() => setStep('customize')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
          >
            <span>Customize Selected Theme</span>
            <HiOutlineArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* ── STEP 1: Select Storefront Frontend Design ── */}
      {step === 'select' && (
        <>
          <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 space-y-3.5">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                Choose a Frontend Design
              </h4>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Click any storefront design below to open its Home Page UI preview and customize dynamic colors.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {frontendsList.length === 0 ? (
                <p className="col-span-full text-xs text-stone-500 py-2">
                  No active storefront designs found in database.
                </p>
              ) : (
                frontendsList.map((tpl) => {
                  const isSelected = selectedFrontendId
                    ? String(extractFrontendId(selectedFrontendId)) === String(tpl._id)
                    : activeKey === tpl.key;
                  return (
                    <div
                      key={tpl._id || tpl.key}
                      onClick={() => handleSelectFrontendCard(tpl)}
                      className={`group relative rounded-xl border p-4 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[var(--theme-primary,#8b6f4e)] bg-[rgba(var(--theme-primary-rgb,139,111,78),0.06)] ring-1 ring-[var(--theme-primary,#8b6f4e)]'
                          : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-10 w-10 rounded-lg border border-stone-200 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: tpl.previewBg || '#fbf9f5' }}
                          >
                            <span
                              className="h-4 w-4 rounded-full"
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
                            <p className="text-[11px] font-medium text-stone-500">{tpl.tagline}</p>
                          </div>
                        </div>

                        {isSelected && (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-200 shrink-0">
                            Selected
                          </span>
                        )}
                      </div>

                      <p className="mt-2.5 text-[11px] leading-relaxed text-stone-500">
                        {tpl.description}
                      </p>

                      <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                        <a
                          href={`${previewBase}?previewFrontend=${tpl.key}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 transition"
                        >
                          <HiOutlineExternalLink className="h-3 w-3" />
                          Live Tab
                        </a>

                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-primary,#8b6f4e)] group-hover:translate-x-0.5 transition-transform">
                          Customize Theme
                          <HiOutlineArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Current Storefront Theme Reference Card */}
          <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[rgba(var(--theme-primary-rgb,139,111,78),0.1)] text-[var(--theme-primary,#8b6f4e)]">
                  <HiOutlineColorSwatch className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-stone-500">
                    Current Storefront Theme
                  </div>
                  <div className="text-sm font-bold text-stone-900 flex items-center gap-2 mt-0.5">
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
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 hover:border-stone-300 transition-colors cursor-pointer"
              >
                <HiOutlineExternalLink className="h-3.5 w-3.5 text-stone-500" />
                Manage in Themes
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── STEP 2: Customize Selected Frontend Home UI & Dynamic Colors ── */}
      {step === 'customize' && (
        <div className="rounded-2xl border border-stone-200/80 bg-stone-50/50 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setStep('select')}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer shrink-0"
              >
                <HiOutlineArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 truncate">
                    {activeFrontendObj?.name || 'Storefront'} — Home UI &amp; Dynamic Colors
                  </h4>
                  <span className="rounded bg-white border border-stone-200 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                    {activeKey}
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                  Preview home sections live on the left and adjust colors on the right.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={`${previewBase}?previewFrontend=${activeKey}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 border border-stone-200 rounded-lg shadow-2xs transition"
              >
                <HiOutlineExternalLink className="w-3.5 h-3.5 text-stone-500" />
                <span>Open Storefront</span>
              </a>
              <button
                type="button"
                onClick={onResetHeaderFooterDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-50 active:scale-95 border border-stone-200 rounded-lg shadow-2xs transition-all cursor-pointer"
                title="Reset all storefront colors to the selected frontend defaults"
              >
                <HiOutlineRefresh className="w-3.5 h-3.5 text-stone-500" />
                <span>Reset Default</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-stone-500 mr-1">
              <HiOutlineSparkles className="w-3.5 h-3.5 text-[#8b6f4e]" />
              Quick Palettes:
            </span>
            {COLOR_PALETTE_PRESETS.map((preset) => {
              const active = areColorMapsEqual(themeColors, preset.colors);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setThemeColors({ ...preset.colors })}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    active
                      ? 'border-[var(--theme-primary,#8b6f4e)] bg-white text-stone-900 ring-1 ring-[var(--theme-primary,#8b6f4e)] shadow-2xs'
                      : 'border-stone-200 bg-white/80 text-stone-600 hover:border-stone-300 hover:bg-white'
                  }`}
                >
                  <span className="inline-flex items-center -space-x-1">
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.accent }}
                    />
                  </span>
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-4 items-start">
            <FrontendHomePreview
              selectedFrontend={activeKey}
              frontendLabel={activeFrontendObj?.name}
              themeColors={themeColors}
              companyName={companyName}
            />

            <div className="space-y-3">
              <div className="grid grid-cols-2 rounded-xl border border-stone-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setColorTab('home')}
                  className={`rounded-lg py-1.5 px-2 text-[11px] font-semibold transition cursor-pointer ${
                    colorTab === 'home'
                      ? 'bg-[var(--theme-primary,#8b6f4e)] text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Home UI &amp; Buttons ({homeColorSections.length})
                </button>
                <button
                  type="button"
                  onClick={() => setColorTab('chrome')}
                  className={`rounded-lg py-1.5 px-2 text-[11px] font-semibold transition cursor-pointer ${
                    colorTab === 'chrome'
                      ? 'bg-[var(--theme-primary,#8b6f4e)] text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Header, Nav &amp; Footer ({chromeColorSections.length})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5">
                {visibleSections.map(renderColorSectionCard)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
