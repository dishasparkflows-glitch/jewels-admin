import { POLYGON_SHAPE_CLIPS, SVG_SHAPE_PATHS } from './collectionShapeBuilder';

const SvgPreviewRow = ({ path, alternateClip = null }) => (
  <div className="grid grid-cols-4 gap-1 h-10 w-full items-center">
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="flex items-center justify-center h-9 w-full">
        {alternateClip ? (
          <div
            className="h-7 w-7 bg-current opacity-60"
            style={{ clipPath: i % 2 === 0 ? alternateClip[0] : alternateClip[1] }}
          />
        ) : (
          <svg viewBox="0 0 1 1" className="h-7 w-7 fill-current opacity-60">
            <path d={path} />
          </svg>
        )}
      </div>
    ))}
  </div>
);

export const COLLECTION_LAYOUT_OPTIONS = [
  {
    key: 'bento_collage',
    label: 'Bento Collage',
    hint: 'Asymmetric 4-tile',
    preview: (
      <div className="grid grid-cols-2 gap-1 h-10 w-full">
        <div className="grid grid-cols-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-35" />
          <div className="rounded-[2px] bg-current opacity-35" />
          <div className="col-span-2 rounded-[2px] bg-current opacity-55" />
        </div>
        <div className="rounded-[2px] bg-current opacity-70" />
      </div>
    ),
  },
  {
    key: 'bento_collage_reverse',
    label: 'Reverse Bento',
    hint: 'Tall left + 3 right',
    preview: (
      <div className="grid grid-cols-2 gap-1 h-10 w-full">
        <div className="rounded-[2px] bg-current opacity-70" />
        <div className="grid grid-cols-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-35" />
          <div className="rounded-[2px] bg-current opacity-35" />
          <div className="col-span-2 rounded-[2px] bg-current opacity-55" />
        </div>
      </div>
    ),
  },
  {
    key: 'curated_grid_2x2',
    label: 'Curated 2×2',
    hint: 'Titled wide cards',
    preview: (
      <div className="grid grid-cols-2 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[2px] border border-current/30 p-0.5 flex flex-col gap-0.5">
            <div className="h-0.5 w-1/2 bg-current opacity-40 rounded-full" />
            <div className="flex-1 rounded-[1px] bg-current opacity-55" />
          </div>
        ))}
      </div>
    ),
  },
  {
    key: 'four_column_portrait',
    label: '4-Col Portrait',
    hint: 'Tall 4-card row',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[3px] bg-current opacity-50" />
        ))}
      </div>
    ),
  },
  {
    key: 'editorial_split',
    label: '2-Col Split',
    hint: 'Wide editorial duo',
    preview: (
      <div className="grid grid-cols-2 gap-1 h-10 w-full">
        <div className="rounded-[3px] bg-current opacity-55" />
        <div className="rounded-[3px] bg-current opacity-55" />
      </div>
    ),
  },
  {
    key: 'arch_showcase',
    label: 'Arch Gallery',
    hint: 'Curved arch frames',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-t-full rounded-b-[2px] bg-current opacity-55" />
        ))}
      </div>
    ),
  },
  {
    key: 'circle_medallions',
    label: 'Circle Cameos',
    hint: 'Round medallions',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full items-center">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-square rounded-full bg-current opacity-55" />
        ))}
      </div>
    ),
  },
  {
    key: 'oval_cameo',
    label: 'Oval Cameos',
    hint: 'Tall oval frames',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[50%] bg-current opacity-55" />
        ))}
      </div>
    ),
  },
  {
    key: 'pill_capsules',
    label: 'Pill Capsules',
    hint: 'Rounded capsules',
    preview: (
      <div className="grid grid-cols-4 gap-1.5 h-10 w-full px-0.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-full bg-current opacity-55" />
        ))}
      </div>
    ),
  },
  {
    key: 'diamond_tiles',
    label: 'Diamond Cut',
    hint: 'Faceted diamonds',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full items-center">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-square bg-current opacity-55"
            style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
          />
        ))}
      </div>
    ),
  },
  {
    key: 'octagon_facets',
    label: 'Emerald Cut',
    hint: 'Octagon bevels',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-current opacity-55"
            style={{ clipPath: 'polygon(22% 0%, 78% 0%, 100% 18%, 100% 82%, 78% 100%, 22% 100%, 0% 82%, 0% 18%)' }}
          />
        ))}
      </div>
    ),
  },
  {
    key: 'hexagon_facets',
    label: 'Hexagon Cut',
    hint: '6-sided gem frame',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full items-center">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-square bg-current opacity-55"
            style={{ clipPath: 'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)' }}
          />
        ))}
      </div>
    ),
  },
  {
    key: 'featured_left_strip',
    label: 'Hero + 3 Strip',
    hint: '1 feature + 3 tiles',
    preview: (
      <div className="grid grid-cols-3 gap-1 h-10 w-full">
        <div className="col-span-2 rounded-[2px] bg-current opacity-70" />
        <div className="grid grid-rows-3 gap-0.5">
          <div className="rounded-[1px] bg-current opacity-40" />
          <div className="rounded-[1px] bg-current opacity-40" />
          <div className="rounded-[1px] bg-current opacity-40" />
        </div>
      </div>
    ),
  },
  {
    key: 'featured_top_strip',
    label: 'Top Banner + 3',
    hint: 'Wide top + 3 below',
    preview: (
      <div className="grid grid-rows-2 gap-1 h-10 w-full">
        <div className="rounded-[2px] bg-current opacity-70" />
        <div className="grid grid-cols-3 gap-1">
          <div className="rounded-[2px] bg-current opacity-45" />
          <div className="rounded-[2px] bg-current opacity-45" />
          <div className="rounded-[2px] bg-current opacity-45" />
        </div>
      </div>
    ),
  },
  {
    key: 'staggered_masonry',
    label: 'Staggered Wave',
    hint: 'Offset editorial',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full py-0.5">
        <div className="rounded-[2px] bg-current opacity-50 mb-1.5" />
        <div className="rounded-[2px] bg-current opacity-65 mt-1.5" />
        <div className="rounded-[2px] bg-current opacity-50 mb-1.5" />
        <div className="rounded-[2px] bg-current opacity-65 mt-1.5" />
      </div>
    ),
  },
  {
    key: 'polaroid_frames',
    label: 'Gallery Frames',
    hint: 'Matted caption',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[2px] border border-current/35 p-0.5 flex flex-col gap-0.5">
            <div className="flex-1 bg-current opacity-55 rounded-[1px]" />
            <div className="h-1 w-3/4 mx-auto bg-current opacity-30 rounded-full" />
          </div>
        ))}
      </div>
    ),
  },
  {
    key: 'magazine_lookbook',
    label: 'Lookbook Glass',
    hint: 'Floating pill label',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="relative rounded-[3px] bg-current opacity-45 flex items-center justify-center">
            <div className="h-1.5 w-3/4 rounded-full bg-white/90" />
          </div>
        ))}
      </div>
    ),
  },
  {
    key: 'horizontal_filmstrip',
    label: 'Filmstrip Scroll',
    hint: 'Horizontal slider',
    preview: (
      <div className="flex gap-1 h-10 w-full items-center overflow-hidden">
        <div className="w-7 h-8 shrink-0 rounded-[2px] bg-current opacity-55" />
        <div className="w-7 h-8 shrink-0 rounded-[2px] bg-current opacity-55" />
        <div className="w-7 h-8 shrink-0 rounded-[2px] bg-current opacity-55" />
        <div className="w-4 h-8 shrink-0 rounded-l-[2px] bg-current opacity-35" />
      </div>
    ),
  },
  {
    key: 'panoramic_stack',
    label: 'Panoramic Stack',
    hint: 'Full-width strips',
    preview: (
      <div className="grid grid-rows-3 gap-1 h-10 w-full">
        <div className="rounded-[2px] bg-current opacity-65" />
        <div className="rounded-[2px] bg-current opacity-50" />
        <div className="rounded-[2px] bg-current opacity-35" />
      </div>
    ),
  },
  {
    key: 'leaf_petal',
    label: 'Petal / Leaf',
    hint: 'Asymmetric curves',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-tl-xl rounded-br-xl rounded-tr-[2px] rounded-bl-[2px] bg-current opacity-55" />
        ))}
      </div>
    ),
  },
  {
    key: 'heart_lockets',
    label: 'Heart Lockets',
    hint: 'Romantic heart cameo',
    preview: <SvgPreviewRow path={SVG_SHAPE_PATHS.heart} />,
  },
  {
    key: 'teardrop_pear',
    label: 'Pear / Teardrop',
    hint: 'Signature pear cut',
    preview: <SvgPreviewRow path={SVG_SHAPE_PATHS.teardrop} />,
  },
  {
    key: 'marquise_eyes',
    label: 'Marquise Cut',
    hint: 'Pointed oval silhouettes',
    preview: <SvgPreviewRow path={SVG_SHAPE_PATHS.marquise} />,
  },
  {
    key: 'cushion_squircles',
    label: 'Cushion Cut',
    hint: 'Softly sculpted squircles',
    preview: <SvgPreviewRow path={SVG_SHAPE_PATHS.cushion} />,
  },
  {
    key: 'shield_crests',
    label: 'Royal Crest',
    hint: 'Heritage shield frames',
    preview: <SvgPreviewRow path={SVG_SHAPE_PATHS.shield} />,
  },
  {
    key: 'scallop_florals',
    label: 'Quatrefoil Clover',
    hint: 'Scalloped floral motif',
    preview: <SvgPreviewRow path={SVG_SHAPE_PATHS.scallop} />,
  },
  {
    key: 'starburst_gems',
    label: 'Starburst 8-Pt',
    hint: 'Radiant star facets',
    preview: <SvgPreviewRow alternateClip={[POLYGON_SHAPE_CLIPS.star, POLYGON_SHAPE_CLIPS.star]} />,
  },
  {
    key: 'ticket_notches',
    label: 'Ticket Stamp',
    hint: 'Beveled luxury notch',
    preview: <SvgPreviewRow alternateClip={[POLYGON_SHAPE_CLIPS.ticket, POLYGON_SHAPE_CLIPS.ticket]} />,
  },
  {
    key: 'pentagon_gems',
    label: 'Pentagon Crown',
    hint: '5-sided gem frames',
    preview: <SvgPreviewRow alternateClip={[POLYGON_SHAPE_CLIPS.pentagon, POLYGON_SHAPE_CLIPS.pentagon]} />,
  },
  {
    key: 'center_spotlight',
    label: 'Center Spotlight',
    hint: 'Focal showcase center',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full">
        <div className="grid grid-rows-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-40" />
          <div className="rounded-[2px] bg-current opacity-40" />
        </div>
        <div className="col-span-2 rounded-[3px] bg-current opacity-75" />
        <div className="rounded-[2px] bg-current opacity-50" />
      </div>
    ),
  },
  {
    key: 'tiered_arch_trio',
    label: 'Stepped Arches',
    hint: 'Alternating gallery domes',
    preview: (
      <div className="grid grid-cols-4 gap-1 h-10 w-full items-center">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`rounded-t-full rounded-b-[2px] bg-current opacity-55 ${
              i % 2 === 1 ? 'h-8 -translate-y-0.5' : 'h-8 translate-y-0.5'
            }`}
          />
        ))}
      </div>
    ),
  },
  {
    key: 'diamond_mosaic',
    label: 'Faceted Mosaic',
    hint: 'Diamond & octagon mix',
    preview: (
      <SvgPreviewRow alternateClip={[POLYGON_SHAPE_CLIPS.diamond, POLYGON_SHAPE_CLIPS.octagon]} />
    ),
  },
  {
    key: 'signature_spotlight',
    label: 'Signature Stage',
    hint: 'Wide + side preview slider',
    preview: (
      <div className="flex items-center gap-0.5 h-10 w-full">
        <span className="text-[8px] opacity-60 leading-none">‹</span>
        <div className="flex flex-1 gap-1 h-full">
          <div className="flex-1 rounded-[2px] bg-current opacity-75 relative overflow-hidden">
            <div className="absolute left-1 bottom-1 h-0.5 w-1/2 rounded-full bg-white/80" />
          </div>
          <div className="w-3 rounded-[2px] bg-current opacity-40" />
        </div>
        <span className="text-[8px] opacity-60 leading-none">›</span>
      </div>
    ),
  },
  {
    key: 'twin_split_hero',
    label: 'Twin Split Banner',
    hint: 'Flush 50/50 split + CTA',
    preview: (
      <div className="flex h-10 w-full overflow-hidden rounded-[3px]">
        <div className="w-1/2 h-full bg-current opacity-40 relative flex flex-col items-center justify-end pb-1">
          <div className="h-[1px] w-1/2 bg-white/80 mb-0.5" />
          <div className="h-1.5 w-3/4 border border-white/80" />
        </div>
        <div className="w-1/2 h-full bg-current opacity-75 relative flex flex-col items-center justify-end pb-1">
          <div className="h-[1px] w-1/2 bg-white/80 mb-0.5" />
          <div className="h-1.5 w-3/4 border border-white/80" />
        </div>
      </div>
    ),
  },
  {
    key: 'coverflow_carousel',
    label: 'Coverflow Showcase',
    hint: 'Stepped 3D layered carousel',
    preview: (
      <div className="relative flex items-center justify-center h-10 w-full">
        <div className="absolute left-1 h-5 w-4 rounded-[2px] bg-current opacity-25" />
        <div className="absolute left-3.5 h-7 w-6 rounded-[2px] bg-current opacity-45" />
        <div className="relative z-10 h-9 w-11 rounded-[3px] bg-current opacity-85 shadow-xs" />
        <div className="absolute right-3.5 h-7 w-6 rounded-[2px] bg-current opacity-45" />
        <div className="absolute right-1 h-5 w-4 rounded-[2px] bg-current opacity-25" />
      </div>
    ),
  },
];

