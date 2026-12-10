import { createPortal } from 'react-dom';
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineEye,
  HiOutlineX,
  HiOutlineUpload,
  HiOutlinePhotograph,
  HiOutlineSparkles,
  HiOutlineExternalLink,
  HiOutlineFolder,
} from 'react-icons/hi';
import ThemeImageField from '../common/ThemeImageField';
import MediaAssetPreview from '../common/MediaAssetPreview';
import Dropdown from '../common/Dropdown';
import { EditActionButton, DeleteActionButton } from '../common/RowActions';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';
import { getMediaUrl } from '../../utils/imageUrl';

export default function DynamicFormModal({
  isOpen,
  onClose,
  isCategoryPage,
  singleName,
  config,
  currentTheme,
  editingRecord,
  formData,
  setFormData,
  categoryModalTab,
  setCategoryModalTab,
  uploadingField,
  uploadingBannerIndex,
  bannerFileInputRefs,
  lookupData,
  saving,
  onSubmit,
  onPendingThemeImagesChange,
  onClearPendingThemeImages,
  onFileUpload,
  onClearImageField,
  onAddBannerBox,
  onUploadBannerImageAtIndex,
  onUpdateBannerTitle,
  onDeletePromoBannerItem,
  openImagePreview,
}) {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/40 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`bg-[#fcfbf9] rounded-2xl sm:rounded-3xl ${isCategoryPage
            ? 'max-w-4xl flex flex-col overflow-hidden'
            : 'max-w-lg p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto'
          } w-full shadow-2xl border border-stone-200 animate-in fade-in zoom-in duration-200 max-h-[90vh]`}
        onClick={(e) => e.stopPropagation()}
      >
        {isCategoryPage ? (
          <div className="flex items-center justify-between px-5 sm:px-7 py-4 sm:py-5 border-b border-stone-200/80 bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-700 shrink-0">
                <HiOutlineFolder className="w-5 h-5 text-stone-700" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight">
                  {editingRecord ? 'Edit Category' : 'Add Category'}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Configure category details, visual assets, and sizing rules
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
            >
              <HiOutlineX className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between pb-3.5 border-b border-stone-100">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-stone-900 tracking-tight">
                {editingRecord ? 'Edit' : 'Add'} {singleName}
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8b6f4e] block mt-0.5">
                LUXURY CATALOG MANAGEMENT
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-50 rounded-xl transition-colors cursor-pointer"
            >
              <HiOutlineX className="w-5 h-5" />
            </button>
          </div>
        )}

        {isCategoryPage ? (() => {
          const promoBannerCount = Array.isArray(formData.promoBanners) ? formData.promoBanners.length : 0;
          const sizingRules = Array.isArray(formData.sizingConfig)
            ? formData.sizingConfig
            : formData.sizingConfig && typeof formData.sizingConfig === 'object'
              ? [formData.sizingConfig]
              : [];

          const iconUrlCheck = typeof formData.icon === 'object' ? formData.icon?.url || '' : formData.icon || '';
          const bannerUrlCheck = typeof formData.banner === 'object' ? formData.banner?.url || '' : formData.banner || '';
          const sizeChartUrlCheck = typeof formData.sizeChart === 'object' ? formData.sizeChart?.url || '' : formData.sizeChart || '';
          const mediaUploadedCount = [iconUrlCheck, bannerUrlCheck, sizeChartUrlCheck].filter((u) => Boolean(String(u || '').trim())).length;

          const categoryTabs = [
            { id: 'details', label: 'General Details' },
            { id: 'media', label: 'Media & Size Chart', badge: `${mediaUploadedCount}/3` },
            { id: 'banners', label: 'Promo Banners', badge: promoBannerCount > 0 ? String(promoBannerCount) : null },
            { id: 'sizing', label: 'Sizing Rules', badge: sizingRules.length > 0 ? String(sizingRules.length) : null },
          ];
          const activeTabIdx = Math.max(0, categoryTabs.findIndex((t) => t.id === categoryModalTab));

          const updateSizingRule = (idx, updater) => {
            setFormData((prev) => {
              const list = Array.isArray(prev.sizingConfig)
                ? [...prev.sizingConfig]
                : prev.sizingConfig && typeof prev.sizingConfig === 'object'
                  ? [prev.sizingConfig]
                  : [];
              const current = list[idx] || {};
              list[idx] = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
              return { ...prev, sizingConfig: list };
            });
          };

          const addSizingRule = () => {
            setFormData((prev) => {
              const list = Array.isArray(prev.sizingConfig)
                ? [...prev.sizingConfig]
                : prev.sizingConfig && typeof prev.sizingConfig === 'object'
                  ? [prev.sizingConfig]
                  : [];
              list.push({
                _isNew: true,
                sizeType: '',
                isScalable: true,
                sizeLabel: 'Size',
                baseSize: 7.0,
                stepSize: 1.0,
                percentPerStep: 2.5,
              });
              return { ...prev, sizingConfig: list };
            });
          };

          const removeSizingRule = (idx) => {
            setFormData((prev) => {
              const list = Array.isArray(prev.sizingConfig) ? [...prev.sizingConfig] : [];
              if (list.length <= 1) return prev;
              list.splice(idx, 1);
              return { ...prev, sizingConfig: list };
            });
          };

          return (
            <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* ─── HORIZONTAL TAB NAVIGATION ─── */}
              <div className="px-5 sm:px-7 bg-white border-b border-stone-200/80 flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
                {categoryTabs.map((tab) => {
                  const isActive = categoryModalTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryModalTab(tab.id)}
                      style={
                        isActive
                          ? { borderBottomColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)', color: '#1c1917' }
                          : undefined
                      }
                      className={`relative flex items-center gap-2 whitespace-nowrap px-3 sm:px-4 py-3 text-xs sm:text-[13px] border-b-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'font-bold border-[var(--theme-primary,#8b6f4e)] text-stone-900'
                          : 'font-medium border-transparent text-stone-500 hover:text-stone-800 hover:bg-stone-50/70'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.badge && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                            isActive
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 text-stone-600 border border-stone-200/80'
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* ─── ACTIVE TAB CONTENT ─── */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                {/* TAB 1: GENERAL DETAILS */}
                {categoryModalTab === 'details' && (
                  <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-5 shadow-2xs">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900 leading-tight">
                        General Information
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start">
                      {/* Category Name */}
                      <div>
                        <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                          Category Name <span className="text-rose-500 font-bold">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Rings, Necklaces, Bracelets"
                          value={formData.name || ''}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, name: e.target.value }))
                          }
                          className="w-full h-11 px-4 text-xs sm:text-sm font-medium text-stone-900 bg-white border border-stone-200 rounded-xl hover:border-stone-300 focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs placeholder:text-stone-400"
                        />
                      </div>

                      {/* Category Type */}
                      <div>
                        <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                          Category Type
                        </label>
                        <Dropdown
                          value={formData.type || 'category'}
                          onChange={(val) =>
                            setFormData((prev) => ({ ...prev, type: val }))
                          }
                          options={[
                            { value: 'category', label: 'Category' },
                            { value: 'collection', label: 'Collection' },
                          ]}
                          placeholder="Select Category Type"
                          size="field"
                          buttonClassName="w-full h-11 px-4 rounded-xl border border-stone-200 hover:border-stone-300 bg-white text-stone-900 text-xs sm:text-sm font-medium shadow-2xs flex items-center justify-between"
                        />
                      </div>

                      {/* Display Order */}
                      <div>
                        <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                          Display Order
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={formData.order !== undefined && formData.order !== null ? formData.order : ''}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              order: e.target.value === '' ? '' : Number(e.target.value),
                            }))
                          }
                          className="w-full h-11 px-4 text-xs sm:text-sm font-medium text-stone-900 bg-white border border-stone-200 rounded-xl hover:border-stone-300 focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs placeholder:text-stone-400"
                        />
                      </div>

                      {/* Category Status Toggle */}
                      <div>
                        <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                          Category Status
                        </label>
                        <div className="h-11 flex items-center justify-between px-4 bg-white border border-stone-200 rounded-xl hover:border-stone-300 transition-colors shadow-2xs">
                          <span className="text-xs sm:text-sm font-semibold text-stone-800">
                            {formData.status === 'active'
                              ? 'Active (Visible on Storefront)'
                              : 'Inactive (Hidden)'}
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={formData.status === 'active'}
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                status: prev.status === 'active' ? 'inactive' : 'active',
                              }))
                            }
                            style={
                              formData.status === 'active'
                                ? {
                                  backgroundColor:
                                    currentTheme?.primary || 'var(--theme-primary, #855836)',
                                }
                                : undefined
                            }
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${formData.status === 'active'
                                ? 'bg-[var(--theme-primary,#855836)]'
                                : 'bg-stone-300'
                              }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${formData.status === 'active'
                                  ? 'translate-x-4'
                                  : 'translate-x-0'
                                }`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: MEDIA & SIZE CHART */}
                {categoryModalTab === 'media' && (
                  <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-2xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                      {/* Col 1: Category Icon */}
                      {(() => {
                        const iconVal = formData.icon;
                        const iconUrl = typeof iconVal === 'object' ? iconVal?.url || '' : iconVal || '';
                        const hasIcon = Boolean(iconUrl && typeof iconUrl === 'string' && iconUrl.trim().length > 0);

                        return (
                          <div className="flex flex-col h-full">
                            <div className="mb-2">
                              <label className="text-xs font-bold text-stone-900 block leading-tight">
                                Category Icon <span className="text-rose-500 font-bold">*</span>
                              </label>
                            </div>

                            <div className="flex-1 min-h-[164px] relative rounded-xl border border-dashed border-stone-200 hover:border-[#8b6f4e] bg-white p-3 flex flex-col items-center justify-center text-center transition-all group shadow-2xs">
                              {uploadingField === 'icon' ? (
                                <div className="flex flex-col items-center justify-center py-4 gap-2">
                                  <div className="w-6 h-6 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                  <span className="text-[11px] font-medium text-[#8b6f4e]">Uploading icon...</span>
                                </div>
                              ) : hasIcon ? (
                                <div className="flex flex-col items-center justify-center w-full h-full py-1">
                                  <div
                                    onClick={() => iconUrl && openImagePreview(getMediaUrl(iconUrl), { title: `${formData.name || 'Category'} Icon` })}
                                    className="w-20 h-20 rounded-xl border border-stone-100 bg-[#FAF4ED]/50 p-2 flex items-center justify-center overflow-hidden shadow-2xs mb-2.5 cursor-pointer group/icon relative hover:border-[#8b6f4e]/50 transition-all"
                                    title="Click to zoom in"
                                  >
                                    <MediaAssetPreview
                                      url={getMediaUrl(iconUrl)}
                                      alt="Category Icon"
                                      mode="thumb"
                                      className="w-full h-full object-contain transition-transform group-hover/icon:scale-105"
                                      imgProps={{ onError: (e) => { e.currentTarget.style.display = 'none'; } }}
                                    />
                                    <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/icon:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <HiOutlineEye className="w-4 h-4" />
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <label
                                      {...getUploadTriggerProps()}
                                      className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                    >
                                      <span>Change</span>
                                      <input
                                        type="file"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            onFileUpload('icon', file, 'categories');
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                    </label>
                                    <span className="text-stone-300">•</span>
                                    <button
                                      type="button"
                                      onClick={() => onClearImageField('icon')}
                                      className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <label
                                  {...getUploadTriggerProps()}
                                  className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-3 group rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                >
                                  <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        onFileUpload('icon', file, 'categories');
                                        e.target.value = '';
                                      }
                                    }}
                                  />
                                  <HiOutlinePhotograph className="w-8 h-8 text-stone-400 group-hover:text-[#8b6f4e] transition-colors mb-1.5" />
                                  <span className="text-xs font-semibold text-stone-800 group-hover:text-[#8b6f4e] transition-colors">
                                    Click to upload
                                  </span>
                                </label>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Col 2: Category Banner */}
                      {(() => {
                        const bannerVal = formData.banner;
                        const bannerUrl = typeof bannerVal === 'object' ? bannerVal?.url || '' : bannerVal || '';
                        const hasBanner = Boolean(bannerUrl && typeof bannerUrl === 'string' && bannerUrl.trim().length > 0);

                        return (
                          <div className="flex flex-col h-full">
                            <div className="mb-2">
                              <label className="text-xs font-bold text-stone-900 block leading-tight">
                                Category Banner <span className="text-rose-500 font-bold">*</span>
                              </label>
                            </div>

                            <div className="flex-1 min-h-[164px] relative rounded-xl border border-dashed border-stone-200 hover:border-[#8b6f4e] bg-white p-3 flex flex-col items-center justify-center text-center transition-all group shadow-2xs">
                              {uploadingField === 'banner' ? (
                                <div className="flex flex-col items-center justify-center py-4 gap-2">
                                  <div className="w-6 h-6 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                  <span className="text-[11px] font-medium text-[#8b6f4e]">Uploading banner...</span>
                                </div>
                              ) : hasBanner ? (
                                <div className="flex flex-col items-center justify-center w-full h-full py-1">
                                  <div
                                    onClick={() => bannerUrl && openImagePreview(getMediaUrl(bannerUrl), { title: `${formData.name || 'Category'} Banner` })}
                                    className="w-full h-24 rounded-lg overflow-hidden border border-stone-200 shadow-2xs mb-2.5 bg-stone-100 cursor-pointer group/banner relative hover:border-[#8b6f4e]/50 transition-all"
                                    title="Click to zoom in"
                                  >
                                    <MediaAssetPreview
                                      url={getMediaUrl(bannerUrl)}
                                      alt="Banner preview"
                                      mode="thumb"
                                      className="w-full h-full object-cover transition-transform group-hover/banner:scale-105"
                                      imgProps={{ onError: (e) => { e.currentTarget.style.display = 'none'; } }}
                                    />
                                    <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/banner:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <HiOutlineEye className="w-4 h-4" />
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <label
                                      {...getUploadTriggerProps()}
                                      className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                    >
                                      <span>Change</span>
                                      <input
                                        type="file"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            onFileUpload('banner', file, 'categories');
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                    </label>
                                    <span className="text-stone-300">•</span>
                                    <button
                                      type="button"
                                      onClick={() => onClearImageField('banner')}
                                      className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <label
                                  {...getUploadTriggerProps()}
                                  className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-3 group rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                >
                                  <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        onFileUpload('banner', file, 'categories');
                                        e.target.value = '';
                                      }
                                    }}
                                  />
                                  <HiOutlinePhotograph className="w-8 h-8 text-stone-400 group-hover:text-[#8b6f4e] transition-colors mb-1.5" />
                                  <span className="text-xs font-semibold text-stone-800 group-hover:text-[#8b6f4e] transition-colors">
                                    Click to upload
                                  </span>
                                </label>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Col 3: Size Chart */}
                      {(() => {
                        const sizeChartVal = formData.sizeChart;
                        const sizeChartUrl = typeof sizeChartVal === 'object' ? sizeChartVal?.url || '' : sizeChartVal || '';
                        const hasSizeChart = Boolean(sizeChartUrl && typeof sizeChartUrl === 'string' && sizeChartUrl.trim().length > 0);

                        return (
                          <div className="flex flex-col h-full">
                            <div className="mb-2">
                              <label className="text-xs font-bold text-stone-900 block leading-tight">
                                Size Chart <span className="text-stone-400 font-normal text-[11px]">(Optional)</span>
                              </label>
                            </div>

                            <div className="flex-1 min-h-[164px] relative rounded-xl border border-dashed border-stone-200 hover:border-[#8b6f4e] bg-white p-3 flex flex-col items-center justify-center text-center transition-all group shadow-2xs">
                              {uploadingField === 'sizeChart' ? (
                                <div className="flex flex-col items-center justify-center py-4 gap-2">
                                  <div className="w-6 h-6 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                  <span className="text-[11px] font-medium text-[#8b6f4e]">Uploading size chart...</span>
                                </div>
                              ) : hasSizeChart ? (
                                <div className="flex flex-col items-center justify-center w-full h-full py-1">
                                  {/\.pdf($|\?)/i.test(sizeChartUrl) ? (
                                    <div className="w-full h-24 rounded-lg overflow-hidden border border-rose-200 bg-rose-50/60 p-2 flex flex-col items-center justify-center gap-1 shadow-2xs mb-2.5">
                                      <div className="flex items-center gap-1.5 text-rose-600 font-bold text-xs">
                                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono text-[10px]">PDF</span>
                                        <span>Size Guide Document</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <div
                                      onClick={() => sizeChartUrl && openImagePreview(getMediaUrl(sizeChartUrl), { title: `${formData.name || 'Category'} Size Chart` })}
                                      className="w-full h-24 rounded-lg overflow-hidden border border-stone-200 shadow-2xs mb-2.5 bg-stone-50 p-1 flex items-center justify-center cursor-pointer group/size relative hover:border-[#8b6f4e]/50 transition-all"
                                      title="Click to zoom in"
                                    >
                                      <MediaAssetPreview
                                        url={getMediaUrl(sizeChartUrl)}
                                        alt="Size Chart preview"
                                        mode="thumb"
                                        className="w-full h-full object-contain transition-transform group-hover/size:scale-105"
                                        imgProps={{ onError: (e) => { e.currentTarget.style.display = 'none'; } }}
                                      />
                                      <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/size:opacity-100 transition-opacity flex items-center justify-center text-white">
                                        <HiOutlineEye className="w-4 h-4" />
                                      </div>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2">
                                    <a
                                      href={getMediaUrl(sizeChartUrl)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[11px] font-semibold text-stone-600 hover:text-[#8b6f4e] hover:underline flex items-center gap-0.5"
                                    >
                                      View <HiOutlineExternalLink className="w-3 h-3" />
                                    </a>
                                    <span className="text-stone-300">•</span>
                                    <label
                                      {...getUploadTriggerProps()}
                                      className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                    >
                                      <span>Change</span>
                                      <input
                                        type="file"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            onFileUpload('sizeChart', file, 'categories');
                                            e.target.value = '';
                                          }
                                        }}
                                      />
                                    </label>
                                    <span className="text-stone-300">•</span>
                                    <button
                                      type="button"
                                      onClick={() => onClearImageField('sizeChart')}
                                      className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <label
                                  {...getUploadTriggerProps()}
                                  className="w-full h-full flex flex-col items-center justify-center cursor-pointer py-3 group rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40"
                                >
                                  <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        onFileUpload('sizeChart', file, 'categories');
                                        e.target.value = '';
                                      }
                                    }}
                                  />
                                  <HiOutlinePhotograph className="w-8 h-8 text-stone-400 group-hover:text-[#8b6f4e] transition-colors mb-1.5" />
                                  <span className="text-xs font-semibold text-stone-800 group-hover:text-[#8b6f4e] transition-colors">
                                    Click to upload
                                  </span>
                                </label>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {/* TAB 3: PROMO BANNERS */}
                {categoryModalTab === 'banners' && (
                  <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-4 shadow-2xs">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900 leading-tight">
                          Promo Banners <span className="text-stone-400 font-normal text-xs">(Optional)</span>
                        </h4>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Add promotional banners to showcase featured highlights inside this category.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={onAddBannerBox}
                        style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                        className="px-3.5 py-2 rounded-xl hover:opacity-90 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
                      >
                        <HiOutlinePlus className="w-3.5 h-3.5" />
                        <span>Add Banner</span>
                      </button>
                    </div>

                    {!(formData.promoBanners && formData.promoBanners.length > 0) ? (
                      <div className="min-h-[160px] border border-dashed border-stone-200 rounded-xl bg-stone-50/40 p-6 flex flex-col items-center justify-center text-center">
                        <HiOutlinePhotograph className="w-9 h-9 text-stone-300 mb-2" />
                        <span className="text-xs font-semibold text-stone-700">No promo banners yet</span>
                        <span className="text-[11px] text-stone-400 mt-0.5">
                          Click &quot;Add Banner&quot; to attach promotional category imagery.
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {formData.promoBanners.map((banner, index) => {
                          const bannerImg =
                            (typeof banner.image === 'object' ? banner.image?.url : banner.image) ||
                            '';
                          const isUploadingThis = uploadingBannerIndex === index;

                          return (
                            <div
                              key={banner._id || index}
                              className="rounded-xl border border-stone-200 bg-white p-3 flex items-center gap-3 shadow-2xs hover:border-stone-300 transition-colors"
                            >
                              <input
                                ref={(el) => {
                                  bannerFileInputRefs.current[index] = el;
                                }}
                                type="file"
                                className="hidden"
                                disabled={isUploadingThis}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) onUploadBannerImageAtIndex(index, file);
                                  e.target.value = '';
                                }}
                              />

                              {bannerImg ? (
                                <div
                                  onClick={() => {
                                    const allPromoUrls = formData.promoBanners
                                      .map((b) => getMediaUrl((typeof b.image === 'object' ? b.image?.url : b.image) || ''))
                                      .filter(Boolean);
                                    openImagePreview(getMediaUrl(bannerImg), {
                                      title: `Promo Banner: ${banner.title || 'Untitled'}`,
                                      gallery: allPromoUrls,
                                    });
                                  }}
                                  className="w-16 h-12 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden shrink-0 group/p relative cursor-pointer hover:border-[#8b6f4e]/60 transition-all"
                                  title="Click to view full preview"
                                >
                                  <MediaAssetPreview
                                    url={getMediaUrl(bannerImg)}
                                    alt={banner.title || 'Banner'}
                                    mode="thumb"
                                    className="w-full h-full object-cover transition-transform group-hover/p:scale-105"
                                    imgProps={{
                                      onError: (e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src =
                                          'https://placehold.co/100x70/f5efe6/8b6f4e?text=Banner';
                                      },
                                    }}
                                  />
                                  {isUploadingThis ? (
                                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                      <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                                    </div>
                                  ) : (
                                    <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/p:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <HiOutlineEye className="w-4 h-4" />
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => bannerFileInputRefs.current[index]?.click()}
                                  disabled={isUploadingThis}
                                  title="Click to upload banner image"
                                  className="w-16 h-12 rounded-lg border border-dashed border-stone-300 bg-stone-50 hover:bg-white hover:border-[#8b6f4e] flex flex-col items-center justify-center gap-0.5 text-stone-400 hover:text-[#8b6f4e] shrink-0 transition-colors cursor-pointer"
                                >
                                  {isUploadingThis ? (
                                    <div className="w-4 h-4 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                  ) : (
                                    <>
                                      <HiOutlineUpload className="w-3.5 h-3.5" />
                                      <span className="text-[9px] font-semibold leading-none">Upload</span>
                                    </>
                                  )}
                                </button>
                              )}

                              <div className="flex-1 min-w-0">
                                <label className="text-[10px] font-bold text-stone-700 block mb-1">
                                  Banner Title
                                </label>
                                <input
                                  type="text"
                                  value={banner.title || ''}
                                  placeholder="e.g. New Arrivals"
                                  onChange={(e) => onUpdateBannerTitle(index, e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs font-medium text-stone-900 bg-stone-50/70 hover:bg-stone-50 focus:bg-white border border-stone-200 focus:border-[#8b6f4e] rounded-lg focus:outline-none transition-colors"
                                />
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <EditActionButton
                                  onClick={() => bannerFileInputRefs.current[index]?.click()}
                                  title={bannerImg ? 'Change Banner Image' : 'Upload Banner Image'}
                                />
                                <DeleteActionButton
                                  onClick={() => onDeletePromoBannerItem(index)}
                                  title="Delete Banner"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: JEWELRY SIZING RULES */}
                {categoryModalTab === 'sizing' && (
                  <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 space-y-4 shadow-2xs">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900 leading-tight">
                          Jewelry Sizing Engine Configuration
                        </h4>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Configure scaling rules per size type (e.g., Rings, Bangles, Bracelets).
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={addSizingRule}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-800 shadow-2xs cursor-pointer transition-colors"
                      >
                        <HiOutlinePlus className="w-3.5 h-3.5" />
                        Add Sizing Type
                      </button>
                    </div>

                    <datalist id="sizing-type-suggestions">
                      <option value="Ring" />
                      <option value="Bangle" />
                      <option value="Bracelet" />
                      <option value="Necklace" />
                      <option value="Earring" />
                      <option value="Collection" />
                    </datalist>

                    <div className="space-y-3.5">
                      {sizingRules.map((rule, ruleIdx) => (
                        <div
                          key={rule._id || `sizing-rule-${ruleIdx}`}
                          className="rounded-xl border border-stone-200/80 bg-stone-50/40 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-stone-200/70 text-stone-800 text-[11px] font-bold">
                                Rule #{ruleIdx + 1}
                              </span>
                              {rule.sizeType ? (
                                <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold">
                                  {rule.sizeType}
                                </span>
                              ) : (
                                <span className="text-[11px] text-stone-400 font-medium">
                                  Default / All Size Types
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-2.5 bg-white px-3 py-1 rounded-xl border border-stone-200 shadow-2xs">
                                <span className="text-[11px] font-bold text-stone-800">
                                  {rule.isScalable ? 'Size Scales Gold Weight' : 'Fixed Gold Weight'}
                                </span>
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={Boolean(rule.isScalable)}
                                  onClick={() => updateSizingRule(ruleIdx, { isScalable: !rule.isScalable })}
                                  style={rule.isScalable ? { backgroundColor: currentTheme?.primary || 'var(--theme-primary, #855836)' } : undefined}
                                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${rule.isScalable ? 'bg-[var(--theme-primary,#855836)]' : 'bg-stone-300'}`}
                                >
                                  <span
                                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${rule.isScalable ? 'translate-x-4' : 'translate-x-0'}`}
                                  />
                                </button>
                              </div>

                              {sizingRules.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeSizingRule(ruleIdx)}
                                  title="Remove sizing rule"
                                  className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                                >
                                  <HiOutlineTrash className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {rule.isScalable ? (
                            <div className="space-y-3 pt-2 border-t border-stone-200/60">
                              {rule._isNew && (
                                <div className="space-y-1.5">
                                  <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                                    Quick Fill Rule:
                                  </label>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSizingRule(ruleIdx, {
                                          sizeType: 'Ring',
                                          isScalable: true,
                                          sizeLabel: 'Size (US)',
                                          baseSize: 7.0,
                                          stepSize: 1.0,
                                          percentPerStep: 2.5,
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                    >
                                      💍 Rings (US 7.0 · Step 1.0 · ±2.5%)
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSizingRule(ruleIdx, {
                                          sizeType: 'Bangle',
                                          isScalable: true,
                                          sizeLabel: 'Bangle Size',
                                          baseSize: 2.4,
                                          stepSize: 0.2,
                                          percentPerStep: 4.0,
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                    >
                                      ⭕ Bangles (2.4 · Step 0.2 · ±4.0%)
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSizingRule(ruleIdx, {
                                          sizeType: 'Bracelet',
                                          isScalable: true,
                                          sizeLabel: 'Length (Inch)',
                                          baseSize: 7.0,
                                          stepSize: 0.5,
                                          percentPerStep: 3.0,
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                    >
                                      ✨ Bracelets (7.0&quot; · Step 0.5&quot; · ±3.0%)
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSizingRule(ruleIdx, {
                                          sizeType: 'Necklace',
                                          isScalable: true,
                                          sizeLabel: 'Chain Length (Inch)',
                                          baseSize: 16.0,
                                          stepSize: 2.0,
                                          percentPerStep: 10.0,
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold bg-white hover:bg-stone-50 border-stone-200 text-stone-700 shadow-2xs hover:border-[var(--theme-primary,#8b6f4e)] cursor-pointer transition-colors"
                                    >
                                      📿 Necklaces (16.0&quot; · Step 2.0&quot; · ±10.0%)
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                                <div>
                                  <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                    Size Type
                                  </label>
                                  <input
                                    type="text"
                                    list="sizing-type-suggestions"
                                    placeholder="e.g. Bangle, Bracelet"
                                    value={rule.sizeType || ''}
                                    onChange={(e) => updateSizingRule(ruleIdx, { sizeType: e.target.value })}
                                    className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                  />
                                </div>

                                <div>
                                  <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                    Storefront Size Label
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="e.g. Size (US), Bangle Size"
                                    value={rule.sizeLabel || ''}
                                    onChange={(e) => updateSizingRule(ruleIdx, { sizeLabel: e.target.value })}
                                    className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                  />
                                </div>

                                <div>
                                  <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                    CAD Base Size
                                  </label>
                                  <input
                                    type="number"
                                    step="0.1"
                                    placeholder="e.g. 7.0 or 2.4"
                                    value={rule.baseSize ?? 7.0}
                                    onChange={(e) =>
                                      updateSizingRule(ruleIdx, { baseSize: parseFloat(e.target.value) || 0 })
                                    }
                                    className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                  />
                                </div>

                                <div>
                                  <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                    Step Size Increment
                                  </label>
                                  <input
                                    type="number"
                                    step="0.1"
                                    placeholder="e.g. 1.0 or 0.2"
                                    value={rule.stepSize ?? 1.0}
                                    onChange={(e) =>
                                      updateSizingRule(ruleIdx, { stepSize: parseFloat(e.target.value) || 0 })
                                    }
                                    className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                  />
                                </div>

                                <div>
                                  <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                    Weight Change % / Step
                                  </label>
                                  <div className="relative">
                                    <input
                                      type="number"
                                      step="0.1"
                                      placeholder="e.g. 2.5"
                                      value={rule.percentPerStep ?? 2.5}
                                      onChange={(e) =>
                                        updateSizingRule(ruleIdx, { percentPerStep: parseFloat(e.target.value) || 0 })
                                      }
                                      className="w-full h-9 pl-3 pr-7 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                    />
                                    <span className="absolute right-2.5 top-2 text-xs font-bold text-stone-400 pointer-events-none">
                                      %
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-white border border-stone-200/80 rounded-xl px-3.5 py-2 text-[11px] text-stone-700 flex items-center gap-2">
                                <span className="text-sm">💡</span>
                                <span>
                                  <strong>Formula ({rule.sizeType || 'Default'}):</strong> Every <strong>{rule.stepSize || 1.0}</strong> step difference from base <strong>{rule.baseSize ?? 7.0}</strong> will adjust metal weight by <strong>±{rule.percentPerStep ?? 0}%</strong>.
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-stone-200/60 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                              <div>
                                <label className="text-[11px] font-bold text-stone-700 block mb-1">
                                  Size Type
                                </label>
                                <input
                                  type="text"
                                  list="sizing-type-suggestions"
                                  placeholder="e.g. Earring, Collection"
                                  value={rule.sizeType || ''}
                                  onChange={(e) => updateSizingRule(ruleIdx, { sizeType: e.target.value })}
                                  className="w-full h-9 px-3 text-xs font-semibold text-stone-900 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.15)] transition-all shadow-2xs"
                                />
                              </div>
                              <div className="sm:col-span-2 text-xs text-stone-500 italic pt-4">
                                Fixed gold weight mode active: Sizes matching this type use the exact base metal weight entered on the product.
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ─── BOTTOM FOOTER BAR ─── */}
              <div className="px-5 sm:px-7 py-3.5 border-t border-stone-200/80 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeTabIdx <= 0}
                    onClick={() => activeTabIdx > 0 && setCategoryModalTab(categoryTabs[activeTabIdx - 1].id)}
                    className="px-3.5 py-2 text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={activeTabIdx >= categoryTabs.length - 1}
                    onClick={() => activeTabIdx < categoryTabs.length - 1 && setCategoryModalTab(categoryTabs[activeTabIdx + 1].id)}
                    className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-stone-50 hover:bg-stone-100 border border-stone-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  >
                    Next
                  </button>
                </div>

                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 border border-stone-200/90 rounded-xl transition-all shadow-2xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                    className="px-6 py-2.5 text-xs font-semibold text-white hover:opacity-95 rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {saving
                      ? editingRecord
                        ? 'Saving...'
                        : 'Creating...'
                      : editingRecord
                        ? 'Save Changes'
                        : 'Create Category'}
                  </button>
                </div>
              </div>
            </form>
          );
        })() : (
          <form onSubmit={onSubmit} className="space-y-4">
            {config.fields?.map((field) => (
              <div key={field.name} className="space-y-1">
                {field.type === 'banner' ? (
                  (() => {
                    const bannerVal = formData[field.name];
                    const bannerUrl = typeof bannerVal === 'object' ? (bannerVal?.url || '') : (bannerVal || '');
                    const hasBanner = Boolean(bannerUrl && typeof bannerUrl === 'string' && bannerUrl.trim().length > 0);

                    return (
                      <div className="space-y-2 p-3.5 bg-stone-50/80 rounded-2xl border border-stone-200/80">
                        <div className="flex items-center gap-1.5">
                          <HiOutlinePhotograph className="w-4 h-4 text-[#8b6f4e]" />
                          <span className="text-xs font-bold text-stone-900">
                            {field.label}
                          </span>
                        </div>

                        <ThemeImageField
                          key={editingRecord?._id || 'new'}
                          module="category"
                          recordId={editingRecord?._id}
                          selectedThemeId={formData.themeId || ''}
                          onThemeChange={(value) => {
                            setFormData((previous) => ({ ...previous, themeId: value }));
                            onClearPendingThemeImages();
                          }}
                          onPendingChange={onPendingThemeImagesChange}
                          slots={[{ key: 'banner', label: 'Category banner', url: bannerUrl }]}
                        >
                          <div className="space-y-2 pt-1">
                            {hasBanner ? (
                              <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100 group shadow-2xs h-28">
                                <MediaAssetPreview
                                  key={bannerUrl}
                                  url={getMediaUrl(bannerUrl)}
                                  alt="Banner preview"
                                  mode="thumb"
                                  className="w-full h-28 object-cover"
                                  imgProps={{
                                    onError: (e) => {
                                      e.currentTarget.style.display = 'none';
                                    },
                                    onLoad: (e) => {
                                      e.currentTarget.style.display = 'block';
                                    },
                                  }}
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                  <label
                                    {...getUploadTriggerProps()}
                                    className="px-3 py-1.5 bg-white text-stone-800 rounded-lg text-xs font-semibold hover:bg-stone-100 cursor-pointer shadow-md flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]"
                                  >
                                    <HiOutlineUpload className="w-3.5 h-3.5" />
                                    <span>Change</span>
                                    <input
                                      type="file"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          onFileUpload(field.name, file, 'categories');
                                          e.target.value = '';
                                        }
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => onClearImageField(field.name)}
                                    className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer shadow-md flex items-center gap-1"
                                  >
                                    <HiOutlineTrash className="w-3.5 h-3.5" />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label
                                {...getUploadTriggerProps(null, { disabled: uploadingField === field.name })}
                                className={`w-full py-4 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/40 ${uploadingField === field.name
                                    ? 'border-[#8b6f4e] bg-[#faf5ed]'
                                    : 'border-stone-200 bg-white hover:border-[#8b6f4e] hover:bg-[#fcfaf7]'
                                  }`}
                              >
                                <input
                                  type="file"
                                  className="hidden"
                                  disabled={uploadingField === field.name}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      onFileUpload(field.name, file, 'categories');
                                      e.target.value = '';
                                    }
                                  }}
                                />
                                {uploadingField === field.name ? (
                                  <>
                                    <div className="w-5 h-5 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                    <span className="text-[11px] font-semibold text-[#8b6f4e]">
                                      Uploading banner...
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <HiOutlineUpload className="w-5 h-5 text-stone-400 group-hover:text-[#8b6f4e]" />
                                    <span className="text-xs font-semibold text-stone-700">
                                      Click to upload category banner
                                    </span>
                                  </>
                                )}
                              </label>
                            )}
                          </div>
                        </ThemeImageField>
                      </div>
                    );
                  })()
                ) : field.type === 'icon' ? (
                  (() => {
                    const iconVal = formData[field.name];
                    const iconUrl = typeof iconVal === 'object' ? (iconVal?.url || '') : (iconVal || '');
                    const hasIcon = Boolean(iconUrl && typeof iconUrl === 'string' && iconUrl.trim().length > 0);

                    return (
                      <ThemeImageField
                        key={editingRecord?._id || 'new'}
                        module="category"
                        recordId={editingRecord?._id}
                        selectedThemeId={formData.themeId || ''}
                        onThemeChange={(value) => {
                          setFormData((previous) => ({ ...previous, themeId: value }));
                          onClearPendingThemeImages();
                        }}
                        onPendingChange={onPendingThemeImagesChange}
                        slots={[{ key: 'icon', label: 'Category icon', url: iconUrl }]}
                      >
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                            <HiOutlineSparkles className="w-3.5 h-3.5 text-[#8b6f4e]" />
                            <span>{field.label}</span>
                          </label>

                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl border border-stone-200 bg-[#fdfcfb] flex items-center justify-center shrink-0 overflow-hidden shadow-2xs relative">
                              {uploadingField === field.name ? (
                                <div className="w-5 h-5 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                              ) : hasIcon ? (
                                <MediaAssetPreview
                                  key={iconUrl}
                                  url={getMediaUrl(iconUrl)}
                                  alt="Category Icon"
                                  mode="thumb"
                                  className="w-full h-full object-contain p-1.5"
                                  imgProps={{
                                    onError: (e) => {
                                      e.currentTarget.style.display = 'none';
                                    },
                                    onLoad: (e) => {
                                      e.currentTarget.style.display = 'block';
                                    },
                                  }}
                                />
                              ) : (
                                <HiOutlineSparkles className="w-5 h-5 text-stone-300" />
                              )}
                            </div>

                            <label
                              {...getUploadTriggerProps(null, { disabled: uploadingField === field.name })}
                              className="flex-1 py-2.5 px-4 bg-stone-50 hover:bg-stone-100 border border-dashed border-stone-200 hover:border-[#8b6f4e] focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/25 rounded-xl text-stone-700 transition-all cursor-pointer flex items-center justify-center gap-2 text-xs font-semibold shadow-2xs"
                            >
                              {uploadingField === field.name ? (
                                <>
                                  <div className="w-3.5 h-3.5 rounded-full border-2 border-stone-300 border-t-[#8b6f4e] animate-spin" />
                                  <span className="text-[#8b6f4e]">Uploading icon...</span>
                                </>
                              ) : (
                                <>
                                  <HiOutlineUpload className="w-4 h-4 text-stone-500" />
                                  <span>{hasIcon ? 'Change Category Icon' : 'Upload Category Icon'}</span>
                                </>
                              )}
                              <input
                                type="file"
                                className="hidden"
                                disabled={uploadingField === field.name}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    onFileUpload(field.name, file, 'categories');
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </label>

                            {hasIcon && (
                              <button
                                type="button"
                                onClick={() => onClearImageField(field.name)}
                                className="p-2.5 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors cursor-pointer border border-stone-200"
                                title="Clear Icon"
                              >
                                <HiOutlineX className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </ThemeImageField>
                    );
                  })()
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-900 flex items-center gap-1">
                      {field.label} {field.required && <span className="text-rose-500 font-bold">*</span>}
                    </label>
                    {field.type === 'select' ? (
                      <Dropdown
                        value={formData[field.name] || field.default || ''}
                        onChange={(val) =>
                          setFormData((prev) => ({ ...prev, [field.name]: val }))
                        }
                        options={field.options}
                        placeholder={`Select ${field.label}`}
                        size="field"
                        buttonClassName="w-full h-10 px-3.5 rounded-xl border border-stone-200 hover:border-stone-300 bg-white text-stone-900 text-xs sm:text-[13px] font-medium shadow-2xs"
                      />
                    ) : field.type === 'lookup' ? (
                      <Dropdown
                        value={formData[field.name] || ''}
                        onChange={(val) =>
                          setFormData((prev) => ({ ...prev, [field.name]: val }))
                        }
                        options={lookupData[field.name] || []}
                        placeholder={`Select ${field.label}`}
                        size="field"
                        buttonClassName="w-full h-10 px-3.5 rounded-xl border border-stone-200 hover:border-stone-300 bg-white text-stone-900 text-xs sm:text-[13px] font-medium shadow-2xs"
                      />
                    ) : (
                      <input
                        type={field.type}
                        required={field.required}
                        placeholder={field.placeholder || field.label}
                        value={formData[field.name] || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="w-full h-10 px-3.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-white border border-stone-200 hover:border-stone-300 rounded-xl focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/20 transition-all shadow-2xs placeholder:text-stone-400"
                      />
                    )}
                  </div>
                )}
              </div>
            ))}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold tracking-wider text-white bg-[#8b6f4e] hover:bg-[#785e40] rounded-xl uppercase shadow-sm cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? editingRecord
                    ? 'Saving...'
                    : 'Creating...'
                  : editingRecord
                    ? 'Save Changes'
                    : 'Create Record'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
