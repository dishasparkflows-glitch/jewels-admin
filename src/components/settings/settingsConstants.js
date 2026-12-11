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

export const DEFAULT_HEADER_FOOTER_COLORS = {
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
};

export const normalizeThemeColors = (colors = {}) =>
  Object.fromEntries(
    Object.entries(DEFAULT_HEADER_FOOTER_COLORS).map(([key, fallback]) => [
      key,
      colors[key] || fallback,
    ])
  );

export const THEME_COLOR_SECTIONS = [
  {
    key: 'topBar',
    title: 'Top Announcement Bar',
    resetTitle: 'Reset top bar colors to default',
    bgKey: 'topBarBgColor',
    textKey: 'topBarTextColor',
  },
  {
    key: 'header',
    title: 'Main Header',
    resetTitle: 'Reset main header colors to default',
    bgKey: 'headerBgColor',
    textKey: 'headerTextColor',
  },
  {
    key: 'nav',
    title: 'Category Nav Bar',
    resetTitle: 'Reset category nav bar colors to default',
    bgKey: 'navBgColor',
    textKey: 'navTextColor',
  },
  {
    key: 'megaMenu',
    title: 'Mega Menu Dropdown',
    resetTitle: 'Reset mega menu dropdown colors to default',
    bgKey: 'megaMenuBgColor',
    textKey: 'megaMenuTextColor',
  },
  {
    key: 'coupon',
    title: 'Coupon Banner Strip',
    resetTitle: 'Reset coupon banner colors to default',
    bgKey: 'couponBgColor',
    textKey: 'couponTextColor',
  },
  {
    key: 'footer',
    title: 'Footer Section',
    resetTitle: 'Reset footer colors to default',
    bgKey: 'footerBgColor',
    textKey: 'footerTextColor',
  },
];

export const BRAND_VISION_FONT_OPTIONS = [
  // Calligraphy & Script
  { value: 'adelia', label: 'Adelia Script (Calligraphy)', category: 'Script', css: "'Adelia', 'Great Vibes', cursive" },
  { value: 'great-vibes', label: 'Great Vibes (Script)', category: 'Script', css: "'Great Vibes', cursive" },
  { value: 'alex-brush', label: 'Alex Brush (Signature)', category: 'Script', css: "'Alex Brush', cursive" },
  { value: 'allura', label: 'Allura (Calligraphy)', category: 'Script', css: "'Allura', cursive" },
  { value: 'parisienne', label: 'Parisienne (Script)', category: 'Script', css: "'Parisienne', cursive" },
  { value: 'sacramento', label: 'Sacramento (Monoline Script)', category: 'Script', css: "'Sacramento', cursive" },
  { value: 'pinyon-script', label: 'Pinyon Script (Formal)', category: 'Script', css: "'Pinyon Script', cursive" },
  { value: 'dancing-script', label: 'Dancing Script (Handwritten)', category: 'Script', css: "'Dancing Script', cursive" },
  { value: 'pacifico', label: 'Pacifico (Brush Script)', category: 'Script', css: "'Pacifico', cursive" },
  { value: 'satisfy', label: 'Satisfy (Brush)', category: 'Script', css: "'Satisfy', cursive" },
  { value: 'tangerine', label: 'Tangerine (Calligraphic)', category: 'Script', css: "'Tangerine', cursive" },

  // Luxury & Editorial Serif
  { value: 'playfair', label: 'Playfair Display (Serif)', category: 'Serif', css: "'Playfair Display', Georgia, serif" },
  { value: 'cormorant', label: 'Cormorant Garamond (Editorial)', category: 'Serif', css: "'Cormorant Garamond', Georgia, serif" },
  { value: 'cinzel', label: 'Cinzel (Classic Serif)', category: 'Serif', css: "'Cinzel', Georgia, serif" },
  { value: 'cinzel-decorative', label: 'Cinzel Decorative (Ornate)', category: 'Serif', css: "'Cinzel Decorative', Georgia, serif" },
  { value: 'bodoni-moda', label: 'Bodoni Moda (High Fashion)', category: 'Serif', css: "'Bodoni Moda', Georgia, serif" },
  { value: 'dm-serif', label: 'DM Serif Display (Editorial)', category: 'Serif', css: "'DM Serif Display', Georgia, serif" },
  { value: 'eb-garamond', label: 'EB Garamond (Timeless Serif)', category: 'Serif', css: "'EB Garamond', Georgia, serif" },
  { value: 'lora', label: 'Lora (Contemporary Serif)', category: 'Serif', css: "'Lora', Georgia, serif" },
  { value: 'merriweather', label: 'Merriweather (Classic Serif)', category: 'Serif', css: "'Merriweather', Georgia, serif" },
  { value: 'libre-baskerville', label: 'Libre Baskerville (Book Serif)', category: 'Serif', css: "'Libre Baskerville', Georgia, serif" },
  { value: 'prata', label: 'Prata (High Contrast)', category: 'Serif', css: "'Prata', Georgia, serif" },
  { value: 'marcellus', label: 'Marcellus (Roman Serif)', category: 'Serif', css: "'Marcellus', Georgia, serif" },
  { value: 'unna', label: 'Unna (Crisp Serif)', category: 'Serif', css: "'Unna', Georgia, serif" },
  { value: 'italiana', label: 'Italiana (Italian Luxury)', category: 'Serif', css: "'Italiana', Georgia, serif" },

  // Modern Minimal & Geometric Sans-Serif
  { value: 'poppins', label: 'Poppins (Modern Sans)', category: 'Sans', css: "'Poppins', sans-serif" },
  { value: 'montserrat', label: 'Montserrat (Geometric)', category: 'Sans', css: "'Montserrat', sans-serif" },
  { value: 'tenor', label: 'Tenor Sans (Minimal)', category: 'Sans', css: "'Tenor Sans', 'Playfair Display', sans-serif" },
  { value: 'mulish', label: 'Mulish (Clean Body)', category: 'Sans', css: "'Mulish', 'Poppins', sans-serif" },
  { value: 'plus-jakarta', label: 'Plus Jakarta Sans (UI Sans)', category: 'Sans', css: "'Plus Jakarta Sans', sans-serif" },
  { value: 'inter', label: 'Inter (Neutral Sans)', category: 'Sans', css: "'Inter', sans-serif" },
  { value: 'lato', label: 'Lato (Warm Sans)', category: 'Sans', css: "'Lato', sans-serif" },
  { value: 'raleway', label: 'Raleway (Thin Elegance)', category: 'Sans', css: "'Raleway', sans-serif" },
  { value: 'jost', label: 'Jost (Futura Geometric)', category: 'Sans', css: "'Jost', sans-serif" },
  { value: 'dm-sans', label: 'DM Sans (Modern Clean)', category: 'Sans', css: "'DM Sans', sans-serif" },
  { value: 'josefin', label: 'Josefin Sans (Art Deco)', category: 'Sans', css: "'Josefin Sans', sans-serif" },
  { value: 'nunito', label: 'Nunito Sans (Soft Rounded)', category: 'Sans', css: "'Nunito Sans', sans-serif" },
  { value: 'open-sans', label: 'Open Sans (Humanist)', category: 'Sans', css: "'Open Sans', sans-serif" },
  { value: 'roboto', label: 'Roboto (Clean Sans)', category: 'Sans', css: "'Roboto', sans-serif" },
  { value: 'oswald', label: 'Oswald (Condensed Display)', category: 'Display', css: "'Oswald', sans-serif" },

  // Storefront Default
  { value: 'inherit', label: 'Storefront Default Font', category: 'Default', css: "'Poppins', 'Inter', system-ui, sans-serif" },
];

