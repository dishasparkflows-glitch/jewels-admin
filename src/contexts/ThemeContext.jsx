import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { getMediaUrl } from '../utils/imageUrl';
import { getCachedOrFetch, setCachedData, clearRequestCache } from '../utils/requestCache';
import {
  DEFAULT_THEME,
  THEME_PRESETS,
  generateThemeFromHex,
  hexToRgb,
  buildDynamicThemeCss,
} from '../utils/themeUtils';

const ThemeContext = createContext(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const STORAGE_KEY = 'neirah_admin_portal_theme';
const COLOR_MODE_KEY = 'neirah_admin_color_mode';
const SIDEBAR_POS_KEY = 'neirah_admin_sidebar_position';
const SIDEBAR_OPEN_KEY = 'neirah_admin_sidebar_open';

export const ThemeProvider = ({ children }) => {
  const [colorMode, setColorModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(COLOR_MODE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'light';
  });

  const setColorMode = (modeOrFn) => {
    setColorModeState((prev) => {
      const next = typeof modeOrFn === 'function' ? modeOrFn(prev) : modeOrFn;
      const resolved = next === 'dark' ? 'dark' : 'light';
      try {
        localStorage.setItem(COLOR_MODE_KEY, resolved);
      } catch {
        // Ignore storage write errors
      }
      return resolved;
    });
  };

  const toggleColorMode = () => {
    setColorMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const root = document.documentElement;
    const isDark = colorMode === 'dark';
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
  }, [colorMode]);
  const [currentTheme, setCurrentTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.id === 'default') return DEFAULT_THEME;
        if (parsed.isCustom && parsed.primary) {
          return generateThemeFromHex(parsed.primary, parsed.name || 'Custom Theme');
        }
        const preset = THEME_PRESETS.find((p) => p.id === parsed.id);
        if (preset) return preset;
      }
    } catch {
      // Fallback
    }
    return DEFAULT_THEME;
  });

  // Sidebar Position: 'left' | 'right' | 'top'
  const [sidebarPosition, setSidebarPositionState] = useState(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_POS_KEY);
      if (saved === 'right' || saved === 'left' || saved === 'top') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'left';
  });

  // Sidebar Open (On/Off): boolean
  const [sidebarOpen, setSidebarOpenState] = useState(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_OPEN_KEY);
      if (saved !== null) return saved === 'true';
    } catch {
      // Ignore storage access errors
    }
    return true;
  });

  const [isMobileViewport, setIsMobileViewport] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const handleChange = () => {
      setIsMobileViewport(query.matches);
      setMobileSidebarOpen(false);
    };
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  // Brand name & logos from Settings (Business & Identity)
  const [storeSettings, setStoreSettings] = useState({});

  const applyStoreSettings = useCallback((settingsData) => {
    if (settingsData && typeof settingsData === 'object') {
      setCachedData('settings:main', settingsData);
      setStoreSettings(settingsData);
    }
  }, []);

  const refreshBrandSettings = useCallback(async ({ force = false } = {}) => {
    try {
      if (force) {
        clearRequestCache('settings:main');
      }
      const s = await getCachedOrFetch(
        'settings:main',
        async () => {
          const { data } = await api.get('/settings');
          return data?.data || {};
        },
        300_000
      );
      if (s && typeof s === 'object') {
        setStoreSettings(s);
      }
      return s;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    refreshBrandSettings();
  }, [refreshBrandSettings]);

  const companyName =
    String(storeSettings?.businessDetails?.companyName || storeSettings?.storeName || '').trim() ||
    'Jewels';
  const brandLogo = {
    desktop: getMediaUrl(storeSettings?.logoImage?.url),
    mobile: getMediaUrl(storeSettings?.mobileLogoImage?.url),
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = `${companyName} Admin | Fine Jewellery Portal`;
    }
  }, [companyName]);

  // Mobile drawer state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const setSidebarPosition = (pos) => {
    setSidebarPositionState((previous) => {
      const requested = typeof pos === 'function' ? pos(previous) : pos;
      if (requested === 'right' || requested === 'top' || requested === 'left') {
        return requested;
      }
      return 'left';
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_POS_KEY, sidebarPosition);
    } catch {
      // Ignore storage write errors
    }
  }, [sidebarPosition]);

  const toggleSidebarPosition = () => {
    setSidebarPosition((previous) => {
      if (previous === 'left') return 'right';
      if (previous === 'right') return 'top';
      return 'left';
    });
  };

  const setSidebarOpen = (valueOrFn) => {
    setSidebarOpenState((prev) => {
      const next = typeof valueOrFn === 'function' ? valueOrFn(prev) : Boolean(valueOrFn);
      try {
        localStorage.setItem(SIDEBAR_OPEN_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const toggleMobileSidebar = () => {
    setMobileSidebarOpen((prev) => !prev);
  };

  // Apply theme to CSS variables and dynamic overrides
  useEffect(() => {
    const root = document.documentElement;
    const rgb = hexToRgb(currentTheme.primary);

    // Set CSS custom properties on :root
    root.style.setProperty('--theme-primary', currentTheme.primary);
    root.style.setProperty('--theme-primary-hover', currentTheme.hover);
    root.style.setProperty('--theme-primary-dark', currentTheme.dark);
    root.style.setProperty('--theme-primary-light', currentTheme.light);
    root.style.setProperty('--theme-primary-soft', currentTheme.soft);
    root.style.setProperty('--theme-primary-row-hover', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.05)`);
    root.style.setProperty('--theme-primary-border', currentTheme.border);
    root.style.setProperty('--theme-primary-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
    root.style.setProperty(
      '--theme-sidebar-border',
      currentTheme.accent || currentTheme.primary
    );

    // Dynamic style tag
    let styleEl = document.getElementById('portal-dynamic-theme-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'portal-dynamic-theme-style';
      document.head.appendChild(styleEl);
    }

    if (currentTheme.isDefault) {
      styleEl.textContent = `
        :root {
          --theme-primary: ${DEFAULT_THEME.primary};
          --theme-primary-hover: ${DEFAULT_THEME.hover};
          --theme-primary-dark: ${DEFAULT_THEME.dark};
          --theme-primary-light: ${DEFAULT_THEME.light};
          --theme-primary-soft: ${DEFAULT_THEME.soft};
          --theme-primary-border: ${DEFAULT_THEME.border};
          --theme-primary-rgb: ${rgb.r}, ${rgb.g}, ${rgb.b};
          --theme-sidebar-border: ${DEFAULT_THEME.accent};
        }

        /* ─── Global Checkboxes & Radios ─── */
        input[type="checkbox"],
        input[type="radio"] {
          accent-color: var(--theme-primary) !important;
        }

        /* ─── Global On/Off Toggle Switches (User Selected Theme Color) ─── */
        button[role="switch"][aria-checked="true"],
        [role="switch"][aria-checked="true"],
        button[role="switch"].bg-emerald-500,
        button[role="switch"].bg-emerald-600,
        button[role="switch"].bg-green-500,
        button[role="switch"].bg-green-600,
        button[role="switch"][class*="bg-emerald-"],
        button[role="switch"][class*="bg-green-"],
        .toggle-switch-active,
        button:has(> span[class*="translate-x-3"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        button:has(> span[class*="translate-x-3.5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        button:has(> span[class*="translate-x-4"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        button:has(> span[class*="translate-x-4.5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        button:has(> span[class*="translate-x-5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        button:has(> span[class*="translate-x-6"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> span[class*="translate-x-3"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> span[class*="translate-x-3.5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> span[class*="translate-x-4"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> span[class*="translate-x-4.5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> span[class*="translate-x-5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> span[class*="translate-x-6"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> div[class*="translate-x-4"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> div[class*="translate-x-5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        div:has(> div[class*="translate-x-6"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        span:has(> span[class*="translate-x-4"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        span:has(> span[class*="translate-x-5"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        span:has(> span[class*="translate-x-6"]):not(.bg-stone-300):not(.bg-stone-200):not(.bg-stone-400),
        .peer:checked ~ div[class*="peer-checked:bg-"],
        .peer:checked + div[class*="peer-checked:bg-"],
        .peer:checked ~ [class*="peer-checked:bg-[#8b6f4e]"],
        .peer:checked ~ [class*="peer-checked:bg-[#8f6d43]"],
        .peer:checked ~ [class*="peer-checked:bg-[#8b6c3a]"],
        .peer:checked ~ [class*="peer-checked:bg-[#8c6d46]"],
        .peer:checked ~ [class*="peer-checked:bg-[#85583f]"],
        .peer:checked ~ [class*="peer-checked:bg-[#855836]"],
        [class*="peer-checked:bg-[#8b6f4e]"]:checked,
        [class*="peer-checked:bg-[#8c6d46]"]:checked,
        [class*="peer-checked:bg-[#85583f]"]:checked {
          background-color: var(--theme-primary) !important;
        }

        /* ─── SIDEBAR ACTIVE & HOVER (Default Bronze) ─── */
        #admin-sidebar .sidebar-item-active,
        #admin-sidebar a.sidebar-item-active,
        #admin-sidebar button.sidebar-item-active {
          background-color: rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.22) !important;
          color: ${DEFAULT_THEME.dark} !important;
          border-color: rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.38) !important;
          font-weight: 700 !important;
        }

        #admin-sidebar .sidebar-item-active svg {
          color: ${DEFAULT_THEME.primary} !important;
        }

        #admin-sidebar .sidebar-item-inactive:hover {
          background-color: rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.07) !important;
          color: ${DEFAULT_THEME.primary} !important;
        }

        #admin-sidebar .sidebar-item-inactive:hover svg {
          color: ${DEFAULT_THEME.primary} !important;
        }

        table tbody tr:has(td:not([colspan])):hover {
          background-color: var(--theme-primary-row-hover, rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.05)) !important;
        }
      `;
    } else {
      styleEl.textContent = buildDynamicThemeCss(currentTheme, rgb);
    }

    try {
      window.dispatchEvent(new CustomEvent('themeChanged', { detail: currentTheme }));
    } catch {
      // Ignore custom event dispatch errors
    }
  }, [currentTheme]);

  const selectTheme = (themeId) => {
    if (themeId === 'default' || !themeId) {
      setCurrentTheme(DEFAULT_THEME);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_THEME));
      return DEFAULT_THEME;
    }

    const preset = THEME_PRESETS.find((p) => p.id === themeId);
    if (preset) {
      setCurrentTheme(preset);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preset));
      return preset;
    }

    return currentTheme;
  };

  const selectCustomColor = (hex, name = 'Custom Tone') => {
    if (!hex) return;
    if (hex.toLowerCase() === DEFAULT_THEME.primary.toLowerCase()) {
      return selectTheme('default');
    }
    const customTheme = generateThemeFromHex(hex, name);
    setCurrentTheme(customTheme);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customTheme));
    return customTheme;
  };

  const resetToDefault = () => {
    setCurrentTheme(DEFAULT_THEME);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_THEME));
    return DEFAULT_THEME;
  };

  return (
    <ThemeContext.Provider
      value={{
        currentTheme,
        presets: THEME_PRESETS,
        defaultTheme: DEFAULT_THEME,
        selectTheme,
        selectCustomColor,
        resetToDefault,
        isDefault: currentTheme.isDefault,
        colorMode,
        isDarkMode: colorMode === 'dark',
        setColorMode,
        toggleColorMode,
        sidebarPosition,
        setSidebarPosition,
        toggleSidebarPosition,
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar,
        isMobileViewport,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        toggleMobileSidebar,
        storeSettings,
        companyName,
        brandLogo,
        refreshBrandSettings,
        applyStoreSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeContext;
