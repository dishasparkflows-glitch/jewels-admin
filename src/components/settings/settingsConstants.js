export const FOOTER_LINK_COLUMNS = [
  { key: 'brand', label: 'Explore / Brand Links', description: 'Main discovery links (e.g., All Jewellery, Bespoke Design Studio, Store Locator).' },
  { key: 'support', label: 'Customer Care / Support', description: 'Service & support links (e.g., Book An Appointment, Lifetime Exchange, Diamond Care).' },
  { key: 'policies', label: 'Our Policies & Legal', description: 'Policy & legal links (e.g., Privacy Policy, Terms & Conditions, Shipping Policy).' },
];

export const DEFAULT_FOOTER_LINKS_PRESETS = {
  brand: [
    { name: 'All Jewellery', path: '/shop', status: 'active' },
    { name: 'Bespoke Design Studio', path: '/custom-design', status: 'active' },
    { name: 'Locate Our Store', path: '/stores', status: 'active' },
    { name: 'Gift Ideas', path: '/shop?tag=gifts', status: 'active' },
  ],
  support: [
    { name: 'Contact Us', path: '/contact-us', status: 'active' },
    { name: 'Book An Appointment', path: '/stores', status: 'active' },
    { name: 'Certified Diamond Care', path: '/shop', status: 'active' },
    { name: 'Lifetime Exchange & Buyback', path: '/shop', status: 'active' },
    { name: 'Insured Pan-India Delivery', path: '/shop', status: 'active' },
  ],
  policies: [
    { name: 'Privacy Policy', path: '/shop', status: 'active' },
    { name: 'Terms & Conditions', path: '/shop', status: 'active' },
    { name: 'Shipping & Return Policy', path: '/shop', status: 'active' },
    { name: 'IGI & BIS Certification', path: '/shop', status: 'active' },
  ],
};

export const DEFAULT_FOOTER_CONFIG = {
  brandTitle: 'Explore',
  supportTitle: 'Customer Care',
  categoriesTitle: 'Categories',
  policiesTitle: 'Our Policies',
  tagline: 'Fine lab-grown & natural diamond jewellery crafted with ethical precision.',
  showCategories: true,
  showContactInfo: true,
  showSocialLinks: true,
  showNewsletter: true,
  showAppLinks: true,
  showPaymentBadges: true,
  copyrightText: '',
};

export const normalizeFooterConfigState = (config = {}) => ({
  brandTitle: config?.brandTitle ?? DEFAULT_FOOTER_CONFIG.brandTitle,
  supportTitle: config?.supportTitle ?? DEFAULT_FOOTER_CONFIG.supportTitle,
  categoriesTitle: config?.categoriesTitle ?? DEFAULT_FOOTER_CONFIG.categoriesTitle,
  policiesTitle: config?.policiesTitle ?? DEFAULT_FOOTER_CONFIG.policiesTitle,
  tagline: config?.tagline ?? DEFAULT_FOOTER_CONFIG.tagline,
  showCategories: config?.showCategories !== false,
  showContactInfo: config?.showContactInfo !== false,
  showSocialLinks: config?.showSocialLinks !== false,
  showNewsletter: config?.showNewsletter !== false,
  showAppLinks: config?.showAppLinks !== false,
  showPaymentBadges: config?.showPaymentBadges !== false,
  copyrightText: config?.copyrightText ?? '',
});

export const normalizeFooterLinkItems = (items) =>
  Array.isArray(items)
    ? items.map((item) => ({
        name: item?.name ?? '',
        path: item?.path ?? '',
        status: item?.status === 'inactive' ? 'inactive' : 'active',
      }))
    : [];

export const normalizeFooterLinksState = (footerLinks) => ({
  brand: normalizeFooterLinkItems(footerLinks?.brand),
  support: normalizeFooterLinkItems(footerLinks?.support),
  policies: normalizeFooterLinkItems(footerLinks?.policies),
});

export const FRONTEND_A_DEFAULT_COLORS = {
  topBarBgColor: '#201e1b',
  topBarTextColor: '#ffffff',
  headerBgColor: '#201e1b',
  headerTextColor: '#ffffff',
  navBgColor: '#201e1b',
  navTextColor: '#d6d3d1',
  megaMenuBgColor: '#1c1a19',
  megaMenuTextColor: '#e7e5e4',
  couponBgColor: '#201e1b',
  couponTextColor: '#ffffff',
  footerBgColor: '#0f0d0b',
  footerTextColor: '#c8b89e',
  homeBgColor: '#fbf9f5',
  homeTextColor: '#29251f',
  primaryAccentBgColor: '#8b6f4e',
  primaryAccentTextColor: '#ffffff',
  sectionBgColor: '#f4efe6',
  sectionTextColor: '#29251f',
};

