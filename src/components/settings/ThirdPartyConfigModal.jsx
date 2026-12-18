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

function ProviderSectionCard({ icon: Icon, title, description, statusSlot, children }) {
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
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <span
              style={{
                borderColor: 'var(--theme-primary-border, #ede2d2)',
                color: 'var(--theme-primary, #8b6f4e)',
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-white"
            >
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <h3
              style={{ color: 'var(--theme-primary, #8b6f4e)' }}
              className="text-xs font-bold tracking-wide truncate"
            >
              {title}
            </h3>
            {description && (
              <p className="text-[11px] text-stone-500 mt-0.5">{description}</p>
            )}
          </div>
        </div>
        {statusSlot}
      </div>
      <div className="p-4">{children}</div>
    </div>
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
      <ProviderSectionCard
        icon={HiOutlineCreditCard}
        title="Payment Gateway Provider"
        statusSlot={<VaultStatusPill configured={paymentConfigured} />}
      >
        <Dropdown
          label="Active Payment Gateway"
          value={paymentProvider}
          onChange={(val) => updateField('paymentProvider', val || 'razorpay')}
          options={PAYMENT_PROVIDER_OPTIONS}
          portal
          size="sm"
          buttonClassName="!h-9 !rounded-lg !text-xs !bg-white"
        />
      </ProviderSectionCard>

      <ProviderSectionCard
        icon={HiOutlineTruck}
        title="Logistics & Shipping Partner"
        statusSlot={<VaultStatusPill configured={logisticsConfigured} />}
      >
        <Dropdown
          label="Active Logistics Provider"
          value={logisticsProvider}
          onChange={(val) => updateField('logisticsProvider', val || 'shiprocket')}
          options={LOGISTICS_PROVIDER_OPTIONS}
          portal
          size="sm"
          buttonClassName="!h-9 !rounded-lg !text-xs !bg-white"
        />
      </ProviderSectionCard>

      <ProviderSectionCard
        icon={HiOutlineChatAlt2}
        title="SMS & OTP Gateway"
        statusSlot={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-stone-200 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 whitespace-nowrap">
            Env Configured
          </span>
        }
      >
        <Dropdown
          label="Active SMS Provider"
          value={smsProvider}
          onChange={(val) => updateField('smsProvider', val || 'netsms')}
          options={SMS_PROVIDER_OPTIONS}
          portal
          size="sm"
          buttonClassName="!h-9 !rounded-lg !text-xs !bg-white"
        />
      </ProviderSectionCard>

      {onOpenCredentialsVault && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs text-stone-700">
            <HiOutlineKey className="h-4 w-4 text-amber-700 shrink-0" />
            <span>Need to update API keys, pickup pincode, or gateway secrets?</span>
          </div>
          <button
            type="button"
            onClick={onOpenCredentialsVault}
            style={{ color: 'var(--theme-primary, #8b6f4e)' }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 transition-colors cursor-pointer"
          >
            Open Secret Credentials Vault
            <HiOutlineArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
