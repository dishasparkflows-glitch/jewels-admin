import { useMemo, useState } from 'react';
import {
  HiOutlinePhotograph,
  HiOutlineCheck,
  HiOutlineCheckCircle,
  HiOutlinePlus,
  HiOutlineCube,
  HiOutlineStar,
  HiOutlineX,
  HiOutlineVideoCamera,
  HiOutlineAdjustments,
  HiOutlineCloudUpload,
  HiOutlineEye,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineExclamationCircle,
} from 'react-icons/hi';
import ColorStatusToggle from '../../../components/common/ColorStatusToggle';
import { getMediaUrl } from '../../../utils/imageUrl';
import { getUploadedObjectKey } from '../../../utils/uploadWithPresignedUrl';
import api from '../../../api/axios';
import { getSphereStyle } from './metalColorHelpers';
import AddMetalColorModal from './AddMetalColorModal';
import VtoStudioModal from './VtoStudioModal';
import CompressionHubModal from './CompressionHubModal';
import { useAddJewelryProductContext } from './AddJewelryProductContext';
import { getUploadTriggerProps } from '../../../utils/filePickerAutoOpen';

const CHECKERBOARD_STYLE = {
  backgroundImage:
    'linear-gradient(45deg, #f3f1ed 25%, transparent 25%), linear-gradient(-45deg, #f3f1ed 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f3f1ed 75%), linear-gradient(-45deg, transparent 75%, #f3f1ed 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
};