export const FRONTEND_C_DEFAULT_COLORS = {
  topBarBgColor: '#2c2c54',
  topBarTextColor: '#f2f0fa',
  headerBgColor: '#ffffff',
  headerTextColor: '#2c2c54',
  navBgColor: '#faf9f9',
  navTextColor: '#3a3650',
  megaMenuBgColor: '#ffffff',
  megaMenuTextColor: '#2c2c54',
  couponBgColor: '#2c2c54',
  couponTextColor: '#ffffff',
  footerBgColor: '#1b1830',
  footerTextColor: '#d9d6eb',
  homeBgColor: '#ffffff',
  homeTextColor: '#121212',
  primaryAccentBgColor: '#2c2c54',
  primaryAccentTextColor: '#ffffff',
  sectionBgColor: '#faf9f9',
  sectionTextColor: '#2c2c54',
};

export const DEFAULT_HEADER_FOOTER_COLORS = FRONTEND_A_DEFAULT_COLORS;

export const isIndigoFrontendKey = (frontendKey = '') => {
  const k = String(frontendKey || '').trim().toLowerCase();
  return k === 'frontend-c' || k === 'frontend-b' || k.includes('indigo');
};

export const getFrontendDefaultColors = (frontendKey = 'frontend-a') =>
  isIndigoFrontendKey(frontendKey) ? { ...FRONTEND_C_DEFAULT_COLORS } : { ...FRONTEND_A_DEFAULT_COLORS };

export const isLegacyUntouchedThemeColors = (colors = {}) => {
  if (!colors || typeof colors !== 'object') return true;
  if (colors.homeBgColor || colors.primaryAccentBgColor || colors.sectionBgColor) return false;
  const legacyKeys = [
    'topBarBgColor',
    'topBarTextColor',
    'headerBgColor',
    'headerTextColor',
    'navBgColor',
    'navTextColor',
    'megaMenuBgColor',
    'megaMenuTextColor',
    'couponBgColor',
    'couponTextColor',
    'footerBgColor',
    'footerTextColor',
  ];
  return legacyKeys.every(
    (k) => !colors[k] || String(colors[k]).toLowerCase() === FRONTEND_A_DEFAULT_COLORS[k]
  );
};

export const normalizeThemeColors = (colors = {}, frontendKey = 'frontend-a') => {
  const defaults = getFrontendDefaultColors(frontendKey);
  if (isIndigoFrontendKey(frontendKey) && isLegacyUntouchedThemeColors(colors)) {
    return { ...defaults };
  }
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [key, colors[key] || fallback])
  );
};

export const COLOR_PALETTE_PRESETS = [
  {
    id: 'indigo-atelier',
    label: 'Midnight Indigo & Ivory',
    swatch: '#2c2c54',
    accent: '#faf9f9',
    colors: FRONTEND_C_DEFAULT_COLORS,
  },
  {
    id: 'warm-gold',
    label: 'Warm Heritage Gold',
    swatch: '#201e1b',
    accent: '#8b6f4e',
    colors: FRONTEND_A_DEFAULT_COLORS,
  },
  {
    id: 'royal-emerald',
    label: 'Royal Emerald',
    swatch: '#16423c',
    accent: '#e9efec',
    colors: {
      topBarBgColor: '#16423c',
      topBarTextColor: '#e9efec',
      headerBgColor: '#ffffff',
      headerTextColor: '#16423c',
      navBgColor: '#f4f8f6',
      navTextColor: '#16423c',
      megaMenuBgColor: '#ffffff',
      megaMenuTextColor: '#16423c',
      couponBgColor: '#16423c',
      couponTextColor: '#ffffff',
      footerBgColor: '#0f2b27',
      footerTextColor: '#d7e6e1',
      homeBgColor: '#ffffff',
      homeTextColor: '#14221f',
      primaryAccentBgColor: '#16423c',
      primaryAccentTextColor: '#ffffff',
      sectionBgColor: '#f4f8f6',
      sectionTextColor: '#16423c',
    },
  },
  {
    id: 'champagne-rose',
    label: 'Champagne Rose',
    swatch: '#6b3e4b',
    accent: '#f9f2f4',
    colors: {
      topBarBgColor: '#6b3e4b',
      topBarTextColor: '#fff7f9',
      headerBgColor: '#fffdfd',
      headerTextColor: '#5c313d',
      navBgColor: '#faf3f5',
      navTextColor: '#5c313d',
      megaMenuBgColor: '#ffffff',
      megaMenuTextColor: '#5c313d',
      couponBgColor: '#6b3e4b',
      couponTextColor: '#ffffff',
      footerBgColor: '#3f2029',
      footerTextColor: '#f2dfe5',
      homeBgColor: '#fffdfd',
      homeTextColor: '#2d1c21',
      primaryAccentBgColor: '#7a4453',
      primaryAccentTextColor: '#ffffff',
      sectionBgColor: '#faf3f5',
      sectionTextColor: '#5c313d',
    },
  },
  {
    id: 'obsidian-noir',
    label: 'Obsidian Noir',
    swatch: '#18181b',
    accent: '#d4af37',
    colors: {
      topBarBgColor: '#18181b',
      topBarTextColor: '#f4f4f5',
      headerBgColor: '#18181b',
      headerTextColor: '#fafafa',
      navBgColor: '#27272a',
      navTextColor: '#e4e4e7',
      megaMenuBgColor: '#18181b',
      megaMenuTextColor: '#f4f4f5',
      couponBgColor: '#a16207',
      couponTextColor: '#ffffff',
      footerBgColor: '#09090b',
      footerTextColor: '#d4d4d8',
      homeBgColor: '#fafaf9',
      homeTextColor: '#18181b',
      primaryAccentBgColor: '#a16207',
      primaryAccentTextColor: '#ffffff',
      sectionBgColor: '#f4f4f5',
      sectionTextColor: '#18181b',
    },
  },
];

