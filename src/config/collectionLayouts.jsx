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
];