export default function Step4GoldMedia() {
  const {
    getStepPosition,
    isSilverProduct,
    productColors,
    colorsList,
    activeMediaColor,
    setActiveMediaColor,
    mediaImages,
    mediaVideos,
    vtoConfigs,
    colorStatuses,
    setColorStatuses,
    activeMediaSubTab,
    setActiveMediaSubTab,
    setIsAddColorModalOpen,
    setCompressionTab,
    setSelectedCompressionIds,
    setCompressionPreviews,
    setShowCompressionHub,
    imageUploadPolicy,
    handleMixedMediaUpload,
    handleOpenImagePreview,
    handleSetPrimaryMedia,
    handleReorderMedia,
    isSizeInKb,
    formatMediaSize,
    handleRemoveMedia,
    setViewingCompressionMedia,
    handleRemoveVideo,
    handleOpenVtoStudio,
  } = useAddJewelryProductContext();

  const [assetFilter, setAssetFilter] = useState('all'); // 'all' | 'images' | 'videos'
  const [isDropActive, setIsDropActive] = useState(false);
  const [draggedImgIdx, setDraggedImgIdx] = useState(null);
  const [dragOverImgIdx, setDragOverImgIdx] = useState(null);

  const activeImages = useMemo(
    () => mediaImages[activeMediaColor] || [],
    [mediaImages, activeMediaColor]
  );
  const activeVideos = useMemo(
    () => mediaVideos[activeMediaColor] || [],
    [mediaVideos, activeMediaColor]
  );
  const activeTotalMedia = activeImages.length + activeVideos.length;
  const activeColorEnabled = colorStatuses[activeMediaColor] !== 'inactive';
  const activeVto = vtoConfigs[activeMediaColor] || {};
  const isVtoConfigured = Boolean(activeVto.isConfigured);

  // Portfolio readiness KPIs across all metal colors
  const portfolioStats = useMemo(() => {
    const targetColors = isSilverProduct ? [''] : productColors;
    let totalAssets = 0;
    let colorsWithMedia = 0;
    let vtoReadyCount = 0;

    targetColors.forEach((c) => {
      const count = (mediaImages[c] || []).length + (mediaVideos[c] || []).length;
      totalAssets += count;
      if (count > 0) colorsWithMedia += 1;
      if (vtoConfigs[c]?.isConfigured) vtoReadyCount += 1;
    });

    return {
      totalColors: targetColors.length,
      colorsWithMedia,
      missingMediaColors: Math.max(0, targetColors.length - colorsWithMedia),
      totalAssets,
      vtoReadyCount,
    };
  }, [isSilverProduct, productColors, mediaImages, mediaVideos, vtoConfigs]);

  const activeSphere = useMemo(() => {
    const matched =
      colorsList.find((c) => c.name?.toLowerCase() === (activeMediaColor || '').toLowerCase()) ||
      { name: activeMediaColor };
    return getSphereStyle(matched);
  }, [colorsList, activeMediaColor]);

  const handleDropFiles = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDropActive(false);
    const files = e.dataTransfer?.files;
    if (files?.length) {
      handleMixedMediaUpload({ target: { files } }, activeMediaColor);
    }
  };

  const showImages = assetFilter === 'all' || assetFilter === 'images';
  const showVideos = assetFilter === 'all' || assetFilter === 'videos';

  return (
    <div className="bg-white rounded-xl border border-[#e3d9ca] shadow-2xs overflow-hidden animate-fadeIn">
      {/* ─── ERP Step Header & Readiness Summary Bar ─── */}
      <div className="px-4 py-3 sm:px-5 bg-[#faf7f2] border-b border-[#ede4d7] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
            className="w-6 h-6 rounded-lg bg-[#8b6f4e] text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0"
          >
            {getStepPosition(4)}
          </span>
          <div className="min-w-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Product Media &amp; Virtual Try-On (VTO)
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5 truncate">
              Manage high-resolution gallery assets, gallery sort order, and VTO calibration per metal finish.
            </p>
          </div>
        </div>

        {/* Portfolio Readiness KPIs */}
        {!isSilverProduct && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums ${
                portfolioStats.missingMediaColors === 0 && portfolioStats.totalColors > 0
                  ? 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
                  : 'bg-amber-50/90 border-amber-200/80 text-amber-800'
              }`}
            >
              {portfolioStats.missingMediaColors === 0 ? (
                <HiOutlineCheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <HiOutlineExclamationCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span>
                {portfolioStats.colorsWithMedia}/{portfolioStats.totalColors} Variants Covered
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200/90 bg-white text-[11px] font-semibold text-stone-700 tabular-nums">
              <HiOutlinePhotograph className="w-3.5 h-3.5 text-stone-400" />
              <span>{portfolioStats.totalAssets} Total Assets</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200/90 bg-white text-[11px] font-semibold text-stone-700 tabular-nums">
              <HiOutlineCube className="w-3.5 h-3.5 text-stone-400" />
              <span>
                {portfolioStats.vtoReadyCount}/{portfolioStats.totalColors} VTO
              </span>
            </span>
          </div>
        )}
      </div>

      {/* ─── Master-Detail ERP Asset Workbench ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* LEFT PANEL: METAL COLOR MATRIX */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-stone-200/80 bg-stone-50/45 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              {isSilverProduct ? 'Product Media' : 'Metal Variants'}
            </h4>
            {!isSilverProduct && (
              <span className="text-[10px] font-semibold text-stone-500 bg-white border border-stone-200/80 px-2 py-0.5 rounded-full tabular-nums">
                {productColors.length}
              </span>
            )}
          </div>

          {isSilverProduct ? (
            <p className="text-xs leading-relaxed text-stone-500">
              Upload studio photos and spin videos for this silver product.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                {productColors.map((colorName) => {
                  const colorObj =
                    colorsList.find((c) => c.name.toLowerCase() === colorName.toLowerCase()) || {
                      name: colorName,
                    };
                  const sphere = getSphereStyle(colorObj);
                  const isActive = activeMediaColor === colorName;
                  const cImages = mediaImages[colorName] || [];
                  const cVideos = mediaVideos[colorName] || [];
                  const totalMedia = cImages.length + cVideos.length;
                  const thumbUrl =
                    (cImages.find((im) => im.isPrimary) || cImages[0])?.url || '';
                  const isColorVto = Boolean(vtoConfigs[colorName]?.isConfigured);
                  const isColorDisabled = colorStatuses[colorName] === 'inactive';

                  return (
                    <button
                      key={colorName}
                      type="button"
                      onClick={() => {
                        setActiveMediaColor(colorName);
                        setAssetFilter('all');
                      }}
                      className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-white border-[#8b6f4e] ring-1 ring-[#8b6f4e]/25 shadow-xs'
                          : 'bg-white/75 border-stone-200/80 hover:border-stone-300 hover:bg-white'
                      } ${isColorDisabled && !isActive ? 'opacity-70' : ''}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                          className="w-7 h-7 rounded-full shrink-0 border border-black/10 shadow-2xs"
                          style={{
                            background: sphere.gradient,
                            boxShadow: sphere.shadow,
                          }}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-xs font-bold text-stone-900 truncate">
                              {colorName}
                            </p>
                            {isColorDisabled && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-stone-100 text-stone-500 border border-stone-200 shrink-0">
                                Off
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 mt-0.5 text-[10.5px]">
                            <span
                              className={`font-semibold tabular-nums ${
                                totalMedia > 0 ? 'text-stone-600' : 'text-amber-700'
                              }`}
                            >
                              {totalMedia > 0 ? `${totalMedia} asset${totalMedia === 1 ? '' : 's'}` : 'Needs media'}
                            </span>
                            <span className="text-stone-300">·</span>
                            <span
                              className={`font-medium ${
                                isColorVto ? 'text-emerald-700' : 'text-stone-400'
                              }`}
                            >
                              {isColorVto ? 'VTO Ready' : 'No VTO'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {thumbUrl && (
                          <img
                            src={getMediaUrl(thumbUrl) || thumbUrl}
                            alt=""
                            className="w-7 h-7 rounded-md object-cover border border-stone-200 bg-stone-50"
                          />
                        )}
                        {isActive && (
                          <span className="w-5 h-5 rounded-full bg-[#8b6f4e] text-white flex items-center justify-center shrink-0">
                            <HiOutlineCheck className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsAddColorModalOpen(true)}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-stone-300 hover:border-[#8b6f4e] bg-white hover:bg-[#faf7f2] text-stone-700 hover:text-[#8b6f4e] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              >
                <HiOutlinePlus className="w-3.5 h-3.5" />
                <span>Add Metal Color</span>
              </button>
            </>
          )}
        </aside>

        {/* RIGHT PANEL: ACTIVE VARIANT DAM WORKSPACE */}
        <div className="lg:col-span-8 xl:col-span-9 p-4 sm:p-5 space-y-4 bg-white min-w-0">
          {/* Active Metal Header + Status + Sub-tabs */}
          <div className="rounded-xl border border-stone-200/90 bg-stone-50/40 overflow-hidden">
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {!isSilverProduct && (
                  <div
                    className="w-8 h-8 rounded-full shrink-0 border border-black/10 shadow-2xs"
                    style={{
                      background: activeSphere.gradient,
                      boxShadow: activeSphere.shadow,
                    }}
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-stone-900 truncate">
                      {isSilverProduct ? 'Silver Product' : activeMediaColor}
                    </h4>
                    {!isSilverProduct && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          activeColorEnabled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : 'bg-stone-100 text-stone-500 border-stone-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            activeColorEnabled ? 'bg-emerald-500' : 'bg-stone-400'
                          }`}
                        />
                        {activeColorEnabled ? 'Active Variant' : 'Hidden Variant'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                    {activeImages.length} {activeImages.length === 1 ? 'image' : 'images'}
                    <span className="mx-1.5 text-stone-300">·</span>
                    {activeVideos.length} {activeVideos.length === 1 ? 'video' : 'videos'}
                    <span className="mx-1.5 text-stone-300">·</span>
                    {isVtoConfigured ? 'VTO calibrated' : 'VTO pending'}
                  </p>
                </div>
              </div>

              {!isSilverProduct && (
                <div className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-white px-3 py-1.5 shadow-2xs">
                  <ColorStatusToggle
                    name={activeMediaColor}
                    status={colorStatuses[activeMediaColor]}
                    disabled={!activeMediaColor}
                    onChange={(status) =>
                      setColorStatuses((previous) => ({ ...previous, [activeMediaColor]: status }))
                    }
                  />
                </div>
              )}
            </div>

            {/* Clean Underline Tabs & Filter Bar */}
            <div className="px-4 border-t border-stone-200/70 bg-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-5 -mb-px overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveMediaSubTab('media')}
                  className={`inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeMediaSubTab === 'media' || activeMediaSubTab === 'images'
                      ? 'border-[#8b6f4e] text-[#8b6f4e]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <HiOutlinePhotograph className="w-4 h-4" />
                  <span>Media Gallery</span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums ${
                      activeMediaSubTab === 'media' || activeMediaSubTab === 'images'
                        ? 'bg-[#8b6f4e]/10 text-[#8b6f4e]'
                        : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {activeTotalMedia}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveMediaSubTab('vto')}
                  className={`inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeMediaSubTab === 'vto'
                      ? 'border-[#8b6f4e] text-[#8b6f4e]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <HiOutlineCube className="w-4 h-4" />
                  <span>VTO Studio</span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                      isVtoConfigured
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {isVtoConfigured ? 'Ready' : '0/1'}
                  </span>
                </button>
              </div>

              {/* Right Utility Actions */}
              <div className="flex flex-wrap items-center gap-2 py-2">
                {(activeMediaSubTab === 'media' || activeMediaSubTab === 'images') && activeTotalMedia > 0 && (
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-stone-100 border border-stone-200/80">
                    {[
                      { id: 'all', label: `All (${activeTotalMedia})` },
                      { id: 'images', label: `Images (${activeImages.length})` },
                      { id: 'videos', label: `Videos (${activeVideos.length})` },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAssetFilter(opt.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer tabular-nums ${
                          assetFilter === opt.id
                            ? 'bg-white text-stone-900 shadow-2xs'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {!isSilverProduct &&
                  imageUploadPolicy?.enabled === false &&
                  activeTotalMedia > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCompressionTab('all');
                        const allIds = [
                          ...activeImages.map((img) => img.id),
                          ...activeVideos.map((vid) => vid.id),
                        ];
                        setSelectedCompressionIds(allIds);
                        setCompressionPreviews({});
                        setShowCompressionHub(true);
                      }}
                      className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-[#d9c4a8] bg-[#faf5ee] hover:bg-[#f2e6d5] px-3 text-[11px] font-bold text-[#785e40] shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                      title="Open Media Compression & Optimizer"
                    >
                      <HiOutlinePhotograph className="w-3.5 h-3.5 text-[#8b6f4e]" />
                      <span>Optimize Media</span>
                    </button>
                  )}
              </div>
            </div>
          </div>

          {/* ─── TAB 1: REORDERABLE DAM MEDIA GRID ─── */}
          {(activeMediaSubTab === 'media' || activeMediaSubTab === 'images') && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-2.5">
                {/* Interactive Drag-and-Drop Upload Tile */}
                <label
                  htmlFor="metal-color-upload-input"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!isDropActive) setIsDropActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDropActive(false);
                  }}
                  onDrop={handleDropFiles}
                  {...getUploadTriggerProps(null, { fileInputId: 'metal-color-upload-input' })}
                  className={`h-full min-h-[128px] w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-2.5 text-center transition-all cursor-pointer group ${
                    isDropActive
                      ? 'border-[#8b6f4e] bg-[#faf5ee] ring-2 ring-[#8b6f4e]/25 scale-[1.01]'
                      : 'border-stone-300 hover:border-[#8b6f4e] bg-[#fdfcfb] hover:bg-[#faf7f2]/70'
                  }`}
                >
                  <input
                    id="metal-color-upload-input"
                    type="file"
                    multiple
                    accept="image/*,video/mp4,video/webm,video/quicktime,video/*"
                    onChange={(e) => handleMixedMediaUpload(e, activeMediaColor)}
                    className="hidden"
                  />
                  <div className="w-8 h-8 rounded-full border border-stone-200 group-hover:border-[#8b6f4e] bg-white group-hover:bg-[#faf5ee] text-stone-500 group-hover:text-[#8b6f4e] flex items-center justify-center transition-all mb-1.5 shadow-2xs group-hover:scale-105">
                    <HiOutlineCloudUpload className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-stone-800 group-hover:text-[#8b6f4e] leading-tight">
                    {isDropActive ? 'Drop Files' : 'Upload Media'}
                  </span>
                  <span className="text-[9.5px] text-stone-400 mt-0.5 leading-tight">
                    JPG, PNG, MP4
                  </span>
                </label>

                {/* Uploaded Image Asset Cards */}
                {showImages &&
                  activeImages.map((img, i) => {
                    const gallery = activeImages.map((m) => m.url);
                    const hasValidSize = Boolean(img.size) || Number(img.fileSize) > 0;
                    const fileSizeText = hasValidSize
                      ? img.size || formatMediaSize(img.fileSize)
                      : '';
                    const inKb = hasValidSize ? isSizeInKb(img.fileSize || img.size) : true;
                    const isDragging = draggedImgIdx === i;
                    const isDragOver = dragOverImgIdx === i;

                    return (
                      <div
                        key={img.id || i}
                        draggable
                        onDragStart={(e) => {
                          setDraggedImgIdx(i);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(i));
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (draggedImgIdx === null) return;
                          if (dragOverImgIdx !== i) setDragOverImgIdx(i);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggedImgIdx !== null && draggedImgIdx !== i) {
                            handleReorderMedia(activeMediaColor, draggedImgIdx, i);
                          }
                          setDraggedImgIdx(null);
                          setDragOverImgIdx(null);
                        }}
                        onDragEnd={() => {
                          setDraggedImgIdx(null);
                          setDragOverImgIdx(null);
                        }}
                        className={`rounded-xl border bg-white overflow-hidden flex flex-col transition-all group ${
                          isDragging
                            ? 'opacity-45 border-[#8b6f4e] scale-[0.98]'
                            : isDragOver
                            ? 'border-[#8b6f4e] ring-2 ring-[#8b6f4e]/30 shadow-md'
                            : 'border-stone-200/90 hover:border-stone-300 shadow-2xs hover:shadow-sm'
                        }`}
                      >
                        {/* Clean Studio Viewport */}
                        <div
                          onClick={() => handleOpenImagePreview(img.url, gallery)}
                          className="relative aspect-square w-full bg-[#f9f8f6] overflow-hidden cursor-pointer"
                          title="Click to inspect full image · Drag card to reorder"
                        >
                          <img
                            src={getMediaUrl(img.url) || img.url}
                            alt={`${activeMediaColor} ${i + 1}`}
                            onError={(e) => {
                              const key = img.key || getUploadedObjectKey(img.url);
                              if (key && !e.target.dataset.fallback) {
                                e.target.dataset.fallback = 'true';
                                const backendBase = api.defaults?.baseURL || '';
                                e.target.src = `${backendBase}/upload/file?key=${encodeURIComponent(key)}`;
                              }
                            }}
                            className="w-full h-full object-contain p-2 transition-transform duration-200 group-hover:scale-105"
                          />

                          {/* Hover Inspect Pill */}
                          <div className="absolute inset-0 bg-stone-900/15 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-stone-800 text-[10px] font-semibold shadow-sm">
                              <HiOutlineEye className="w-3.5 h-3.5" />
                              Inspect
                            </span>
                          </div>

                          {/* Top Left Primary Badge / Set Primary */}
                          {img.isPrimary ? (
                            <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#8b6f4e] text-white shadow-xs inline-flex items-center gap-1">
                              <HiOutlineStar className="w-3 h-3 fill-white" />
                              Primary
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSetPrimaryMedia(activeMediaColor, img.id);
                              }}
                              className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-stone-900/65 hover:bg-[#8b6f4e] text-white opacity-0 group-hover:opacity-100 transition-all shadow-xs cursor-pointer text-[10px] font-semibold inline-flex items-center gap-1"
                              title="Set as Primary listing image"
                            >
                              <HiOutlineStar className="w-3 h-3" />
                              <span>Set Primary</span>
                            </button>
                          )}

                          {/* Top Right Delete Action */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveMedia(activeMediaColor, img.id);
                            }}
                            className="absolute top-2 right-2 z-10 p-1 rounded-md bg-white/90 hover:bg-rose-600 text-stone-600 hover:text-white opacity-0 group-hover:opacity-100 transition-all shadow-xs border border-stone-200/80 hover:border-rose-600 cursor-pointer"
                            title="Remove image"
                          >
                            <HiOutlineX className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Structured ERP Asset Card Footer */}
                        <div className="px-2 py-1 border-t border-stone-100 bg-white flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-[10px] font-bold font-mono text-stone-700 tabular-nums">
                              #{i + 1}
                            </span>
                            {fileSizeText && (
                              <span
                                className={`px-1 py-0.5 rounded text-[9px] font-semibold font-mono border truncate leading-none ${
                                  inKb
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                    : 'bg-amber-50 text-amber-800 border-amber-200/80'
                                }`}
                              >
                                {fileSizeText}
                              </span>
                            )}
                          </div>

                          {/* Explicit Sequence Stepper Arrows */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => handleReorderMedia(activeMediaColor, i, i - 1)}
                              title="Move earlier in gallery"
                              className="w-5 h-5 rounded flex items-center justify-center text-stone-400 hover:text-stone-800 hover:bg-stone-100 disabled:opacity-25 disabled:pointer-events-none cursor-pointer transition-colors"
                            >
                              <HiOutlineChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={i === activeImages.length - 1}
                              onClick={() => handleReorderMedia(activeMediaColor, i, i + 1)}
                              title="Move later in gallery"
                              className="w-5 h-5 rounded flex items-center justify-center text-stone-400 hover:text-stone-800 hover:bg-stone-100 disabled:opacity-25 disabled:pointer-events-none cursor-pointer transition-colors"
                            >
                              <HiOutlineChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                {/* Uploaded Video Asset Cards */}
                {showVideos &&
                  activeVideos.map((vid, i) => (
                    <div
                      key={vid.id || `video-${i}`}
                      className="rounded-xl border border-stone-200/90 bg-white overflow-hidden flex flex-col shadow-2xs hover:shadow-sm hover:border-stone-300 transition-all group"
                    >
                      <div
                        onClick={() => setViewingCompressionMedia({ ...vid, mediaType: 'video' })}
                        className="relative aspect-square w-full bg-stone-950 overflow-hidden cursor-pointer"
                        title="Click to inspect & play video"
                      >
                        <video
                          src={getMediaUrl(vid.url) || vid.url}
                          className="w-full h-full object-cover opacity-75 group-hover:opacity-90 transition-opacity"
                        />

                        <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/75 text-amber-300 backdrop-blur-xs shadow-xs">
                          <HiOutlineVideoCamera className="w-3 h-3" />
                          Video
                        </span>

                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center group-hover:scale-110 transition-transform shadow-md border border-white/20">
                            <svg className="w-4 h-4 fill-white translate-x-0.5" viewBox="0 0 24 24">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveVideo(activeMediaColor, vid.id);
                          }}
                          className="absolute top-2 right-2 z-10 p-1 rounded-md bg-white/90 hover:bg-rose-600 text-stone-700 hover:text-white opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-xs"
                          title="Remove video"
                        >
                          <HiOutlineX className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="px-2 py-1 border-t border-stone-100 bg-white flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-semibold text-stone-700 truncate">
                          {vid.title || vid.name || `Video #${i + 1}`}
                        </span>
                        {(vid.size || Number(vid.fileSize) > 0) && (
                          <span className="text-[9px] font-bold font-mono text-stone-500 bg-stone-100 px-1 py-0.5 rounded shrink-0 leading-none">
                            {vid.size || formatMediaSize(vid.fileSize)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>

              {assetFilter === 'videos' && activeVideos.length === 0 && (
                <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/40 p-6 text-center text-xs text-stone-400">
                  No videos uploaded for {activeMediaColor} yet. Drop an MP4 file onto the upload card above.
                </div>
              )}

              {assetFilter === 'images' && activeImages.length === 0 && (
                <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/40 p-6 text-center text-xs text-stone-400">
                  No images uploaded for {activeMediaColor} yet.
                </div>
              )}
            </div>
          )}

          {/* ─── TAB 2: ENTERPRISE VTO STUDIO READOUT ─── */}
          {activeMediaSubTab === 'vto' && (
            <div className="rounded-xl border border-stone-200/90 bg-[#faf8f5] p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    style={activeVto.overlayUrl ? CHECKERBOARD_STYLE : undefined}
                    className="w-16 h-16 rounded-xl bg-white border border-stone-200/90 flex items-center justify-center overflow-hidden shadow-2xs shrink-0"
                  >
                    {activeVto.overlayUrl ? (
                      <img
                        src={getMediaUrl(activeVto.overlayUrl) || activeVto.overlayUrl}
                        alt="VTO Overlay Asset"
                        className="w-full h-full object-contain p-1.5"
                      />
                    ) : (
                      <HiOutlineCube className="w-7 h-7 text-[#8b6f4e]/80" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h5 className="text-xs font-bold text-stone-900 truncate font-mono">
                        {activeVto.overlayName || `${activeMediaColor} Virtual Try-On Asset`}
                      </h5>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isVtoConfigured
                            ? 'bg-[#e8f7ee] text-[#1b7a43] border-[#c4ebd1]/80'
                            : 'bg-stone-100 text-stone-500 border-stone-200'
                        }`}
                      >
                        {isVtoConfigured ? 'Calibrated & Ready' : 'Not Configured'}
                      </span>
                    </div>

                    <p className="text-[11px] text-stone-500">
                      {isVtoConfigured
                        ? `${activeVto.overlaySize || 'Transparent PNG'} · Updated ${activeVto.uploadedAt || 'Ready for storefront try-on'}`
                        : 'Assign a transparent PNG overlay and calibrate anchor coordinates in VTO Studio.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenVtoStudio(activeMediaColor)}
                  style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                  className="inline-flex items-center justify-center gap-2 px-4 h-9 text-xs font-semibold text-white rounded-xl hover:brightness-95 active:scale-[0.98] transition-all shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <HiOutlineAdjustments className="w-4 h-4" />
                  <span>{isVtoConfigured ? 'Recalibrate VTO' : 'Launch VTO Studio'}</span>
                </button>
              </div>

              {/* Calibration Specs Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-stone-200/70">
                {[
                  { label: 'Placement Anchor', value: activeVto.vtoCategory ? String(activeVto.vtoCategory).toUpperCase() : 'HAND' },
                  { label: 'Scale Factor', value: `${Number(activeVto.scale ?? 100).toFixed(0)}%` },
                  { label: 'Axis Offset (T / L)', value: `${Number(activeVto.top ?? 50).toFixed(1)}% / ${Number(activeVto.left ?? 50).toFixed(1)}%` },
                  { label: 'Rotation Angle', value: `${Number(activeVto.rotation ?? 0).toFixed(1)}°` },
                ].map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-lg bg-white border border-stone-200/80 px-3 py-2"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      {spec.label}
                    </p>
                    <p className="text-xs font-bold font-mono text-stone-800 mt-0.5 tabular-nums">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Associated Step Modals */}
      <CompressionHubModal />
      <VtoStudioModal />
      <AddMetalColorModal />
    </div>
  );
}