export const THEME_COLOR_SECTIONS = [
  {
    key: 'homeSurface',
    group: 'home',
    title: 'Home Page Canvas',
    resetTitle: 'Reset home page background & text colors to default',
    bgKey: 'homeBgColor',
    textKey: 'homeTextColor',
    bgLabel: 'Page Background',
    textLabel: 'Primary Text',
  },
  {
    key: 'primaryAccent',
    group: 'home',
    title: 'Buttons & Primary Accent',
    resetTitle: 'Reset button & primary accent colors to default',
    bgKey: 'primaryAccentBgColor',
    textKey: 'primaryAccentTextColor',
    bgLabel: 'Button / Accent Color',
    textLabel: 'Button Text Color',
  },
  {
    key: 'sectionSurface',
    group: 'home',
    title: 'Home Sections & Cards',
    resetTitle: 'Reset section & card surface colors to default',
    bgKey: 'sectionBgColor',
    textKey: 'sectionTextColor',
    bgLabel: 'Section / Card Bg',
    textLabel: 'Section Heading Color',
  },
  {
    key: 'topBar',
    group: 'chrome',
    title: 'Top Announcement Bar',
    resetTitle: 'Reset top bar colors to default',
    bgKey: 'topBarBgColor',
    textKey: 'topBarTextColor',
  },
  {
    key: 'header',
    group: 'chrome',
    title: 'Main Header',
    resetTitle: 'Reset main header colors to default',
    bgKey: 'headerBgColor',
    textKey: 'headerTextColor',
  },
  {
    key: 'nav',
    group: 'chrome',
    title: 'Category Nav Bar',
    resetTitle: 'Reset category nav bar colors to default',
    bgKey: 'navBgColor',
    textKey: 'navTextColor',
  },
  {
    key: 'megaMenu',
    group: 'chrome',
    title: 'Mega Menu Dropdown',
    resetTitle: 'Reset mega menu dropdown colors to default',
    bgKey: 'megaMenuBgColor',
    textKey: 'megaMenuTextColor',
  },
  {
    key: 'coupon',
    group: 'chrome',
    title: 'Coupon Banner Strip',
    resetTitle: 'Reset coupon banner colors to default',
    bgKey: 'couponBgColor',
    textKey: 'couponTextColor',
  },
  {
    key: 'footer',
    group: 'chrome',
    title: 'Footer Section',
    resetTitle: 'Reset footer colors to default',
    bgKey: 'footerBgColor',
    textKey: 'footerTextColor',
  },
];

export const BRAND_VISION_LOCAL_FONTS = [
  {
    name: 'Adelia',
    category: 'handwriting',
    sane: 'adelia',
    cased: 'Adelia',
    variants: ['0,400'],
    isLocal: true,
  },
];

const IGNORED_FONT_FAMILIES = new Set([
  '',
  'inherit',
  'initial',
  'unset',
  'default',
  'sans-serif',
  'serif',
  'cursive',
  'monospace',
  'fantasy',
  'system-ui',
  '-apple-system',
  'georgia',
  'arial',
  'times new roman',
  'adelia',
]);