export const COLLECTION_STYLE_GROUPS = [
  {
    id: 'four_tile_gallery',
    label: '4-Tile Gallery Shapes',
    description: 'Single-row 4-card layouts with architectural cuts, arches, cameos & gem silhouettes.',
    keys: [
      'four_column_portrait',
      'arch_showcase',
      'tiered_arch_trio',
      'circle_medallions',
      'oval_cameo',
      'pill_capsules',
      'leaf_petal',
      'diamond_tiles',
      'octagon_facets',
      'hexagon_facets',
      'diamond_mosaic',
      'heart_lockets',
      'teardrop_pear',
      'marquise_eyes',
      'cushion_squircles',
      'shield_crests',
      'scallop_florals',
      'starburst_gems',
      'ticket_notches',
      'pentagon_gems',
      'staggered_masonry',
      'polaroid_frames',
      'magazine_lookbook',
    ],
    preview: (
      <div className="grid grid-cols-4 gap-1 h-11 w-full items-center">
        <div className="h-9 rounded-t-full rounded-b-[2px] bg-current opacity-50" />
        <div className="aspect-square rounded-full bg-current opacity-65" />
        <div
          className="aspect-square bg-current opacity-50"
          style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
        />
        <div className="h-9 rounded-[3px] bg-current opacity-70" />
      </div>
    ),
  },
  {
    id: 'editorial_bento',
    label: 'Editorial Bento & Collage',
    description: 'Asymmetric focal grids highlighting one hero collection alongside supporting tiles.',
    keys: [
      'bento_collage',
      'bento_collage_reverse',
      'featured_left_strip',
      'featured_top_strip',
      'center_spotlight',
    ],
    preview: (
      <div className="grid grid-cols-2 gap-1 h-11 w-full">
        <div className="grid grid-cols-2 gap-0.5">
          <div className="rounded-[2px] bg-current opacity-40" />
          <div className="rounded-[2px] bg-current opacity-40" />
          <div className="col-span-2 rounded-[2px] bg-current opacity-60" />
        </div>
        <div className="rounded-[2px] bg-current opacity-75" />
      </div>
    ),
  },
  {
    id: 'split_grid',
    label: '2-Column Split & Grid',
    description: 'Edge-to-edge 50/50 split banners and 2×2 wide editorial card showcases.',
    keys: ['twin_split_hero', 'editorial_split', 'curated_grid_2x2'],
    preview: (
      <div className="flex h-11 w-full overflow-hidden rounded-[3px]">
        <div className="w-1/2 h-full bg-current opacity-45 relative flex flex-col items-center justify-end pb-1">
          <div className="h-[1px] w-1/2 bg-white/80 mb-0.5" />
          <div className="h-1.5 w-3/4 border border-white/80" />
        </div>
        <div className="w-1/2 h-full bg-current opacity-75 relative flex flex-col items-center justify-end pb-1">
          <div className="h-[1px] w-1/2 bg-white/80 mb-0.5" />
          <div className="h-1.5 w-3/4 border border-white/80" />
        </div>
      </div>
    ),
  },
  {
    id: 'sliders_carousel',
    label: 'Interactive Sliders',
    description: 'Stepped 3D Coverflow decks, horizontal scroll tracks & wide spotlight sliders.',
    keys: ['signature_spotlight', 'coverflow_carousel', 'horizontal_filmstrip'],
    preview: (
      <div className="flex items-center gap-0.5 h-11 w-full">
        <span className="text-[9px] opacity-60 leading-none">‹</span>
        <div className="flex flex-1 gap-1 h-full">
          <div className="flex-1 rounded-[2px] bg-current opacity-75 relative overflow-hidden">
            <div className="absolute left-1.5 bottom-1.5 h-0.5 w-1/2 rounded-full bg-white/80" />
          </div>
          <div className="w-4 rounded-[2px] bg-current opacity-40" />
        </div>
        <span className="text-[9px] opacity-60 leading-none">›</span>
      </div>
    ),
  },
  {
    id: 'panoramic_strips',
    label: 'Full-Width Panoramic',
    description: 'Stacked widescreen strips displaying full-bleed collection rows.',
    keys: ['panoramic_stack'],
    preview: (
      <div className="grid grid-rows-3 gap-1 h-11 w-full">
        <div className="rounded-[2px] bg-current opacity-70" />
        <div className="rounded-[2px] bg-current opacity-50" />
        <div className="rounded-[2px] bg-current opacity-35" />
      </div>
    ),
  },
];
