import {
  HiOutlineHome,
  HiOutlineShoppingBag,
  HiOutlineRefresh,
  HiOutlineCash,
  HiOutlineUserGroup,
  HiOutlineCalendar,
  HiOutlineSparkles,
  HiOutlineTag,
  HiOutlinePhotograph,
  HiOutlineEye,
  HiOutlineTicket,
  HiOutlineColorSwatch,
  HiOutlineCamera,
  HiOutlineTemplate,
  HiOutlineChatAlt2,
  HiOutlineCog,
  HiOutlineBookOpen,
  HiOutlineTrendingUp,
  HiOutlineUser,
  HiOutlineDocumentText,
  HiOutlineViewGrid,
  HiOutlineGift,
  HiOutlineFolder,
  HiOutlineFilter,
  HiOutlineOfficeBuilding,
  HiOutlineBell,
  HiOutlineBriefcase,
  HiOutlineNewspaper,
  HiOutlineSpeakerphone,
} from 'react-icons/hi';

import {
  IoDiamondOutline,
  IoColorPaletteOutline,
  IoSettingsOutline,
  IoSparklesOutline,
  IoLayersOutline,
  IoCubeOutline,
  IoMapOutline,
  IoChatbubbleOutline,
} from 'react-icons/io5';

import {
  TbCoins,
  TbRuler2,
  TbCircleOff,
  TbCurrencyDollar,
} from 'react-icons/tb';

