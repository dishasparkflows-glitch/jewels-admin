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
    name: 'Atelier Minimal',
    tagline: 'Modern Dark',
    description: 'Architectural dark-luxury storefront template using the same common backend APIs with isolated UI & styles.',
    previewAccent: '#e5c98b',
    previewBg: '#0e0e0e',
  },
];

export function getStorefrontTemplateMeta(key) {
  return STOREFRONT_TEMPLATES.find((t) => t.key === key) || STOREFRONT_TEMPLATES[0];
}
