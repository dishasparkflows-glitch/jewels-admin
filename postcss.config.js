import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const SCALABLE_PX_PROPS = new Set([
  'font-size',
  'line-height',
  'letter-spacing',
  'text-indent',
  'width',
  'min-width',
  'max-width',
  'height',
  'min-height',
  'max-height',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'padding-inline',
  'padding-block',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'margin-inline',
  'margin-block',
  'gap',
  'row-gap',
  'column-gap',
  'grid-gap',
  'grid-row-gap',
  'grid-column-gap',
  'top',
  'right',
  'bottom',
  'left',
  'inset',
  'inset-inline',
  'inset-block',
  'border-radius',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'flex-basis',
]);

/**
 * Convert component-level px values (2px..600px) to rem so adjusting root html
 * font-size zooms the entire admin UI uniformly without breaking 100vh/portal rects.
 */
const adminPxToRem = () => ({
  postcssPlugin: 'admin-px-to-rem',
  Declaration(decl) {
    if (!SCALABLE_PX_PROPS.has(decl.prop)) return;
    if (!decl.value || !decl.value.includes('px')) return;
    if (decl.value.includes('url(')) return;
    if (decl.parent?.parent?.type === 'atrule' && decl.parent.parent.name === 'media' && /max-width:\s*639px/.test(decl.parent.parent.params || '')) {
      return;
    }

    const updated = decl.value.replace(/(-?\d+(?:\.\d+)?)px\b/g, (match, numStr) => {
      const n = parseFloat(numStr);
      const abs = Math.abs(n);
      if (!Number.isFinite(n) || abs < 2 || abs > 600) return match;
      const rem = Number((n / 16).toFixed(5));
      return `${rem}rem`;
    });

    if (updated !== decl.value) {
      decl.value = updated;
    }
  },
});
adminPxToRem.postcss = true;

export default {
  plugins: [
    tailwindcss(),
    adminPxToRem(),
    autoprefixer(),
  ],
};