export const navSections = [
  // ─── Main Direct Access Items ──────────────────────────────────────────
  {
    id: 'main',
    title: null,
    items: [
      { id: 'dashboard', title: 'Dashboard', path: '/dashboard', icon: HiOutlineHome },

      // ─── 1. Catalog (Collapsible Submenu) ─────────────────────────────
      {
        id: 'catalog',
        title: 'Catalog',
        path: '/catalog',
        icon: IoLayersOutline,
        children: [
          { id: 'jewelry-products', title: 'Jewellery Products', path: '/catalog/jewelry-products', icon: IoCubeOutline, apiEndpoint: '/products?productType=gold' },
          { id: 'silver-products', title: 'Silver Products', path: '/catalog/silver-products', icon: IoSparklesOutline, apiEndpoint: '/products?productType=silver' },
          { id: 'ornate-products', title: 'Ornate Products', path: '/catalog/ornate-products', icon: IoLayersOutline, apiEndpoint: '/products?isOrnate=true' },
          { id: 'diamonds', title: 'Diamonds', path: '/diamonds', icon: IoDiamondOutline, apiEndpoint: '/diamonds' },
          { id: 'categories', title: 'Categories', path: '/catalog/categories', icon: HiOutlineTag, apiEndpoint: '/categories' },
          { id: 'category-filters', title: 'Category Filters', path: '/catalog/category-filters', icon: HiOutlineFilter, apiEndpoint: '/categories' },
          { id: 'navigation-menus', title: 'Navigation Menus', path: '/catalog/navigation-menus', icon: IoMapOutline, apiEndpoint: '/categories' },
        ],
      },

      // ─── 2. Pricing Hub (Collapsible Submenu - Matches Portal Screenshot) ─
      {
        id: 'pricing-hub',
        title: 'Pricing Hub',
        path: '/pricing-hub',
        icon: TbCoins,
        children: [
          { id: 'metal-rates', title: 'Metal Rates', path: '/pricing-hub/metal-rates', icon: TbCoins, apiEndpoint: '/goldprice' },
          { id: 'diamond-rates', title: 'Diamond rates', path: '/pricing-hub/diamond-rates', icon: IoDiamondOutline, apiEndpoint: '/diamond-prices' },
          { id: 'currencies', title: 'Currencies', path: '/currencies', icon: TbCurrencyDollar, apiEndpoint: '/currencies' },
        ],
      },

      // ─── 3. Product Config (Collapsible Submenu - Matches Portal Screenshot) ─
      {
        id: 'product-config',
        title: 'Product Config',
        path: '/product-config',
        icon: IoSettingsOutline,
        children: [
          { id: 'metal-purity', title: 'Metal Purity', path: '/metal-purity', icon: IoSparklesOutline, apiEndpoint: '/metal-purities' },
          { id: 'metal-color', title: 'Metal Color', path: '/metal-color', icon: IoColorPaletteOutline, apiEndpoint: '/metal-colors' },
          { id: 'sizes', title: 'Sizes', path: '/sizes', icon: TbRuler2, apiEndpoint: '/sizes' },
          { id: 'vto-masters', title: 'VTO Masters', path: '/vto-masters', icon: IoSparklesOutline, apiEndpoint: '/vto-masters' },
        ],
      },

      // ─── 4. Diamond Config (Collapsible Submenu - Matches Portal Screenshot) ─
      {
        id: 'diamond-config',
        title: 'Diamond Config',
        path: '/diamond-config',
        icon: IoDiamondOutline,
        children: [
          { id: 'diamond-types', title: 'Diamond Types', path: '/diamond-types', icon: IoDiamondOutline, apiEndpoint: '/diamond-types' },
          { id: 'diamond-shapes', title: 'Diamond Shapes', path: '/diamond-shapes', icon: TbCircleOff, apiEndpoint: '/diamond-shapes' },
          { id: 'diamond-color', title: 'Diamond Color', path: '/diamond-color', icon: IoColorPaletteOutline, apiEndpoint: '/diamond-colors' },
          { id: 'diamond-clarity', title: 'Diamond Clarity', path: '/diamond-clarity', icon: IoDiamondOutline, apiEndpoint: '/diamond-clarities' },
          { id: 'diamond-size', title: 'Diamond Size', path: '/diamond-size', icon: IoDiamondOutline, apiEndpoint: '/diamond-sizes' },
        ],
      },

      // ─── 5. Gemstone Config ─
      {
        id: 'gemstone-config',
        title: 'Gemstone Config',
        path: '/gemstone-config',
        icon: IoSparklesOutline,
        children: [
          { id: 'gemstone-types', title: 'Gemstone Types', path: '/gemstone-types', icon: IoSparklesOutline, apiEndpoint: '/gemstone-types' },
          { id: 'gemstone-shapes', title: 'Gemstone Shapes', path: '/gemstone-shapes', icon: TbCircleOff, apiEndpoint: '/gemstone-shapes' },
        ],
      },
    ],
  },

  // ─── Sales & Orders Section ──────────────────────────────────────────
  {
    id: 'sales-orders',
    title: 'SALES & ORDERS',
    items: [
      {
        id: 'orders',
        title: 'Orders',
        path: '/orders',
        icon: HiOutlineShoppingBag,
        children: [
          { id: 'all-orders', title: 'Orders', path: '/orders', icon: HiOutlineShoppingBag, apiEndpoint: '/orders' },
          { id: 'returns', title: 'Returns', path: '/returns', icon: HiOutlineRefresh, apiEndpoint: '/returns' },
          { id: 'cod-sequence', title: 'COD Sequence', path: '/cod-sequences', icon: HiOutlineCash, apiEndpoint: '/cod-sequences' },
        ],
      },
      {
        id: 'customer-hub',
        title: 'Customer Hub',
        path: '/customers',
        icon: HiOutlineUserGroup,
        children: [
          { id: 'customers', title: 'Customers', path: '/customers', icon: HiOutlineUser, apiEndpoint: '/users' },
          { id: 'appointments', title: 'Appointments', path: '/appointments', icon: HiOutlineCalendar, apiEndpoint: '/appointments' },
          { id: 'reviews', title: 'Reviews', path: '/reviews', icon: HiOutlineChatAlt2 },
          { id: 'custom-inquiries', title: 'Custom Inquiries', path: '/custom-inquiries', icon: HiOutlineSparkles, apiEndpoint: '/custom-inquiries' },
        ],
      },
    ],
  },

  // ─── Marketing Section (Streamlined Submenus) ───────────────────────────
  {
    id: 'marketing',
    title: 'MARKETING',
    items: [
      // 1. Storefront & Promotions (Consolidated: Home Sections, Banners, Gifts, Offers, Collections)
      {
        id: 'storefront-promotions',
        title: 'Storefront & Promotions',
        path: '/storefront',
        icon: HiOutlineViewGrid,
        children: [
          { id: 'home-sections', title: 'Home Sections', path: '/home-sections', icon: HiOutlineTemplate, apiEndpoint: '/home-sections' },
          { id: 'banners', title: 'Banners', path: '/banners', icon: HiOutlinePhotograph, apiEndpoint: '/banners' },
          { id: 'top-announcements', title: 'Top Announcements', path: '/top-announcements', icon: HiOutlineSpeakerphone, apiEndpoint: '/top-announcements' },
          { id: 'celebrate-gifts', title: 'Celebrate & Gifts', path: '/celebrate-gifts', icon: HiOutlineGift, apiEndpoint: '/featured' },
          { id: 'offers', title: 'Offers', path: '/coupons', icon: HiOutlineTicket, apiEndpoint: '/coupons' },
          { id: 'birthstones', title: 'Birthstones', path: '/birthstones', icon: IoDiamondOutline, apiEndpoint: '/birthstones' },
          { id: 'before-after', title: 'Lookare Before/After', path: '/marketing/before-after', icon: HiOutlineEye, apiEndpoint: '/cust-jewellery-before-after' },
          { id: 'seasonal-effects', title: 'Seasonal Effects', path: '/seasonal-effects', icon: HiOutlineSparkles, apiEndpoint: '/seasonal-effects' },
          { id: 'featured-in', title: 'Featured In', path: '/featured-in', icon: HiOutlineNewspaper, apiEndpoint: '/featured-in' },
        ],
      },

      // 2. Content & Social Submenu
      {
        id: 'content-social',
        title: 'Content & Social',
        path: '/content-social',
        icon: HiOutlineBookOpen,
        children: [
          { id: 'gallery', title: 'Media Gallery', path: '/gallery', icon: HiOutlinePhotograph, apiEndpoint: '/gallery' },
          { id: 'themes', title: 'Themes', path: '/themes', icon: HiOutlineColorSwatch, apiEndpoint: '/themes' },
          { id: 'storefront-designs', title: 'Storefront Designs', path: '/storefront-designs', icon: HiOutlineTemplate, apiEndpoint: '/settings' },
          { id: 'instagram', title: 'Instagram Posts', path: '/instagram-posts', icon: HiOutlineCamera, apiEndpoint: '/instagram-posts' },
          { id: 'happy-clients', title: 'Happy Clients', path: '/happy-clients', icon: HiOutlinePhotograph, apiEndpoint: '/happy-clients' },
          { id: 'blogs', title: 'Blog Articles', path: '/blogs', icon: HiOutlineBookOpen, apiEndpoint: '/blogs' },
          { id: 'blog-categories', title: 'Blog Categories', path: '/blog-categories', icon: HiOutlineFolder, apiEndpoint: '/blog-categories' },
          { id: 'static-pages', title: 'Content Pages', path: '/static-pages', icon: HiOutlineDocumentText, apiEndpoint: '/content-pages' },
        ],
      },
    ],
  },

  // ─── Analytics & Administration Section ──────────────────────────────
  {
    id: 'analytics-administration',
    title: 'ANALYTICS & ADMINISTRATION',
    items: [
      {
        id: 'business-ops',
        title: 'Business Ops',
        path: '/stores',
        icon: HiOutlineBriefcase,
        children: [
          { id: 'stores', title: 'Stores', path: '/stores', icon: IoMapOutline, apiEndpoint: '/stores' },
          { id: 'reports', title: 'Reports', path: '/reports', icon: HiOutlineTrendingUp, apiEndpoint: '/analytics/overview' },
          { id: 'whatsapp', title: 'WhatsApp Connect', path: '/system/whatsapp', icon: IoChatbubbleOutline },
        ],
      },
      { id: 'notifications', title: 'Notifications', path: '/notifications', icon: HiOutlineBell, apiEndpoint: '/notifications' },
      { id: 'owners', title: 'Website Owners', path: '/owners', icon: HiOutlineOfficeBuilding, apiEndpoint: '/owners' },
      { id: 'settings', title: 'Settings', path: '/settings', icon: HiOutlineCog },
    ],
  },
];