export const BRAND_VISION_FONT_MAP = Object.fromEntries(
  BRAND_VISION_FONT_OPTIONS.map((opt) => [opt.value, opt.css])
);

export const DEFAULT_BRAND_VISION = {
  isEnabled: true,
  showOnAllTemplates: false,
  title: 'Your Vision. Our Craftsmanship',
  description:
    'At Ouros Jewels, We Offer Beautifully Crafted Fine Jewelry That Blends Timeless Elegance With Modern Sophistication. Each Piece Is Designed With Care To Mark Life\u2019s Special Occasions And Become Part Of Your Story.',
  titleStyle: {
    fontFamily: 'adelia',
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
  fontFamily: BRAND_VISION_FONT_MAP[raw?.fontFamily] ? raw.fontFamily : fallback.fontFamily,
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

export const buildBrandVisionInlineStyle = (styleCfg = {}, fallback = {}, isMobile = false) => {
  const merged = { ...fallback, ...styleCfg };
  const fontSizeNum = Number(merged.fontSize) || fallback.fontSize || 16;
  const resolvedSize = isMobile
    ? Math.max(11, Math.round(fontSizeNum * 0.68))
    : fontSizeNum;
  return {
    fontFamily: BRAND_VISION_FONT_MAP[merged.fontFamily] || undefined,
    fontSize: `${resolvedSize}px`,
    fontWeight: merged.fontWeight || '400',
    fontStyle: merged.fontStyle || 'normal',
    textAlign: merged.textAlign || 'center',
    textTransform: merged.textTransform || 'none',
    color: merged.color || fallback.color,
    letterSpacing: `${Number(merged.letterSpacing ?? fallback.letterSpacing ?? 0)}px`,
    lineHeight: String(merged.lineHeight ?? fallback.lineHeight ?? 1.5),
  };
};
