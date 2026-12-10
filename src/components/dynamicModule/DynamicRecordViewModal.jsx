import { createPortal } from 'react-dom';
import {
  HiOutlineEye,
  HiOutlinePencil,
  HiOutlineX,
  HiOutlineSparkles,
  HiOutlineExternalLink,
} from 'react-icons/hi';
import { getMediaUrl } from '../../utils/imageUrl';
import MediaAssetPreview from '../common/MediaAssetPreview';

export default function DynamicRecordViewModal({
  viewingRecord,
  onClose,
  singleName,
  config,
  isProductCatalogPage,
  isSilverPage,
  isJewelryPage,
  getRowThumbnail,
  getRowLabel,
  openImagePreview,
  openProductPreview,
  onNavigateEdit,
  onOpenEdit,
}) {
  if (!viewingRecord) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/45 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200/90 space-y-4 animate-scaleUp max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#faf5ed] text-[#8b6f4e] flex items-center justify-center font-bold text-sm">
              <HiOutlineEye className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900 leading-tight">
                {`${singleName} Details`}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-400 hover:text-stone-700 cursor-pointer"
          >
            <HiOutlineX className="w-4 h-4" />
          </button>
        </div>

        {/* Media thumbnail if exists */}
        {(() => {
          const rawMedia = getRowThumbnail(viewingRecord);
          const mediaUrl = getMediaUrl(rawMedia);
          if (!mediaUrl) return null;
          return (
            <div className="w-full h-44 rounded-xl overflow-hidden bg-stone-50 border border-stone-200/60 flex items-center justify-center image-preview-container">
              <MediaAssetPreview
                url={mediaUrl}
                alt={getRowLabel(viewingRecord)}
                mode="thumb"
                className="w-full h-full object-contain"
                imgProps={{
                  onError: (e) => {
                    const container = e.currentTarget.closest('.image-preview-container');
                    if (container) container.style.display = 'none';
                  },
                }}
              />
            </div>
          );
        })()}

        {/* Details Grid - Display All Available Fields */}
        <div className="space-y-2 bg-stone-50/70 p-3.5 sm:p-4 rounded-xl border border-stone-200/60 text-xs">
          {/* Name / Title */}
          <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-stone-200/50">
            <span className="text-stone-400 font-medium">Name / Title</span>
            <span className="font-bold text-stone-900 text-right break-words">{getRowLabel(viewingRecord)}</span>
          </div>

          {/* SKU / Tag */}
          {(viewingRecord.basicInfo?.sku || viewingRecord.ornate?.tagNo || viewingRecord.sku) && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">SKU / Tag</span>
              <span className="font-mono text-stone-800 bg-stone-100 px-2 py-0.5 rounded text-[11px]">
                {viewingRecord.basicInfo?.sku || viewingRecord.ornate?.tagNo || viewingRecord.sku}
              </span>
            </div>
          )}

          {/* Web Visibility */}
          {isProductCatalogPage && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Web Visibility</span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${viewingRecord.visibility?.web !== false
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-stone-100 text-stone-500 border-stone-200'
                  }`}
              >
                🌐 {viewingRecord.visibility?.web !== false ? 'Visible on Web' : 'Hidden from Web'}
              </span>
            </div>
          )}

          {/* App Visibility */}
          {isProductCatalogPage && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">App Visibility</span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${viewingRecord.visibility?.app !== false
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : 'bg-stone-100 text-stone-500 border-stone-200'
                  }`}
              >
                📱 {viewingRecord.visibility?.app !== false ? 'Visible in App' : 'Hidden from App'}
              </span>
            </div>
          )}

          {/* Slug */}
          {viewingRecord.slug && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Slug</span>
              <span className="font-mono text-stone-700 bg-stone-100 px-2 py-0.5 rounded text-[11px]">
                /{viewingRecord.slug}
              </span>
            </div>
          )}

          {/* Type / Collection */}
          {viewingRecord.type && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Type</span>
              <span className="capitalize font-semibold text-[#8b6f4e] bg-[#faf5ed] border border-[#e8d8c0] px-2 py-0.5 rounded-full text-[10px]">
                {typeof viewingRecord.type === 'object' ? viewingRecord.type.name : viewingRecord.type}
              </span>
            </div>
          )}

          {/* Status */}
          {viewingRecord.status !== undefined && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Status</span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${String(viewingRecord.status).toLowerCase() === 'inactive'
                    ? 'bg-stone-100 text-stone-600 border-stone-200'
                    : 'bg-[#faf5ed] text-[#8b6f4e] border-[#e8d8c0]'
                  }`}
              >
                {typeof viewingRecord.status === 'object' ? viewingRecord.status.name : String(viewingRecord.status)}
              </span>
            </div>
          )}

          {/* Category Icon */}
          {viewingRecord.icon && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Icon</span>
              <span className="flex items-center gap-1.5 font-semibold text-stone-800">
                {typeof viewingRecord.icon === 'string' &&
                  viewingRecord.icon.length <= 4 &&
                  !viewingRecord.icon.startsWith('http') &&
                  !viewingRecord.icon.startsWith('/') ? (
                  <span className="text-base">{viewingRecord.icon}</span>
                ) : (
                  <div className="w-5 h-5 shrink-0 overflow-hidden rounded flex items-center justify-center">
                    <MediaAssetPreview
                      url={getMediaUrl(
                        typeof viewingRecord.icon === 'object'
                          ? viewingRecord.icon.url
                          : viewingRecord.icon
                      )}
                      alt="Icon"
                      mode="thumb"
                      className="w-5 h-5 object-contain"
                      imgProps={{
                        onError: (e) => { e.currentTarget.style.display = 'none'; },
                      }}
                    />
                  </div>
                )}
                <span className="text-xs font-mono text-stone-600 truncate max-w-[180px]">
                  {typeof viewingRecord.icon === 'object'
                    ? viewingRecord.icon.url
                    : viewingRecord.icon}
                </span>
              </span>
            </div>
          )}

          {/* Category Banner */}
          {viewingRecord.banner && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Banner</span>
              <span className="font-mono text-[11px] text-stone-700 truncate max-w-[200px]">
                {typeof viewingRecord.banner === 'object'
                  ? viewingRecord.banner.url
                  : viewingRecord.banner}
              </span>
            </div>
          )}

          {/* Gallery Images */}
          {Array.isArray(viewingRecord.images) && viewingRecord.images.length > 0 && (
            <div className="flex flex-col gap-1.5 pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">
                Gallery Images ({viewingRecord.images.length})
              </span>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {viewingRecord.images.map((img, i) => (
                  <div key={i} className="flex items-center gap-1.5 px-2 py-1 bg-white rounded-lg border border-stone-200 shadow-2xs">
                    <div className="w-6 h-6 rounded overflow-hidden shrink-0">
                      <MediaAssetPreview
                        url={getMediaUrl(img.url || img)}
                        alt={img.title || `Image ${i + 1}`}
                        mode="thumb"
                        className="w-6 h-6 rounded object-cover"
                        imgProps={{
                          onError: (e) => { e.currentTarget.style.display = 'none'; },
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-stone-700">
                      {img.title || `Image #${i + 1}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Promo Banners */}
          {(Array.isArray(viewingRecord.promoBanners) && viewingRecord.promoBanners.length > 0) && (
            <div className="space-y-2 py-3 border-b border-stone-200/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                  <HiOutlineSparkles className="w-3.5 h-3.5 text-[#8b6f4e]" />
                  <span>Category Promo Banners</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#faf5ed] text-[#8b6f4e] border border-[#e8d8c0]">
                  {viewingRecord.promoBanners.length} Banner{viewingRecord.promoBanners.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 pt-1">
                {viewingRecord.promoBanners.map((p, idx) => {
                  const pImg = p.image?.url || p.url || (typeof p.image === 'string' ? p.image : '') || '';
                  return (
                    <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl border border-stone-200 bg-[#faf7f2]/70">
                      {pImg ? (
                        <div
                          onClick={() => {
                            const allPromoUrls = viewingRecord.promoBanners
                              .map((b) => getMediaUrl(b.image?.url || b.url || (typeof b.image === 'string' ? b.image : '') || ''))
                              .filter(Boolean);
                            openImagePreview(getMediaUrl(pImg), {
                              title: `Category Promo: ${p.title || 'Banner'}`,
                              gallery: allPromoUrls,
                            });
                          }}
                          className="w-16 h-11 rounded-lg overflow-hidden border border-stone-200 shrink-0 cursor-pointer group/vd relative hover:border-[#8b6f4e]/60 transition-all"
                          title="Click to view full preview"
                        >
                          <MediaAssetPreview
                            url={getMediaUrl(pImg)}
                            alt={p.title}
                            mode="thumb"
                            className="w-full h-full object-cover transition-transform group-hover/vd:scale-105"
                            imgProps={{
                              onError: (e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = 'https://placehold.co/100x70/f5efe6/8b6f4e?text=Banner';
                              },
                            }}
                          />
                          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/vd:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <HiOutlineEye className="w-4 h-4" />
                          </div>
                        </div>
                      ) : (
                        <div className="w-16 h-11 rounded-lg bg-stone-200 flex items-center justify-center text-stone-400 text-xs shrink-0">
                          No Img
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-bold text-stone-900 truncate">{p.title || 'Untitled Banner'}</p>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}`}>
                            {p.status || 'active'}
                          </span>
                        </div>
                        {p.subtitle && <p className="text-[11px] text-stone-500 truncate">{p.subtitle}</p>}
                        {(p.link || p.url) && (
                          <p className="text-[10px] font-mono text-[#8b6f4e] truncate mt-0.5 flex items-center gap-1">
                            <HiOutlineExternalLink className="w-3 h-3 shrink-0" />
                            <span>{p.link || p.url}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Chart */}
          {viewingRecord.sizeChart && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Size Chart</span>
              <span className="font-mono text-[11px] text-[#8b6f4e]">
                {typeof viewingRecord.sizeChart === 'object' ? viewingRecord.sizeChart.url : viewingRecord.sizeChart}
              </span>
            </div>
          )}

          {/* SKU / Code */}
          {viewingRecord.sku && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">SKU / Code</span>
              <span className="font-mono font-semibold text-stone-900">{viewingRecord.sku}</span>
            </div>
          )}

          {/* Price */}
          {viewingRecord.price !== undefined && viewingRecord.price !== null && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Price</span>
              <span className="font-bold text-[#8b6f4e] text-sm">₹ {Number(viewingRecord.price).toLocaleString('en-IN')}</span>
            </div>
          )}

          {/* MRP / Sale Price */}
          {viewingRecord.mrp !== undefined && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">MRP</span>
              <span className="font-semibold text-stone-800">₹ {Number(viewingRecord.mrp).toLocaleString('en-IN')}</span>
            </div>
          )}
          {viewingRecord.salePrice !== undefined && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Sale Price</span>
              <span className="font-bold text-emerald-600">₹ {Number(viewingRecord.salePrice).toLocaleString('en-IN')}</span>
            </div>
          )}

          {/* Carat Weight */}
          {viewingRecord.carat !== undefined && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Carat Weight</span>
              <span className="font-semibold text-stone-800">{viewingRecord.carat} ct</span>
            </div>
          )}

          {/* Rate / Carat */}
          {viewingRecord.ratePerCarat && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Rate / Carat (INR)</span>
              <span className="font-semibold text-stone-800">₹ {Number(viewingRecord.ratePerCarat).toLocaleString('en-IN')}</span>
            </div>
          )}
          {viewingRecord.ratePerCaratUSD && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Rate / Carat (USD)</span>
              <span className="font-semibold text-stone-800">$ {Number(viewingRecord.ratePerCaratUSD).toLocaleString('en-US')}</span>
            </div>
          )}

          {/* Size Range */}
          {(viewingRecord.sizeFrom !== undefined || viewingRecord.sizeTo !== undefined) && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Size Range</span>
              <span className="font-semibold text-stone-800">{viewingRecord.sizeFrom} - {viewingRecord.sizeTo} ct</span>
            </div>
          )}

          {/* Karat */}
          {viewingRecord.karat && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Karat</span>
              <span className="font-semibold text-stone-800">{viewingRecord.karat}KT</span>
            </div>
          )}

          {/* Metal Category */}
          {viewingRecord.metalType && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Metal Category</span>
              <span className="font-semibold text-stone-800">{viewingRecord.metalType}</span>
            </div>
          )}

          {/* Metal Color */}
          {viewingRecord.metalColor && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Metal Color</span>
              <span className="font-semibold text-stone-800">{viewingRecord.metalColor}</span>
            </div>
          )}

          {/* Color Swatch */}
          {viewingRecord.colorCode && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Color Swatch</span>
              <span className="flex items-center gap-2">
                <span
                  className="w-4 h-4 rounded-full border border-stone-300 inline-block shadow-2xs"
                  style={{
                    background: viewingRecord.colorCodeEnd
                      ? `linear-gradient(135deg, ${viewingRecord.colorCode}, ${viewingRecord.colorCodeEnd})`
                      : viewingRecord.colorCode,
                  }}
                />
                <span className="font-mono text-stone-700">{viewingRecord.colorCode}</span>
              </span>
            </div>
          )}

          {/* Body Part */}
          {viewingRecord.bodyPart && (
            <div className="flex justify-between items-center pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Body Part</span>
              <span className="capitalize font-semibold text-stone-800">{viewingRecord.bodyPart}</span>
            </div>
          )}

          {/* Description */}
          {viewingRecord.description && (
            <div className="flex flex-col gap-1 pb-2 border-b border-stone-200/50">
              <span className="text-stone-400 font-medium">Description</span>
              <span className="text-stone-700 leading-relaxed text-xs">{viewingRecord.description}</span>
            </div>
          )}

          {/* Any additional config.fields not already rendered */}
          {(config.fields || []).map((f) => {
            const renderedKeys = [
              'name', 'title', 'slug', 'type', 'status', 'icon', 'banner', 'images',
              'promoBanners', 'sizeChart', 'sku', 'price', 'mrp', 'salePrice',
              'carat', 'ratePerCarat', 'ratePerCaratUSD', 'sizeFrom', 'sizeTo', 'karat',
              'metalType', 'metalColor', 'colorCode', 'colorCodeEnd', 'bodyPart', 'description'
            ];
            if (renderedKeys.includes(f.name)) return null;
            const val = viewingRecord[f.name];
            if (val === undefined || val === null || val === '') return null;
            return (
              <div key={f.name} className="flex justify-between items-center pb-2 border-b border-stone-200/50">
                <span className="text-stone-400 font-medium">{f.label || f.name}</span>
                <span className="font-semibold text-stone-800">
                  {typeof val === 'object' ? (val.name || val.title || JSON.stringify(val)) : String(val)}
                </span>
              </div>
            );
          })}

          {/* Timestamps */}
          {viewingRecord.meta?.createdAt && (
            <div className="flex justify-between items-center pb-1">
              <span className="text-stone-400 font-medium">Created On</span>
              <span className="font-medium text-stone-600">
                {new Date(viewingRecord.meta.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          )}

          {viewingRecord.meta?.updatedAt && (
            <div className="flex justify-between items-center">
              <span className="text-stone-400 font-medium">Last Updated</span>
              <span className="font-medium text-stone-600">
                {new Date(viewingRecord.meta.updatedAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          )}
        </div>

        {isSilverPage ? (
          <button
            type="button"
            onClick={() => onNavigateEdit(`/catalog/silver-products/edit/${viewingRecord._id || viewingRecord.id}`)}
            className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
          >
            <HiOutlinePencil className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Edit Silver Product</span>
          </button>
        ) : isJewelryPage ? (
          <button
            type="button"
            onClick={() => onNavigateEdit(`/catalog/jewelry-products/edit/${viewingRecord._id || viewingRecord.id}`)}
            className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
          >
            <HiOutlinePencil className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Edit Jewellery Product</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              const rec = viewingRecord;
              onClose();
              onOpenEdit(rec);
            }}
            className="w-full py-2 bg-[#8b6f4e] hover:bg-[#785e40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
          >
            <HiOutlinePencil className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Edit {singleName}</span>
          </button>
        )}

        {isProductCatalogPage && (
          <button
            type="button"
            onClick={() => openProductPreview(viewingRecord)}
            className="w-full py-2 bg-white border border-[#d6cfc2] hover:bg-[#faf7f2] text-[#785e40] text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2"
          >
            <HiOutlineExternalLink className="w-3.5 h-3.5 stroke-[2]" />
            <span>View on Store</span>
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>,
    document.body
  );
}
