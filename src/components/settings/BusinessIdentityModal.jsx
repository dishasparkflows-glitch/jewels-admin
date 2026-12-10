import {
  HiOutlineUpload,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineExternalLink,
} from 'react-icons/hi';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';

export default function BusinessIdentityModal({
  businessForm,
  setBusinessForm,
  businessModalSize,
  companyName,
  fileInputRef,
  onImageUpload,
  uploadingImage,
  showAccountRaw,
  setShowAccountRaw,
}) {
  return (
    <div className="space-y-4">
      {/* Box 1: Business & Legal Details */}
      <div className="rounded-xl border border-stone-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-stone-200 bg-stone-100 text-[11px] font-bold text-stone-700">
              1
            </span>
            <h3 className="text-xs font-bold text-stone-900 tracking-tight">
              Business &amp; Legal Details
            </h3>
          </div>
          <span className="text-[11px] text-stone-400 font-medium">
            Identity, tax IDs &amp; storefront links
          </span>
        </div>

        <div
          className={`grid grid-cols-1 gap-3.5 ${
            businessModalSize === 'standard'
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Company Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={businessForm.companyName}
              onChange={(e) => setBusinessForm({ ...businessForm, companyName: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={businessForm.emailAddress}
              onChange={(e) => setBusinessForm({ ...businessForm, emailAddress: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Mobile Number
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-2.5 text-xs select-none pointer-events-none">
                🇮🇳
              </span>
              <input
                type="text"
                value={businessForm.mobileNumber}
                onChange={(e) => setBusinessForm({ ...businessForm, mobileNumber: e.target.value })}
                className="w-full h-9 pl-8 pr-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">GST Code</label>
            <input
              type="text"
              value={businessForm.gstCode}
              onChange={(e) => setBusinessForm({ ...businessForm, gstCode: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 uppercase focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">PAN Code</label>
            <input
              type="text"
              value={businessForm.panCode}
              onChange={(e) => setBusinessForm({ ...businessForm, panCode: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 uppercase focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Country of Origin</label>
            <input
              type="text"
              placeholder="e.g. India"
              value={businessForm.countryOfOrigin}
              onChange={(e) => setBusinessForm({ ...businessForm, countryOfOrigin: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Manufacturer</label>
            <input
              type="text"
              placeholder={`e.g. ${companyName} E-Retail India Pvt. Ltd.`}
              value={businessForm.manufacturer}
              onChange={(e) => setBusinessForm({ ...businessForm, manufacturer: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Google Play Store URL</label>
            <input
              type="url"
              placeholder="https://play.google.com/store/apps/details?id=..."
              value={businessForm.playStoreUrl}
              onChange={(e) => setBusinessForm({ ...businessForm, playStoreUrl: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Apple App Store URL</label>
            <input
              type="url"
              placeholder="https://apps.apple.com/app/..."
              value={businessForm.appStoreUrl}
              onChange={(e) => setBusinessForm({ ...businessForm, appStoreUrl: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-stone-800">Google Review Link</label>
              {businessForm.googleReviewUrl?.trim() && (
                <a
                  href={
                    /^https?:\/\//i.test(businessForm.googleReviewUrl.trim())
                      ? businessForm.googleReviewUrl.trim()
                      : `https://${businessForm.googleReviewUrl.trim()}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8b6f4e] hover:underline"
                >
                  Test <HiOutlineExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="url"
              placeholder="https://g.page/r/.../review or https://share.google/..."
              value={businessForm.googleReviewUrl}
              onChange={(e) => setBusinessForm({ ...businessForm, googleReviewUrl: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-stone-800">Trustpilot Review Link</label>
              {businessForm.trustpilotReviewUrl?.trim() && (
                <a
                  href={
                    /^https?:\/\//i.test(businessForm.trustpilotReviewUrl.trim())
                      ? businessForm.trustpilotReviewUrl.trim()
                      : `https://${businessForm.trustpilotReviewUrl.trim()}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8b6f4e] hover:underline"
                >
                  Test <HiOutlineExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="url"
              placeholder="https://www.trustpilot.com/review/yourbrand.com"
              value={businessForm.trustpilotReviewUrl}
              onChange={(e) => setBusinessForm({ ...businessForm, trustpilotReviewUrl: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>
        </div>

        {/* Store Address + Authenticity Certificate */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 pt-1">
          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Store Address
            </label>
            <textarea
              rows={2}
              value={businessForm.storeAddress}
              onChange={(e) => setBusinessForm({ ...businessForm, storeAddress: e.target.value })}
              placeholder="Enter full store address..."
              className="w-full h-16 p-2.5 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)] resize-y min-h-[64px]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Certificate of Authenticity Image
            </label>
            <input
              type="file"
              ref={fileInputRef}
              onChange={onImageUpload}
              accept="image/png, image/jpeg, image/webp"
              className="hidden"
            />
            <div
              {...getUploadTriggerProps(() => fileInputRef.current?.click())}
              onClick={() => fileInputRef.current?.click()}
              className="h-16 rounded-xl border border-dashed border-stone-300 hover:border-[var(--theme-primary,#8b6f4e)] focus:outline-none focus:border-[var(--theme-primary,#8b6f4e)] focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.25)] hover:bg-stone-50 bg-[#fafaf8] flex items-center justify-center px-3 cursor-pointer transition-all"
            >
              {businessForm.certificateImageUrl ? (
                <div className="flex items-center gap-3">
                  <img
                    src={businessForm.certificateImageUrl}
                    alt="Certificate"
                    className="h-10 w-10 object-cover rounded-lg border border-stone-200 shrink-0"
                  />
                  <div className="text-left min-w-0">
                    <p className="text-xs font-bold text-stone-800 truncate">Certificate attached</p>
                    <p className="text-[10px] text-stone-400">Click to replace certificate image</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-stone-500">
                  <HiOutlineUpload className="h-4 w-4 text-[var(--theme-primary,#8b6f4e)]" />
                  <span className="text-xs font-medium">
                    {uploadingImage ? 'Uploading…' : 'Upload authenticity stamp (PNG, JPG, WebP)'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Box 2: Bank & Monetary Settlement Details */}
      <div className="rounded-xl border border-stone-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-stone-200 bg-stone-100 text-[11px] font-bold text-stone-700">
              2
            </span>
            <h3 className="text-xs font-bold text-stone-900 tracking-tight">
              Bank &amp; Monetary Settlement Details
            </h3>
          </div>
          <span className="text-[11px] text-stone-400 font-medium">
            Payout routing &amp; active payment gateway
          </span>
        </div>

        <div
          className={`grid grid-cols-1 gap-3.5 ${
            businessModalSize === 'standard'
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Bank Name</label>
            <input
              type="text"
              placeholder="e.g. HDFC Bank"
              value={businessForm.bankName}
              onChange={(e) => setBusinessForm({ ...businessForm, bankName: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Bank Account Number
            </label>
            <div className="relative flex items-center">
              <input
                type={showAccountRaw ? 'text' : 'password'}
                placeholder="Enter full account number"
                value={businessForm.bankAccountNumber}
                onChange={(e) =>
                  setBusinessForm({ ...businessForm, bankAccountNumber: e.target.value })
                }
                className="w-full h-9 pl-3 pr-9 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
              />
              <button
                type="button"
                onClick={() => setShowAccountRaw(!showAccountRaw)}
                className="absolute right-2.5 text-stone-400 hover:text-stone-600 cursor-pointer"
                title={showAccountRaw ? 'Hide account number' : 'Show account number'}
              >
                {showAccountRaw ? (
                  <HiOutlineEyeOff className="w-4 h-4" />
                ) : (
                  <HiOutlineEye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">IFSC Code</label>
            <input
              type="text"
              placeholder="e.g. HDFC0001234"
              value={businessForm.ifscCode}
              onChange={(e) => setBusinessForm({ ...businessForm, ifscCode: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 uppercase focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Online Payment Provider
            </label>
            <select
              value={businessForm.paymentProvider || 'razorpay'}
              onChange={(e) => setBusinessForm({ ...businessForm, paymentProvider: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 font-medium focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)]"
            >
              <option value="razorpay">Razorpay (Cards, UPI, NetBanking)</option>
              <option value="ccavenue">CCAvenue (Cards, NetBanking, Wallets)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
