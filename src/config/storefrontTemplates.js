export const STOREFRONT_TEMPLATES = [
  {
    key: 'frontend-a',
    name: 'Neirah Classic',
    tagline: 'Heritage Luxury',
    description: 'Default editorial fine-jewelry storefront with full catalog, filters, custom inquiry, and showroom layout.',
    previewAccent: '#8b6f4e',
    previewBg: '#fbf9f5',
  },
  {
    key: 'frontend-b',
    name: 'Lavender Luxe',
    tagline: 'Royal Indigo & Lavender',
    description: 'Clean lavender-top header, category strip, rounded hero slider, and full Banner API storefront layout.',
    previewAccent: '#241b52',
    previewBg: '#eae8ff',
  },
  {
    key: 'frontend-c',
    name: 'Ouros Atelier',
    tagline: 'Midnight Indigo & Ivory',
    description: 'Ouros Jewels-inspired editorial fine jewelry storefront with alabaster & indigo aesthetic, gemstone collections, bespoke diamond cuts, and signature stage.',
    previewAccent: '#2c2c54',
    previewBg: '#faf9f9',
  },
];

export function getStorefrontTemplateMeta(key) {
  return STOREFRONT_TEMPLATES.find((t) => t.key === key) || STOREFRONT_TEMPLATES[0];
}
