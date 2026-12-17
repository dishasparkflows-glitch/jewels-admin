import {
  HiOutlineCreditCard,
  HiOutlineTruck,
  HiOutlineChatAlt2,
  HiOutlineKey,
  HiOutlineArrowRight,
} from 'react-icons/hi';
import Dropdown from '../common/Dropdown';

const PAYMENT_PROVIDER_OPTIONS = [
  { value: 'razorpay', label: 'Razorpay (Cards, UPI, NetBanking)' },
  { value: 'ccavenue', label: 'CCAvenue (Cards, NetBanking, Wallets)' },
];

const LOGISTICS_PROVIDER_OPTIONS = [
  { value: 'shiprocket', label: 'Shiprocket (Courier Aggregation & AWB)' },
];

const SMS_PROVIDER_OPTIONS = [
  { value: 'netsms', label: 'NetSMS (Transactional & OTP)' },
];

function VaultStatusPill({ configured }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        configured
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : 'bg-stone-100 text-stone-500 border border-stone-200'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          configured ? 'bg-emerald-500' : 'bg-stone-400'
        }`}
      />
      {configured ? 'Credentials Configured' : 'Credentials Not Set'}
    </span>
  );
}

export default function ThirdPartyConfigModal({
  thirdPartyConfigForm,
  setThirdPartyConfigForm,
  integrationsStatus,
  onOpenCredentialsVault,
}) {
  const paymentProvider = thirdPartyConfigForm?.paymentProvider || 'razorpay';
  const logisticsProvider = thirdPartyConfigForm?.logisticsProvider || 'shiprocket';
  const smsProvider = thirdPartyConfigForm?.smsProvider || 'netsms';

  const paymentConfigured = Boolean(
    integrationsStatus?.payment?.[paymentProvider]?.configured
  );
  const logisticsConfigured = Boolean(
    logisticsProvider === 'shiprocket' && integrationsStatus?.shiprocket?.configured
  );

  const updateField = (field, value) => {
    setThirdPartyConfigForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-stone-200 bg-[#fdfcfb] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-[#7c1d30]">
              <HiOutlineCreditCard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-stone-900">Payment Gateway Provider</h3>
              <p className="text-[11px] text-stone-500">
                Active online checkout processor for orders on this store.
              </p>
            </div>
          </div>
          <VaultStatusPill configured={paymentConfigured} />
        </div>

        <Dropdown
          label="Active Payment Gateway"
          value={paymentProvider}
          onChange={(val) => updateField('paymentProvider', val || 'razorpay')}
          options={PAYMENT_PROVIDER_OPTIONS}
          portal
          size="sm"
          buttonClassName="!h-9 !rounded-lg !text-xs !bg-white"
        />
      </div>

      <div className="rounded-xl border border-stone-200 bg-[#fdfcfb] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-[#7c1d30]">
              <HiOutlineTruck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-stone-900">Logistics &amp; Shipping Partner</h3>
              <p className="text-[11px] text-stone-500">
                Default courier aggregator for rate calculation, AWB allocation, labels, and returns.
              </p>
            </div>
          </div>
          <VaultStatusPill configured={logisticsConfigured} />
        </div>

        <Dropdown
          label="Active Logistics Provider"
          value={logisticsProvider}
          onChange={(val) => updateField('logisticsProvider', val || 'shiprocket')}
          options={LOGISTICS_PROVIDER_OPTIONS}
          portal
          size="sm"
          buttonClassName="!h-9 !rounded-lg !text-xs !bg-white"
        />
      </div>

      <div className="rounded-xl border border-stone-200 bg-[#fdfcfb] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-[#7c1d30]">
              <HiOutlineChatAlt2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-stone-900">SMS &amp; OTP Gateway</h3>
              <p className="text-[11px] text-stone-500">
                Provider used for mobile OTP login verification and transactional order alerts.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
            Env Configured
          </span>
        </div>

        <Dropdown
          label="Active SMS Provider"
          value={smsProvider}
          onChange={(val) => updateField('smsProvider', val || 'netsms')}
          options={SMS_PROVIDER_OPTIONS}
          portal
          size="sm"
          buttonClassName="!h-9 !rounded-lg !text-xs !bg-white"
        />
      </div>

      {onOpenCredentialsVault && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs text-stone-700">
            <HiOutlineKey className="h-4 w-4 text-amber-700 shrink-0" />
            <span>Need to update API keys, pickup pincode, or gateway secrets?</span>
          </div>
          <button
            type="button"
            onClick={onOpenCredentialsVault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#7c1d30] hover:bg-stone-50 transition-colors cursor-pointer"
          >
            Open Secret Credentials Vault
            <HiOutlineArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
