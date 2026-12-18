import CategorySelect from '../../../components/common/CategorySelect';
import MenuItemSelect from '../../../components/common/MenuItemSelect';
import Dropdown from '../../../components/common/Dropdown';
import { useAddJewelryProductContext } from './AddJewelryProductContext';

export default function Step1BasicDetails() {
  const {
    basicDetails,
    setBasicDetails,
    gemstoneTypeOptions,
    gemstoneShapeOptions,
    selectedCollectionIds,
    setSelectedCollectionIds,
    categoryList,
    menuItemIds,
    setMenuItemIds,
    saving,
    promoBannerOptions,
    categorySizes,
    selectedSizeIds,
    setSelectedSizeIds,
    loadingSizes,
  } = useAddJewelryProductContext();

  const selectedCategory = (categoryList || []).find(
    (c) => String(c._id) === String(basicDetails.category)
  );
  const isRingsCategory = /ring/i.test(selectedCategory?.name || selectedCategory?.slug || '');

  return (
    <div className="space-y-3 animate-fadeIn">
      {/* ─── Box 1: Product Identity & Description ─── */}
      <div className="bg-white rounded-xl border border-[#e3d9ca] shadow-2xs">
        <div className="px-4 py-2.5 bg-[#faf7f2] border-b border-[#ede4d7] rounded-t-xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="w-6 h-6 rounded-lg bg-[#8b6f4e] text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0"
            >
              1
            </span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Product Identity
            </h3>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-md">
            Required
          </span>
        </div>

        <div className="p-3.5 sm:px-4 sm:py-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-8 space-y-1">
            <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
              Product Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={basicDetails.title}
              onChange={(e) =>
                setBasicDetails((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g. Royal Diamond Solitaire Ring"
              className="w-full h-[40px] px-3 text-xs sm:text-[13px] font-medium text-stone-900 bg-stone-50/40 border border-stone-200 hover:border-stone-300 rounded-xl focus:bg-white focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 transition-all"
            />
          </div>

          <div className="lg:col-span-4 space-y-1">
            <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
              Master SKU Prefix <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={basicDetails.sku}
              onChange={(e) =>
                setBasicDetails((prev) => ({ ...prev, sku: e.target.value.toUpperCase() }))
              }
              placeholder="NR-RING-001"
              className="w-full h-[40px] px-3 text-xs font-mono uppercase font-semibold text-stone-900 bg-stone-50/40 border border-stone-200 hover:border-stone-300 rounded-xl focus:bg-white focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 transition-all"
            />
          </div>

          <div className="lg:col-span-12 space-y-1">
            <label className="text-xs font-semibold text-stone-700 block">
              Description
            </label>
            <textarea
              rows={5}
              value={basicDetails.description}
              onChange={(e) =>
                setBasicDetails((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Describe craftsmanship, finish and diamond brilliance..."
              className="w-full px-3 py-2.5 text-xs sm:text-[13px] font-medium text-stone-900 bg-stone-50/40 border border-stone-200 hover:border-stone-300 rounded-xl focus:bg-white focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 transition-all leading-relaxed placeholder:text-stone-400 resize-y min-h-[140px]"
            />
          </div>
        </div>
      </div>

      {/* ─── Box 2: Classification, Placement & Attributes ─── */}
      <div className="bg-white rounded-xl border border-[#e3d9ca] shadow-2xs">
        <div className="px-4 py-2.5 bg-[#faf7f2] border-b border-[#ede4d7] rounded-t-xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="w-6 h-6 rounded-lg bg-[#8b6f4e] text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0"
            >
              2
            </span>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Category, Placement &amp; Attributes
            </h4>
          </div>

          {/* Compact Platform Visibility Toggles */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-stone-500 mr-1">Visibility:</span>
            <label
              className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer select-none transition-colors ${
                basicDetails.showInApp
                  ? 'bg-white border-[#8b6f4e]/50 text-[#7a5d3b] shadow-2xs'
                  : 'bg-white/70 border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              <input
                type="checkbox"
                checked={basicDetails.showInApp}
                onChange={(e) =>
                  setBasicDetails((prev) => ({ ...prev, showInApp: e.target.checked }))
                }
                className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
              />
              <span>App</span>
            </label>

            <label
              className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer select-none transition-colors ${
                basicDetails.showOnWeb
                  ? 'bg-white border-[#8b6f4e]/50 text-[#7a5d3b] shadow-2xs'
                  : 'bg-white/70 border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              <input
                type="checkbox"
                checked={basicDetails.showOnWeb}
                onChange={(e) =>
                  setBasicDetails((prev) => ({ ...prev, showOnWeb: e.target.checked }))
                }
                className="w-3.5 h-3.5 rounded border-stone-300 text-[#8b6f4e] focus:ring-[#8b6f4e]/30 cursor-pointer accent-[#8b6f4e]"
              />
              <span>Web</span>
            </label>
          </div>
        </div>

        {/* Balanced 3x2 Attribute Grid */}
        <div className="p-3.5 sm:px-4 sm:py-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
              Category <span className="text-rose-500">*</span>
            </label>
            <CategorySelect
              categoryId={basicDetails.category}
              selectedCollectionIds={selectedCollectionIds}
              categories={categoryList}
              onChangeCategory={(catId) => {
                if (catId !== basicDetails.category) {
                  setMenuItemIds([]);
                  setBasicDetails((prev) => ({
                    ...prev,
                    category: catId,
                    promoBannerIds: [],
                  }));
                } else {
                  setBasicDetails((prev) => ({
                    ...prev,
                    category: catId,
                  }));
                }
              }}
              onChangeCollections={setSelectedCollectionIds}
              placeholder="Select Category"
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 block">
              Menu Items
            </label>
            <MenuItemSelect
              key={basicDetails.category}
              categoryId={basicDetails.category}
              value={menuItemIds}
              onChange={setMenuItemIds}
              disabled={saving}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 block">
              Gender Target
            </label>
            <Dropdown
              size="field"
              variant="input"
              multiple
              portal
              value={basicDetails.gender}
              onChange={(val) =>
                setBasicDetails((prev) => ({
                  ...prev,
                  gender: Array.isArray(val) ? val : [val].filter(Boolean),
                }))
              }
              placeholder="Select Gender"
              options={[
                { value: 'Female', label: 'Female' },
                { value: 'Male', label: 'Male' },
                { value: 'Unisex', label: 'Unisex' },
                { value: 'Kids', label: 'Kids' },
              ]}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 block">
              Gemstone Type
            </label>
            <Dropdown
              size="field"
              variant="input"
              multiple
              portal
              value={basicDetails.gemstoneTypes}
              onChange={(val) =>
                setBasicDetails((prev) => ({
                  ...prev,
                  gemstoneTypes: Array.isArray(val) ? val : [val].filter(Boolean),
                }))
              }
              placeholder="Select Gemstone Type"
              options={gemstoneTypeOptions}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 block">
              Gemstone Shape
            </label>
            <Dropdown
              size="field"
              variant="input"
              multiple
              portal
              value={basicDetails.gemstoneShapes}
              onChange={(val) =>
                setBasicDetails((prev) => ({
                  ...prev,
                  gemstoneShapes: Array.isArray(val) ? val : [val].filter(Boolean),
                }))
              }
              placeholder="Select Gemstone Shape"
              options={gemstoneShapeOptions}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 block">
              Promo Banner
            </label>
            <Dropdown
              size="field"
              variant="input"
              multiple
              portal
              value={basicDetails.promoBannerIds}
              onChange={(val) =>
                setBasicDetails((prev) => ({
                  ...prev,
                  promoBannerIds: Array.isArray(val) ? val : [val].filter(Boolean),
                }))
              }
              placeholder={
                !basicDetails.category
                  ? 'Select Category first'
                  : promoBannerOptions.length === 0
                  ? 'No promo banners'
                  : 'Select Promo Banner'
              }
              disabled={saving || !basicDetails.category || promoBannerOptions.length === 0}
              options={promoBannerOptions}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* ─── Box 3: Product Sizing ─── */}
      <div className="bg-white rounded-xl border border-[#e3d9ca] shadow-2xs">
        <div className="px-4 py-2.5 bg-[#faf7f2] border-b border-[#ede4d7] rounded-t-xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="w-6 h-6 rounded-lg bg-[#8b6f4e] text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0"
            >
              3
            </span>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Product Sizes
            </h4>
            {basicDetails.category && categorySizes.length > 0 && isRingsCategory && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-700 border border-stone-200">
                US
              </span>
            )}
            {basicDetails.category && categorySizes.length > 0 && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white text-[#8b6f4e] border border-[#d9c4a8]">
                {selectedSizeIds.length}/{categorySizes.length} selected
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {basicDetails.category && categorySizes.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedSizeIds(categorySizes.map((s) => String(s._id)))}
                  className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-stone-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedSizeIds([])}
                  className="text-[11px] font-semibold text-stone-500 hover:text-stone-700 cursor-pointer"
                >
                  Clear
                </button>
              </>
            ) : (
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 bg-white border border-stone-200 px-2 py-0.5 rounded-md">
                Optional
              </span>
            )}
          </div>
        </div>

        <div className="p-3.5 sm:px-4 sm:py-3.5">
          {basicDetails.category ? (
            loadingSizes ? (
              <p className="text-xs text-stone-400 font-medium py-1">Loading sizes for category...</p>
            ) : categorySizes.length === 0 ? (
              <p className="text-xs text-stone-400 font-medium py-1">
                No sizes configured for this category yet. You can add them under Catalog &rarr; Size.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {[...categorySizes]
                  .sort((a, b) =>
                    String(a?.name || '').localeCompare(String(b?.name || ''), undefined, {
                      numeric: true,
                    })
                  )
                  .map((size) => {
                    const sizeIdStr = String(size._id);
                    const isChecked = selectedSizeIds.includes(sizeIdStr);
                    return (
                      <button
                        type="button"
                        key={sizeIdStr}
                        onClick={() => {
                          setSelectedSizeIds((prev) =>
                            isChecked
                              ? prev.filter((id) => id !== sizeIdStr)
                              : [...prev, sizeIdStr]
                          );
                        }}
                        style={
                          isChecked
                            ? {
                                backgroundColor: 'var(--theme-primary, #8b6f4e)',
                                borderColor: 'var(--theme-primary, #8b6f4e)',
                              }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-[#8b6f4e] text-white border-[#8b6f4e] shadow-2xs'
                            : 'bg-stone-50/70 text-stone-700 border-stone-200 hover:border-stone-300 hover:bg-white'
                        }`}
                      >
                        {size.name}
                      </button>
                    );
                  })}
              </div>
            )
          ) : (
            <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50/60 px-3 py-2 text-xs text-stone-500">
              Select a <strong>Category</strong> above to view and assign available sizes for this product.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
