import { useState } from 'react';
import {
  HiOutlineCloud,
  HiOutlineCreditCard,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineKey,
  HiOutlineLockClosed,
  HiOutlineLockOpen,
  HiOutlineShieldCheck,
  HiOutlineGlobeAlt,
  HiOutlineMail,
  HiOutlineDatabase,
  HiOutlineChartBar,
  HiOutlineTruck,
} from 'react-icons/hi';
import Dropdown from '../common/Dropdown';

const CCAVENUE_ENV_OPTIONS = [
  { value: 'uat', label: 'UAT / Sandbox' },
  { value: 'production', label: 'Production' },
];

const AUTO_SYNC_OPTIONS = [
  { value: 'false', label: 'Disabled (false)' },
  { value: 'true', label: 'Enabled (true)' },
];

function SecretField({ label, value, onChange, placeholder, isSecret = false }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div>
      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
        {label}
      </label>
      <div className="relative">
        <input
          type={isSecret && !revealed ? 'password' : 'text'}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={isSecret ? 'new-password' : 'off'}
          spellCheck={false}
          className={`w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:border-[var(--theme-primary,#8b6f4e)] focus:outline-none ${
            isSecret ? 'pr-9 font-mono' : ''
          }`}
        />
        {isSecret && (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
            title={revealed ? 'Hide value' : 'Reveal decrypted value'}
          >
            {revealed ? <HiOutlineEyeOff className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ label, configured }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5">
      <span className="text-xs font-semibold text-stone-700 whitespace-nowrap truncate">{label}</span>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
          configured
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-stone-100 text-stone-500 border border-stone-200'
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${configured ? 'bg-emerald-500' : 'bg-stone-400'}`} />
        {configured ? 'Encrypted in DB' : 'Not Configured'}
      </span>
    </div>
  );
}

function CredentialSection({ icon: Icon, title, children }) {
  return (
    <div
      style={{ borderColor: 'var(--theme-primary-border, #ede2d2)' }}
      className="overflow-hidden rounded-xl border bg-white shadow-2xs"
    >
      <div
        style={{
          backgroundColor: 'var(--theme-primary-light, #faf6f0)',
          borderColor: 'var(--theme-primary-border, #ede2d2)',
        }}
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
      >
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <span
              style={{
                borderColor: 'var(--theme-primary-border, #ede2d2)',
                color: 'var(--theme-primary, #8b6f4e)',
              }}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border bg-white"
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
          )}
          <h3
            style={{ color: 'var(--theme-primary, #8b6f4e)' }}
            className="text-xs font-bold tracking-wide truncate"
          >
            {title}
          </h3>
        </div>
        <span
          style={{
            borderColor: 'var(--theme-primary-border, #ede2d2)',
            color: 'var(--theme-primary, #8b6f4e)',
          }}
          className="rounded-full border bg-white px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap"
        >
          Encrypted per-tenant in Setting table
        </span>
      </div>
      <div className="p-3.5 sm:p-4 space-y-3.5">{children}</div>
    </div>
  );
}

export default function CredentialsVaultModal({
  unlocked,
  adminSecret,
  setAdminSecret,
  unlocking,
  unlockError,
  onUnlock,
  onLock,
  integrationsStatus,
  vaultForm,
  setVaultForm,
}) {
  const [showAdminSecret, setShowAdminSecret] = useState(false);

  const r2Status = integrationsStatus?.cloudflareR2?.configured;
  const rpStatus = integrationsStatus?.payment?.razorpay?.configured;
  const ccStatus = integrationsStatus?.payment?.ccavenue?.configured;
  const goStatus = integrationsStatus?.googleOAuth?.configured;
  const smtpStatus = integrationsStatus?.smtp?.configured;
  const ornateStatus = integrationsStatus?.ornate?.configured;
  const ga4Status = integrationsStatus?.ga4?.configured;
  const ipinfoStatus = integrationsStatus?.ipinfo?.configured;
  const shiprocketStatus = integrationsStatus?.shiprocket?.configured;
  const [revealGaJson, setRevealGaJson] = useState(false);

  const updateR2 = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      cloudflareR2: {
        ...prev.cloudflareR2,
        [field]: value,
      },
    }));
  };

  const updateGoogleOAuth = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      googleOAuth: {
        ...prev.googleOAuth,
        [field]: value,
      },
    }));
  };

  const updateSmtp = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      smtp: {
        ...prev.smtp,
        [field]: value,
      },
    }));
  };

  const updateOrnate = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      ornate: {
        ...prev.ornate,
        [field]: value,
      },
    }));
  };

  const updateGa4 = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      ga4: {
        ...prev.ga4,
        [field]: value,
      },
    }));
  };

  const updateIpinfo = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      ipinfo: {
        ...prev.ipinfo,
        [field]: value,
      },
    }));
  };

  const updateRedis = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      redis: {
        ...prev.redis,
        [field]: value,
      },
    }));
  };

  const updateWhatsapp = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      whatsapp: {
        ...prev.whatsapp,
        [field]: value,
      },
    }));
  };

  const updateShiprocket = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      shiprocket: {
        ...prev.shiprocket,
        [field]: value,
      },
    }));
  };

  const updateRazorpay = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      payment: {
        ...prev.payment,
        razorpay: {
          ...prev.payment.razorpay,
          [field]: value,
        },
      },
    }));
  };

  const updateCCAvenue = (field, value) => {
    setVaultForm((prev) => ({
      ...prev,
      payment: {
        ...prev.payment,
        ccavenue: {
          ...prev.payment.ccavenue,
          [field]: value,
        },
      },
    }));
  };

  if (!unlocked) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <HiOutlineShieldCheck className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-stone-900">
              End-to-End Encrypted Tenant Credentials
            </h3>
            <p className="text-[11px] leading-relaxed text-stone-600">
              Cloudflare R2, Payment Gateway, Shiprocket Logistics, Google OAuth, Email (SMTP), Ornate ERP, Google Analytics 4, and IPinfo secrets are stored AES-256-GCM encrypted in this tenant&apos;s settings table. API responses never expose decrypted credentials. Enter the Admin Secret Key to unlock and decrypt values locally in your browser.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <StatusBadge label="Cloudflare R2" configured={r2Status} />
          <StatusBadge label="Razorpay" configured={rpStatus} />
          <StatusBadge label="CCAvenue" configured={ccStatus} />
          <StatusBadge label="Shiprocket" configured={shiprocketStatus} />
          <StatusBadge label="Google OAuth" configured={goStatus} />
          <StatusBadge label="Email (SMTP)" configured={smtpStatus} />
          <StatusBadge label="Ornate ERP" configured={ornateStatus} />
          <StatusBadge label="GA4 Analytics" configured={ga4Status} />
          <StatusBadge label="IPinfo Geo" configured={ipinfoStatus} />
        </div>

        <div className="rounded-xl border border-stone-200 bg-[#fdfcfb] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
            <HiOutlineKey className="h-4 w-4 text-[#7c1d30]" />
            <span>Admin Secret Key</span>
          </div>

          <div className="relative">
            <input
              type={showAdminSecret ? 'text' : 'password'}
              value={adminSecret}
              onChange={(e) => setAdminSecret(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !unlocking) {
                  e.preventDefault();
                  onUnlock();
                }
              }}
              placeholder="Enter admin secret key"
              autoComplete="new-password"
              className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 pr-10 text-xs font-mono text-stone-900 placeholder:text-stone-400 focus:border-[var(--theme-primary,#8b6f4e)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowAdminSecret((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              title={showAdminSecret ? 'Hide secret' : 'Show secret'}
            >
              {showAdminSecret ? <HiOutlineEyeOff className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
            </button>
          </div>

          {unlockError && (
            <p className="text-[11px] font-medium text-rose-600">
              {unlockError}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onUnlock}
              disabled={unlocking || !adminSecret.trim()}
              style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
            >
              <HiOutlineLockOpen className="h-4 w-4" />
              {unlocking ? 'Decrypting Vault…' : 'Unlock & Decrypt Locally'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const r2 = vaultForm?.cloudflareR2 || {};
  const razorpay = vaultForm?.payment?.razorpay || {};
  const ccavenue = vaultForm?.payment?.ccavenue || {};
  const googleOAuth = vaultForm?.googleOAuth || {};
  const smtp = vaultForm?.smtp || {};
  const ornate = vaultForm?.ornate || {};
  const ga4 = vaultForm?.ga4 || {};
  const ipinfo = vaultForm?.ipinfo || {};
  const shiprocket = vaultForm?.shiprocket || {};

  return (
    <div className="space-y-5">
      {/* Top Unlocked Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
          <HiOutlineLockOpen className="h-4 w-4" />
          <span>Decrypted locally in browser memory. Edits are re-encrypted before upload.</span>
        </div>
        <button
          type="button"
          onClick={onLock}
          className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
        >
          <HiOutlineLockClosed className="h-3.5 w-3.5" />
          Lock Vault
        </button>
      </div>

      {/* Cloudflare R2 Section */}
      <CredentialSection icon={HiOutlineCloud} title="Cloudflare R2 Storage">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SecretField
            label="Account ID"
            value={r2.accountId}
            onChange={(val) => updateR2('accountId', val)}
            placeholder="e.g. a1b2c3d4e5f6..."
          />
          <SecretField
            label="Bucket Name"
            value={r2.bucketName}
            onChange={(val) => updateR2('bucketName', val)}
            placeholder="e.g. jewels-media"
          />
          <SecretField
            label="Access Key ID"
            value={r2.accessKeyId}
            onChange={(val) => updateR2('accessKeyId', val)}
            placeholder="R2 Access Key ID"
            isSecret
          />
          <SecretField
            label="Secret Access Key"
            value={r2.secretAccessKey}
            onChange={(val) => updateR2('secretAccessKey', val)}
            placeholder="R2 Secret Access Key"
            isSecret
          />
          <SecretField
            label="Public Domain URL"
            value={r2.publicDomain}
            onChange={(val) => updateR2('publicDomain', val)}
            placeholder="https://cdn.yourdomain.com"
          />
          <SecretField
            label="S3 Endpoint URL (Optional)"
            value={r2.endpoint}
            onChange={(val) => updateR2('endpoint', val)}
            placeholder="https://<accountId>.r2.cloudflarestorage.com"
          />
        </div>
      </CredentialSection>

      {/* Payment Gateway Credentials */}
      <CredentialSection icon={HiOutlineCreditCard} title="Payment Gateway Credentials">
        {/* Razorpay */}
        <div className="rounded-lg border border-stone-100 bg-stone-50/70 p-3 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-600">
            Razorpay
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SecretField
              label="Key ID"
              value={razorpay.keyId}
              onChange={(val) => updateRazorpay('keyId', val)}
              placeholder="rzp_live_... or rzp_test_..."
            />
            <SecretField
              label="Key Secret"
              value={razorpay.keySecret}
              onChange={(val) => updateRazorpay('keySecret', val)}
              placeholder="Razorpay Key Secret"
              isSecret
            />
            <SecretField
              label="Webhook Secret"
              value={razorpay.webhookSecret}
              onChange={(val) => updateRazorpay('webhookSecret', val)}
              placeholder="Webhook Secret"
              isSecret
            />
          </div>
        </div>

        {/* CCAvenue */}
        <div className="rounded-lg border border-stone-100 bg-stone-50/70 p-3 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-600">
            CCAvenue
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SecretField
              label="Merchant ID"
              value={ccavenue.merchantId}
              onChange={(val) => updateCCAvenue('merchantId', val)}
              placeholder="CCAvenue Merchant ID"
              isSecret
            />
            <SecretField
              label="Access Code"
              value={ccavenue.accessCode}
              onChange={(val) => updateCCAvenue('accessCode', val)}
              placeholder="CCAvenue Access Code"
            />
            <SecretField
              label="Working Key"
              value={ccavenue.workingKey}
              onChange={(val) => updateCCAvenue('workingKey', val)}
              placeholder="CCAvenue Working Key"
              isSecret
            />
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Environment
              </label>
              <Dropdown
                value={ccavenue.environment || 'uat'}
                onChange={(val) => updateCCAvenue('environment', val || 'uat')}
                options={CCAVENUE_ENV_OPTIONS}
                portal
                size="sm"
                buttonClassName="!h-9 !rounded-lg !text-xs"
              />
            </div>
          </div>
          <SecretField
            label="Gateway Transaction URL"
            value={ccavenue.url}
            onChange={(val) => updateCCAvenue('url', val)}
            placeholder="https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction"
          />
        </div>
      </CredentialSection>

      {/* Google OAuth Section */}
      <CredentialSection icon={HiOutlineGlobeAlt} title="Google OAuth Credentials">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SecretField
            label="Google Client ID"
            value={googleOAuth.clientId}
            onChange={(val) => updateGoogleOAuth('clientId', val)}
            placeholder="1031918...-....apps.googleusercontent.com"
          />
          <SecretField
            label="Google Client Secret"
            value={googleOAuth.clientSecret}
            onChange={(val) => updateGoogleOAuth('clientSecret', val)}
            placeholder="Google Client Secret"
            isSecret
          />
        </div>
        <SecretField
          label="Google Callback URL"
          value={googleOAuth.callbackUrl}
          onChange={(val) => updateGoogleOAuth('callbackUrl', val)}
          placeholder="https://yourdomain.com/auth/google_callback"
        />
      </CredentialSection>

      {/* Email (SMTP) Section */}
      <CredentialSection icon={HiOutlineMail} title="Email (SMTP NodeMailer) Credentials">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SecretField
            label="SMTP Host"
            value={smtp.host}
            onChange={(val) => updateSmtp('host', val)}
            placeholder="smtp.gmail.com"
          />
          <SecretField
            label="SMTP Port"
            value={smtp.port}
            onChange={(val) => updateSmtp('port', val)}
            placeholder="587"
          />
          <SecretField
            label="SMTP User"
            value={smtp.user}
            onChange={(val) => updateSmtp('user', val)}
            placeholder="store@gmail.com"
          />
          <SecretField
            label="SMTP Password"
            value={smtp.pass}
            onChange={(val) => updateSmtp('pass', val)}
            placeholder="App password / SMTP pass"
            isSecret
          />
          <SecretField
            label="Store Name"
            value={smtp.storeName}
            onChange={(val) => updateSmtp('storeName', val)}
            placeholder="Store Name"
          />
          <SecretField
            label="SMTP From Address"
            value={smtp.from}
            onChange={(val) => updateSmtp('from', val)}
            placeholder="Store <store@gmail.com>"
          />
        </div>
      </CredentialSection>

      {/* Ornate ERP Section */}
      <CredentialSection icon={HiOutlineDatabase} title="Ornate ERP Integration">
        <SecretField
          label="API Base URL"
          value={ornate.baseUrl}
          onChange={(val) => updateOrnate('baseUrl', val)}
          placeholder="http://.../OnlineJewelleryShopping"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SecretField
            label="ERP Username"
            value={ornate.username}
            onChange={(val) => updateOrnate('username', val)}
            placeholder="admin"
          />
          <SecretField
            label="ERP Password"
            value={ornate.password}
            onChange={(val) => updateOrnate('password', val)}
            placeholder="Ornate ERP Password"
            isSecret
          />
          <SecretField
            label="FTP Host"
            value={ornate.ftpHost}
            onChange={(val) => updateOrnate('ftpHost', val)}
            placeholder="FTP host / IP"
          />
          <SecretField
            label="FTP Port"
            value={ornate.ftpPort}
            onChange={(val) => updateOrnate('ftpPort', val)}
            placeholder="2166"
          />
          <SecretField
            label="FTP Username"
            value={ornate.ftpUser}
            onChange={(val) => updateOrnate('ftpUser', val)}
            placeholder="ecomm"
          />
          <SecretField
            label="FTP Password"
            value={ornate.ftpPassword}
            onChange={(val) => updateOrnate('ftpPassword', val)}
            placeholder="FTP Password"
            isSecret
          />
          <SecretField
            label="API Timeout (ms)"
            value={ornate.timeout}
            onChange={(val) => updateOrnate('timeout', val)}
            placeholder="30000"
          />
          <SecretField
            label="Sync Cron Schedule"
            value={ornate.syncCron}
            onChange={(val) => updateOrnate('syncCron', val)}
            placeholder="0 2 * * *"
          />
        </div>

        <div className="max-w-xs">
          <label className="block text-[11px] font-semibold text-stone-700 mb-1">
            Auto Sync Enabled
          </label>
          <Dropdown
            value={ornate.syncEnabled || 'false'}
            onChange={(val) => updateOrnate('syncEnabled', val || 'false')}
            options={AUTO_SYNC_OPTIONS}
            portal
            size="sm"
            buttonClassName="!h-9 !rounded-lg !text-xs"
          />
        </div>
      </CredentialSection>

      {/* Shiprocket Logistics Section */}
      <CredentialSection icon={HiOutlineTruck} title="Shiprocket Logistics Credentials">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SecretField
            label="Shiprocket Email"
            value={shiprocket.email}
            onChange={(val) => updateShiprocket('email', val)}
            placeholder="api-user@company.com"
          />
          <SecretField
            label="Shiprocket Password"
            value={shiprocket.password}
            onChange={(val) => updateShiprocket('password', val)}
            placeholder="Shiprocket API Password"
            isSecret
          />
          <SecretField
            label="Pickup Location Name"
            value={shiprocket.pickupLocation}
            onChange={(val) => updateShiprocket('pickupLocation', val)}
            placeholder="Home"
          />
          <SecretField
            label="Pickup / Warehouse Pincode"
            value={shiprocket.pickupPincode}
            onChange={(val) => updateShiprocket('pickupPincode', val)}
            placeholder="395010"
          />
          <div>
            <label className="block text-[11px] font-semibold text-stone-700 mb-1">
              Mock Mode
            </label>
            <Dropdown
              value={shiprocket.mockMode || 'false'}
              onChange={(val) => updateShiprocket('mockMode', val || 'false')}
              options={AUTO_SYNC_OPTIONS}
              portal
              size="sm"
              buttonClassName="!h-9 !rounded-lg !text-xs"
            />
          </div>
          <SecretField
            label="Webhook Token"
            value={shiprocket.webhookToken}
            onChange={(val) => updateShiprocket('webhookToken', val)}
            placeholder="Shiprocket Webhook Token"
            isSecret
          />
        </div>
      </CredentialSection>

      {/* Google Analytics 4 & IPinfo Section */}
      <CredentialSection icon={HiOutlineChartBar} title="Google Analytics 4, Redis & IPinfo Geo">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SecretField
            label="GA4 Property ID"
            value={ga4.propertyId}
            onChange={(val) => updateGa4('propertyId', val)}
            placeholder="e.g. 123456789"
          />
          <SecretField
            label="IPinfo Lite Token"
            value={ipinfo.token}
            onChange={(val) => updateIpinfo('token', val)}
            placeholder="IPinfo API token"
            isSecret
          />
          <SecretField
            label="Redis URL"
            value={vaultForm.redis?.url || ''}
            onChange={(val) => updateRedis('url', val)}
            placeholder="redis://127.0.0.1:6379"
            isSecret
          />
        </div>

        <div className="pt-2 border-t border-stone-200/70 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            WhatsApp Connect (ConnectWhats)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SecretField
              label="API URL"
              value={vaultForm.whatsapp?.apiUrl || ''}
              onChange={(val) => updateWhatsapp('apiUrl', val)}
              placeholder="https://app.connectwhats.com"
            />
            <SecretField
              label="Instance ID"
              value={vaultForm.whatsapp?.instanceId || ''}
              onChange={(val) => updateWhatsapp('instanceId', val)}
              placeholder="Instance ID"
            />
            <SecretField
              label="Phone Number"
              value={vaultForm.whatsapp?.phoneNumber || ''}
              onChange={(val) => updateWhatsapp('phoneNumber', val)}
              placeholder="+91..."
            />
            <SecretField
              label="Phone Number ID"
              value={vaultForm.whatsapp?.phoneNumberId || ''}
              onChange={(val) => updateWhatsapp('phoneNumberId', val)}
              placeholder="Phone Number ID"
            />
            <SecretField
              label="WABA ID"
              value={vaultForm.whatsapp?.wabaId || ''}
              onChange={(val) => updateWhatsapp('wabaId', val)}
              placeholder="WABA ID"
            />
            <SecretField
              label="API Key"
              value={vaultForm.whatsapp?.apiKey || ''}
              onChange={(val) => updateWhatsapp('apiKey', val)}
              placeholder="ConnectWhats API Key"
              isSecret
            />
            <SecretField
              label="Token"
              value={vaultForm.whatsapp?.token || ''}
              onChange={(val) => updateWhatsapp('token', val)}
              placeholder="ConnectWhats Token"
              isSecret
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[11px] font-semibold text-stone-700">
              GA Service Account Key (JSON)
            </label>
            <button
              type="button"
              onClick={() => setRevealGaJson((r) => !r)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 hover:text-stone-800 cursor-pointer"
            >
              {revealGaJson ? <HiOutlineEyeOff className="h-3.5 w-3.5" /> : <HiOutlineEye className="h-3.5 w-3.5" />}
              {revealGaJson ? 'Hide JSON' : 'Reveal JSON'}
            </button>
          </div>
          {revealGaJson ? (
            <textarea
              rows={4}
              value={ga4.serviceAccountKey || ''}
              onChange={(e) => updateGa4('serviceAccountKey', e.target.value)}
              placeholder='{"type":"service_account","project_id":"..."}'
              spellCheck={false}
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-mono text-stone-800 placeholder:text-stone-400 focus:border-[var(--theme-primary,#8b6f4e)] focus:outline-none"
            />
          ) : (
            <input
              type="password"
              value={ga4.serviceAccountKey || ''}
              onChange={(e) => updateGa4('serviceAccountKey', e.target.value)}
              placeholder="Paste GA4 service account JSON..."
              autoComplete="new-password"
              className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-mono text-stone-800 placeholder:text-stone-400 focus:border-[var(--theme-primary,#8b6f4e)] focus:outline-none"
            />
          )}
        </div>
      </CredentialSection>
    </div>
  );
}
