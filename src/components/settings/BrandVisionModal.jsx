import { useEffect, useMemo, useRef, useState } from 'react';
import FontPicker from 'react-fontpicker-ts';
import 'react-fontpicker-ts/dist/index.css';
import {
  HiOutlineChevronDown,
  HiOutlineEye,
  HiOutlineLink,
  HiOutlineRefresh,
  HiOutlineSparkles,
} from 'react-icons/hi';
import {
  MdFormatAlignCenter,
  MdFormatAlignJustify,
  MdFormatAlignLeft,
  MdFormatAlignRight,
  MdFormatBold,
  MdFormatClear,
  MdFormatItalic,
  MdFormatListBulleted,
  MdFormatListNumbered,
  MdFormatUnderlined,
} from 'react-icons/md';
import Dropdown from '../common/Dropdown';
import ToggleSwitch from '../common/ToggleSwitch';
import {
  BRAND_VISION_LOCAL_FONTS,
  DEFAULT_BRAND_VISION,
  buildBrandVisionInlineStyle,
  extractBrandVisionGoogleFonts,
  resolveBrandVisionFontCss,
} from './settingsConstants';

const QUICK_TEXT_COLORS = ['#1a1a1a', '#6D6D6D', '#2c2c54', '#8b6f4e', '#345450'];

const LUXURY_FONT_OPTIONS = [
  { value: 'inherit', label: 'Store Default Font' },
  { value: 'Adelia', label: 'Adelia (Signature Script)' },
  { value: 'Playfair Display', label: 'Playfair Display (Editorial Serif)' },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond (Classic Serif)' },
  { value: 'Tenor Sans', label: 'Tenor Sans (Minimal Sans)' },
  { value: 'Cinzel', label: 'Cinzel (Engraved Serif)' },
  { value: 'Poppins', label: 'Poppins (Modern Sans)' },
  { value: 'Montserrat', label: 'Montserrat (Clean Sans)' },
  { value: 'Mulish', label: 'Mulish (Soft Sans)' },
  { value: 'Great Vibes', label: 'Great Vibes (Calligraphy)' },
  { value: 'Unna', label: 'Unna (Book Serif)' },
];

