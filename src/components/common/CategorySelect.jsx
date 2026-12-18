import { useState, useRef, useEffect } from 'react';
import { HiOutlineChevronDown, HiCheck } from 'react-icons/hi';

/**
 * CategorySelect - Luxury Category & Collections Dropdown
 * 
 * 1. Category (Select One) with radio-style selection
 * 2. Collections (Select Multiple) with multi-select checkboxes
 * 3. Unified display trigger button (e.g. "Bangles & Bracelets, Silver Collection")
 */
export default function CategorySelect({
  categoryId = '',
  selectedCollectionIds = [],
  categories = [],
  onChangeCategory,
  onChangeCollections,
  placeholder = 'Select Category',
  disabled = false,
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const isPointerDownRef = useRef(false);
  const skipNextFocusOpenRef = useRef(false);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        skipNextFocusOpenRef.current = true;
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const regularCategories = categories.filter((c) => c.type !== 'collection');
  const collectionCategories = categories.filter((c) => c.type === 'collection');
  optionRefs.current = [];

  const registerOptionRef = (idx) => (el) => {
    optionRefs.current[idx] = el;
  };

  const focusOptionAt = (idx) => {
    const validRefs = optionRefs.current.filter(Boolean);
    if (!validRefs.length) return;
    const wrappedIdx = ((idx % validRefs.length) + validRefs.length) % validRefs.length;
    validRefs[wrappedIdx]?.focus();
  };

  // Find currently selected category object
  const selectedCatObj = regularCategories.find(
    (c) => String(c._id) === String(categoryId)
  );

  // Find selected collection objects
  const selectedCollObjs = collectionCategories.filter((c) =>
    selectedCollectionIds.some((id) => String(id) === String(c._id))
  );

  // Compute label for trigger button
  const primaryLabel = selectedCatObj ? selectedCatObj.name : null;
  const collectionLabels = selectedCollObjs.map((c) => c.name);
  const allLabels = [primaryLabel, ...collectionLabels].filter(Boolean);
  const displayText = allLabels.length > 0 ? allLabels.join(', ') : placeholder;
  const hasValue = allLabels.length > 0;

  const handleSelectCategory = (catId) => {
    if (disabled) return;
    if (String(categoryId) === String(catId)) {
      onChangeCategory?.('');
      return;
    }
    onChangeCategory?.(catId);
  };

  const handleToggleCollection = (colId) => {
    if (disabled) return;
    const strId = String(colId);
    const exists = selectedCollectionIds.some((id) => String(id) === strId);
    const next = exists
      ? selectedCollectionIds.filter((id) => String(id) !== strId)
      : [...selectedCollectionIds, strId];
    onChangeCollections?.(next);
  };

  const handleFocus = () => {
    if (skipNextFocusOpenRef.current) {
      skipNextFocusOpenRef.current = false;
      return;
    }
    if (disabled || isPointerDownRef.current) return;
    setIsOpen(true);
  };

  const handleBlur = (e) => {
    if (e.relatedTarget && containerRef.current?.contains(e.relatedTarget)) {
      return;
    }
    if (!e.relatedTarget) return;
    setIsOpen(false);
  };

  const handleTriggerKeyDown = (e) => {
    if (disabled) return;
    if (!isOpen && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      setIsOpen(true);
      if (e.key === 'ArrowDown') {
        requestAnimationFrame(() => focusOptionAt(0));
      } else if (e.key === 'ArrowUp') {
        requestAnimationFrame(() => focusOptionAt(-1));
      }
      return;
    }
    if (isOpen && e.key === 'ArrowDown') {
      e.preventDefault();
      focusOptionAt(0);
    } else if (isOpen && e.key === 'ArrowUp') {
      e.preventDefault();
      focusOptionAt(-1);
    }
  };

  const handleOptionKeyDown = (e, optionIdx) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusOptionAt(optionIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (optionIdx === 0) {
        triggerRef.current?.focus();
      } else {
        focusOptionAt(optionIdx - 1);
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusOptionAt(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusOptionAt(-1);
    }
  };

  return (
    <div
      ref={containerRef}
      onBlur={handleBlur}
      className={`relative w-full text-left font-sans ${className}`}
    >
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onPointerDown={() => {
          isPointerDownRef.current = true;
        }}
        onFocus={handleFocus}
        onKeyDown={handleTriggerKeyDown}
        onClick={() => {
          isPointerDownRef.current = false;
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`w-full h-[42px] px-3.5 flex items-center justify-between gap-2 rounded-xl border bg-white text-xs sm:text-[13px] transition-all shadow-2xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none ${
          isOpen
            ? 'border-[#8b6f4e] ring-2 ring-[#8b6f4e]/20'
            : 'border-[#d6cfc2] hover:border-[#bdae99]'
        }`}
      >
        <span
          className={`truncate font-medium ${
            hasValue ? 'text-stone-900' : 'text-stone-400'
          }`}
          title={hasValue ? allLabels.join(', ') : ''}
        >
          {displayText}
        </span>
        <HiOutlineChevronDown
          className={`w-4 h-4 text-stone-500 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#8b6f4e]' : ''
          }`}
        />
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Category and Collections"
          className="absolute z-50 left-0 top-full mt-1.5 w-full bg-white border border-stone-200/90 rounded-2xl shadow-xl max-h-80 overflow-y-auto p-3 space-y-3 animate-fadeIn"
        >
          {/* SECTION 1: CATEGORY (SELECT ONE) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 pb-1 border-b border-stone-100 mb-2 select-none">
              <span className="text-[9px] sm:text-[10px] font-black text-stone-400 uppercase tracking-widest block">
                CATEGORY ({regularCategories.length})
              </span>
              {Boolean(categoryId) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeCategory?.('');
                    requestAnimationFrame(() => focusOptionAt(0));
                  }}
                  className="text-[10px] font-semibold text-rose-600 hover:text-rose-700 hover:underline focus:outline-none focus:ring-2 focus:ring-rose-300 rounded px-1 cursor-pointer transition-colors"
                >
                  Deselect
                </button>
              )}
            </div>

            {regularCategories.length === 0 ? (
              <p className="text-xs text-stone-400 px-2 py-1">No categories configured</p>
            ) : (
              regularCategories.map((c, idx) => {
                const cId = String(c._id);
                const isSelected = String(categoryId) === cId;

                return (
                  <button
                    key={cId}
                    ref={registerOptionRef(idx)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectCategory(cId)}
                    onKeyDown={(e) => handleOptionKeyDown(e, idx)}
                    title={isSelected ? 'Click to deselect category' : `Select ${c.name}`}
                    className={`w-full text-left flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all select-none focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40 ${
                      isSelected
                        ? 'bg-[#faf5ee] text-stone-900 ring-1 ring-[#8b6f4e]/30'
                        : 'hover:bg-stone-50 focus:bg-stone-50 text-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Radio Circle */}
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all shrink-0 ${
                          isSelected
                            ? 'border-[#8b6f4e] bg-[#8b6f4e]'
                            : 'border-stone-300 bg-white'
                        }`}
                      >
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>

                      <span
                        className={`text-xs sm:text-[13px] truncate ${
                          isSelected
                            ? 'text-[#8b6f4e] font-bold'
                            : 'text-stone-800 font-medium'
                        }`}
                      >
                        {c.name}
                      </span>
                    </div>

                    {isSelected && (
                      <span className="text-[10px] text-stone-400 hover:text-rose-600 font-medium px-1.5 py-0.5 rounded transition-colors shrink-0">
                        Click to deselect
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* SECTION 2: COLLECTIONS (SELECT MULTIPLE) */}
          <div className="space-y-1 pt-2 border-t border-stone-100">
            <div className="flex items-center justify-between px-2 pb-1 border-b border-stone-100 mb-2 select-none">
              <span className="text-[9px] sm:text-[10px] font-black text-stone-400 uppercase tracking-widest block">
                COLLECTIONS ({collectionCategories.length})
              </span>
              {selectedCollectionIds.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeCollections?.([]);
                    requestAnimationFrame(() => focusOptionAt(regularCategories.length));
                  }}
                  className="text-[10px] font-semibold text-stone-400 hover:text-stone-700 hover:underline focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/30 rounded px-1 cursor-pointer transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>

            {collectionCategories.length === 0 ? (
              <p className="text-xs text-stone-400 px-2 py-1">No collections available</p>
            ) : (
              collectionCategories.map((col, idx) => {
                const colId = String(col._id);
                const isChecked = selectedCollectionIds.some(
                  (id) => String(id) === colId
                );
                const optionIdx = regularCategories.length + idx;

                return (
                  <button
                    key={colId}
                    ref={registerOptionRef(optionIdx)}
                    type="button"
                    role="option"
                    aria-selected={isChecked}
                    onClick={() => handleToggleCollection(colId)}
                    onKeyDown={(e) => handleOptionKeyDown(e, optionIdx)}
                    className={`w-full text-left flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all select-none focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40 ${
                      isChecked
                        ? 'bg-[#faf5ee] text-stone-900'
                        : 'hover:bg-stone-50 focus:bg-stone-50 text-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {/* Checkbox Box */}
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                          isChecked
                            ? 'border-[#8b6f4e] bg-[#8b6f4e] text-white'
                            : 'border-stone-300 bg-white'
                        }`}
                      >
                        {isChecked && <HiCheck className="w-3 h-3 stroke-[2.5]" />}
                      </div>

                      <span
                        className={`text-xs sm:text-[13px] ${
                          isChecked
                            ? 'text-[#8b6f4e] font-bold'
                            : 'text-stone-800 font-medium'
                        }`}
                      >
                        {col.name}
                      </span>
                    </div>

                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200/60 px-1.5 py-0.5 rounded-md">
                      Collection
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
