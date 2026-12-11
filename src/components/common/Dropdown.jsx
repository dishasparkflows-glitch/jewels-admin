import React, { useState, useRef, useEffect, useLayoutEffect, useId, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';

const MenuLayer = ({ enabled, children }) => enabled ? createPortal(children, document.body) : children;
import { HiOutlineChevronDown, HiOutlineCheck, HiOutlineSearch, HiOutlineX } from 'react-icons/hi';

/**
 * Common Luxury Dropdown Component
 *
 * Fully keyboard-accessible dropdown with auto-open on Tab focus, smooth
 * ArrowUp/ArrowDown navigation, typeahead search, Enter/Space selection,
 * clean blur/auto-close on Tab away, and smart positioning.
 *
 * @param {any} value - Currently selected value
 * @param {Function} onChange - Handler called on selection: (value, option) => void
 * @param {Array<string|number|object>} options - List of options. Can be primitives or { value, label, sublabel, icon, dotColor, badge, disabled }
 * @param {string} [placeholder='Select an option'] - Placeholder text
 * @param {string} [label] - Label text displayed above dropdown
 * @param {boolean} [required=false] - Display required indicator
 * @param {boolean} [disabled=false] - Disable interaction
 * @param {'sm'|'md'|'lg'} [size='md'] - Height and padding scale
 * @param {'default'|'minimal'|'inline'} [variant='default'] - Visual style variant
 * @param {boolean} [showStatusDot=false] - Show status dot indicator next to label
 * @param {boolean} [openUpward=false] - Force dropdown to open upwards
 * @param {boolean} [openDownward=false] - Force dropdown to open downwards
 * @param {'auto'|'down'|'up'} [direction='auto'] - Direction to open the dropdown menu
 * @param {string} [className=''] - Container class name
 * @param {string} [buttonClassName=''] - Button trigger custom styling
 * @param {string} [menuClassName=''] - Menu popover custom styling
 * @param {Function} [renderOption] - Custom renderer (option, isSelected, isHighlighted) => ReactNode
 * @param {React.ReactNode} [prefixIcon] - Icon to show at the start of the button
 */
const renderDropdownIcon = (iconItem, defaultClassName = 'w-4 h-4') => {
  if (!iconItem) return null;
  if (React.isValidElement(iconItem)) return iconItem;
  if (typeof iconItem === 'function' || (typeof iconItem === 'object' && iconItem.$$typeof)) {
    const IconComp = iconItem;
    return <IconComp className={defaultClassName} />;
  }
  return null;
};

export default function Dropdown({
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  label,
  required = false,
  disabled = false,
  size = 'md',
  variant = 'default',
  openUpward = false,
  openDownward = false,
  portal = false,
  animate = true,
  direction = 'auto',
  className = '',
  buttonClassName = '',
  menuClassName = '',
  autoMenuWidth = false,
  renderOption,
  prefixIcon,
  name,
  id,
  multiple = false,
  searchable = false,
  searchPlaceholder = 'Search...',
}) {
  const isForcedDown = openDownward || direction === 'down';
  const isForcedUp = openUpward || direction === 'up';
  const [isOpen, setIsOpen] = useState(false);
  const [dropUp, setDropUp] = useState(isForcedUp && !isForcedDown);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [searchQuery, setSearchQuery] = useState('');

  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);
  const [menuPosition, setMenuPosition] = useState({});
  const isPointerDownRef = useRef(false);
  const hasKeyboardNavigatedRef = useRef(false);
  const searchStringRef = useRef('');
  const searchTimeoutRef = useRef(null);

  const generatedId = useId();
  const dropdownId = id || generatedId;

  // Normalize options into a consistent { value, label, ... } structure
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === 'object' && opt !== null) {
      return {
        value: opt.value !== undefined ? opt.value : opt.id,
        label: opt.label !== undefined ? opt.label : (opt.name || String(opt.value)),
        sublabel: opt.sublabel,
        icon: opt.icon,
        image: opt.image || opt.imageUrl,
        dotColor: opt.dotColor,
        badge: opt.badge,
        disabled: Boolean(opt.disabled),
        isHeader: Boolean(opt.isHeader),
        raw: opt,
      };
    }
    return {
      value: opt,
      label: String(opt),
      disabled: false,
      raw: opt,
    };
  });

  // Normalize selected values for multiple select
  const selectedValues = useMemo(() => {
    if (!multiple) return [];
    if (Array.isArray(value)) return value;
    if (value !== undefined && value !== null && value !== '') return [value];
    return [];
  }, [multiple, value]);

  const selectedOptions = useMemo(() => {
    if (!multiple) return [];
    return normalizedOptions.filter((opt) =>
      selectedValues.some(
        (val) =>
          String(val).toLowerCase() === String(opt.value).toLowerCase() ||
          String(val).toLowerCase() === String(opt.label).toLowerCase()
      )
    );
  }, [multiple, normalizedOptions, selectedValues]);

  // Normalize comparison value in case an object (e.g. { _id, name } or { value, label }) was passed
  const compareTarget =
    typeof value === 'object' && value !== null
      ? (value.value !== undefined ? value.value : (value._id || value.id || ''))
      : (value !== undefined && value !== null ? value : '');

  // Find currently selected option (for single-select)
  const selectedIndex = normalizedOptions.findIndex(
    (opt) =>
      String(opt.value) === String(compareTarget) ||
      (compareTarget && String(opt.label).toLowerCase() === String(compareTarget).toLowerCase())
  );
  const selectedOption = selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;

  const displayText = useMemo(() => {
    if (multiple) {
      if (selectedOptions.length === 0) return placeholder;
      if (selectedOptions.length <= 2) {
        return selectedOptions.map((o) => o.label).join(', ');
      }
      return `${selectedOptions.length} items selected`;
    }
    return selectedOption ? selectedOption.label : placeholder;
  }, [multiple, selectedOptions, selectedOption, placeholder]);

  const hasSelection = multiple ? selectedOptions.length > 0 : Boolean(selectedOption);

  // Sync highlightedIndex & search focus when dropdown opens/closes
  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
      if (searchable) {
        setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    } else {
      setHighlightedIndex(-1);
      setSearchQuery('');
      hasKeyboardNavigatedRef.current = false;
    }
  }, [isOpen, selectedIndex, searchable]);

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return normalizedOptions;
    const q = searchQuery.trim().toLowerCase();
    return normalizedOptions.filter(
      (opt) =>
        !opt.isHeader &&
        (String(opt.label || '').toLowerCase().includes(q) ||
          String(opt.value || '').toLowerCase().includes(q))
    );
  }, [normalizedOptions, searchable, searchQuery]);

  // Compute and update portal menu position anchored to trigger button
  const updateMenuPosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;

    const estimatedMenuHeight = Math.min(normalizedOptions.length * 44 + 48, 280);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const shouldDropUp = isForcedUp || (!isForcedDown && spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow);
    setDropUp(shouldDropUp);

    // Support custom z-index from menuClassName or default to 100000 so portaled menus always overlay modals
    let resolvedZIndex = 100000;
    const customZMatch = menuClassName?.match(/z-\[(\d+)\]/);
    if (customZMatch && customZMatch[1]) {
      resolvedZIndex = Math.max(Number(customZMatch[1]), 100000);
    }

    const targetWidth = Math.max(Math.round(rect.width), 70);
    const maxMenuWidth = Math.min(380, window.innerWidth - 16);
    const effectiveWidthForClamp = autoMenuWidth ? Math.max(targetWidth, Math.min(320, maxMenuWidth)) : targetWidth;
    let left = Math.round(rect.left);
    if (left + effectiveWidthForClamp > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - effectiveWidthForClamp - 8);
    }

    setMenuPosition({
      position: 'fixed',
      left,
      ...(autoMenuWidth
        ? {
            minWidth: targetWidth,
            width: 'max-content',
            maxWidth: maxMenuWidth,
          }
        : {
            width: targetWidth,
          }),
      top: shouldDropUp ? 'auto' : Math.round(rect.bottom + 6),
      bottom: shouldDropUp ? Math.round(window.innerHeight - rect.top + 6) : 'auto',
      margin: 0,
      maxHeight: Math.max(40, Math.min(260, shouldDropUp ? rect.top - 14 : window.innerHeight - rect.bottom - 14)),
      zIndex: resolvedZIndex,
    });
  }, [normalizedOptions.length, isForcedUp, isForcedDown, menuClassName, autoMenuWidth]);

  // Handle smart auto-flip when NOT portaled
  useEffect(() => {
    if (portal) return;
    if (isForcedDown) {
      setDropUp(false);
      return;
    }
    if (isForcedUp) {
      setDropUp(true);
      return;
    }
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const estimatedMenuHeight = Math.min(normalizedOptions.length * 44 + 48, 280);
      let spaceBelow = window.innerHeight - rect.bottom;
      let spaceAbove = rect.top;

      let parent = containerRef.current?.parentElement;
      while (parent && parent !== document.body) {
        const style = window.getComputedStyle(parent);
        const overflowY = style.overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && parent.scrollHeight > parent.clientHeight + 5) {
          const parentRect = parent.getBoundingClientRect();
          const pBelow = parentRect.bottom - rect.bottom;
          const pAbove = rect.top - parentRect.top;
          if (pBelow < spaceBelow) spaceBelow = pBelow;
          if (pAbove < spaceAbove) spaceAbove = pAbove;
          break;
        }
        parent = parent.parentElement;
      }

      if (spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow) {
        setDropUp(true);
      } else {
        setDropUp(false);
      }
    }
  }, [isOpen, isForcedDown, isForcedUp, normalizedOptions.length, portal]);

  // Portal menus escape modal & container overflow while staying anchored to their field
  useLayoutEffect(() => {
    if (!isOpen || !portal) return;
    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [isOpen, portal, updateMenuPosition]);

  // Auto-scroll highlighted option into view
  useEffect(() => {
    if (isOpen && menuRef.current && highlightedIndex >= 0) {
      const optionEl = menuRef.current.children[highlightedIndex];
      if (optionEl && typeof optionEl.scrollIntoView === 'function') {
        // Scroll only the options list; opening a dropdown must not move the page.
        const menu = menuRef.current;
        const top = optionEl.offsetTop;
        const bottom = top + optionEl.offsetHeight;
        if (top < menu.scrollTop) menu.scrollTop = top;
        else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
      }
    }
  }, [highlightedIndex, isOpen]);

  // Close on outside pointer click
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
        hasKeyboardNavigatedRef.current = false;
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen]);

  // Handle selection of an option
  const handleSelect = useCallback(
    (option) => {
      if (!option || option.disabled) return;
      if (multiple) {
        const isCurrentlySelected = selectedValues.some(
          (v) =>
            String(v).toLowerCase() === String(option.value).toLowerCase() ||
            String(v).toLowerCase() === String(option.label).toLowerCase()
        );
        const nextValues = isCurrentlySelected
          ? selectedValues.filter(
              (v) =>
                String(v).toLowerCase() !== String(option.value).toLowerCase() &&
                String(v).toLowerCase() !== String(option.label).toLowerCase()
            )
          : [...selectedValues, option.value];

        if (onChange) {
          onChange(nextValues, option.raw);
          if (name) {
            onChange({ target: { name, value: nextValues } }, option.raw);
          }
        }
        return;
      }

      setIsOpen(false);
      setHighlightedIndex(-1);
      hasKeyboardNavigatedRef.current = false;
      if (onChange) {
        onChange(option.value, option.raw);
        if (name) {
          onChange({ target: { name, value: option.value } }, option.raw);
        }
      }
    },
    [multiple, selectedValues, onChange, name]
  );

  // Type-ahead quick search
  const handleTypeahead = (char) => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchStringRef.current += char.toLowerCase();
    searchTimeoutRef.current = setTimeout(() => {
      searchStringRef.current = '';
    }, 600);

    const query = searchStringRef.current;
    let matchIdx = normalizedOptions.findIndex(
      (opt) => !opt.disabled && opt.label.toLowerCase().startsWith(query)
    );
    if (matchIdx < 0) {
      matchIdx = normalizedOptions.findIndex(
        (opt) => !opt.disabled && opt.label.toLowerCase().includes(query)
      );
    }
    if (matchIdx >= 0) {
      setHighlightedIndex(matchIdx);
      hasKeyboardNavigatedRef.current = true;
      if (!isOpen) setIsOpen(true);
    }
  };

  // Keyboard navigation within dropdown
  const handleKeyDown = (e) => {
    if (disabled) return;

    // When dropdown is CLOSED:
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        if (portal) {
          updateMenuPosition();
        }
        setIsOpen(true);
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        handleTypeahead(e.key);
        return;
      }
      return;
    }

    // When dropdown is OPEN:
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      hasKeyboardNavigatedRef.current = true;
      setHighlightedIndex((prev) => {
        if (normalizedOptions.length === 0) return -1;
        let next = prev < 0 ? 0 : (prev + 1) % normalizedOptions.length;
        let count = 0;
        while (normalizedOptions[next]?.disabled && count < normalizedOptions.length) {
          next = (next + 1) % normalizedOptions.length;
          count++;
        }
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      hasKeyboardNavigatedRef.current = true;
      setHighlightedIndex((prev) => {
        if (normalizedOptions.length === 0) return -1;
        let next = prev <= 0 ? normalizedOptions.length - 1 : prev - 1;
        let count = 0;
        while (normalizedOptions[next]?.disabled && count < normalizedOptions.length) {
          next = next <= 0 ? normalizedOptions.length - 1 : next - 1;
          count++;
        }
        return next;
      });
    } else if (e.key === 'Home') {
      e.preventDefault();
      hasKeyboardNavigatedRef.current = true;
      const firstIdx = normalizedOptions.findIndex((opt) => !opt.disabled);
      if (firstIdx >= 0) setHighlightedIndex(firstIdx);
    } else if (e.key === 'End') {
      e.preventDefault();
      hasKeyboardNavigatedRef.current = true;
      for (let i = normalizedOptions.length - 1; i >= 0; i--) {
        if (!normalizedOptions[i].disabled) {
          setHighlightedIndex(i);
          break;
        }
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < normalizedOptions.length) {
        handleSelect(normalizedOptions[highlightedIndex]);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setHighlightedIndex(-1);
      hasKeyboardNavigatedRef.current = false;
      buttonRef.current?.focus();
    } else if (e.key === 'Tab') {
      // User is tabbing to next or previous form control
      // If user actively navigated to an option with arrow keys or typing, select it
      if (
        hasKeyboardNavigatedRef.current &&
        highlightedIndex >= 0 &&
        highlightedIndex < normalizedOptions.length &&
        !normalizedOptions[highlightedIndex]?.disabled
      ) {
        handleSelect(normalizedOptions[highlightedIndex]);
      }
      setIsOpen(false);
      setHighlightedIndex(-1);
      hasKeyboardNavigatedRef.current = false;
      // Do not preventDefault: browser naturally advances focus to next element!
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      handleTypeahead(e.key);
    }
  };

  // Focus handler: Opens dropdown when focused via keyboard Tab
  const handleFocus = () => {
    if (disabled) return;
    // If focus was triggered by a mouse click, do not auto-open here; onClick handles it
    if (isPointerDownRef.current) return;

    // Focused via keyboard (Tab / Shift+Tab) -> automatically open dropdown list!
    if (portal) {
      updateMenuPosition();
    }
    setIsOpen(true);
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
  };

  // Blur handler: When focus leaves the dropdown container, cleanly close it
  const handleBlur = (e) => {
    if (
      e.relatedTarget &&
      (containerRef.current?.contains(e.relatedTarget) || menuRef.current?.contains(e.relatedTarget))
    ) {
      return;
    }
    // If relatedTarget is null (e.g. pointer click on menu item or document),
    // let pointerdown listener handle outside clicks so option selection clicks are not cancelled
    if (!e.relatedTarget) {
      return;
    }
    setIsOpen(false);
    setHighlightedIndex(-1);
    hasKeyboardNavigatedRef.current = false;
  };

  // Button click toggle
  const handleClick = () => {
    if (disabled) return;
    isPointerDownRef.current = false;
    setIsOpen((prev) => {
      const willOpen = !prev;
      if (willOpen) {
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
        if (portal) {
          updateMenuPosition();
        }
      }
      return willOpen;
    });
  };

  // Size styling tokens - Default is standard field height h-11 matching luxury inputs
  const sizeMap = {
    sm: {
      button: 'h-9 px-3 text-xs rounded-xl gap-1.5 font-sans',
      icon: 'w-3.5 h-3.5 text-[#9c7a4b]',
      option: 'py-2 px-3.5 text-xs font-sans',
      menu: 'p-0 rounded-xl',
    },
    field: {
      button: 'h-[42px] px-3.5 text-xs sm:text-[13px] rounded-xl gap-2 font-sans font-normal',
      icon: 'w-4 h-4 text-[#9c7a4b]',
      option: 'py-2.5 px-3.5 sm:px-4 text-xs sm:text-[13px] font-sans font-normal',
      menu: 'p-0 rounded-xl',
    },
    md: {
      button: 'h-[42px] px-3.5 text-xs sm:text-[13px] rounded-xl gap-2 font-sans font-normal',
      icon: 'w-4 h-4 text-[#9c7a4b]',
      option: 'py-2.5 px-3.5 sm:px-4 text-xs sm:text-[13px] font-sans font-normal',
      menu: 'p-0 rounded-xl',
    },
    lg: {
      button: 'h-11 px-4 text-sm rounded-xl gap-2.5 font-sans font-normal',
      icon: 'w-4 h-4 text-[#9c7a4b]',
      option: 'py-2.5 px-4 text-sm font-sans font-normal',
      menu: 'p-0 rounded-xl',
    },
  };
  const sizeStyles = sizeMap[size] || sizeMap.field;

  let resolvedButtonClass = sizeStyles.button;
  if (buttonClassName) {
    if (/\bh-\S+/.test(buttonClassName)) {
      resolvedButtonClass = resolvedButtonClass.replace(/\bh-\S+/g, '');
    }
    if (/\bpx-\S+/.test(buttonClassName)) {
      resolvedButtonClass = resolvedButtonClass.replace(/\bpx-\S+/g, '');
    }
    if (/\brounded-\S+/.test(buttonClassName)) {
      resolvedButtonClass = resolvedButtonClass.replace(/\brounded-\S+/g, '');
    }
    if (/\bgap-\S+/.test(buttonClassName)) {
      resolvedButtonClass = resolvedButtonClass.replace(/\bgap-\S+/g, '');
    }
  }

  // Variant styling tokens
  const variantStyles = {
    default:
      'bg-white border border-[#d6cfc2] hover:border-[#bdae99] focus:border-[var(--theme-primary,#9c7a4b)] focus:ring-2 focus:ring-[var(--theme-primary,#9c7a4b)]/20 shadow-2xs text-stone-900',
    input:
      'bg-white border border-[#d6cfc2] hover:border-[#bdae99] focus:border-[var(--theme-primary,#9c7a4b)] focus:ring-2 focus:ring-[var(--theme-primary,#9c7a4b)]/20 shadow-2xs text-stone-900',
    minimal:
      'bg-transparent border border-transparent hover:border-[var(--theme-primary,#9c7a4b)] focus:border-[var(--theme-primary,#9c7a4b)] text-stone-800',
    inline:
      'bg-stone-50/80 border border-stone-200 hover:border-[var(--theme-primary,#9c7a4b)] text-stone-800',
  }[variant] || variantStyles.default;

  return (
    <div
      className={`relative inline-block w-full text-left font-sans ${className}`}
      ref={containerRef}
      onBlur={handleBlur}
    >
      {/* Optional Top Label */}
      {label && (
        <label
          htmlFor={dropdownId}
          className="block text-[11px] font-bold tracking-wider text-stone-400 uppercase mb-2 select-none"
        >
          {required && <span className="text-rose-500 mr-1">*</span>}
          {label}
        </label>
      )}

      {/* Dropdown Trigger Button */}
      <button
        ref={buttonRef}
        id={dropdownId}
        type="button"
        disabled={disabled}
        onPointerDown={() => {
          isPointerDownRef.current = true;
        }}
        onClick={handleClick}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${dropdownId}-menu`}
        aria-activedescendant={
          isOpen && highlightedIndex >= 0 ? `${dropdownId}-opt-${highlightedIndex}` : undefined
        }
        className={`w-full flex items-center justify-between text-left font-medium ${animate ? 'transition-all duration-150' : ''} outline-none cursor-pointer ${
          resolvedButtonClass
        } ${variantStyles} ${
          isOpen ? 'border-[#8b6f4e] ring-2 ring-[#8b6f4e]/20' : ''
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-stone-100/60' : ''} ${buttonClassName}`}
        style={isOpen ? { borderColor: 'var(--theme-primary)' } : undefined}
      >
        <span className="flex items-center gap-2 truncate">
          {prefixIcon && <span className="shrink-0 text-stone-400">{renderDropdownIcon(prefixIcon, sizeStyles.icon || 'w-4 h-4')}</span>}
          {multiple && selectedOptions.length > 0 && selectedOptions.some((o) => o.image) ? (
            <div className="flex items-center -space-x-1.5 shrink-0">
              {selectedOptions.filter((o) => o.image).slice(0, 3).map((o, idx) => (
                <img
                  key={idx}
                  src={o.image}
                  alt=""
                  className="w-5 h-5 rounded-full object-cover border border-white shadow-2xs shrink-0"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ))}
            </div>
          ) : !multiple && selectedOption?.image && !prefixIcon ? (
            <img
              src={selectedOption.image}
              alt=""
              className="w-5 h-5 rounded-full object-cover border border-stone-200 shrink-0"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          ) : selectedOption?.icon && !prefixIcon ? (
            <span className="shrink-0 text-stone-500">{renderDropdownIcon(selectedOption.icon, sizeStyles.icon || 'w-4 h-4')}</span>
          ) : null}
          <span
            className={`truncate ${
              !hasSelection ? 'text-stone-400 font-normal' : 'text-stone-900 font-medium'
            }`}
          >
            {displayText}
          </span>
        </span>

        {/* Animated Chevron Icon */}
        <HiOutlineChevronDown
          className={`${sizeStyles.icon} text-stone-400 ${animate ? 'transition-transform duration-200' : ''} shrink-0 ml-2 ${
            isOpen ? 'rotate-180 text-[#8b6f4e]' : ''
          }`}
          style={isOpen ? { color: 'var(--theme-primary)' } : undefined}
        />
      </button>

      {/* Floating Options Menu */}
      {isOpen && (
        <MenuLayer enabled={portal}>
        <div
          style={portal ? { ...menuPosition, visibility: menuPosition.left !== undefined ? 'visible' : 'hidden' } : undefined}
          ref={menuRef}
          id={`${dropdownId}-menu`}
          role="listbox"
          tabIndex={-1}
          onMouseDown={(e) => {
            // Prevent trigger button from blurring when clicking options, while allowing search input & scrollbar interaction
            if (e.target !== menuRef.current && e.target.tagName !== 'INPUT') {
              e.preventDefault();
            }
          }}
          className={`${
            portal ? 'fixed' : 'absolute left-0 w-full z-50'
          } bg-white border border-[#e8ded3] rounded-xl shadow-[0_16px_40px_rgba(40,30,20,0.08)] overflow-y-auto overscroll-contain max-h-64 py-0 ${animate ? 'transition-all animate-fadeIn' : ''} ${
            sizeStyles.menu
          } ${
            !portal
              ? dropUp
                ? 'bottom-full mb-2 origin-bottom'
                : 'top-full mt-2 origin-top'
              : dropUp
              ? 'origin-bottom'
              : 'origin-top'
          } ${menuClassName}`}>
          {(() => {
            const totalSelectableCount = normalizedOptions.filter((opt) => !opt.isHeader && !opt.disabled).length;
            const filteredSelectableCount = filteredOptions.filter((opt) => !opt.isHeader && !opt.disabled).length;
            const isSearching = Boolean(searchable && searchQuery.trim());
            const countBadgeText = isSearching
              ? `${filteredSelectableCount} / ${totalSelectableCount}`
              : `${totalSelectableCount} total`;

            return (
              <>
                {searchable ? (
                  <div className="sticky top-0 z-20 p-2 border-b border-stone-100 bg-stone-50">
                    <div className="relative flex items-center gap-2">
                      <div className="relative flex-1 flex items-center min-w-0">
                        <HiOutlineSearch className="absolute left-2.5 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={searchPlaceholder}
                          onClick={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.stopPropagation();
                              setIsOpen(false);
                              buttonRef.current?.focus();
                            }
                          }}
                          className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#8b6f4e]"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSearchQuery('');
                              searchInputRef.current?.focus();
                            }}
                            className="absolute right-2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
                          >
                            <HiOutlineX className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {totalSelectableCount > 0 && (
                        <span
                          className="px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0"
                          style={{
                            backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.12)',
                            color: 'var(--theme-primary, #8b6f4e)',
                          }}
                        >
                          {countBadgeText}
                        </span>
                      )}
                    </div>
                  </div>
                ) : totalSelectableCount > 0 ? (
                  <div className="sticky top-0 z-20 flex items-center justify-between px-3.5 py-1.5 border-b border-stone-100 bg-stone-50 text-[10.5px] font-semibold text-stone-500 select-none">
                    <span>
                      {multiple
                        ? `${selectedOptions.length} of ${totalSelectableCount} selected`
                        : 'Select option'}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap"
                      style={{
                        backgroundColor: 'rgba(var(--theme-primary-rgb, 139, 111, 78), 0.12)',
                        color: 'var(--theme-primary, #8b6f4e)',
                      }}
                    >
                      {countBadgeText}
                    </span>
                  </div>
                ) : null}
              </>
            );
          })()}
          {filteredOptions.length === 0 ? (
            <div className="py-3.5 px-5 text-xs text-stone-400 text-center italic">
              {searchable && searchQuery.trim() ? 'No matching options' : 'No options available'}
            </div>
          ) : (
            <>
            {filteredOptions.map((opt, idx) => {
              if (opt.isHeader) {
                return (
                  <div
                    key={`header-${opt.value || idx}`}
                    className="px-3 py-1.5 text-[10px] font-bold text-stone-400 uppercase tracking-wider bg-stone-50/90 border-y border-stone-100 first:border-t-0 select-none"
                  >
                    {opt.label}
                  </div>
                );
              }

              const isSelected = multiple
                ? selectedValues.some(
                    (val) =>
                      String(val).toLowerCase() === String(opt.value).toLowerCase() ||
                      String(val).toLowerCase() === String(opt.label).toLowerCase()
                  )
                : String(opt.value) === String(value) ||
                  (value && String(opt.label).toLowerCase() === String(value).toLowerCase());
              const isHighlighted = highlightedIndex === idx;

              if (renderOption) {
                return (
                  <div
                    key={String(opt.value)}
                    id={`${dropdownId}-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(opt)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className="cursor-pointer"
                  >
                    {renderOption(opt, isSelected, isHighlighted)}
                  </div>
                );
              }

              return (
                <button
                  key={String(opt.value)}
                  id={`${dropdownId}-opt-${idx}`}
                  type="button"
                  tabIndex={-1}
                  disabled={opt.disabled}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(opt)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`w-full relative flex items-center justify-between text-left transition-colors duration-150 cursor-pointer ${
                    sizeStyles.option
                  } ${
                    isSelected
                      ? 'font-medium'
                      : isHighlighted
                      ? 'bg-stone-50 text-stone-900 font-normal'
                      : 'text-stone-800 bg-white font-normal hover:bg-stone-50'
                  } ${opt.disabled ? 'opacity-40 cursor-not-allowed hover:bg-transparent' : ''}`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'rgba(var(--theme-primary-rgb, 156, 122, 75), 0.12)',
                          color: 'var(--theme-primary, #8b6f4e)',
                        }
                      : isHighlighted
                      ? {
                          backgroundColor: 'rgba(var(--theme-primary-rgb, 156, 122, 75), 0.05)',
                        }
                      : undefined
                  }
                >
                  {/* Left Accent Bar on Selected Item (Uses User Selected Theme Color) */}
                  {isSelected && (
                    <span
                      className="absolute left-0 inset-y-0 w-1.5 rounded-r-xs bg-[var(--theme-primary,#9c7a4b)]"
                      style={{ backgroundColor: 'var(--theme-primary, #9c7a4b)' }}
                    />
                  )}

                  <div className={`flex items-center gap-2.5 ${autoMenuWidth ? 'min-w-0' : 'truncate'}`}>
                    {multiple && (
                      <span
                        className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors shrink-0 ${
                          isSelected
                            ? 'border-[var(--theme-primary,#8b6f4e)] bg-[var(--theme-primary,#8b6f4e)] text-white'
                            : 'border-stone-300 bg-white'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected && <HiOutlineCheck className="w-3 h-3 stroke-[3]" />}
                      </span>
                    )}
                    {opt.image ? (
                      <img
                        src={opt.image}
                        alt=""
                        className="w-5 h-5 rounded-full object-cover border border-stone-200/90 shadow-2xs shrink-0"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : opt.icon ? (
                      <span className="shrink-0 text-stone-400 group-hover:text-stone-600">{renderDropdownIcon(opt.icon, sizeStyles.icon || 'w-4 h-4')}</span>
                    ) : null}
                    <span className={autoMenuWidth ? 'whitespace-normal break-words leading-snug' : 'truncate'}>{opt.label}</span>
                    {opt.sublabel && (
                      <span className={`text-[11px] text-stone-400 font-normal ${autoMenuWidth ? 'whitespace-normal break-words' : 'truncate'}`}>
                        {opt.sublabel}
                      </span>
                    )}
                  </div>
                  {opt.badge && (
                    <span className={`text-[9.5px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ml-2 ${
                      opt.badge === 'Collection'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-[#faf5ee] text-[#8b6f4e] border-[#e8d8c0]'
                    }`}>
                      {opt.badge}
                    </span>
                  )}
                </button>
              );
            })}
            {multiple && normalizedOptions.length > 0 && (
              <div className="flex items-center justify-between border-t border-stone-100 px-3.5 py-2 text-xs text-stone-500 bg-stone-50 sticky bottom-0 z-20">
                <span>{selectedOptions.length} selected</span>
                {selectedOptions.length > 0 && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange?.([], null);
                      if (name) {
                        onChange?.({ target: { name, value: [] } }, null);
                      }
                    }}
                    className="text-[var(--theme-primary,#8b6f4e)] font-semibold hover:underline cursor-pointer text-[11px]"
                  >
                    Clear all
                  </button>
                )}
              </div>
            )}
            </>
          )}
        </div>
        </MenuLayer>
      )}
    </div>
  );
}
