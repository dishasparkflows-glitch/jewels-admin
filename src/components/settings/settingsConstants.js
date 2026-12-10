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