export const resolveBrandVisionFontCss = (fontFamily = '') => {
  const clean = typeof fontFamily === 'string' ? fontFamily.trim() : '';
  if (!clean || clean === 'inherit') return undefined;
  if (clean.toLowerCase() === 'adelia') return "'Adelia', 'Great Vibes', cursive";
  if (/[,']/g.test(clean)) return clean;
  return `'${clean}', sans-serif`;
};

export const extractBrandVisionGoogleFonts = (vision = {}) => {
  const names = new Set();
  const addCandidate = (raw) => {
    const clean = typeof raw === 'string' ? raw.replace(/['"]/g, '').split(',')[0].trim() : '';
    if (!clean || IGNORED_FONT_FAMILIES.has(clean.toLowerCase())) return;
    names.add(clean);
  };

  addCandidate(vision?.titleStyle?.fontFamily);
  addCandidate(vision?.descriptionStyle?.fontFamily);

  const html = `${vision?.title || ''} ${vision?.description || ''}`;
  const rx = /font-family\s*:\s*([^;"]+)/gi;
  let match;
  while ((match = rx.exec(html)) !== null) {
    addCandidate(match[1]);
  }

  return Array.from(names);
};

export const DEFAULT_BRAND_VISION = {
  isEnabled: true,
  showOnAllTemplates: false,
  title: 'Your Vision. Our Craftsmanship',
  description:
    'We Offer Beautifully Crafted Fine Jewelry That Blends Timeless Elegance With Modern Sophistication. Each Piece Is Designed With Care To Mark Life\u2019s Special Occasions And Become Part Of Your Story.',
  titleStyle: {
    fontFamily: 'Adelia',
    fontSize: 28,
    fontWeight: '400',
    fontStyle: 'normal',
    textAlign: 'center',
    textTransform: 'none',
    color: '#1a1a1a',
    letterSpacing: 0.5,
    lineHeight: 1.3,
  },
  descriptionStyle: {
    fontFamily: 'inherit',
    fontSize: 16,
    fontWeight: '400',
    fontStyle: 'normal',
    textAlign: 'center',
    textTransform: 'none',
    color: '#6D6D6D',
    letterSpacing: 0.3,
    lineHeight: 1.7,
  },
};

const normalizeVisionStyleBlock = (raw = {}, fallback = {}) => ({
  fontFamily:
    typeof raw?.fontFamily === 'string' && raw.fontFamily.trim()
      ? raw.fontFamily.trim()
      : fallback.fontFamily,
  fontSize: Number.isFinite(Number(raw?.fontSize)) ? Number(raw.fontSize) : fallback.fontSize,
  fontWeight: ['300', '400', '500', '600', '700'].includes(String(raw?.fontWeight))
    ? String(raw.fontWeight)
    : fallback.fontWeight,
  fontStyle: raw?.fontStyle === 'italic' ? 'italic' : 'normal',
  textAlign: ['left', 'center', 'right', 'justify'].includes(raw?.textAlign)
    ? raw.textAlign
    : fallback.textAlign,
  textTransform: ['none', 'uppercase', 'lowercase', 'capitalize'].includes(raw?.textTransform)
    ? raw.textTransform
    : fallback.textTransform,
  color: raw?.color || fallback.color,
  letterSpacing: Number.isFinite(Number(raw?.letterSpacing))
    ? Number(raw.letterSpacing)
    : fallback.letterSpacing,
  lineHeight: Number.isFinite(Number(raw?.lineHeight)) ? Number(raw.lineHeight) : fallback.lineHeight,
});

export const normalizeBrandVisionState = (raw = {}) => ({
  isEnabled: raw?.isEnabled !== false,
  showOnAllTemplates: raw?.showOnAllTemplates === true,
  title: typeof raw?.title === 'string' ? raw.title : DEFAULT_BRAND_VISION.title,
  description:
    typeof raw?.description === 'string' ? raw.description : DEFAULT_BRAND_VISION.description,
  titleStyle: normalizeVisionStyleBlock(raw?.titleStyle, DEFAULT_BRAND_VISION.titleStyle),
  descriptionStyle: normalizeVisionStyleBlock(
    raw?.descriptionStyle,
    DEFAULT_BRAND_VISION.descriptionStyle
  ),
});

export const buildBrandVisionInlineStyle = (styleCfg = {}, fallback = {}) => {
  const merged = { ...fallback, ...styleCfg };
  const fontSizeNum = Number(merged.fontSize) || fallback.fontSize || 16;
  return {
    fontFamily: resolveBrandVisionFontCss(merged.fontFamily),
    fontSize: `${fontSizeNum}px`,
    fontWeight: merged.fontWeight || '400',
    fontStyle: merged.fontStyle || 'normal',
    textAlign: merged.textAlign || 'center',
    textTransform: merged.textTransform || 'none',
    color: merged.color || fallback.color,
    letterSpacing: `${Number(merged.letterSpacing ?? fallback.letterSpacing ?? 0)}px`,
    lineHeight: String(merged.lineHeight ?? fallback.lineHeight ?? 1.5),
  };
};