const WEIGHT_OPTIONS = [
  { value: '300', label: 'Light (300)' },
  { value: '400', label: 'Regular (400)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'SemiBold (600)' },
  { value: '700', label: 'Bold (700)' },
];

const TRANSFORM_OPTIONS = [
  { value: 'none', label: 'Default Case' },
  { value: 'capitalize', label: 'Title Case' },
  { value: 'uppercase', label: 'UPPERCASE' },
  { value: 'lowercase', label: 'lowercase' },
];

const ALIGN_OPTIONS = [
  { id: 'left', label: 'Left', icon: MdFormatAlignLeft },
  { id: 'center', label: 'Center', icon: MdFormatAlignCenter },
  { id: 'right', label: 'Right', icon: MdFormatAlignRight },
  { id: 'justify', label: 'Justify', icon: MdFormatAlignJustify },
];

function FormattedFieldEditor({
  label,
  hint,
  value,
  onChange,
  styleConfig,
  onStyleChange,
  defaultStyle,
  allowJustify = false,
  allowListsAndLinks = false,
  minHeight = '72px',
  sizePresets = [14, 16, 18, 22],
  placeholder,
}) {
  const editorRef = useRef(null);
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const savedRangeRef = useRef(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el || isHtmlMode) return;
    if (document.activeElement !== el && el.innerHTML !== (value || '')) {
      el.innerHTML = value || '';
    }
  }, [value, isHtmlMode]);

  const captureSelection = () => {
    const sel = window.getSelection?.();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection?.();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const syncFromDom = () => {
    if (!editorRef.current) return;
    onChange(editorRef.current.innerHTML);
  };

  const runExec = (command, arg = null) => {
    if (isHtmlMode || !editorRef.current) return;
    editorRef.current.focus();
    restoreSelection();
    document.execCommand(command, false, arg);
    captureSelection();
    syncFromDom();
  };

  const toggleSourceMode = () => {
    if (isHtmlMode) {
      setIsHtmlMode(false);
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = value || '';
        }
      }, 0);
    } else {
      setIsHtmlMode(true);
    }
  };

  const handleApplyLink = () => {
    const trimmed = String(linkUrl || '').trim();
    if (!trimmed) {
      setShowLinkInput(false);
      return;
    }
    const safeHref = /^(https?:\/\/|\/|mailto:|tel:)/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    runExec('createLink', safeHref);
    setLinkUrl('');
    setShowLinkInput(false);
  };

  const alignButtons = allowJustify
    ? ALIGN_OPTIONS
    : ALIGN_OPTIONS.filter((opt) => opt.id !== 'justify');

  const currentFont = styleConfig.fontFamily || defaultStyle.fontFamily || 'inherit';
  const fontOptions = useMemo(() => {
    const exists = LUXURY_FONT_OPTIONS.some(
      (opt) => opt.value.toLowerCase() === String(currentFont).toLowerCase()
    );
    if (exists || !currentFont) return LUXURY_FONT_OPTIONS;
    return [
      { value: currentFont, label: `${currentFont} (Custom)` },
      ...LUXURY_FONT_OPTIONS,
    ];
  }, [currentFont]);

  const baseEditorStyle = {
    fontFamily: resolveBrandVisionFontCss(currentFont),
    fontSize: `${Math.min(Number(styleConfig.fontSize) || defaultStyle.fontSize, 24)}px`,
    fontWeight: styleConfig.fontWeight || defaultStyle.fontWeight,
    fontStyle: styleConfig.fontStyle || 'normal',
    textAlign: styleConfig.textAlign || 'center',
    textTransform: styleConfig.textTransform || 'none',
    color: styleConfig.color || defaultStyle.color,
    letterSpacing: `${styleConfig.letterSpacing ?? defaultStyle.letterSpacing}px`,
    lineHeight: String(styleConfig.lineHeight ?? defaultStyle.lineHeight),
  };

  return (
    <div className="space-y-3.5">
      {/* Header Label + Clear */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-stone-900">{label}</p>
          <p className="text-[11px] text-stone-500">{hint}</p>
        </div>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              if (editorRef.current) editorRef.current.innerHTML = '';
            }}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-500 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
          >
            Clear Text
          </button>
        )}
      </div>

      {/* Minimal Admin Text Editor Box */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-2xs">
        <div className="flex flex-wrap items-center gap-1 px-2.5 py-1.5 border-b border-stone-200/80 bg-[#faf8f5]">
          {[
            { cmd: 'bold', label: 'Bold', icon: MdFormatBold },
            { cmd: 'italic', label: 'Italic', icon: MdFormatItalic },
            { cmd: 'underline', label: 'Underline', icon: MdFormatUnderlined },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.cmd}
                type="button"
                title={btn.label}
                disabled={isHtmlMode}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runExec(btn.cmd)}
                className="w-7 h-7 rounded-md text-stone-700 hover:bg-stone-200/70 flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}

          {allowListsAndLinks && (
            <>
              <div className="w-px h-4 bg-stone-200 mx-0.5" />
              <button
                type="button"
                title="Bullet List"
                disabled={isHtmlMode}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runExec('insertUnorderedList')}
                className="w-7 h-7 rounded-md text-stone-700 hover:bg-stone-200/70 flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <MdFormatListBulleted className="w-4 h-4" />
              </button>
              <button
                type="button"
                title="Numbered List"
                disabled={isHtmlMode}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runExec('insertOrderedList')}
                className="w-7 h-7 rounded-md text-stone-700 hover:bg-stone-200/70 flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <MdFormatListNumbered className="w-4 h-4" />
              </button>
              <button
                type="button"
                title="Insert Link"
                disabled={isHtmlMode}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  captureSelection();
                  setShowLinkInput((prev) => !prev);
                }}
                className="w-7 h-7 rounded-md text-stone-700 hover:bg-stone-200/70 flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <HiOutlineLink className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <div className="w-px h-4 bg-stone-200 mx-0.5" />

          {/* Selection Text Color Swatches */}
          <div className="flex items-center gap-1 px-1" title="Highlight selected text color">
            {QUICK_TEXT_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                disabled={isHtmlMode}
                title={`Apply ${hex} to selected text`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runExec('foreColor', hex)}
                style={{ backgroundColor: hex }}
                className="w-4 h-4 rounded-full border border-stone-300 hover:scale-110 transition-transform cursor-pointer disabled:opacity-40"
              />
            ))}
            <label
              title="Pick custom color for selected text"
              className="w-5 h-5 rounded-md border border-stone-200 bg-white flex items-center justify-center cursor-pointer text-[10px] font-bold text-stone-600 relative overflow-hidden"
            >
              A
              <input
                type="color"
                disabled={isHtmlMode}
                defaultValue={styleConfig.color || defaultStyle.color}
                onChange={(e) => runExec('foreColor', e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
          </div>

          <button
            type="button"
            title="Clear inline formatting on selected text"
            disabled={isHtmlMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runExec('removeFormat')}
            className="w-7 h-7 rounded-md text-stone-500 hover:text-stone-800 hover:bg-stone-200/70 flex items-center justify-center cursor-pointer disabled:opacity-40 ml-auto"
          >
            <MdFormatClear className="w-4 h-4" />
          </button>
        </div>

        {/* Inline Link Bar */}
        {showLinkInput && !isHtmlMode && (
          <div className="flex items-center gap-2 px-3 py-2 bg-amber-50/70 border-b border-amber-200/70">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com or /shop"
              className="flex-1 h-7 px-2.5 text-xs rounded-md border border-stone-200 bg-white focus:outline-none focus:border-[#8b6f4e]"
            />
            <button
              type="button"
              onClick={handleApplyLink}
              className="h-7 px-3 rounded-md bg-[var(--theme-primary,#8b6f4e)] text-white text-[11px] font-semibold cursor-pointer"
            >
              Apply Link
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLinkInput(false);
                setLinkUrl('');
              }}
              className="h-7 px-2.5 rounded-md border border-stone-200 bg-white text-[11px] text-stone-600 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Editable Field */}
        <div className="p-3 bg-white">
          {isHtmlMode ? (
            <textarea
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder="<p>Enter formatted HTML...</p>"
              style={{ minHeight }}
              className="w-full p-2.5 font-mono text-xs text-stone-800 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-[#8b6f4e] resize-y"
            />
          ) : (
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={syncFromDom}
              onBlur={() => {
                captureSelection();
                syncFromDom();
              }}
              onKeyUp={captureSelection}
              onMouseUp={captureSelection}
              data-placeholder={placeholder}
              style={{ ...baseEditorStyle, minHeight }}
              className="bv-rich-scope rich-editor-content w-full outline-none break-words [&_p]:my-1 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 empty:before:content-[attr(data-placeholder)] empty:before:text-stone-400"
            />
          )}
        </div>
      </div>

      {/* Essential Style Controls (1 clean row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-stone-200/90 bg-white p-3">
        {/* Curated Font Style */}
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
            Font Style
          </label>
          <Dropdown
            size="sm"
            portal
            openDownward
            value={currentFont}
            onChange={(val) => onStyleChange({ fontFamily: val })}
            options={fontOptions}
            buttonClassName="w-full h-9 px-2.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800"
            menuClassName="z-[999999]"
          />
        </div>

        {/* Font Size */}
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
            Size (px)
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={10}
              max={72}
              value={styleConfig.fontSize ?? defaultStyle.fontSize}
              onChange={(e) =>
                onStyleChange({ fontSize: Number(e.target.value) || defaultStyle.fontSize })
              }
              className="w-14 h-9 px-2 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
            />
            <div className="flex items-center gap-1">
              {sizePresets.slice(0, 4).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onStyleChange({ fontSize: sz })}
                  className={`px-1.5 py-1 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                    Number(styleConfig.fontSize) === sz
                      ? 'bg-[var(--theme-primary,#8b6f4e)] text-white border-[var(--theme-primary,#8b6f4e)]'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Alignment */}
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
            Alignment
          </label>
          <div className="flex items-center gap-1 h-9 px-1 rounded-lg border border-stone-200 bg-white">
            {alignButtons.map((opt) => {
              const Icon = opt.icon;
              const active = styleConfig.textAlign === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => onStyleChange({ textAlign: opt.id })}
                  className={`flex-1 h-7 rounded flex items-center justify-center cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--theme-primary,#8b6f4e)] text-white'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Text Color */}
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
            Text Color
          </label>
          <div className="flex items-center gap-1.5 h-9 px-2 rounded-lg border border-stone-200 bg-white">
            <input
              type="color"
              value={styleConfig.color || defaultStyle.color}
              onChange={(e) => onStyleChange({ color: e.target.value })}
              className="h-5 w-6 shrink-0 rounded border border-stone-200 cursor-pointer bg-transparent p-0"
            />
            <input
              type="text"
              value={styleConfig.color || defaultStyle.color}
              onChange={(e) => onStyleChange({ color: e.target.value })}
              className="w-full text-[11px] font-mono text-stone-700 focus:outline-none uppercase"
            />
          </div>
        </div>
      </div>

      {/* Collapsible Advanced Typography & HTML Drawer */}
      <div className="rounded-xl border border-stone-200/80 bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="w-full flex items-center justify-between px-3.5 py-2 text-[11px] font-semibold text-stone-600 hover:bg-stone-50 transition cursor-pointer"
        >
          <span>Advanced Typography &amp; HTML Source (Optional)</span>
          <HiOutlineChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              showAdvanced ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAdvanced && (
          <div className="p-3.5 pt-2 border-t border-stone-100 space-y-3 bg-[#fcfbf9]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10.5px] font-semibold text-stone-600 mb-1">
                  Font Weight
                </label>
                <Dropdown
                  size="sm"
                  portal
                  openDownward
                  value={String(styleConfig.fontWeight)}
                  onChange={(val) => onStyleChange({ fontWeight: val })}
                  options={WEIGHT_OPTIONS}
                  buttonClassName="w-full h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800"
                  menuClassName="z-[999999]"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-semibold text-stone-600 mb-1">
                  Text Case
                </label>
                <Dropdown
                  size="sm"
                  portal
                  openDownward
                  value={styleConfig.textTransform}
                  onChange={(val) => onStyleChange({ textTransform: val })}
                  options={TRANSFORM_OPTIONS}
                  buttonClassName="w-full h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800"
                  menuClassName="z-[999999]"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-semibold text-stone-600 mb-1">
                  Letter Spacing (px)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={-2}
                  max={12}
                  value={styleConfig.letterSpacing ?? defaultStyle.letterSpacing}
                  onChange={(e) =>
                    onStyleChange({
                      letterSpacing: e.target.value === '' ? 0 : Number(e.target.value),
                    })
                  }
                  className="w-full h-8 px-2 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-semibold text-stone-600 mb-1">
                  Line Height
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0.9}
                  max={2.8}
                  value={styleConfig.lineHeight ?? defaultStyle.lineHeight}
                  onChange={(e) =>
                    onStyleChange({
                      lineHeight: Number(e.target.value) || defaultStyle.lineHeight,
                    })
                  }
                  className="w-full h-8 px-2 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
              <div className="flex-1 min-w-[200px] max-w-xs">
                <label className="block text-[10.5px] font-semibold text-stone-600 mb-1">
                  Browse All Google Fonts
                </label>
                <div className="bv-fontpicker-wrap">
                  <FontPicker
                    autoLoad
                    localFonts={BRAND_VISION_LOCAL_FONTS}
                    defaultValue={currentFont}
                    value={(nextFont) => {
                      if (nextFont && nextFont !== styleConfig.fontFamily) {
                        onStyleChange({ fontFamily: nextFont });
                      }
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={toggleSourceMode}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  isHtmlMode
                    ? 'bg-[var(--theme-primary,#8b6f4e)] text-white border-[var(--theme-primary,#8b6f4e)]'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {isHtmlMode ? (
                  <>
                    <HiOutlineEye className="w-3.5 h-3.5" />
                    <span>Switch to Visual Editor</span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[11px]">&lt;/&gt;</span>
                    <span>Edit HTML Source</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BrandVisionModal({
  brandVisionForm,
  setBrandVisionForm,
  currentTheme,
}) {
  const [activeTab, setActiveTab] = useState('title'); // 'title' | 'description'

  const updateTitleStyle = (patch) => {
    setBrandVisionForm((prev) => ({
      ...prev,
      titleStyle: { ...(prev.titleStyle || DEFAULT_BRAND_VISION.titleStyle), ...patch },
    }));
  };

  const updateDescriptionStyle = (patch) => {
    setBrandVisionForm((prev) => ({
      ...prev,
      descriptionStyle: {
        ...(prev.descriptionStyle || DEFAULT_BRAND_VISION.descriptionStyle),
        ...patch,
      },
    }));
  };

  const handleResetDefaults = () => {
    setBrandVisionForm({
      ...DEFAULT_BRAND_VISION,
      titleStyle: { ...DEFAULT_BRAND_VISION.titleStyle },
      descriptionStyle: { ...DEFAULT_BRAND_VISION.descriptionStyle },
    });
  };

  const titlePreviewStyle = buildBrandVisionInlineStyle(
    brandVisionForm.titleStyle,
    DEFAULT_BRAND_VISION.titleStyle
  );
  const descPreviewStyle = buildBrandVisionInlineStyle(
    brandVisionForm.descriptionStyle,
    DEFAULT_BRAND_VISION.descriptionStyle
  );

  const previewGoogleFonts = useMemo(
    () => extractBrandVisionGoogleFonts(brandVisionForm),
    [brandVisionForm]
  );

  return (
    <div className="space-y-4">
      <FontPicker
        loaderOnly
        loadFonts={previewGoogleFonts}
        localFonts={BRAND_VISION_LOCAL_FONTS}
      />

      {/* Top Bar: Simple Visibility Toggles + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#fbfaf8] p-3.5">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2.5">
            <ToggleSwitch
              checked={brandVisionForm.isEnabled !== false}
              onChange={(checked) =>
                setBrandVisionForm((prev) => ({ ...prev, isEnabled: checked }))
              }
              size="sm"
              ariaLabel="Show Homepage Intro Section"
            />
            <div>
              <p className="text-xs font-bold text-stone-800">Show Intro Section</p>
              <p className="text-[10.5px] text-stone-500">Shown below the Hero Banner</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ToggleSwitch
              checked={brandVisionForm.showOnAllTemplates === true}
              onChange={(checked) =>
                setBrandVisionForm((prev) => ({ ...prev, showOnAllTemplates: checked }))
              }
              size="sm"
              ariaLabel="Show on all storefront designs"
            />
            <div>
              <p className="text-xs font-bold text-stone-800">Show on Classic Design Too</p>
              <p className="text-[10.5px] text-stone-500">Include on Neirah Classic home</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer transition-colors"
        >
          <HiOutlineRefresh className="w-3.5 h-3.5" />
          <span>Reset Default</span>
        </button>
      </div>

      {/* Compact Live Storefront Preview */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-2xs">
        <div className="flex items-center justify-between px-4 py-2 border-b border-stone-100 bg-[#fdfcfb]">
          <div className="flex items-center gap-1.5">
            <HiOutlineSparkles
              className="w-3.5 h-3.5"
              style={{ color: currentTheme?.primary || '#8b6f4e' }}
            />
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
              Live Storefront Preview
            </span>
          </div>
          {brandVisionForm.isEnabled === false && (
            <span className="text-[10.5px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
              Hidden on Storefront
            </span>
          )}
        </div>

        <div className="p-3.5 sm:p-4 bg-stone-50/60">
          <div
            className={`bv-rich-scope bg-white border border-stone-200/80 rounded-xl transition-all duration-200 w-full px-5 py-4 ${
              brandVisionForm.isEnabled === false ? 'opacity-45 grayscale' : ''
            }`}
          >
            {brandVisionForm.title ? (
              <h2
                style={{
                  ...titlePreviewStyle,
                  marginBottom: brandVisionForm.description ? '10px' : '0px',
                }}
                className="break-words [&_p]:my-0.5 [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: brandVisionForm.title }}
              />
            ) : (
              <p className="text-center text-xs text-stone-400 italic mb-2">
                (No heading set — only description will display)
              </p>
            )}

            {brandVisionForm.description ? (
              <div
                style={descPreviewStyle}
                className="mx-auto max-w-[920px] break-words [&_p]:my-1 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                dangerouslySetInnerHTML={{ __html: brandVisionForm.description }}
              />
            ) : null}
          </div>
        </div>
      </div>

      {/* Clean Tabbed Editor: Heading | Story Description */}
      <div className="rounded-2xl border border-stone-200/90 bg-[#fbfaf8] p-3.5 sm:p-4 space-y-3.5">
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-white p-1">
          {[
            { id: 'title', label: '1. Heading / Title' },
            { id: 'description', label: '2. Brand Story / Description' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg py-2 px-3 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--theme-primary,#8b6f4e)] text-white shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'title' ? (
          <FormattedFieldEditor
            key="title"
            label="Heading Text"
            hint="Edit your main homepage headline and pick its font, size, alignment, and color."
            value={brandVisionForm.title}
            onChange={(nextTitle) => setBrandVisionForm((prev) => ({ ...prev, title: nextTitle }))}
            styleConfig={brandVisionForm.titleStyle || DEFAULT_BRAND_VISION.titleStyle}
            onStyleChange={updateTitleStyle}
            defaultStyle={DEFAULT_BRAND_VISION.titleStyle}
            allowJustify={false}
            allowListsAndLinks={false}
            minHeight="60px"
            sizePresets={[22, 26, 28, 34]}
            placeholder="e.g. Your Vision. Our Craftsmanship"
          />
        ) : (
          <FormattedFieldEditor
            key="description"
            label="Brand Story Copy"
            hint="Write your brand story text and style it cleanly."
            value={brandVisionForm.description}
            onChange={(nextDesc) =>
              setBrandVisionForm((prev) => ({ ...prev, description: nextDesc }))
            }
            styleConfig={brandVisionForm.descriptionStyle || DEFAULT_BRAND_VISION.descriptionStyle}
            onStyleChange={updateDescriptionStyle}
            defaultStyle={DEFAULT_BRAND_VISION.descriptionStyle}
            allowJustify
            allowListsAndLinks
            minHeight="96px"
            sizePresets={[14, 15, 16, 18]}
            placeholder="Write your handcrafted brand story or introductory statement..."
          />
        )}
      </div>
    </div>
  );
}
