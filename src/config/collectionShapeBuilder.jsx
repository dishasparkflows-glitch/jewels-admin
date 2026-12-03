import { useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

export const DEFAULT_CUSTOM_LAYOUT_CONFIG = {
  gridStyle: 'grid_4',
  shape: 'rounded',
  sides: 6,
  rotation: 0,
  cornerRadius: 20,
  corners: { tl: 16, tr: 16, br: 16, bl: 16 },
  aspectRatio: '4/3',
  labelStyle: 'gradient',
  gap: 'normal',
  frameStyle: 'clean',
  customClipPath: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
};

export const SVG_SHAPE_PATHS = {
  heart:
    'M0.5,0.92 C0.2,0.74 0.02,0.52 0.02,0.3 C0.02,0.14 0.14,0.04 0.28,0.04 C0.38,0.04 0.46,0.1 0.5,0.18 C0.54,0.1 0.62,0.04 0.72,0.04 C0.86,0.04 0.98,0.14 0.98,0.3 C0.98,0.52 0.8,0.74 0.5,0.92 Z',
  teardrop:
    'M0.5,0.03 C0.65,0.22 0.92,0.48 0.92,0.68 C0.92,0.85 0.73,0.97 0.5,0.97 C0.27,0.97 0.08,0.85 0.08,0.68 C0.08,0.48 0.35,0.22 0.5,0.03 Z',
  marquise:
    'M0.5,0.02 C0.78,0.18 0.92,0.36 0.92,0.5 C0.92,0.64 0.78,0.82 0.5,0.98 C0.22,0.82 0.08,0.64 0.08,0.5 C0.08,0.36 0.22,0.18 0.5,0.02 Z',
  cushion:
    'M0.5,0.02 C0.88,0.02 0.98,0.12 0.98,0.5 C0.98,0.88 0.88,0.98 0.5,0.98 C0.12,0.98 0.02,0.88 0.02,0.5 C0.02,0.12 0.12,0.02 0.5,0.02 Z',
  shield:
    'M0.5,0.03 L0.92,0.14 L0.92,0.52 C0.92,0.75 0.72,0.9 0.5,0.97 C0.28,0.9 0.08,0.75 0.08,0.52 L0.08,0.14 Z',
  scallop:
    'M0.5,0.14 C0.56,0.02 0.78,0.02 0.82,0.18 C0.98,0.22 0.98,0.44 0.86,0.5 C0.98,0.56 0.98,0.78 0.82,0.82 C0.78,0.98 0.56,0.98 0.5,0.86 C0.44,0.98 0.22,0.98 0.18,0.82 C0.02,0.78 0.02,0.56 0.14,0.5 C0.02,0.44 0.02,0.22 0.18,0.18 C0.22,0.02 0.44,0.02 0.5,0.14 Z',
};

export const POLYGON_SHAPE_CLIPS = {
  diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
  pentagon: 'polygon(50% 2%, 98% 36%, 79% 96%, 21% 96%, 2% 36%)',
  hexagon: 'polygon(50% 0%, 96% 24%, 96% 76%, 50% 100%, 4% 76%, 4% 24%)',
  octagon: 'polygon(14% 0%, 86% 0%, 100% 14%, 100% 86%, 86% 100%, 14% 100%, 0% 86%, 0% 14%)',
  star: 'polygon(50% 0%, 62% 24%, 86% 14%, 76% 38%, 100% 50%, 76% 62%, 86% 86%, 62% 76%, 50% 100%, 38% 76%, 14% 86%, 24% 62%, 0% 50%, 24% 38%, 14% 14%, 38% 24%)',
  ticket: 'polygon(10% 0%, 90% 0%, 93% 7%, 100% 10%, 100% 90%, 93% 93%, 90% 100%, 10% 100%, 7% 93%, 0% 90%, 0% 10%, 7% 7%)',
};

export const CUSTOM_GRID_OPTIONS = [
  { key: 'grid_4', label: '4-Col Row' },
  { key: 'grid_2x2', label: '2×2 Grid' },
  { key: 'grid_3', label: '3-Col Trio' },
  { key: 'bento', label: 'Bento Collage' },
  { key: 'bento_reverse', label: 'Reverse Bento' },
  { key: 'hero_left', label: 'Hero + 3 Strip' },
  { key: 'hero_top', label: 'Top + 3 Below' },
  { key: 'center_spotlight', label: 'Center Spotlight' },
  { key: 'staggered', label: 'Staggered Wave' },
  { key: 'filmstrip', label: 'Filmstrip Scroll' },
  { key: 'stack', label: 'Wide Stack' },
];

export const CUSTOM_SHAPE_OPTIONS = [
  { key: 'rounded', label: 'Soft Rounded' },
  { key: 'square', label: 'Sharp Square' },
  { key: 'circle', label: 'Circle' },
  { key: 'oval', label: 'Oval Cameo' },
  { key: 'arch', label: 'Cathedral Arch' },
  { key: 'pill', label: 'Pill Capsule' },
  { key: 'leaf', label: 'Petal / Leaf' },
  { key: 'cushion', label: 'Cushion Cut' },
  { key: 'heart', label: 'Heart Locket' },
  { key: 'teardrop', label: 'Pear / Teardrop' },
  { key: 'marquise', label: 'Marquise Cut' },
  { key: 'scallop', label: 'Quatrefoil Clover' },
  { key: 'shield', label: 'Royal Crest' },
  { key: 'diamond', label: 'Diamond Cut' },
  { key: 'pentagon', label: 'Pentagon' },
  { key: 'hexagon', label: 'Hexagon' },
  { key: 'octagon', label: 'Emerald Octagon' },
  { key: 'star', label: '8-Pt Starburst' },
  { key: 'ticket', label: 'Ticket Stamp' },
  { key: 'ngon', label: 'Custom Polygon (3–16 sides)' },
  { key: 'custom_corners', label: '4-Corner Sculptor' },
  { key: 'custom_clip', label: 'Freeform Point Editor' },
];

export const ASPECT_RATIO_OPTIONS = [
  { key: '1/1', label: '1:1 Square' },
  { key: '3/4', label: '3:4 Portrait' },
  { key: '4/3', label: '4:3 Landscape' },
  { key: '5/4', label: '5:4 Soft' },
  { key: '16/10', label: '16:10 Wide' },
  { key: '2/3', label: '2:3 Tall' },
];

export const LABEL_STYLE_OPTIONS = [
  { key: 'gradient', label: 'Overlay Gradient' },
  { key: 'pill', label: 'Floating Pill' },
  { key: 'below', label: 'Caption Below' },
  { key: 'none', label: 'No Label' },
];

export const FRAME_STYLE_OPTIONS = [
  { key: 'clean', label: 'Minimal Frameless' },
  { key: 'bordered', label: 'Fine Border' },
  { key: 'matted', label: 'Gallery Mat' },
];

export const GAP_OPTIONS = [
  { key: 'compact', label: 'Compact' },
  { key: 'normal', label: 'Balanced' },
  { key: 'airy', label: 'Airy Luxury' },
];

export const CLIP_PATH_SNIPPETS = [
  { label: '5-Pt Crown', clip: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)' },
  { label: '5-Pt Star', clip: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' },
  { label: 'Trapezoid Gem', clip: 'polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)' },
  { label: 'Slanted Ribbon', clip: 'polygon(14% 0%, 100% 0%, 86% 100%, 0% 100%)' },
  { label: 'Chevron Banner', clip: 'polygon(75% 0%, 100% 50%, 75% 100%, 0% 100%, 22% 50%, 0% 0%)' },
  { label: 'Crest Frame', clip: 'polygon(0% 0%, 100% 0%, 100% 72%, 50% 100%, 0% 72%)' },
];

export function buildRegularPolygonClip(sides = 6, rotationDeg = 0) {
  const count = Math.max(3, Math.min(16, Number(sides) || 6));
  const offsetRad = ((Number(rotationDeg) || 0) - 90) * (Math.PI / 180);
  const points = [];
  for (let i = 0; i < count; i += 1) {
    const angle = offsetRad + (i * 2 * Math.PI) / count;
    const x = Math.round((50 + 49 * Math.cos(angle)) * 10) / 10;
    const y = Math.round((50 + 49 * Math.sin(angle)) * 10) / 10;
    points.push(`${x}% ${y}%`);
  }
  return `polygon(${points.join(', ')})`;
}

export function sanitizeCssClipPath(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return '';
  const safePattern = /^(polygon|ellipse|circle|inset)\([0-9a-zA-Z%,.\s+-]+\)$/;
  return safePattern.test(trimmed) ? trimmed : '';
}

export function resolveAdminShapeStyle(shape, cfg = {}, svgClipId = '') {
  const merged = { ...DEFAULT_CUSTOM_LAYOUT_CONFIG, ...(cfg || {}) };

  if (SVG_SHAPE_PATHS[shape]) {
    return {
      style: svgClipId ? { clipPath: `url(#${svgClipId})` } : undefined,
      svgPath: SVG_SHAPE_PATHS[shape],
    };
  }

  if (POLYGON_SHAPE_CLIPS[shape]) {
    return { style: { clipPath: POLYGON_SHAPE_CLIPS[shape] }, svgPath: null };
  }

  if (shape === 'ngon') {
    return {
      style: { clipPath: buildRegularPolygonClip(merged.sides, merged.rotation) },
      svgPath: null,
    };
  }

  if (shape === 'custom_clip') {
    return {
      style: { clipPath: sanitizeCssClipPath(merged.customClipPath) || POLYGON_SHAPE_CLIPS.pentagon },
      svgPath: null,
    };
  }

  if (shape === 'custom_corners') {
    const c = merged.corners || DEFAULT_CUSTOM_LAYOUT_CONFIG.corners;
    return {
      style: {
        borderRadius: `${Math.max(0, Math.min(50, Number(c.tl ?? 16)))}% ${Math.max(0, Math.min(50, Number(c.tr ?? 16)))}% ${Math.max(0, Math.min(50, Number(c.br ?? 16)))}% ${Math.max(0, Math.min(50, Number(c.bl ?? 16)))}%`,
      },
      svgPath: null,
    };
  }

  const radiusStyles = {
    square: { borderRadius: '0px' },
    circle: { borderRadius: '9999px' },
    oval: { borderRadius: '50%' },
    arch: { borderRadius: '9999px 9999px 10px 10px' },
    pill: { borderRadius: '9999px' },
    leaf: { borderRadius: '36px 10px 36px 10px' },
    rounded: { borderRadius: `${Math.max(0, Math.min(64, Number(merged.cornerRadius ?? 20)))}px` },
  };

  return { style: radiusStyles[shape] || radiusStyles.rounded, svgPath: null };
}

function parsePolygonPoints(clipPath) {
  const match = typeof clipPath === 'string' && clipPath.trim().match(/^polygon\((.+)\)$/i);
  if (!match) {
    return [
      { x: 50, y: 0 },
      { x: 100, y: 38 },
      { x: 82, y: 100 },
      { x: 18, y: 100 },
      { x: 0, y: 38 },
    ];
  }
  const pts = match[1]
    .split(',')
    .map((pair) => {
      const parts = pair.trim().split(/\s+/);
      if (parts.length < 2) return null;
      const x = parseFloat(parts[0]);
      const y = parseFloat(parts[1]);
      if (Number.isNaN(x) || Number.isNaN(y)) return null;
      return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) };
    })
    .filter(Boolean);
  return pts.length >= 3 ? pts : [{ x: 50, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
}

function formatPolygonClip(points) {
  return `polygon(${points.map((p) => `${Math.round(p.x)}% ${Math.round(p.y)}%`).join(', ')})`;
}

export function InteractivePolygonEditor({ value, onChange }) {
  const svgRef = useRef(null);
  const [draggingIdx, setDraggingIdx] = useState(null);
  const points = parsePolygonPoints(value);

  const updatePointFromEvent = (e, idx) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    const next = points.map((pt, i) => (i === idx ? { x, y } : pt));
    onChange(formatPolygonClip(next));
  };

  const handleAddVertex = () => {
    if (points.length >= 16) return;
    const last = points[points.length - 1];
    const first = points[0];
    const next = [
      ...points,
      { x: Math.round((last.x + first.x) / 2), y: Math.round((last.y + first.y) / 2) },
    ];
    onChange(formatPolygonClip(next));
  };

  const handleRemoveVertex = (idx) => {
    if (points.length <= 3) return;
    onChange(formatPolygonClip(points.filter((_, i) => i !== idx)));
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-stone-700">
          Drag points to sculpt any shape ({points.length} vertices)
        </span>
        <button
          type="button"
          onClick={handleAddVertex}
          disabled={points.length >= 16}
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-[#8a6d4b] hover:bg-[#8a6d4b]/10 disabled:opacity-40 cursor-pointer"
        >
          + Add Point
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <svg
          ref={svgRef}
          viewBox="0 0 100 100"
          className="h-36 w-36 shrink-0 rounded-xl border border-stone-200 bg-white shadow-inner touch-none select-none"
          onPointerMove={(e) => {
            if (draggingIdx !== null) updatePointFromEvent(e, draggingIdx);
          }}
          onPointerUp={() => setDraggingIdx(null)}
          onPointerLeave={() => setDraggingIdx(null)}
        >
          {/* Subtle grid lines */}
          <line x1="50" y1="0" x2="50" y2="100" stroke="#e7e5e4" strokeWidth="0.6" strokeDasharray="2 2" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#e7e5e4" strokeWidth="0.6" strokeDasharray="2 2" />
          <polygon
            points={points.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="rgba(138, 109, 75, 0.18)"
            stroke="#8a6d4b"
            strokeWidth="1.5"
          />
          {points.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={draggingIdx === idx ? 4.8 : 3.8}
              fill={draggingIdx === idx ? '#6d5438' : '#ffffff'}
              stroke="#8a6d4b"
              strokeWidth="1.6"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setDraggingIdx(idx);
              }}
              onDoubleClick={() => handleRemoveVertex(idx)}
            />
          ))}
        </svg>

        <div className="flex-1 min-w-0 space-y-2 w-full">
          <div className="flex flex-wrap gap-1.5">
            {CLIP_PATH_SNIPPETS.map((snippet) => (
              <button
                key={snippet.label}
                type="button"
                onClick={() => onChange(snippet.clip)}
                className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-[10px] font-medium text-stone-700 hover:border-[#8a6d4b] hover:text-[#8a6d4b] transition cursor-pointer"
              >
                {snippet.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-stone-400">
            Double-click any circle handle to remove a vertex (min 3). Or paste a CSS clip-path below:
          </p>
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)"
            className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-mono text-[10px] text-stone-700 focus:border-[#8a6d4b] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}

InteractivePolygonEditor.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

function PreviewTile({ img, idx, shape, config, aspectCls, clipId, compact }) {
  const { style, svgPath } = resolveAdminShapeStyle(shape, config, clipId);
  const labelStyle = config.labelStyle || 'gradient';
  const frameStyle = config.frameStyle || 'clean';

  return (
    <div
      className={`relative flex flex-col items-center ${
        frameStyle === 'matted' && !compact
          ? 'rounded-xl border border-stone-200 bg-white p-1.5 shadow-2xs'
          : ''
      }`}
    >
      {svgPath && (
        <svg className="pointer-events-none absolute h-0 w-0 overflow-hidden" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={svgPath} />
            </clipPath>
          </defs>
        </svg>
      )}
      <div
        className={`relative w-full overflow-hidden bg-stone-200/80 ${aspectCls}`}
        style={style}
      >
        {img?.url ? (
          <img
            src={img.url}
            alt={`Tile ${idx + 1}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#8a6d4b]/25 via-[#8a6d4b]/15 to-stone-200 text-[10px] font-bold text-[#8a6d4b]">
            {compact ? '' : idx + 1}
          </div>
        )}
        {!compact && labelStyle === 'gradient' && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-2 py-1 text-left">
            <span className="text-[9px] font-medium text-white">Tile {idx + 1}</span>
          </div>
        )}
      </div>
      {!compact && labelStyle === 'pill' && (
        <span className="mt-[-14px] relative z-10 rounded-full bg-white/95 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-stone-800 shadow-xs">
          Tile {idx + 1}
        </span>
      )}
      {!compact && labelStyle === 'below' && (
        <span className="mt-1 text-[9px] font-medium text-stone-700">Tile {idx + 1}</span>
      )}
    </div>
  );
}

PreviewTile.propTypes = {
  img: PropTypes.object,
  idx: PropTypes.number.isRequired,
  shape: PropTypes.string.isRequired,
  config: PropTypes.object.isRequired,
  aspectCls: PropTypes.string.isRequired,
  clipId: PropTypes.string.isRequired,
  compact: PropTypes.bool,
};

export function CustomLayoutPreview({ config = DEFAULT_CUSTOM_LAYOUT_CONFIG, images = [], compact = false }) {
  const uid = useId().replace(/:/g, '');
  const cfg = { ...DEFAULT_CUSTOM_LAYOUT_CONFIG, ...(config || {}) };
  const shape = cfg.shape || 'rounded';
  const gridStyle = cfg.gridStyle || 'grid_4';
  const tiles = [0, 1, 2, 3].map((i) => images?.[i] || { url: '' });

  const aspectMap = {
    '1/1': 'aspect-square',
    '3/4': 'aspect-[3/4]',
    '4/3': 'aspect-[4/3]',
    '5/4': 'aspect-[5/4]',
    '16/10': 'aspect-[16/10]',
    '2/3': 'aspect-[2/3]',
  };
  const aspectCls = compact ? 'h-full' : aspectMap[cfg.aspectRatio] || 'aspect-[4/3]';
  const gapCls = compact ? 'gap-1' : cfg.gap === 'compact' ? 'gap-2' : cfg.gap === 'airy' ? 'gap-4' : 'gap-2.5';

  const renderItem = (idx, overrideAspect = null, extraCls = '') => (
    <div key={idx} className={extraCls}>
      <PreviewTile
        img={tiles[idx]}
        idx={idx}
        shape={shape}
        config={cfg}
        aspectCls={overrideAspect || aspectCls}
        clipId={`${uid}-${idx}`}
        compact={compact}
      />
    </div>
  );

  if (gridStyle === 'grid_2x2') {
    return (
      <div className={`grid grid-cols-2 ${gapCls} ${compact ? 'h-10 w-full' : 'w-full'}`}>
        {[0, 1, 2, 3].map((i) => renderItem(i, compact ? 'h-full' : 'aspect-[16/10]'))}
      </div>
    );
  }

  if (gridStyle === 'grid_3') {
    return (
      <div className={`grid grid-cols-3 ${gapCls} ${compact ? 'h-10 w-full' : 'w-full'}`}>
        {[0, 1, 2].map((i) => renderItem(i))}
      </div>
    );
  }

  if (gridStyle === 'bento' || gridStyle === 'bento_reverse') {
    const isRev = gridStyle === 'bento_reverse';
    const smallGrid = (
      <div className={`grid grid-cols-2 ${gapCls}`}>
        {renderItem(isRev ? 1 : 0, compact ? 'h-4' : 'aspect-square')}
        {renderItem(isRev ? 2 : 1, compact ? 'h-4' : 'aspect-square')}
        <div className="col-span-2">{renderItem(isRev ? 3 : 2, compact ? 'h-5' : 'aspect-[2/1]')}</div>
      </div>
    );
    const tallTile = renderItem(isRev ? 0 : 3, compact ? 'h-10' : 'h-full min-h-[120px]');
    return (
      <div className={`grid grid-cols-2 ${gapCls} ${compact ? 'h-10 w-full' : 'w-full items-stretch'}`}>
        {isRev ? tallTile : smallGrid}
        {isRev ? smallGrid : tallTile}
      </div>
    );
  }

  if (gridStyle === 'hero_left') {
    return (
      <div className={`grid grid-cols-3 ${gapCls} ${compact ? 'h-10 w-full' : 'w-full items-stretch'}`}>
        {renderItem(0, compact ? 'h-10' : 'h-full min-h-[120px]', 'col-span-2')}
        <div className={`grid grid-rows-3 ${gapCls}`}>
          {[1, 2, 3].map((i) => renderItem(i, compact ? 'h-full' : 'aspect-[4/3]'))}
        </div>
      </div>
    );
  }

  if (gridStyle === 'hero_top') {
    return (
      <div className={`space-y-1.5 ${compact ? 'w-full' : 'w-full'}`}>
        {renderItem(0, compact ? 'h-4' : 'aspect-[21/9]')}
        <div className={`grid grid-cols-3 ${gapCls}`}>
          {[1, 2, 3].map((i) => renderItem(i, compact ? 'h-5' : aspectCls))}
        </div>
      </div>
    );
  }

  if (gridStyle === 'center_spotlight') {
    return (
      <div className={`grid grid-cols-4 ${gapCls} ${compact ? 'h-10 w-full' : 'w-full items-stretch'}`}>
        <div className={`grid grid-rows-2 ${gapCls}`}>
          {renderItem(0, compact ? 'h-full' : 'aspect-[4/3]')}
          {renderItem(1, compact ? 'h-full' : 'aspect-[4/3]')}
        </div>
        {renderItem(2, compact ? 'h-10' : 'h-full min-h-[120px]', 'col-span-2')}
        {renderItem(3, compact ? 'h-10' : 'h-full min-h-[120px]')}
      </div>
    );
  }

  if (gridStyle === 'stack') {
    return (
      <div className={`space-y-1 ${compact ? 'h-10 w-full' : 'w-full'}`}>
        {[0, 1, 2].map((i) => renderItem(i, compact ? 'h-2.5' : 'aspect-[21/7]'))}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-4 ${gapCls} ${compact ? 'h-10 w-full' : 'w-full'}`}>
      {[0, 1, 2, 3].map((i) =>
        renderItem(
          i,
          null,
          gridStyle === 'staggered' && i % 2 === 1 ? (compact ? 'translate-y-1' : 'translate-y-2') : ''
        )
      )}
    </div>
  );
}

CustomLayoutPreview.propTypes = {
  config: PropTypes.object,
  images: PropTypes.array,
  compact: PropTypes.bool,
};
