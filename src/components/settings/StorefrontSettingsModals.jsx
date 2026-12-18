import {
  HiOutlineUpload,
  HiOutlinePhotograph,
  HiOutlineExternalLink,
  HiOutlineTrash,
} from 'react-icons/hi';
import {
  FaInstagram,
  FaFacebookF,
  FaYoutube,
  FaPinterestP,
  FaXTwitter,
  FaLinkedinIn,
  FaWhatsapp,
} from 'react-icons/fa6';
import { getMediaUrl } from '../../utils/imageUrl';
import ImageCompressionDemo from '../common/ImageCompressionDemo';
import ToggleSwitch from '../common/ToggleSwitch';
import Dropdown from '../common/Dropdown';

export default function StorefrontSettingsModals({
  activeModal,
  settings,
  logoInputRef,
  mobileLogoInputRef,
  loginModalImageInputRef,
  uploadingLogo,
  uploadingMobileLogo,
  uploadingLoginModalImage,
  onLogoUpload,
  onRemoveLoginModalImage,
  imageCompression,
  setImageCompression,
  trustBadges,
  setTrustBadges,
  uploadingBadgeIndex,
  onTrustBadgeImageUpload,
  socialProofForm,
  setSocialProofForm,
  socialMediaForm,
  setSocialMediaForm,
  companyName,
  otpForm,
  setOtpForm,
  seasonalEffectForm,
  setSeasonalEffectForm,
  seasonalEffectPresets,
  loadingSeasonalPresets,
  seasonalImgInputRef,
  onSeasonalImageUpload,
  uploadingSeasonalImg,
  onManageSeasonalEffects,
}) {
  if (activeModal === 'logos') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              label: 'Desktop logo',
              field: 'logoImage',
              inputRef: logoInputRef,
              busy: uploadingLogo,
              type: 'desktop',
              desc: 'Main brand logo displayed on desktop headers.',
            },
            {
              label: 'Mobile logo (optional)',
              field: 'mobileLogoImage',
              inputRef: mobileLogoInputRef,
              busy: uploadingMobileLogo,
              type: 'mobile',
              desc: 'Optimized emblem for smaller mobile screens.',
            },
            {
              label: 'Login / Sign In Banner',
              field: 'loginModalImage',
              inputRef: loginModalImageInputRef,
              busy: uploadingLoginModalImage,
              type: 'loginModal',
              desc: 'Visual image shown on login & register modal popups.',
            },
          ].map(({ label, field, inputRef, busy, type, desc }) => (
            <div key={field} className="rounded-xl border border-stone-200 bg-[#fbfaf8] p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-stone-800">{label}</p>
                  {field === 'loginModalImage' && settings?.[field]?.url && onRemoveLoginModalImage && (
                    <button
                      type="button"
                      onClick={onRemoveLoginModalImage}
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                      title="Reset to default auth banner"
                    >
                      <HiOutlineTrash className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-stone-500">{desc}</p>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(event) => onLogoUpload(event, type)}
                className="sr-only"
              />
              <button
                type="button"
                data-upload-trigger="true"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="mt-3 min-h-28 w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white p-3 hover:border-[var(--theme-primary,#8b6f4e)] hover:bg-stone-50/50 disabled:opacity-60 transition-all focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.3)] overflow-hidden relative group"
              >
                {settings?.[field]?.url ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <img
                      src={getMediaUrl(settings[field].url)}
                      alt={`${label} preview`}
                      className={field === 'loginModalImage' ? 'max-h-24 w-auto object-cover rounded shadow-xs' : 'max-h-16 max-w-full object-contain'}
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded transition-opacity text-white text-[10px] font-medium">
                      Change Image
                    </div>
                  </div>
                ) : field === 'loginModalImage' ? (
                  <div className="flex flex-col items-center text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(var(--theme-primary-rgb,139,111,78),0.1)] text-[var(--theme-primary,#8b6f4e)] mb-1.5">
                      <HiOutlinePhotograph className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-semibold text-stone-700">Choose custom image</span>
                    <span className="text-[10px] text-stone-400 mt-0.5">default auth banner in use</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(var(--theme-primary-rgb,139,111,78),0.1)] text-[var(--theme-primary,#8b6f4e)] mb-1.5">
                      <HiOutlinePhotograph className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-semibold text-stone-700">Choose image</span>
                    <span className="text-[10px] text-stone-400 mt-0.5">or drag and drop</span>
                  </div>
                )}
              </button>
              {busy && (
                <p className="mt-2 text-center text-[10px] text-stone-400 animate-pulse">
                  Saving…
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeModal === 'compression') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {/* 1. Automatic compression */}
          <label className="flex items-center justify-between rounded-lg border border-stone-200 bg-[#fbfaf8] px-3 py-2 cursor-pointer hover:bg-stone-50 transition-colors">
            <div>
              <span className="block text-xs font-bold text-stone-800 leading-tight">Automatic compression</span>
              <span className="block text-[10px] text-stone-500 leading-tight">Compress image uploads by default</span>
            </div>
            <input
              type="checkbox"
              checked={imageCompression.enabled}
              onChange={(event) =>
                setImageCompression((prev) => ({ ...prev, enabled: event.target.checked }))
              }
              className="h-4 w-4 accent-[var(--theme-primary,#8b6f4e)] cursor-pointer shrink-0 ml-2"
            />
          </label>

          {/* 2. Image quality slider */}
          <label className="flex flex-col justify-center rounded-lg border border-stone-200 bg-[#fbfaf8] px-3 py-2">
            <div className="flex items-center justify-between text-xs font-bold text-stone-800 leading-tight">
              <span>Image quality</span>
              <span className="text-[var(--theme-primary,#8b6f4e)] font-semibold">{imageCompression.quality}%</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-[9px] text-stone-400 shrink-0">0%</span>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={imageCompression.quality}
                onChange={(event) =>
                  setImageCompression((prev) => ({ ...prev, quality: Number(event.target.value) }))
                }
                disabled={!imageCompression.enabled}
                className="h-1 w-full accent-[var(--theme-primary,#8b6f4e)] disabled:opacity-40 cursor-pointer"
              />
              <span className="text-[9px] text-stone-400 shrink-0">95%</span>
            </div>
          </label>

          {/* 3. Output format */}
          <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-[#fbfaf8] px-3 py-2">
            <div>
              <span className="block text-xs font-bold text-stone-800 leading-tight">Output format</span>
              <span className="block text-[10px] text-stone-500 leading-tight">Standard web optimization</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-md border border-emerald-200/90 bg-emerald-50/90 px-2 py-1 text-xs font-bold text-emerald-900 shrink-0 ml-2">
              <span className="text-[11px]">⚡</span> WebP
              <span className="rounded bg-emerald-200/70 px-1 py-0.2 text-[9px] font-semibold text-emerald-800">
                Standard
              </span>
            </div>
          </div>
        </div>

        {/* Side-by-Side Live Demo Image Preview */}
        <ImageCompressionDemo
          quality={imageCompression.quality}
          format={imageCompression.format}
          enabled={imageCompression.enabled}
          onQualityChange={(newQuality) =>
            setImageCompression((prev) => ({ ...prev, quality: newQuality }))
          }
        />
      </div>
    );
  }

  if (activeModal === 'trust') {
    return (
      <div className="space-y-3">
        {trustBadges.map((badge, index) => (
          <div
            key={badge._id || index}
            className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-[#fbfaf8] p-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"
          >
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-800">Badge Text</label>
              <input
                value={badge.title || ''}
                onChange={(event) =>
                  setTrustBadges((prev) =>
                    prev.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, title: event.target.value } : item
                    )
                  )
                }
                placeholder="e.g. 100% Certified Jewellery"
                className="h-9 w-full rounded-lg border border-stone-200 bg-white px-3 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-800">Icon / Stamp</label>
              <div className="flex items-center gap-2">
                {badge.image?.url && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-white p-1">
                    <img
                      src={getMediaUrl(badge.image.url)}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <label className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-dashed border-stone-300 bg-white px-3 text-xs font-medium text-stone-700 cursor-pointer hover:border-[var(--theme-primary,#8b6f4e)] hover:text-[var(--theme-primary,#8b6f4e)] transition-colors whitespace-nowrap">
                  <HiOutlineUpload className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span>
                    {uploadingBadgeIndex === index
                      ? 'Uploading…'
                      : badge.image?.url
                      ? 'Change Image'
                      : 'Upload Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={uploadingBadgeIndex !== null}
                    onChange={(event) => onTrustBadgeImageUpload(event, index)}
                  />
                </label>
              </div>
            </div>
            <button
              type="button"
              title="Remove badge"
              aria-label="Remove badge"
              onClick={() =>
                setTrustBadges((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
              }
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-red-200 text-red-500 bg-red-50/40 hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
            >
              <HiOutlineTrash className="h-4 w-4" />
            </button>
          </div>
        ))}

        {!trustBadges.length && (
          <p className="py-6 text-center text-xs text-stone-400 bg-stone-50 rounded-xl border border-dashed border-stone-200">
            No trust badges added yet.
          </p>
        )}

        <button
          type="button"
          onClick={() =>
            setTrustBadges((prev) => [...prev, { title: '', image: { url: '', key: '' } }])
          }
          className="w-full h-10 rounded-xl border border-dashed border-[var(--theme-primary,#8b6f4e)]/50 bg-[rgba(var(--theme-primary-rgb,139,111,78),0.05)] text-xs font-semibold text-[var(--theme-primary,#8b6f4e)] hover:bg-[rgba(var(--theme-primary-rgb,139,111,78),0.1)] transition-colors"
        >
          + Add New Trust Badge
        </button>
      </div>
    );
  }

  if (activeModal === 'socialProof') {
    return (
      <div className="space-y-4">
        {/* Storefront Live Preview */}
        <div className="rounded-xl border border-[#ebdcc8] bg-[#fbf9f6] p-4 shadow-2xs">
          <div className="flex items-center justify-between pb-2 border-b border-[#ebdcc8]/70 mb-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8b6f4e]">
              Storefront Live Preview
            </span>
          </div>

          <div className="space-y-1.5 bg-white p-3 rounded-lg border border-stone-200/70">
            {/* Review Badge */}
            {socialProofForm.showReviews && (
              <div className="flex items-center gap-1.5 text-xs text-stone-600">
                <span className="text-amber-400 text-xs tracking-tight">★★★★★</span>
                <span className="font-semibold text-stone-900">
                  {socialProofForm.defaultReviewCount || 13} reviews
                </span>
              </div>
            )}

            {/* Hourly Sold Badge */}
            {socialProofForm.showSoldCounter && (
              <div className="flex items-center gap-1.5 text-xs text-stone-700">
                <span className="text-sm leading-none">🔥</span>
                <span>
                  <strong className="font-bold text-stone-900">{socialProofForm.defaultSoldCount || 24}</strong> sold in last{' '}
                  <strong>{socialProofForm.soldTimeHours || 3}</strong> hours
                </span>
              </div>
            )}

            {String(socialProofForm.trustedClientsCount || '').trim() && (
              <div className="text-xs text-stone-600">
                Trusted Worldwide by{' '}
                <strong className="font-bold text-stone-900">
                  {String(socialProofForm.trustedClientsCount).trim()}
                </strong>{' '}
                Happy Clients
              </div>
            )}

            {socialProofForm.liveWatchCount && (
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-50/80 border border-rose-100 text-[11px] text-stone-700">
                <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                <span>
                  <strong className="font-semibold text-stone-900">44 people are</strong> viewing this right now
                </span>
              </div>
            )}

            {!socialProofForm.showReviews &&
              !socialProofForm.showSoldCounter &&
              !socialProofForm.liveWatchCount &&
              !String(socialProofForm.trustedClientsCount || '').trim() && (
              <div className="text-xs text-stone-400 italic py-1 text-center">
                All social proof badges are currently turned off.
              </div>
            )}
          </div>
        </div>

        {/* 1. Sold Counter Configuration */}
        <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                <span>🔥</span>
                <span>Hourly Sold Counter</span>
              </div>
              <div className="text-[11px] text-stone-500">
                Shows urgency sold badge on product pages
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={socialProofForm.showSoldCounter}
                onChange={(e) =>
                  setSocialProofForm((prev) => ({ ...prev, showSoldCounter: e.target.checked }))
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#8b6f4e]"></div>
            </label>
          </div>

          {socialProofForm.showSoldCounter && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-100">
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Sold Time Window (Hours)
                </label>
                <input
                  type="number"
                  min="1"
                  max="72"
                  value={socialProofForm.soldTimeHours}
                  onChange={(e) =>
                    setSocialProofForm((prev) => ({
                      ...prev,
                      soldTimeHours: Number(e.target.value) || 1,
                    }))
                  }
                  className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                  placeholder="e.g. 3"
                />
                <span className="text-[10px] text-stone-400 mt-0.5 block">
                  Displayed as &apos;sold in last {socialProofForm.soldTimeHours || 3} hours&apos;
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Default / Fallback Sold Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={socialProofForm.defaultSoldCount}
                  onChange={(e) =>
                    setSocialProofForm((prev) => ({
                      ...prev,
                      defaultSoldCount: Number(e.target.value) || 1,
                    }))
                  }
                  className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                  placeholder="e.g. 24"
                />
                <span className="text-[10px] text-stone-400 mt-0.5 block">
                  Used when product has no custom sales count
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 2. Customer Reviews & Ratings */}
        <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                <span className="text-amber-400">★</span>
                <span>Customer Reviews Badge</span>
              </div>
              <div className="text-[11px] text-stone-500">
                Shows star rating badge and review count
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={socialProofForm.showReviews}
                onChange={(e) =>
                  setSocialProofForm((prev) => ({ ...prev, showReviews: e.target.checked }))
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#8b6f4e]"></div>
            </label>
          </div>

          {socialProofForm.showReviews && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-100">
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Default Star Rating (1 to 5)
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  value={socialProofForm.defaultRating}
                  onChange={(e) =>
                    setSocialProofForm((prev) => ({
                      ...prev,
                      defaultRating: Number(e.target.value) || 5,
                    }))
                  }
                  className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                  placeholder="e.g. 5"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Default Review Count
                </label>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={socialProofForm.defaultReviewCount}
                  onChange={(e) =>
                    setSocialProofForm((prev) => ({
                      ...prev,
                      defaultReviewCount: Number(e.target.value) || 1,
                    }))
                  }
                  className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                  placeholder="e.g. 13"
                />
                <span className="text-[10px] text-stone-400 mt-0.5 block">
                  Displayed as &apos;{socialProofForm.defaultReviewCount || 13} reviews&apos;
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 3. Live Watch Count Toggle */}
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500 inline-block" />
                <span>Live Watch Count</span>
              </div>
              <div className="text-[11px] text-stone-500">
                Shows real-time active viewer count pill on product detail pages
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={socialProofForm.liveWatchCount !== false}
                onChange={(e) =>
                  setSocialProofForm((prev) => ({ ...prev, liveWatchCount: e.target.checked }))
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#8b6f4e]"></div>
            </label>
          </div>
        </div>

        {/* 4. Worldwide Happy Clients Counter */}
        <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-2.5">
          <div>
            <div className="text-xs font-bold text-stone-900">
              Trusted Worldwide Clients Count
            </div>
            <div className="text-[11px] text-stone-500">
              Shown under &ldquo;Stories Of Brilliance&rdquo; on the storefront (leave blank to hide)
            </div>
          </div>
          <input
            type="text"
            value={socialProofForm.trustedClientsCount || ''}
            onChange={(e) =>
              setSocialProofForm((prev) => ({
                ...prev,
                trustedClientsCount: e.target.value,
              }))
            }
            className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
            placeholder="e.g. 25,000+"
          />
        </div>
      </div>
    );
  }

  if (activeModal === 'socialMedia') {
    return (
      <div className="space-y-4">
        <div className="space-y-3">
          {[
            {
              key: 'instagram',
              label: 'Instagram',
              placeholder: 'https://www.instagram.com/yourbrand',
              icon: FaInstagram,
              color: 'text-pink-600 bg-pink-50 border-pink-200',
            },
            {
              key: 'facebook',
              label: 'Facebook',
              placeholder: 'https://www.facebook.com/yourbrand',
              icon: FaFacebookF,
              color: 'text-blue-600 bg-blue-50 border-blue-200',
            },
            {
              key: 'youtube',
              label: 'YouTube',
              placeholder: 'https://www.youtube.com/@yourbrand',
              icon: FaYoutube,
              color: 'text-red-600 bg-red-50 border-red-200',
            },
            {
              key: 'pinterest',
              label: 'Pinterest',
              placeholder: 'https://www.pinterest.com/yourbrand',
              icon: FaPinterestP,
              color: 'text-rose-700 bg-rose-50 border-rose-200',
            },
            {
              key: 'twitter',
              label: 'X (Twitter)',
              placeholder: 'https://x.com/yourbrand',
              icon: FaXTwitter,
              color: 'text-stone-900 bg-stone-100 border-stone-300',
            },
            {
              key: 'linkedin',
              label: 'LinkedIn',
              placeholder: 'https://www.linkedin.com/company/yourbrand',
              icon: FaLinkedinIn,
              color: 'text-sky-700 bg-sky-50 border-sky-200',
            },
            {
              key: 'whatsapp',
              label: 'WhatsApp Chat / Number',
              placeholder: `https://wa.me/919726237723?text=Hi%20${encodeURIComponent(companyName)}`,
              icon: FaWhatsapp,
              color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
            },
          ].map((platform) => {
            const IconComp = platform.icon;
            const hasValue = Boolean(socialMediaForm[platform.key]?.trim());
            return (
              <div
                key={platform.key}
                className="p-3 bg-stone-50/70 rounded-xl border border-stone-200/80 transition-all hover:bg-stone-50"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                    <span className={`w-6 h-6 rounded-md border flex items-center justify-center ${platform.color}`}>
                      <IconComp className="w-3.5 h-3.5" />
                    </span>
                    <span>{platform.label}</span>
                  </label>
                  {hasValue && (
                    <a
                      href={socialMediaForm[platform.key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8b6f4e] hover:underline"
                    >
                      Test Link <HiOutlineExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <input
                  type="url"
                  value={socialMediaForm[platform.key]}
                  onChange={(e) =>
                    setSocialMediaForm((prev) => ({
                      ...prev,
                      [platform.key]: e.target.value,
                    }))
                  }
                  placeholder={platform.placeholder}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeModal === 'otpSettings') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-stone-200/90 bg-stone-50/60 p-4 space-y-4">
          {/* Item 1: Registration OTP */}
          <div className="flex items-start justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl border border-stone-200 bg-white shadow-2xs">
            <div className="space-y-1 min-w-0 flex-1 pr-1 sm:pr-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm font-bold text-stone-900 cursor-pointer">
                  Customer Registration OTP Verification
                </label>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    otpForm.enableRegistrationOtp
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-stone-100 text-stone-500 border border-stone-200'
                  }`}
                >
                  {otpForm.enableRegistrationOtp ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                When enabled, new customers must verify their mobile phone number with a 4-digit OTP code before their account is registered. If disabled, customers are registered directly without showing an OTP pop-up.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={otpForm.enableRegistrationOtp}
              onClick={() =>
                setOtpForm((prev) => ({
                  ...prev,
                  enableRegistrationOtp: !prev.enableRegistrationOtp,
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary,#8b6f4e)] focus:ring-offset-2 ${
                otpForm.enableRegistrationOtp
                  ? 'bg-[var(--theme-primary,#8b6f4e)]'
                  : 'bg-stone-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  otpForm.enableRegistrationOtp ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Item 2: Order Checkout OTP */}
          <div className="flex items-start justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl border border-stone-200 bg-white shadow-2xs">
            <div className="space-y-1 min-w-0 flex-1 pr-1 sm:pr-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm font-bold text-stone-900 cursor-pointer">
                  Order Checkout OTP Verification
                </label>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    otpForm.enableOrderOtp
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-stone-100 text-stone-500 border border-stone-200'
                  }`}
                >
                  {otpForm.enableOrderOtp ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                When enabled, customers must verify their mobile number with an OTP pop-up modal on the checkout page before confirming their order. If disabled, orders are placed immediately without the OTP pop-up.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={otpForm.enableOrderOtp}
              onClick={() =>
                setOtpForm((prev) => ({
                  ...prev,
                  enableOrderOtp: !prev.enableOrderOtp,
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary,#8b6f4e)] focus:ring-offset-2 ${
                otpForm.enableOrderOtp
                  ? 'bg-[var(--theme-primary,#8b6f4e)]'
                  : 'bg-stone-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  otpForm.enableOrderOtp ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2">
          <span className="text-sm">💡</span>
          <span>
            Changes take effect dynamically across the customer storefront in real-time without requiring a website restart.
          </span>
        </div>
      </div>
    );
  }

  if (activeModal === 'seasonalEffect') {
    return (
      <div className="space-y-4">
        {/* Master Toggle */}
        <div className="flex items-center justify-between gap-3 sm:gap-4 rounded-xl border border-stone-200 bg-[#fbfaf8] p-3.5 sm:p-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-stone-900">Enable Storefront Effect</p>
            <p className="mt-0.5 text-[11px] text-stone-500">
              Turn falling snow, festival effects, petals, or custom particles ON or OFF on the Home page only.
            </p>
          </div>
          <ToggleSwitch
            checked={Boolean(seasonalEffectForm.enabled)}
            onChange={(checked) =>
              setSeasonalEffectForm((prev) => ({ ...prev, enabled: checked }))
            }
          />
        </div>

        {/* Effect Type Selector */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="block text-xs font-bold text-stone-800">
              Select Festival or Seasonal Style
            </label>
            <button
              type="button"
              onClick={onManageSeasonalEffects}
              className="text-[11px] font-semibold text-[var(--theme-primary,#8b6f4e)] hover:underline cursor-pointer"
            >
              Manage Seasonal Effects →
            </button>
          </div>
          {loadingSeasonalPresets ? (
            <div className="py-6 text-center text-xs text-stone-400">
              Loading seasonal effect presets...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-[250px] overflow-y-auto pr-1">
              {seasonalEffectPresets.map((opt) => {
                const active = seasonalEffectForm.type === opt.key;
                const tint = opt.defaultColor || '#8b77f2';
                return (
                  <button
                    key={opt._id || opt.key}
                    type="button"
                    onClick={() =>
                      setSeasonalEffectForm((prev) => ({
                        ...prev,
                        type: opt.key,
                        shape: opt.effectType || opt.key,
                        presetId: opt._id || null,
                        customSymbol: opt.icon || prev.customSymbol,
                        customImageUrl: opt.image?.url || '',
                        color: tint,
                      }))
                    }
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[var(--theme-primary,#8b6f4e)] bg-[rgba(var(--theme-primary-rgb,139,111,78),0.08)] ring-1 ring-[var(--theme-primary,#8b6f4e)]'
                        : 'border-stone-200 bg-white hover:border-stone-300'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-50 text-base leading-none overflow-hidden"
                      style={{ color: tint }}
                    >
                      {opt.image?.url ? (
                        <img
                          src={getMediaUrl(opt.image.url)}
                          alt={opt.name}
                          className="h-5 w-5 object-contain"
                        />
                      ) : (
                        opt.icon || '❄'
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-semibold text-stone-800">
                        {opt.name}
                      </span>
                      <span className="block truncate text-[10px] text-stone-400">
                        {opt.tag || opt.key}
                      </span>
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  setSeasonalEffectForm((prev) => ({
                    ...prev,
                    type: 'custom',
                    shape: 'custom',
                    presetId: null,
                  }))
                }
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  seasonalEffectForm.type === 'custom'
                    ? 'border-[var(--theme-primary,#8b6f4e)] bg-[rgba(var(--theme-primary-rgb,139,111,78),0.08)] ring-1 ring-[var(--theme-primary,#8b6f4e)]'
                    : 'border-stone-200 bg-white hover:border-stone-300'
                }`}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-50 text-base leading-none"
                  style={{ color: seasonalEffectForm.color }}
                >
                  {seasonalEffectForm.customSymbol || '✴'}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold text-stone-800">
                    Custom Icon / Img
                  </span>
                  <span className="block truncate text-[10px] text-stone-400">
                    Emoji / SVG / PNG
                  </span>
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Custom Symbol or Image Upload */}
        {seasonalEffectForm.type === 'custom' && (
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
            <p className="text-xs font-bold text-stone-800">Custom Particle (Symbol or Image)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Custom Emoji / Symbol
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={seasonalEffectForm.customSymbol}
                  onChange={(e) =>
                    setSeasonalEffectForm((prev) => ({
                      ...prev,
                      customSymbol: e.target.value,
                    }))
                  }
                  placeholder="e.g. 🪔, 💎, ❄, ✨"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Or Upload Custom Icon (PNG / SVG)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={seasonalImgInputRef}
                    type="file"
                    accept="image/png,image/webp,image/svg+xml,image/jpeg"
                    onChange={onSeasonalImageUpload}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => seasonalImgInputRef.current?.click()}
                    disabled={uploadingSeasonalImg}
                    className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
                  >
                    {uploadingSeasonalImg ? 'Uploading…' : 'Upload Image'}
                  </button>
                  {seasonalEffectForm.customImageUrl && (
                    <>
                      <img
                        src={getMediaUrl(seasonalEffectForm.customImageUrl)}
                        alt="Custom particle"
                        className="h-8 w-8 rounded border border-stone-200 object-contain bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSeasonalEffectForm((prev) => ({ ...prev, customImageUrl: '' }))
                        }
                        className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Intensity, Speed & Color */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Intensity</label>
            <Dropdown
              value={seasonalEffectForm.intensity}
              onChange={(val) =>
                setSeasonalEffectForm((prev) => ({ ...prev, intensity: val }))
              }
              options={[
                { value: 'low', label: 'Low (Subtle)' },
                { value: 'medium', label: 'Medium (Balanced)' },
                { value: 'high', label: 'High (Festive)' },
              ]}
              portal
              size="sm"
              buttonClassName="w-full h-9 rounded-lg text-xs bg-white border-stone-200 hover:border-stone-300 shadow-2xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Fall Speed</label>
            <Dropdown
              value={seasonalEffectForm.speed}
              onChange={(val) =>
                setSeasonalEffectForm((prev) => ({ ...prev, speed: val }))
              }
              options={[
                { value: 'slow', label: 'Slow & Gentle' },
                { value: 'normal', label: 'Normal' },
                { value: 'fast', label: 'Fast' },
              ]}
              portal
              size="sm"
              buttonClassName="w-full h-9 rounded-lg text-xs bg-white border-stone-200 hover:border-stone-300 shadow-2xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Particle Tint</label>
            <div className="flex items-center gap-2 h-9 px-2.5 rounded-lg border border-stone-200 bg-white">
              <input
                type="color"
                value={seasonalEffectForm.color || '#8b77f2'}
                onChange={(e) =>
                  setSeasonalEffectForm((prev) => ({ ...prev, color: e.target.value }))
                }
                className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] text-stone-600 uppercase">
                {seasonalEffectForm.color || '#8b77f2'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
