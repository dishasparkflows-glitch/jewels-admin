import {
  HiOutlineTrash,
  HiOutlinePlus,
  HiOutlineArrowUp,
  HiOutlineArrowDown,
} from 'react-icons/hi';
import ToggleSwitch from '../common/ToggleSwitch';
import { FOOTER_LINK_COLUMNS } from './settingsConstants';

export default function FooterLinksModal({
  footerModalSection,
  setFooterModalSection,
  currentTheme,
  onOpenModal,
  footerConfigForm,
  setFooterConfigForm,
  businessForm,
  companyName,
  footerLinksForm,
  activeFooterTab,
  setActiveFooterTab,
  onSeedDefaultLinks,
  onAddFooterLink,
  onUpdateFooterLink,
  onMoveFooterLink,
  onRemoveFooterLink,
}) {
  return (
    <div className="space-y-4">
      {/* Top-Level Mode Switcher: Sections & Toggles vs Navigation Links */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'sections', label: 'Sections, Titles & Toggles' },
            { id: 'links', label: 'Column Navigation Links' },
          ].map((tab) => {
            const isSelected = footerModalSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFooterModalSection(tab.id)}
                style={
                  isSelected
                    ? { backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }
                    : undefined
                }
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'text-white shadow-xs'
                    : 'text-stone-600 hover:bg-white/80 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pr-1">
          <button
            type="button"
            onClick={() => onOpenModal('business')}
            className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            Contact Info →
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('socialMedia')}
            className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            Social Links →
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('theme')}
            className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            Footer Colors →
          </button>
        </div>
      </div>

      {footerModalSection === 'sections' ? (
        <div className="space-y-4">
          {/* Brand Tagline & Copyright */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-stone-200 bg-[#fbfaf8] p-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Footer Brand Tagline
              </label>
              <input
                type="text"
                value={footerConfigForm.tagline}
                onChange={(e) =>
                  setFooterConfigForm((prev) => ({ ...prev, tagline: e.target.value }))
                }
                placeholder="e.g. Fine lab-grown & natural diamond jewellery crafted with ethical precision."
                className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-stone-800 mb-1">
                Custom Copyright Text <span className="font-normal text-stone-400">(optional)</span>
              </label>
              <input
                type="text"
                value={footerConfigForm.copyrightText}
                onChange={(e) =>
                  setFooterConfigForm((prev) => ({ ...prev, copyrightText: e.target.value }))
                }
                placeholder={`Leave blank for default: ${businessForm.companyName || companyName || 'NEIRAH'} © ${new Date().getFullYear()}`}
                className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
              />
            </div>
          </div>

          {/* Footer Column Headings */}
          <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                Column Headings
              </h4>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Customize the column titles displayed in the storefront footer.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { key: 'brandTitle', label: 'Brand / Explore Title', placeholder: 'Explore' },
                { key: 'categoriesTitle', label: 'Categories API Title', placeholder: 'Categories' },
                { key: 'supportTitle', label: 'Support Column Title', placeholder: 'Customer Care' },
                { key: 'policiesTitle', label: 'Policies Column Title', placeholder: 'Our Policies' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={footerConfigForm[field.key]}
                    onChange={(e) =>
                      setFooterConfigForm((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="w-full h-9 px-2.5 text-xs rounded-lg border border-stone-200 bg-stone-50/50 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Visibility Toggles */}
          <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                Footer Blocks Visibility
              </h4>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Choose which dynamic sections appear in the storefront footer.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  key: 'showCategories',
                  title: 'Categories (Category Lookup API)',
                  desc: 'Displays active categories fetched live from /api/categories/lookup.',
                },
                {
                  key: 'showContactInfo',
                  title: 'Get In Touch Contact Details',
                  desc: 'Displays phone, email, WhatsApp & store address from Business Details.',
                },
                {
                  key: 'showSocialLinks',
                  title: 'Social Media Icons',
                  desc: 'Displays active social channel buttons from Social Media Settings.',
                },
                {
                  key: 'showNewsletter',
                  title: 'Newsletter Subscription Box',
                  desc: 'Shows the email signup input in the footer.',
                },
                {
                  key: 'showAppLinks',
                  title: 'Mobile App Download Buttons',
                  desc: 'Shows Google Play & App Store badges when configured in Business Info.',
                },
                {
                  key: 'showPaymentBadges',
                  title: 'Payment & Assurance Badges',
                  desc: 'Shows Visa, Mastercard, UPI & certification chips in bottom bar.',
                },
              ].map((toggle) => (
                <div
                  key={toggle.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-[#fbfaf8] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-800 leading-tight">
                      {toggle.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500 leading-snug">
                      {toggle.desc}
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(footerConfigForm[toggle.key])}
                    onChange={(val) =>
                      setFooterConfigForm((prev) => ({ ...prev, [toggle.key]: val }))
                    }
                    size="sm"
                    ariaLabel={toggle.title}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {FOOTER_LINK_COLUMNS.map((col) => {
                const items = footerLinksForm[col.key] || [];
                const activeCount = items.filter((i) => i.status !== 'inactive').length;
                const isSelected = activeFooterTab === col.key;
                const titleText =
                  col.key === 'brand'
                    ? `${footerConfigForm.brandTitle || 'Explore'} Column`
                    : col.key === 'support'
                      ? `${footerConfigForm.supportTitle || 'Customer Care'} Column`
                      : `${footerConfigForm.policiesTitle || 'Our Policies'} Column`;
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => setActiveFooterTab(col.key)}
                    style={
                      isSelected
                        ? { backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }
                        : undefined
                    }
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'text-white shadow-xs'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200/80'
                    }`}
                  >
                    <span>{titleText}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-white text-stone-600'
                      }`}
                    >
                      {activeCount}/{items.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {(footerLinksForm[activeFooterTab] || []).length === 0 && (
                <button
                  type="button"
                  onClick={() => onSeedDefaultLinks(activeFooterTab)}
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Fill Defaults
                </button>
              )}
              <button
                type="button"
                onClick={() => onAddFooterLink(activeFooterTab)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <HiOutlinePlus className="h-3.5 w-3.5" />
                Add Link
              </button>
            </div>
          </div>

          {(() => {
            const currentColMeta = FOOTER_LINK_COLUMNS.find((c) => c.key === activeFooterTab) || FOOTER_LINK_COLUMNS[0];
            const items = footerLinksForm[activeFooterTab] || [];

            return (
              <div className="space-y-2.5">
                <p className="text-xs text-stone-500">{currentColMeta.description}</p>

                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/70 p-6 text-center text-xs text-stone-500">
                    No custom footer links configured in this column yet. Click &quot;Fill Defaults&quot; or &quot;Add Link&quot; to customize.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.map((item, idx) => {
                      const isActive = item.status !== 'inactive';
                      return (
                        <div
                          key={`${activeFooterTab}-${idx}`}
                          className={`flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-xl border p-3 transition-colors ${
                            isActive
                              ? 'border-stone-200 bg-white'
                              : 'border-stone-200/80 bg-stone-50/80 opacity-80'
                          }`}
                        >
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-stone-100 text-[11px] font-bold text-stone-500">
                            {idx + 1}
                          </span>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-0">
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => onUpdateFooterLink(activeFooterTab, idx, 'name', e.target.value)}
                              placeholder="Link label (e.g. Our Story)"
                              className="h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                            />
                            <input
                              type="text"
                              value={item.path}
                              onChange={(e) => onUpdateFooterLink(activeFooterTab, idx, 'path', e.target.value)}
                              placeholder="Path or URL (e.g. /shop or https://...)"
                              className="h-9 px-3 text-xs font-mono rounded-lg border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                            />
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                            <ToggleSwitch
                              checked={isActive}
                              onChange={(nextChecked) =>
                                onUpdateFooterLink(
                                  activeFooterTab,
                                  idx,
                                  'status',
                                  nextChecked ? 'active' : 'inactive'
                                )
                              }
                              size="sm"
                              ariaLabel={`Toggle ${item.name || `link ${idx + 1}`}`}
                            />

                            <div className="flex items-center gap-1 border-l border-stone-200 pl-2">
                              <button
                                type="button"
                                onClick={() => onMoveFooterLink(activeFooterTab, idx, -1)}
                                disabled={idx === 0}
                                title="Move up"
                                className="flex h-7 w-7 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <HiOutlineArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveFooterLink(activeFooterTab, idx, 1)}
                                disabled={idx === items.length - 1}
                                title="Move down"
                                className="flex h-7 w-7 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <HiOutlineArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveFooterLink(activeFooterTab, idx)}
                                title="Remove link"
                                className="flex h-7 w-7 items-center justify-center rounded-md text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                              >
                                <HiOutlineTrash className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs text-stone-600">
            Internal paths starting with <code className="font-mono text-stone-800">/</code> (e.g. <code className="font-mono text-stone-800">/custom-design</code>, <code className="font-mono text-stone-800">/shop</code>) route inside the storefront; full URLs (<code className="font-mono text-stone-800">https://...</code>) open externally. Only links marked <strong>Active</strong> appear in the footer.
          </div>
        </>
      )}
    </div>
  );
}
