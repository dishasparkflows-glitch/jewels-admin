import { createPortal } from "react-dom";
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import {
  HiOutlineChevronRight,
  HiOutlineX,
  HiOutlineOfficeBuilding,
  HiOutlinePhotograph,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
  HiOutlineSearch,
  HiOutlineColorSwatch,
  HiOutlineFire,
  HiOutlineShare,
  HiOutlineLink,
  HiOutlinePencilAlt,
  HiOutlineKey,
  HiOutlineCog,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { frontendsAPI, seasonalEffectsAPI, settingsAPI, themesAPI } from '../../api/services';
import { clearRequestCache, getCachedOrFetch } from '../../utils/requestCache';
import {
  DEFAULT_UPLOAD_COMPRESSION_SETTINGS,
  setUploadCompressionSettings,
  uploadWithPresignedUrl,
} from '../../utils/uploadWithPresignedUrl';
import { getMediaUrl } from '../../utils/imageUrl';
import BusinessIdentityModal from '../../components/settings/BusinessIdentityModal';
import ThemeColorsModal from '../../components/settings/ThemeColorsModal';
import FooterLinksModal from '../../components/settings/FooterLinksModal';
import BrandVisionModal from '../../components/settings/BrandVisionModal';
import StorefrontSettingsModals from '../../components/settings/StorefrontSettingsModals';
import CredentialsVaultModal from '../../components/settings/CredentialsVaultModal';
import ThirdPartyConfigModal from '../../components/settings/ThirdPartyConfigModal';
import { decryptVaultFromServer, encryptVaultForServer } from '../../utils/credentialsVault';
import {
  DEFAULT_BRAND_VISION,
  normalizeBrandVisionState,
  FOOTER_LINK_COLUMNS,
  DEFAULT_FOOTER_LINKS_PRESETS,
  DEFAULT_FOOTER_CONFIG,
  normalizeFooterConfigState,
  normalizeFooterLinksState,
  DEFAULT_HEADER_FOOTER_COLORS,
  getFrontendDefaultColors,
  normalizeThemeColors,
} from '../../components/settings/settingsConstants';

export default function SettingsView() {
  const navigate = useNavigate();
  const { currentTheme, companyName, applyStoreSettings } = useTheme();
  const [settings, setSettings] = useState(null);
  const [, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Active modal: null | 'logos' | 'compression' | 'trust' | 'business' | 'theme' | 'socialProof' | 'socialMedia' | 'otpSettings' | 'footerLinks' | 'seasonalEffect' | 'brandVision'
  const [activeModal, setActiveModal] = useState(null);

  // Storefront Theme state
  const [frontendId, setSelectedFrontendId] = useState(null);
  const [frontendsList, setFrontendsList] = useState([]);
  const [frontendConfigs, setFrontendConfigs] = useState([]);
  const [selectedThemeId, setSelectedThemeId] = useState('');
  const [selectedThemeName, setSelectedThemeName] = useState('');
  const [themesList, setThemesList] = useState([]);
  const [savingTheme, setSavingTheme] = useState(false);

  // Storefront Header, Nav, Mega Menu, Banner & Footer Colors state
  const [themeColors, setThemeColors] = useState(DEFAULT_HEADER_FOOTER_COLORS);

  // Trust Badges state
  const [trustBadges, setTrustBadges] = useState([]);
  const [savingTrustBadges, setSavingTrustBadges] = useState(false);
  const [uploadingBadgeIndex, setUploadingBadgeIndex] = useState(null);

  // Image Compression state
  const [imageCompression, setImageCompression] = useState(DEFAULT_UPLOAD_COMPRESSION_SETTINGS);
  const [savingCompression, setSavingCompression] = useState(false);

  // Business & Identity Form (includes Monetary Settlement & Payment Gateway)
  const [businessForm, setBusinessForm] = useState({
    companyName: '',
    emailAddress: '',
    mobileNumber: '',
    storeAddress: '',
    gstCode: '',
    panCode: '',
    playStoreUrl: '',
    appStoreUrl: '',
    googleReviewUrl: '',
    trustpilotReviewUrl: '',
    manufacturer: '',
    countryOfOrigin: '',
    certificateImageUrl: '',
    bankName: '',
    bankAccountNumber: '',
    ifscCode: '',
  });

  const [showAccountRaw, setShowAccountRaw] = useState(false);
  const [businessModalSize, setBusinessModalSize] = useState('wide');
  const [savingBusiness, setSavingBusiness] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const fileInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const mobileLogoInputRef = useRef(null);
  const loginModalImageInputRef = useRef(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingMobileLogo, setUploadingMobileLogo] = useState(false);
  const [uploadingLoginModalImage, setUploadingLoginModalImage] = useState(false);

  // Social Proof & Urgency state
  const [socialProofForm, setSocialProofForm] = useState({
    showSoldCounter: true,
    soldTimeHours: 3,
    defaultSoldCount: 24,
    showReviews: true,
    defaultReviewCount: 13,
    defaultRating: 5,
    trustedClientsCount: '',
    liveWatchCount: true,
  });
  const [savingSocialProof, setSavingSocialProof] = useState(false);

  // Social Media state
  const [socialMediaForm, setSocialMediaForm] = useState({
    instagram: '',
    facebook: '',
    youtube: '',
    pinterest: '',
    twitter: '',
    linkedin: '',
    whatsapp: '',
  });
  const [savingSocialMedia, setSavingSocialMedia] = useState(false);

  // OTP Verification Settings
  const [otpForm, setOtpForm] = useState({
    enableRegistrationOtp: true,
    enableOrderOtp: true,
  });
  const [savingOtp, setSavingOtp] = useState(false);

  // Footer Section & Navigation Links state
  const [footerLinksForm, setFooterLinksForm] = useState({
    brand: [],
    support: [],
    policies: [],
  });
  const [footerConfigForm, setFooterConfigForm] = useState(DEFAULT_FOOTER_CONFIG);
  const [footerModalSection, setFooterModalSection] = useState('sections');
  const [activeFooterTab, setActiveFooterTab] = useState('brand');
  const [savingFooterLinks, setSavingFooterLinks] = useState(false);

  // Seasonal & Festive Particle Effects state
  const [seasonalEffectForm, setSeasonalEffectForm] = useState({
    enabled: false,
    type: 'snow',
    shape: 'snow',
    presetId: null,
    customSymbol: '❄',
    customImageUrl: '',
    intensity: 'medium',
    speed: 'normal',
    color: '#8b77f2',
    scope: 'home',
  });
  const [seasonalEffectPresets, setSeasonalEffectPresets] = useState([]);
  const [loadingSeasonalPresets, setLoadingSeasonalPresets] = useState(false);
  const [savingSeasonalEffect, setSavingSeasonalEffect] = useState(false);
  const [uploadingSeasonalImg, setUploadingSeasonalImg] = useState(false);
  const seasonalImgInputRef = useRef(null);

  // Homepage Brand Vision & Intro Text state
  const [brandVisionForm, setBrandVisionForm] = useState(DEFAULT_BRAND_VISION);
  const [savingBrandVision, setSavingBrandVision] = useState(false);

  // Third-Party Provider Configuration state
  const DEFAULT_THIRD_PARTY_CONFIG = {
    paymentProvider: 'razorpay',
    logisticsProvider: 'shiprocket',
    smsProvider: 'netsms',
  };
  const [thirdPartyConfigForm, setThirdPartyConfigForm] = useState(DEFAULT_THIRD_PARTY_CONFIG);
  const [savingThirdPartyConfig, setSavingThirdPartyConfig] = useState(false);

  // Encrypted Credentials Vault state (decrypted strictly inside browser memory)
  const EMPTY_VAULT_FORM = {
    cloudflareR2: {
      accountId: '',
      accessKeyId: '',
      secretAccessKey: '',
      bucketName: '',
      endpoint: '',
      publicDomain: '',
    },
    payment: {
      razorpay: {
        keyId: '',
        keySecret: '',
        webhookSecret: '',
      },
      ccavenue: {
        merchantId: '',
        accessCode: '',
        workingKey: '',
        environment: 'uat',
        url: '',
      },
    },
    googleOAuth: {
      clientId: '',
      clientSecret: '',
      callbackUrl: '',
    },
    smtp: {
      host: '',
      port: '',
      user: '',
      pass: '',
      storeName: '',
      from: '',
    },
    ornate: {
      baseUrl: '',
      username: '',
      password: '',
      ftpHost: '',
      ftpUser: '',
      ftpPassword: '',
      ftpPort: '',
      timeout: '30000',
      syncEnabled: 'false',
      syncCron: '0 2 * * *',
    },
    ga4: {
      propertyId: '',
      serviceAccountKey: '',
    },
    ipinfo: {
      token: '',
    },
    redis: {
      url: '',
    },
    whatsapp: {
      apiUrl: '',
      apiKey: '',
      token: '',
      instanceId: '',
      phoneNumber: '',
      phoneNumberId: '',
      wabaId: '',
    },
    shiprocket: {
      email: '',
      password: '',
      pickupLocation: 'Home',
      pickupPincode: '395010',
      mockMode: 'false',
      webhookToken: '',
    },
  };
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [adminSecretInput, setAdminSecretInput] = useState('');
  const [unlockingVault, setUnlockingVault] = useState(false);
  const [unlockVaultError, setUnlockVaultError] = useState('');
  const [vaultForm, setVaultForm] = useState(EMPTY_VAULT_FORM);
  const [savingCredentials, setSavingCredentials] = useState(false);

  const resetCredentialsVaultState = () => {
    setVaultUnlocked(false);
    setAdminSecretInput('');
    setUnlockVaultError('');
    setVaultForm(EMPTY_VAULT_FORM);
  };

  const handleUnlockCredentialsVault = async () => {
    const secret = String(adminSecretInput || '').trim();
    if (!secret) {
      setUnlockVaultError('Please enter your Admin Secret Key.');
      return;
    }

    try {
      setUnlockingVault(true);
      setUnlockVaultError('');
      const res = await settingsAPI.unlockCredentials({ adminSecret: secret });
      const encryptedVault = res.data?.data?.vault;
      const decrypted = await decryptVaultFromServer(encryptedVault, secret);

      setVaultForm({
        cloudflareR2: {
          ...EMPTY_VAULT_FORM.cloudflareR2,
          ...(decrypted?.cloudflareR2 || {}),
        },
        payment: {
          razorpay: {
            ...EMPTY_VAULT_FORM.payment.razorpay,
            ...(decrypted?.payment?.razorpay || {}),
          },
          ccavenue: {
            ...EMPTY_VAULT_FORM.payment.ccavenue,
            ...(decrypted?.payment?.ccavenue || {}),
          },
        },
        googleOAuth: {
          ...EMPTY_VAULT_FORM.googleOAuth,
          ...(decrypted?.googleOAuth || {}),
        },
        smtp: {
          ...EMPTY_VAULT_FORM.smtp,
          ...(decrypted?.smtp || {}),
        },
        ornate: {
          ...EMPTY_VAULT_FORM.ornate,
          ...(decrypted?.ornate || {}),
          timeout: decrypted?.ornate?.timeout
            ? String(decrypted.ornate.timeout)
            : EMPTY_VAULT_FORM.ornate.timeout,
          syncCron: decrypted?.ornate?.syncCron
            ? String(decrypted.ornate.syncCron)
            : EMPTY_VAULT_FORM.ornate.syncCron,
        },
        ga4: {
          ...EMPTY_VAULT_FORM.ga4,
          ...(decrypted?.ga4 || {}),
        },
        ipinfo: {
          ...EMPTY_VAULT_FORM.ipinfo,
          ...(decrypted?.ipinfo || {}),
        },
        redis: {
          ...EMPTY_VAULT_FORM.redis,
          ...(decrypted?.redis || {}),
        },
        whatsapp: {
          ...EMPTY_VAULT_FORM.whatsapp,
          ...(decrypted?.whatsapp || {}),
        },
        shiprocket: {
          ...EMPTY_VAULT_FORM.shiprocket,
          ...(decrypted?.shiprocket || {}),
          pickupLocation: decrypted?.shiprocket?.pickupLocation
            ? String(decrypted.shiprocket.pickupLocation)
            : EMPTY_VAULT_FORM.shiprocket.pickupLocation,
          pickupPincode: decrypted?.shiprocket?.pickupPincode
            ? String(decrypted.shiprocket.pickupPincode)
            : EMPTY_VAULT_FORM.shiprocket.pickupPincode,
          mockMode: decrypted?.shiprocket?.mockMode
            ? String(decrypted.shiprocket.mockMode)
            : EMPTY_VAULT_FORM.shiprocket.mockMode,
        },
      });
      setVaultUnlocked(true);
      toast.success('Credentials decrypted locally in browser');
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to unlock credentials vault';
      setUnlockVaultError(msg);
      toast.error(msg);
    } finally {
      setUnlockingVault(false);
    }
  };

  const handleSaveCredentialsVault = async () => {
    const secret = String(adminSecretInput || '').trim();
    if (!secret || !vaultUnlocked) {
      toast.error('Unlock the credentials vault first.');
      return;
    }

    try {
      setSavingCredentials(true);
      const encryptedVault = await encryptVaultForServer(vaultForm, secret);
      const res = await settingsAPI.updateCredentials({
        adminSecret: secret,
        vault: encryptedVault,
      });
      clearRequestCache('settings:');
      const updatedMeta = res.data?.data || {};
      setSettings((prev) => ({
        ...(prev || {}),
        ...(updatedMeta.integrationsStatus ? { integrationsStatus: updatedMeta.integrationsStatus } : {}),
      }));
      resetCredentialsVaultState();
      setActiveModal(null);
      toast.success('Encrypted credentials saved to tenant settings');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to save encrypted credentials');
    } finally {
      setSavingCredentials(false);
    }
  };

  const fetchSeasonalEffectLookup = async () => {
    try {
      setLoadingSeasonalPresets(true);
      const list = await getCachedOrFetch(
        'lookup:seasonal-effects',
        async () => {
          const res = await seasonalEffectsAPI.getLookup();
          return Array.isArray(res.data?.data) ? res.data.data : [];
        },
        300_000
      );
      setSeasonalEffectPresets(list);
    } catch (err) {
      console.warn('Failed to fetch seasonal effect lookup:', err);
    } finally {
      setLoadingSeasonalPresets(false);
    }
  };

  // Fetch settings from API
  const fetchSettings = async () => {
    try {
      setLoading(true);
      const previewTenantId = (() => {
        try {
          return sessionStorage.getItem('neirah_preview_tenant_id') || '';
        } catch {
          return '';
        }
      })();
      const data = await getCachedOrFetch(
        previewTenantId ? `settings:main:${previewTenantId}` : 'settings:main',
        async () => {
          const res = await settingsAPI.get();
          return res.data?.data || {};
        },
        300_000
      );
      setSettings(data);
      setTrustBadges(Array.isArray(data.trustBadges) ? data.trustBadges : []);
      const compressionSettings = { ...DEFAULT_UPLOAD_COMPRESSION_SETTINGS, ...(data.mediaCompression || {}) };
      setImageCompression(compressionSettings);
      setUploadCompressionSettings(compressionSettings);
      setFooterLinksForm(normalizeFooterLinksState(data.footerLinks));
      setFooterConfigForm(normalizeFooterConfigState(data.footerConfig));
      setBrandVisionForm(normalizeBrandVisionState(data.brandVision));
      if (data.seasonalEffect) {
        setSeasonalEffectForm({
          enabled: data.seasonalEffect.enabled === true,
          type: data.seasonalEffect.type || 'snow',
          shape: data.seasonalEffect.shape || '',
          presetId: data.seasonalEffect.presetId || null,
          customSymbol: data.seasonalEffect.customSymbol || '❄',
          customImageUrl: data.seasonalEffect.customImageUrl || '',
          intensity: data.seasonalEffect.intensity || 'medium',
          speed: data.seasonalEffect.speed || 'normal',
          color: data.seasonalEffect.color || '#8b77f2',
          scope: 'home',
        });
      }
      if (data.socialProof) {
        setSocialProofForm({
          showSoldCounter: data.socialProof.showSoldCounter !== false,
          soldTimeHours: data.socialProof.soldTimeHours ?? 3,
          defaultSoldCount: data.socialProof.defaultSoldCount ?? 24,
          showReviews: data.socialProof.showReviews !== false,
          defaultReviewCount: data.socialProof.defaultReviewCount ?? 13,
          defaultRating: data.socialProof.defaultRating ?? 5,
          trustedClientsCount: data.socialProof.trustedClientsCount ?? '',
          liveWatchCount: data.socialProof.liveWatchCount !== false,
        });
      }
      if (data.socialMedia) {
        setSocialMediaForm({
          instagram: data.socialMedia.instagram ?? '',
          facebook: data.socialMedia.facebook ?? '',
          youtube: data.socialMedia.youtube ?? '',
          pinterest: data.socialMedia.pinterest ?? '',
          twitter: data.socialMedia.twitter ?? '',
          linkedin: data.socialMedia.linkedin ?? '',
          whatsapp: data.socialMedia.whatsapp ?? '',
        });
      }
      if (data.featureFlags) {
        setOtpForm({
          enableRegistrationOtp: data.featureFlags.enableRegistrationOtp !== false,
          enableOrderOtp: data.featureFlags.enableOrderOtp !== false,
        });
      }

      const bDetails = data.businessDetails || {};
      setBusinessForm({
        companyName: bDetails.companyName ?? '',
        emailAddress: bDetails.emailAddress ?? '',
        mobileNumber: bDetails.mobileNumber ?? '',
        storeAddress: bDetails.storeAddress ?? '',
        gstCode: bDetails.gstCode ?? '',
        panCode: bDetails.panCode ?? '',
        playStoreUrl: bDetails.playStoreUrl ?? '',
        appStoreUrl: bDetails.appStoreUrl ?? '',
        googleReviewUrl: bDetails.googleReviewUrl ?? '',
        trustpilotReviewUrl: bDetails.trustpilotReviewUrl ?? '',
        manufacturer: bDetails.manufacturer ?? '',
        countryOfOrigin: bDetails.countryOfOrigin ?? '',
        certificateImageUrl: data.certificateImage?.url ?? '',
        bankName: bDetails.bankName ?? '',
        bankAccountNumber: bDetails.bankAccountNumber ?? '',
        ifscCode: bDetails.ifscCode ?? '',
      });
      setThirdPartyConfigForm({
        paymentProvider: data.thirdPartyConfig?.paymentProvider ?? DEFAULT_THIRD_PARTY_CONFIG.paymentProvider,
        logisticsProvider: data.thirdPartyConfig?.logisticsProvider ?? DEFAULT_THIRD_PARTY_CONFIG.logisticsProvider,
        smsProvider: data.thirdPartyConfig?.smsProvider ?? DEFAULT_THIRD_PARTY_CONFIG.smsProvider,
      });

      const loadedFrontendRef = data.frontendId || data.themeColors?.frontendId || null;
      const loadedFrontendId =
        typeof loadedFrontendRef === 'object' ? loadedFrontendRef?._id : loadedFrontendRef;
      const loadedFrontendKey =
        (typeof loadedFrontendRef === 'object' ? loadedFrontendRef?.key : '') || 'frontend-a';
      setSelectedFrontendId(loadedFrontendId || null);
      setFrontendConfigs(Array.isArray(data.frontendConfigs) ? data.frontendConfigs : []);
      if (data.themeId) {
        const themeId = typeof data.themeId === 'object' ? data.themeId._id : data.themeId;
        const themeName = typeof data.themeId === 'object' ? data.themeId.name : '';
        setSelectedThemeId(themeId || '');
        if (themeName) setSelectedThemeName(themeName);
      }
      setThemeColors(normalizeThemeColors(data.themeColors, loadedFrontendKey));
    } catch (err) {
      console.error('Failed to load settings:', err);
      toast.error('Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    getCachedOrFetch(
      'frontends:active',
      async () => {
        const res = await frontendsAPI.getAll({ status: 'active' });
        const list = res?.data?.data;
        return Array.isArray(list) ? list : [];
      },
      300_000
    )
      .then((list) => setFrontendsList(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    if (activeModal) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [activeModal]);

  const closeModal = () => {
    resetCredentialsVaultState();
    // Reset forms to saved settings on cancel
    if (settings) {
      const bDetails = settings.businessDetails || {};
      setBusinessForm({
        companyName: bDetails.companyName ?? '',
        emailAddress: bDetails.emailAddress ?? '',
        mobileNumber: bDetails.mobileNumber ?? '',
        storeAddress: bDetails.storeAddress ?? '',
        gstCode: bDetails.gstCode ?? '',
        panCode: bDetails.panCode ?? '',
        playStoreUrl: bDetails.playStoreUrl ?? '',
        appStoreUrl: bDetails.appStoreUrl ?? '',
        googleReviewUrl: bDetails.googleReviewUrl ?? '',
        trustpilotReviewUrl: bDetails.trustpilotReviewUrl ?? '',
        manufacturer: bDetails.manufacturer ?? '',
        countryOfOrigin: bDetails.countryOfOrigin ?? '',
        certificateImageUrl: settings.certificateImage?.url ?? '',
        bankName: bDetails.bankName ?? '',
        bankAccountNumber: bDetails.bankAccountNumber ?? '',
        ifscCode: bDetails.ifscCode ?? '',
      });
      setThirdPartyConfigForm({
        paymentProvider: settings.thirdPartyConfig?.paymentProvider ?? DEFAULT_THIRD_PARTY_CONFIG.paymentProvider,
        logisticsProvider: settings.thirdPartyConfig?.logisticsProvider ?? DEFAULT_THIRD_PARTY_CONFIG.logisticsProvider,
        smsProvider: settings.thirdPartyConfig?.smsProvider ?? DEFAULT_THIRD_PARTY_CONFIG.smsProvider,
      });
      setTrustBadges(Array.isArray(settings.trustBadges) ? settings.trustBadges : []);
      setImageCompression({ ...DEFAULT_UPLOAD_COMPRESSION_SETTINGS, ...(settings.mediaCompression || {}) });
      const initialThemeId = typeof settings.themeId === 'object' ? settings.themeId?._id : settings.themeId;
      setSelectedThemeId(initialThemeId || '');
      const savedFrontendRef = settings.frontendId || settings.themeColors?.frontendId || null;
      const savedFrontendId =
        typeof savedFrontendRef === 'object' ? savedFrontendRef?._id : savedFrontendRef;
      const savedFrontendKey =
        (typeof savedFrontendRef === 'object' ? savedFrontendRef?.key : '') ||
        frontendsList.find((f) => String(f._id) === String(savedFrontendId))?.key ||
        'frontend-a';
      setSelectedFrontendId(savedFrontendId || null);
      setFrontendConfigs(Array.isArray(settings.frontendConfigs) ? settings.frontendConfigs : []);
      setThemeColors(normalizeThemeColors(settings.themeColors, savedFrontendKey));
      if (settings.featureFlags) {
        setOtpForm({
          enableRegistrationOtp: settings.featureFlags.enableRegistrationOtp !== false,
          enableOrderOtp: settings.featureFlags.enableOrderOtp !== false,
        });
      }
      setFooterLinksForm(normalizeFooterLinksState(settings.footerLinks));
      setFooterConfigForm(normalizeFooterConfigState(settings.footerConfig));
      setBrandVisionForm(normalizeBrandVisionState(settings.brandVision));
    }
    setActiveModal(null);
  };

  // Upload Logo and Banner handler
  const handleLogoUpload = async (event, type = 'desktop') => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      event.target.value = '';
      return;
    }
    let setter = setUploadingLogo;
    let ref = logoInputRef;
    let field = 'logoImage';
    let label = 'Website logo';

    if (type === 'mobile' || type === true) {
      setter = setUploadingMobileLogo;
      ref = mobileLogoInputRef;
      field = 'mobileLogoImage';
      label = 'Mobile logo';
    } else if (type === 'loginModal') {
      setter = setUploadingLoginModalImage;
      ref = loginModalImageInputRef;
      field = 'loginModalImage';
      label = 'Login modal banner';
    }

    try {
      setter(true);
      const { fileUrl, key } = await uploadWithPresignedUrl(file, 'brand-logos');
      const current = settings?.[field] || {};
      const response = await settingsAPI.update({
        [field]: { url: fileUrl, key: key || current.key || '' },
      });
      setSettings(response.data?.data || { ...settings, [field]: { url: fileUrl, key: key } });
      toast.success(`${label} saved`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Image upload failed');
    } finally {
      setter(false);
      if (ref.current) ref.current.value = '';
    }
  };

  const handleRemoveLoginModalImage = async (e) => {
    e.stopPropagation();
    try {
      setUploadingLoginModalImage(true);
      const response = await settingsAPI.update({
        loginModalImage: { url: '', key: '' },
      });
      setSettings(response.data?.data || { ...settings, loginModalImage: { url: '', key: '' } });
      toast.success('Login modal banner reset to default');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to remove banner');
    } finally {
      setUploadingLoginModalImage(false);
    }
  };

  // Upload Certificate handler
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const { fileUrl } = await uploadWithPresignedUrl(file, 'certificates');
      if (fileUrl) {
        setBusinessForm((prev) => ({ ...prev, certificateImageUrl: fileUrl }));
        toast.success('Certificate uploaded successfully');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Upload Trust Badge handler
  const handleTrustBadgeImageUpload = async (event, index) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploadingBadgeIndex(index);
      const { fileUrl, key } = await uploadWithPresignedUrl(file, 'trust-badges');
      setTrustBadges((prev) =>
        prev.map((badge, badgeIndex) =>
          badgeIndex === index
            ? { ...badge, image: { url: fileUrl, key: key || badge.image?.key || '' } }
            : badge
        )
      );
      toast.success('Trust badge image uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Image upload failed');
    } finally {
      setUploadingBadgeIndex(null);
      event.target.value = '';
    }
  };

  // Save Trust Badges
  const handleSaveTrustBadges = async () => {
    try {
      setSavingTrustBadges(true);
      const payload = {
        trustBadges: trustBadges.map((badge, index) => ({
          title: (badge.title || '').trim(),
          image: { url: badge.image?.url || '', key: badge.image?.key || '' },
          order: index + 1,
        })),
      };
      const response = await settingsAPI.update(payload);
      const data = response.data?.data || { ...settings, ...payload };
      setSettings(data);
      setTrustBadges(data.trustBadges || payload.trustBadges);
      setActiveModal(null);
      toast.success('Trust strip settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save trust strip settings');
    } finally {
      setSavingTrustBadges(false);
    }
  };

  // Save Image Compression
  const handleSaveImageCompression = async () => {
    const payload = {
      mediaCompression: {
        enabled: Boolean(imageCompression.enabled),
        quality: Number(imageCompression.quality),
        format: 'image/webp',
      },
    };

    try {
      setSavingCompression(true);
      const response = await settingsAPI.update(payload);
      const data = response.data?.data || { ...settings, ...payload };
      const savedCompression = { ...DEFAULT_UPLOAD_COMPRESSION_SETTINGS, ...(data.mediaCompression || payload.mediaCompression) };
      setSettings(data);
      setImageCompression(savedCompression);
      setUploadCompressionSettings(savedCompression);
      setActiveModal(null);
      toast.success('Global image compression settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save image compression settings');
    } finally {
      setSavingCompression(false);
    }
  };

  // Save Business & Identity (including Monetary Settlement & Payment Gateway)
  const handleSaveBusiness = async () => {
    try {
      setSavingBusiness(true);
      const payload = {
        businessDetails: {
          companyName: businessForm.companyName,
          emailAddress: businessForm.emailAddress,
          mobileNumber: businessForm.mobileNumber,
          storeAddress: businessForm.storeAddress,
          gstCode: businessForm.gstCode,
          panCode: businessForm.panCode,
          playStoreUrl: businessForm.playStoreUrl,
          appStoreUrl: businessForm.appStoreUrl,
          googleReviewUrl: String(businessForm.googleReviewUrl || '').trim(),
          trustpilotReviewUrl: String(businessForm.trustpilotReviewUrl || '').trim(),
          manufacturer: businessForm.manufacturer,
          countryOfOrigin: businessForm.countryOfOrigin,
          bankName: businessForm.bankName,
          bankAccountNumber: businessForm.bankAccountNumber,
          ifscCode: businessForm.ifscCode,
        },
        certificateImage: {
          url: businessForm.certificateImageUrl,
        },
      };

      const res = await settingsAPI.update(payload);
      const updated = res.data?.data || payload;
      setSettings(updated);
      applyStoreSettings(updated);
      toast.success('Business & settlement configuration updated successfully');
      setActiveModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSavingBusiness(false);
    }
  };

  // Fetch Theme lookup
  const fetchThemesLookup = async () => {
    try {
      const list = await getCachedOrFetch(
        'lookup:themes',
        async () => {
          const res = await themesAPI.getLookup();
          return res.data?.data || [];
        },
        300_000
      );
      setThemesList(list);
      if (selectedThemeId) {
        const found = list.find((t) => String(t._id) === String(selectedThemeId));
        if (found) setSelectedThemeName(found.name);
      }
    } catch (err) {
      console.error('Failed to load theme lookup:', err);
      toast.error('Failed to load themes');
    }
  };

  const activeFrontendObj =
    frontendsList.find((f) => String(f._id) === String(frontendId)) ||
    frontendsList[0] ||
    null;
  const activeFrontendKey =
    activeFrontendObj?.key || settings?.frontendId?.key || 'frontend-a';

  // Reset Storefront Header, Nav, Mega Menu & Footer Colors to Defaults
  const handleResetHeaderFooterDefaults = () => {
    setThemeColors(getFrontendDefaultColors(activeFrontendKey));
    toast.success('Storefront home & header colors reset to selected frontend defaults');
  };

  // Save Storefront Theme
  const handleSaveTheme = async () => {
    try {
      setSavingTheme(true);
      const resolvedFrontendId = frontendId || activeFrontendObj?._id || null;
      const activeThemeEntry = {
        frontendId: resolvedFrontendId,
        ...themeColors,
      };
      const existingConfigs = Array.isArray(frontendConfigs) ? [...frontendConfigs] : [];
      const matchIdx = resolvedFrontendId
        ? existingConfigs.findIndex((cfg) => {
            const cfgId = typeof cfg?.frontendId === 'object' ? cfg.frontendId?._id : cfg?.frontendId;
            return String(cfgId) === String(resolvedFrontendId);
          })
        : -1;
      if (matchIdx >= 0) {
        existingConfigs[matchIdx] = { ...existingConfigs[matchIdx], ...activeThemeEntry };
      } else if (resolvedFrontendId) {
        existingConfigs.push(activeThemeEntry);
      }

      const payload = {
        frontendId: resolvedFrontendId,
        themeColors: activeThemeEntry,
        frontendConfigs: existingConfigs.map((cfg) => ({
          ...cfg,
          frontendId: typeof cfg?.frontendId === 'object' ? cfg.frontendId?._id : cfg?.frontendId,
        })),
      };
      if (selectedThemeId) payload.themeId = selectedThemeId;
      const res = await settingsAPI.update(payload);
      const updated = res.data?.data || {};
      setSettings(updated);
      const updatedId =
        typeof updated.frontendId === 'object'
          ? updated.frontendId?._id
          : updated.frontendId;
      setSelectedFrontendId(updatedId || resolvedFrontendId);
      if (Array.isArray(updated.frontendConfigs)) {
        setFrontendConfigs(updated.frontendConfigs);
      }
      const themeObj = updated.themeId || settings?.themeId;
      const themeName =
        (typeof themeObj === 'object' && themeObj?.name) ||
        themesList.find((t) => String(t._id) === String(selectedThemeId))?.name ||
        '';
      if (themeName) setSelectedThemeName(themeName);
      setActiveModal(null);
      toast.success(selectedThemeId ? 'Storefront theme & colors updated successfully' : 'Storefront colors updated successfully');
    } catch (err) {
      console.error('Failed to save theme:', err);
      toast.error(err.response?.data?.message || 'Failed to update theme');
    } finally {
      setSavingTheme(false);
    }
  };

  // Save Social Proof & Urgency
  const handleSaveSocialProof = async () => {
    try {
      setSavingSocialProof(true);
      const res = await settingsAPI.update({
        socialProof: {
          showSoldCounter: Boolean(socialProofForm.showSoldCounter),
          soldTimeHours: Number(socialProofForm.soldTimeHours) || 3,
          defaultSoldCount: Number(socialProofForm.defaultSoldCount) || 24,
          showReviews: Boolean(socialProofForm.showReviews),
          defaultReviewCount: Number(socialProofForm.defaultReviewCount) || 13,
          defaultRating: Number(socialProofForm.defaultRating) || 5,
          trustedClientsCount: String(socialProofForm.trustedClientsCount || '').trim(),
          liveWatchCount: Boolean(socialProofForm.liveWatchCount),
        },
      });
      setSettings(res.data?.data || {});
      toast.success('Social proof & urgency configuration saved');
      setActiveModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSavingSocialProof(false);
    }
  };

  // Save Social Media Channels
  const handleSaveSocialMedia = async () => {
    try {
      setSavingSocialMedia(true);
      const res = await settingsAPI.update({
        socialMedia: socialMediaForm,
      });
      setSettings(res.data?.data || {});
      toast.success('Social media links updated successfully');
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to save social media links:', err);
      toast.error(err.response?.data?.message || 'Failed to update social media links');
    } finally {
      setSavingSocialMedia(false);
    }
  };

  // Save OTP Verification Settings
  const handleSaveOtpSettings = async () => {
    try {
      setSavingOtp(true);
      const res = await settingsAPI.update({
        featureFlags: {
          enableRegistrationOtp: Boolean(otpForm.enableRegistrationOtp),
          enableOrderOtp: Boolean(otpForm.enableOrderOtp),
        },
      });
      setSettings(res.data?.data || {});
      toast.success('OTP verification settings saved successfully');
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to save OTP settings:', err);
      toast.error(err.response?.data?.message || 'Failed to update OTP settings');
    } finally {
      setSavingOtp(false);
    }
  };

  // Save Seasonal & Festive Particle Effects
  const handleSaveSeasonalEffect = async () => {
    try {
      setSavingSeasonalEffect(true);
      const res = await settingsAPI.update({
        seasonalEffect: {
          enabled: Boolean(seasonalEffectForm.enabled),
          type: seasonalEffectForm.type || 'snow',
          shape: seasonalEffectForm.shape || '',
          presetId: seasonalEffectForm.presetId || null,
          customSymbol: String(seasonalEffectForm.customSymbol || '❄').trim() || '❄',
          customImageUrl: String(seasonalEffectForm.customImageUrl || '').trim(),
          intensity: seasonalEffectForm.intensity || 'medium',
          speed: seasonalEffectForm.speed || 'normal',
          color: seasonalEffectForm.color || '#8b77f2',
          scope: 'home',
        },
      });
      setSettings(res.data?.data || {});
      toast.success(
        seasonalEffectForm.enabled
          ? 'Storefront seasonal effect enabled'
          : 'Storefront seasonal effect turned off'
      );
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to save seasonal effect:', err);
      toast.error(err.response?.data?.message || 'Failed to save seasonal effect');
    } finally {
      setSavingSeasonalEffect(false);
    }
  };

  const handleSeasonalImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setUploadingSeasonalImg(true);
      const { url } = await uploadWithPresignedUrl(file, 'Settings/SeasonalEffects');
      setSeasonalEffectForm((prev) => ({
        ...prev,
        type: 'custom',
        customImageUrl: url,
      }));
      toast.success('Custom particle image uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload particle image');
    } finally {
      setUploadingSeasonalImg(false);
    }
  };

  const handleAddFooterLink = (colKey) => {
    setFooterLinksForm((prev) => ({
      ...prev,
      [colKey]: [...(prev[colKey] || []), { name: '', path: '', status: 'active' }],
    }));
  };

  const handleUpdateFooterLink = (colKey, index, field, value) => {
    setFooterLinksForm((prev) => ({
      ...prev,
      [colKey]: (prev[colKey] || []).map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleRemoveFooterLink = (colKey, index) => {
    setFooterLinksForm((prev) => ({
      ...prev,
      [colKey]: (prev[colKey] || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleMoveFooterLink = (colKey, index, direction) => {
    setFooterLinksForm((prev) => {
      const list = [...(prev[colKey] || [])];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= list.length) return prev;
      [list[index], list[targetIndex]] = [list[targetIndex], list[index]];
      return { ...prev, [colKey]: list };
    });
  };

  const handleSeedDefaultLinks = (colKey) => {
    const preset = DEFAULT_FOOTER_LINKS_PRESETS[colKey] || [];
    if (preset.length === 0) return;
    setFooterLinksForm((prev) => ({
      ...prev,
      [colKey]: preset.map((item) => ({ ...item })),
    }));
  };

  // Save Footer Section & Navigation Links
  const handleSaveFooterLinks = async () => {
    for (const col of FOOTER_LINK_COLUMNS) {
      const items = footerLinksForm[col.key] || [];
      const invalidIdx = items.findIndex(
        (item) => !String(item?.name || '').trim() || !String(item?.path || '').trim()
      );
      if (invalidIdx !== -1) {
        setFooterModalSection('links');
        setActiveFooterTab(col.key);
        toast.error(`Please enter both name and path for link #${invalidIdx + 1} in ${col.label}`);
        return;
      }
    }

    const cleanedFooterLinks = {};
    FOOTER_LINK_COLUMNS.forEach((col) => {
      cleanedFooterLinks[col.key] = (footerLinksForm[col.key] || []).map((item) => ({
        name: String(item.name).trim(),
        path: String(item.path).trim(),
        status: item.status === 'inactive' ? 'inactive' : 'active',
      }));
    });

    const cleanedFooterConfig = {
      brandTitle: String(footerConfigForm.brandTitle || '').trim() || DEFAULT_FOOTER_CONFIG.brandTitle,
      supportTitle: String(footerConfigForm.supportTitle || '').trim() || DEFAULT_FOOTER_CONFIG.supportTitle,
      categoriesTitle: String(footerConfigForm.categoriesTitle || '').trim() || DEFAULT_FOOTER_CONFIG.categoriesTitle,
      policiesTitle: String(footerConfigForm.policiesTitle || '').trim() || DEFAULT_FOOTER_CONFIG.policiesTitle,
      tagline: String(footerConfigForm.tagline || '').trim(),
      showCategories: Boolean(footerConfigForm.showCategories),
      showContactInfo: Boolean(footerConfigForm.showContactInfo),
      showSocialLinks: Boolean(footerConfigForm.showSocialLinks),
      showNewsletter: Boolean(footerConfigForm.showNewsletter),
      showAppLinks: Boolean(footerConfigForm.showAppLinks),
      showPaymentBadges: Boolean(footerConfigForm.showPaymentBadges),
      copyrightText: String(footerConfigForm.copyrightText || '').trim(),
    };

    try {
      setSavingFooterLinks(true);
      const res = await settingsAPI.update({
        footerLinks: cleanedFooterLinks,
        footerConfig: cleanedFooterConfig,
      });
      const updated = res.data?.data;
      setSettings((prev) => ({
        ...(prev || {}),
        ...(updated && typeof updated === 'object' ? updated : {}),
        footerLinks: cleanedFooterLinks,
        footerConfig: cleanedFooterConfig,
      }));
      setFooterLinksForm(normalizeFooterLinksState(cleanedFooterLinks));
      setFooterConfigForm(normalizeFooterConfigState(cleanedFooterConfig));
      toast.success('Footer settings & links updated successfully');
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to save footer settings:', err);
      toast.error(err.response?.data?.message || 'Failed to update footer settings');
    } finally {
      setSavingFooterLinks(false);
    }
  };

  // Save Homepage Brand Vision & Dynamic Typography
  const handleSaveBrandVision = async () => {
    const cleanPayload = {
      isEnabled: brandVisionForm.isEnabled !== false,
      showOnAllTemplates: brandVisionForm.showOnAllTemplates === true,
      title: String(brandVisionForm.title ?? ''),
      description: String(brandVisionForm.description ?? ''),
      titleStyle: { ...DEFAULT_BRAND_VISION.titleStyle, ...(brandVisionForm.titleStyle || {}) },
      descriptionStyle: {
        ...DEFAULT_BRAND_VISION.descriptionStyle,
        ...(brandVisionForm.descriptionStyle || {}),
      },
    };

    try {
      setSavingBrandVision(true);
      const res = await settingsAPI.update({ brandVision: cleanPayload });
      clearRequestCache('settings:');
      const updated = res.data?.data;
      const savedVision = normalizeBrandVisionState(updated?.brandVision || cleanPayload);
      setSettings((prev) => ({
        ...(prev || {}),
        ...(updated && typeof updated === 'object' ? updated : {}),
        brandVision: savedVision,
      }));
      setBrandVisionForm(savedVision);
      if (updated && typeof updated === 'object') {
        applyStoreSettings(updated);
      }
      toast.success('Homepage intro text & formatting saved');
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to save brand vision settings:', err);
      toast.error(err.response?.data?.message || 'Failed to update homepage intro text');
    } finally {
      setSavingBrandVision(false);
    }
  };

  // Save Third-Party Provider Configuration
  const handleSaveThirdPartyConfig = async () => {
    try {
      setSavingThirdPartyConfig(true);
      const payload = {
        thirdPartyConfig: {
          paymentProvider: thirdPartyConfigForm.paymentProvider || 'razorpay',
          logisticsProvider: thirdPartyConfigForm.logisticsProvider || 'shiprocket',
          smsProvider: thirdPartyConfigForm.smsProvider || 'netsms',
        },
      };
      const res = await settingsAPI.update(payload);
      clearRequestCache('settings:');
      const updated = res.data?.data || { ...settings, ...payload };
      setSettings(updated);
      setThirdPartyConfigForm({
        paymentProvider: updated.thirdPartyConfig?.paymentProvider || payload.thirdPartyConfig.paymentProvider,
        logisticsProvider: updated.thirdPartyConfig?.logisticsProvider || payload.thirdPartyConfig.logisticsProvider,
        smsProvider: updated.thirdPartyConfig?.smsProvider || payload.thirdPartyConfig.smsProvider,
      });
      setActiveModal(null);
      toast.success('Third-party configuration saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update third-party configuration');
    } finally {
      setSavingThirdPartyConfig(false);
    }
  };

  const handleOpenModal = (id) => {
    setActiveModal(id);
    if (id === 'theme') {
      fetchThemesLookup();
    } else if (id === 'seasonalEffect') {
      fetchSeasonalEffectLookup();
    }
  };

  // Setting Boxes
  const settingBoxes = [
    {
      id: 'business',
      title: 'Business & Identity',
      subtitle: 'Store legal details, registered address, GST, PAN, and bank settlement details.',
      icon: HiOutlineOfficeBuilding,
      badgeText: [
        businessForm.companyName || companyName,
        businessForm.gstCode ? `GST: ${businessForm.gstCode}` : 'Identity active',
        businessForm.bankName
          ? `${businessForm.bankName}${
              businessForm.bankAccountNumber ? ` · •••• ${businessForm.bankAccountNumber.slice(-4)}` : ''
            }`
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
      hasPreview: false,
    },
    {
      id: 'theme',
      title: 'Storefront Theme & Colors',
      subtitle: '',
      icon: HiOutlineColorSwatch,
      badgeText: `${activeFrontendObj?.name || settings?.frontendId?.name || 'Storefront'}${
        selectedThemeName ? ` · ${selectedThemeName}` : ''
      }`,
      hasPreview: false,
    },
    {
      id: 'logos',
      title: 'Website Logos & Auth Banner',
      subtitle: 'Manage desktop & mobile logos, and the customer login modal banner.',
      icon: HiOutlinePhotograph,
      badgeText: settings?.logoImage?.url
        ? settings?.loginModalImage?.url
          ? 'Logos & Login banner active'
          : 'Desktop & Mobile logos active'
        : 'Tap to configure logos & banner',
      hasPreview: Boolean(settings?.logoImage?.url),
      logoUrl: settings?.logoImage?.url,
    },
    {
      id: 'brandVision',
      title: 'Homepage Intro & Vision Text',
      subtitle: 'Edit dynamic title, story description, fonts, colors, sizes, alignment, and rich text formatting.',
      icon: HiOutlinePencilAlt,
      badgeText: (() => {
        if (brandVisionForm.isEnabled === false) return 'Hidden on homepage';
        const rawFont = brandVisionForm.titleStyle?.fontFamily;
        const fontLabel = !rawFont || rawFont === 'inherit' ? 'Storefront Default' : rawFont;
        const sizePx = brandVisionForm.titleStyle?.fontSize ?? 28;
        return `Visible · ${fontLabel} · ${sizePx}px`;
      })(),
      hasPreview: false,
    },
    {
      id: 'socialMedia',
      title: 'Social Media Channels',
      subtitle: 'Manage official store links for Instagram, Facebook, YouTube, Pinterest, X/Twitter, LinkedIn, and WhatsApp.',
      icon: HiOutlineShare,
      badgeText: `${Object.values(socialMediaForm).filter((val) => typeof val === 'string' && val.trim().length > 0).length} channels active`,
      hasPreview: false,
    },
    {
      id: 'footerLinks',
      title: 'Footer Section & Links',
      subtitle: 'Control footer columns, live Category Lookup display, newsletter signup, contact & legal links.',
      icon: HiOutlineLink,
      badgeText: (() => {
        const all = [
          ...(footerLinksForm.brand || []),
          ...(footerLinksForm.support || []),
          ...(footerLinksForm.policies || []),
        ];
        const activeCount = all.filter((item) => item.status !== 'inactive').length;
        const enabledSections = [
          footerConfigForm.showCategories,
          footerConfigForm.showContactInfo,
          footerConfigForm.showSocialLinks,
          footerConfigForm.showNewsletter,
        ].filter(Boolean).length;
        return `${enabledSections}/4 blocks ON · ${activeCount} links active`;
      })(),
      hasPreview: false,
    },
    {
      id: 'socialProof',
      title: 'Social Proof & Urgency (Reviews & Sold Counter)',
      subtitle: 'Configure sold counter, review badge, dynamic hours, and trusted clients count.',
      icon: HiOutlineFire,
      badgeText: `${socialProofForm.showSoldCounter ? 'Sold ON' : 'Sold OFF'} · ${socialProofForm.showReviews ? 'Reviews ON' : 'Reviews OFF'} · ${socialProofForm.liveWatchCount ? 'Live Watch ON' : 'Live Watch OFF'}${socialProofForm.trustedClientsCount ? ` · ${socialProofForm.trustedClientsCount} Clients` : ''}`,
      hasPreview: false,
    },
    {
      id: 'trust',
      title: 'Trust Strip',
      subtitle: 'Storefront assurance badges, authenticity stamps, and guarantees.',
      icon: HiOutlineShieldCheck,
      badgeText: `${trustBadges.length} assurance badges configured`,
      hasPreview: false,
    },
    {
      id: 'otpSettings',
      title: 'OTP Verification & Security',
      subtitle: 'Control whether mobile OTP verification is required for customer registration and order checkout.',
      icon: HiOutlineShieldCheck,
      badgeText: `${otpForm.enableRegistrationOtp ? 'Reg OTP: ON' : 'Reg OTP: OFF'} · ${otpForm.enableOrderOtp ? 'Order OTP: ON' : 'Order OTP: OFF'}`,
      hasPreview: false,
    },
    {
      id: 'seasonalEffect',
      title: 'Seasonal & Festive Effects',
      subtitle: 'Toggle falling snow, golden sparkles, rose petals, stars, or custom particle animations on the storefront.',
      icon: HiOutlineSparkles,
      badgeText: `${seasonalEffectForm.enabled ? 'Active: ON' : 'Turned OFF'} · ${seasonalEffectForm.type.toUpperCase()} (${seasonalEffectForm.intensity})`,
      hasPreview: false,
    },
    {
      id: 'compression',
      title: 'Global Image Compression',
      subtitle: 'Optimize product images automatically with WebP and quality presets.',
      icon: HiOutlineSparkles,
      badgeText: `${imageCompression.enabled ? 'Automatic' : 'Manual'} · WebP · ${imageCompression.quality}% quality`,
      hasPreview: false,
    },
    {
      id: 'thirdParty',
      title: 'Third-Party Configuration',
      subtitle: 'Configure active payment gateway, logistics courier partner, and SMS notification provider.',
      icon: HiOutlineCog,
      badgeText: (() => {
        const LABELS = {
          razorpay: 'Razorpay',
          ccavenue: 'CCAvenue',
          cashfree: 'Cashfree',
          phonepe: 'PhonePe',
          shiprocket: 'Shiprocket',
          delhivery: 'Delhivery',
          bluedart: 'Blue Dart',
          dtdc: 'DTDC',
          manual: 'Manual',
          netsms: 'NetSMS',
          twilio: 'Twilio',
        };
        const p = LABELS[thirdPartyConfigForm.paymentProvider] || thirdPartyConfigForm.paymentProvider;
        const l = LABELS[thirdPartyConfigForm.logisticsProvider] || thirdPartyConfigForm.logisticsProvider;
        const s = LABELS[thirdPartyConfigForm.smsProvider] || thirdPartyConfigForm.smsProvider;
        return [p, l, s].filter(Boolean).join(' · ');
      })(),
      hasPreview: false,
    },
    {
      id: 'credentials',
      title: 'Integrations & Secret Credentials',
      subtitle: 'Store encrypted Cloudflare R2, Payment, Google OAuth, and SMTP email keys per tenant. Unlockable via Admin Secret Key.',
      icon: HiOutlineKey,
      badgeText: (() => {
        const st = settings?.integrationsStatus || {};
        const configuredNames = [
          st.cloudflareR2?.configured ? 'R2' : null,
          st.payment?.razorpay?.configured ? 'Razorpay' : null,
          st.payment?.ccavenue?.configured ? 'CCAvenue' : null,
          st.googleOAuth?.configured ? 'OAuth' : null,
          st.smtp?.configured ? 'SMTP' : null,
          st.ornate?.configured ? 'Ornate' : null,
          st.ga4?.configured ? 'GA4' : null,
          st.ipinfo?.configured ? 'IPinfo' : null,
          st.shiprocket?.configured ? 'Shiprocket' : null,
        ].filter(Boolean);
        if (configuredNames.length === 0) return '0/9 configured · Locked';
        const preview = configuredNames.slice(0, 2).join(', ');
        const extra = configuredNames.length > 2 ? ` +${configuredNames.length - 2}` : '';
        return `${configuredNames.length}/9 encrypted · ${preview}${extra}`;
      })(),
      hasPreview: false,
    },
  ];

  const numberedBoxes = settingBoxes.map((b, index) => ({
    ...b,
    number: index + 1,
  }));

  const filteredBoxes = numberedBoxes.filter(
    (b) =>
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* ─── Module Header (Breadcrumbs, Title, Search) ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-stone-200/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 tracking-tight">
            Settings
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-stone-500">
            Manage your store configuration in one place.
          </p>
        </div>

        {/* Search settings input */}
        <div className="relative w-full sm:w-72">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4 pointer-events-none" />
          <input
            type="text"
            placeholder="Search settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-stone-200 rounded-lg text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[rgba(var(--theme-primary-rgb,139,111,78),0.2)] focus:border-[var(--theme-primary,#8b6f4e)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
            >
              <HiOutlineX className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ─── Setting Boxes Grid ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 sm:gap-4">
        {filteredBoxes.map((box) => {
          const Icon = box.icon;
          return (
            <div
              key={box.id}
              onClick={() => (box.route ? navigate(box.route) : handleOpenModal(box.id))}
              className="group relative min-w-0 flex flex-col justify-between rounded-xl border border-[var(--theme-primary,#8b6f4e)] bg-white p-4 shadow-2xs hover:ring-1 hover:ring-[var(--theme-primary,#8b6f4e)]/40 hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              <div className="min-w-0">
                {/* Top Row: Icon + Number Badge + Right Chevron */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-50 border border-stone-200/80 text-[var(--theme-primary,#8b6f4e)] group-hover:bg-[var(--theme-primary,#8b6f4e)] group-hover:border-[var(--theme-primary,#8b6f4e)] group-hover:text-white transition-all duration-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex min-w-[22px] h-[22px] px-1.5 items-center justify-center rounded-full border border-stone-200/90 bg-stone-50 text-[11px] font-bold text-stone-600 tabular-nums group-hover:border-[var(--theme-primary,#8b6f4e)]/40 group-hover:text-[var(--theme-primary,#8b6f4e)] transition-colors duration-200">
                      {box.number}
                    </span>
                    <span className="text-stone-300 group-hover:text-[var(--theme-primary,#8b6f4e)] group-hover:translate-x-0.5 transition-all duration-200">
                      <HiOutlineChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h3 className="mt-3 text-sm font-bold text-stone-900 group-hover:text-[var(--theme-primary,#8b6f4e)] transition-colors">
                  {box.title}
                </h3>
              </div>

              {/* Bottom Row: Status Badge or Thumbnail */}
              <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2 min-w-0">
                {box.hasPreview && box.logoUrl ? (
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <img
                      src={getMediaUrl(box.logoUrl)}
                      alt="Logo thumbnail"
                      className="h-6 max-w-[80px] shrink-0 object-contain rounded bg-stone-50 px-1 border border-stone-100"
                    />
                    <span className="text-[11px] font-semibold text-stone-600 truncate">
                      {box.badgeText}
                    </span>
                  </div>
                ) : (
                  <span
                    title={box.badgeText}
                    className="inline-flex min-w-0 max-w-full items-center rounded-md bg-stone-50 border border-stone-200/80 px-2 py-0.5 text-[11px] font-medium text-stone-700"
                  >
                    <span className="truncate">{box.badgeText}</span>
                  </span>
                )}
                <span className="shrink-0 whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-[var(--theme-primary,#8b6f4e)] sm:hidden sm:group-hover:inline-flex">
                  {box.route ? 'Open →' : 'Configure →'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredBoxes.length === 0 && (
        <div className="py-12 text-center rounded-xl border border-dashed border-stone-200 bg-white">
          <p className="text-sm font-medium text-stone-500">No settings matched your search &quot;{searchQuery}&quot;</p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-2 text-xs font-semibold text-[var(--theme-primary,#8b6f4e)] hover:underline"
          >
            Clear search
          </button>
        </div>
      )}

      {/* ─── POP-UP MODAL ─── */}
      {activeModal && (
        createPortal(<div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-900/40 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            className={`relative flex flex-col w-full sm:my-auto max-h-[94dvh] sm:max-h-[90dvh] rounded-t-2xl sm:rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden transition-all duration-200 ${
              activeModal === 'theme'
                ? 'max-w-5xl lg:max-w-6xl h-[94dvh] sm:h-[90dvh] max-h-[920px]'
                : activeModal === 'business'
                ? businessModalSize === 'full'
                  ? 'max-w-[96vw] sm:max-w-[92vw]'
                  : businessModalSize === 'wide'
                  ? 'max-w-5xl'
                  : 'max-w-3xl'
                : activeModal === 'compression' || activeModal === 'brandVision' || activeModal === 'credentials'
                ? 'max-w-4xl'
                : activeModal === 'logos' || activeModal === 'footerLinks' || activeModal === 'thirdParty'
                ? 'max-w-3xl'
                : 'max-w-2xl'
            }`}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 border-b border-stone-100 bg-[#fdfcfb] shrink-0">
              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                {activeModal === 'business' && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 shadow-2xs">
                    <HiOutlineOfficeBuilding className="h-4.5 w-4.5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm sm:text-base font-bold text-stone-900 tracking-tight">
                    {activeModal === 'logos' && 'Website Logos & Auth Banner'}
                    {activeModal === 'compression' && 'Global Image Compression'}
                    {activeModal === 'trust' && 'Trust Strip Configuration'}
                    {activeModal === 'business' && 'Business & Identity'}
                    {activeModal === 'theme' && 'Storefront Theme'}
                    {activeModal === 'socialProof' && 'Social Proof & Urgency (Reviews & Sold Counter)'}
                    {activeModal === 'socialMedia' && 'Social Media & Brand Channels'}
                    {activeModal === 'otpSettings' && 'OTP Verification & Security Settings'}
                    {activeModal === 'footerLinks' && 'Footer Section & Links'}
                    {activeModal === 'seasonalEffect' && 'Seasonal & Festive Storefront Effects'}
                    {activeModal === 'brandVision' && 'Homepage Intro & Vision Text'}
                    {activeModal === 'thirdParty' && 'Third-Party Configuration'}
                    {activeModal === 'credentials' && 'Integrations & Secret Credentials'}
                  </h2>
                  <p className="mt-0.5 text-[11px] sm:text-xs text-stone-500">
                    {activeModal === 'logos' && 'Manage your desktop & mobile logos, and the customer login modal banner.'}
                    {activeModal === 'compression' && 'Set automatic image optimization and quality presets.'}
                    {activeModal === 'trust' && 'Manage trust badges shown in the storefront assurance strip.'}
                    {activeModal === 'business' && 'Configure store identity, legal credentials, and bank settlement details.'}
                    {activeModal === 'theme' && 'Current storefront theme and styling colors for header, banners, buttons, and footer.'}
                    {activeModal === 'socialProof' && 'Manage sold count urgency, review badges, and dynamic time window shown on the product page.'}
                    {activeModal === 'socialMedia' && 'Manage official social profiles and chat channels shown in the storefront footer.'}
                    {activeModal === 'otpSettings' && 'Enable or disable mobile OTP verification pop-up requirements for customer registration and order checkout.'}
                    {activeModal === 'footerLinks' && 'Configure footer column headings, Category Lookup display, section visibility toggles, tagline, and navigation links.'}
                    {activeModal === 'seasonalEffect' && 'Enable or disable falling snow, festival effects, petals, or custom animations on your Home page.'}
                    {activeModal === 'brandVision' && 'Customize dynamic homepage title, story description, fonts, colors, sizes, alignment, and rich formatting.'}
                    {activeModal === 'thirdParty' && 'Select active payment gateway, logistics shipping partner, and SMS gateway for this store.'}
                    {activeModal === 'credentials' && 'Encrypted per-tenant R2 storage, payment gateway, Google OAuth, and SMTP email keys. Decrypted strictly inside the browser.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeModal === 'business' && (
                  <div className="hidden sm:inline-flex items-center rounded-xl border border-stone-200 bg-stone-50 p-0.5">
                    {[
                      { id: 'standard', label: 'Standard' },
                      { id: 'wide', label: 'Wide' },
                      { id: 'full', label: 'Full Stretch' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBusinessModalSize(opt.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          businessModalSize === opt.id
                            ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/70'
                            : 'text-stone-500 hover:text-stone-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors cursor-pointer"
                  title="Close modal"
                >
                  <HiOutlineX className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div
              className={`flex-1 min-h-0 ${
                activeModal === 'theme'
                  ? 'overflow-hidden p-0'
                  : activeModal === 'business'
                  ? 'p-3.5 sm:p-5 overflow-y-auto bg-stone-50/75'
                  : 'p-3.5 sm:p-6 overflow-y-auto'
              } space-y-4`}
            >
              {(activeModal === 'logos' || activeModal === 'compression' || activeModal === 'trust' || activeModal === 'socialProof' || activeModal === 'socialMedia' || activeModal === 'otpSettings' || activeModal === 'seasonalEffect') && (
                <StorefrontSettingsModals
                  activeModal={activeModal}
                  settings={settings}
                  logoInputRef={logoInputRef}
                  mobileLogoInputRef={mobileLogoInputRef}
                  loginModalImageInputRef={loginModalImageInputRef}
                  uploadingLogo={uploadingLogo}
                  uploadingMobileLogo={uploadingMobileLogo}
                  uploadingLoginModalImage={uploadingLoginModalImage}
                  onLogoUpload={handleLogoUpload}
                  onRemoveLoginModalImage={handleRemoveLoginModalImage}
                  imageCompression={imageCompression}
                  setImageCompression={setImageCompression}
                  trustBadges={trustBadges}
                  setTrustBadges={setTrustBadges}
                  uploadingBadgeIndex={uploadingBadgeIndex}
                  onTrustBadgeImageUpload={handleTrustBadgeImageUpload}
                  socialProofForm={socialProofForm}
                  setSocialProofForm={setSocialProofForm}
                  socialMediaForm={socialMediaForm}
                  setSocialMediaForm={setSocialMediaForm}
                  companyName={companyName}
                  otpForm={otpForm}
                  setOtpForm={setOtpForm}
                  seasonalEffectForm={seasonalEffectForm}
                  setSeasonalEffectForm={setSeasonalEffectForm}
                  seasonalEffectPresets={seasonalEffectPresets}
                  loadingSeasonalPresets={loadingSeasonalPresets}
                  seasonalImgInputRef={seasonalImgInputRef}
                  onSeasonalImageUpload={handleSeasonalImageUpload}
                  uploadingSeasonalImg={uploadingSeasonalImg}
                  onManageSeasonalEffects={() => {
                    setActiveModal(null);
                    navigate('/seasonal-effects');
                  }}
                />
              )}

              {activeModal === 'business' && (
                <BusinessIdentityModal
                  businessForm={businessForm}
                  setBusinessForm={setBusinessForm}
                  businessModalSize={businessModalSize}
                  companyName={companyName}
                  fileInputRef={fileInputRef}
                  onImageUpload={handleImageUpload}
                  uploadingImage={uploadingImage}
                  showAccountRaw={showAccountRaw}
                  setShowAccountRaw={setShowAccountRaw}
                />
              )}

              {activeModal === 'theme' && (
                <ThemeColorsModal
                  selectedFrontend={activeFrontendKey}
                  selectedFrontendId={frontendId}
                  setSelectedFrontendId={setSelectedFrontendId}
                  frontendsList={frontendsList}
                  frontendConfigs={frontendConfigs}
                  setFrontendConfigs={setFrontendConfigs}
                  themeColors={themeColors}
                  setThemeColors={setThemeColors}
                  companyName={companyName}
                  onResetHeaderFooterDefaults={handleResetHeaderFooterDefaults}
                  selectedThemeName={selectedThemeName}
                  themesList={themesList}
                  selectedThemeId={selectedThemeId}
                  settings={settings}
                  onManageThemes={() => {
                    setActiveModal(null);
                    navigate('/themes');
                  }}
                />
              )}

              {activeModal === 'footerLinks' && (
                <FooterLinksModal
                  footerModalSection={footerModalSection}
                  setFooterModalSection={setFooterModalSection}
                  currentTheme={currentTheme}
                  onOpenModal={handleOpenModal}
                  footerConfigForm={footerConfigForm}
                  setFooterConfigForm={setFooterConfigForm}
                  businessForm={businessForm}
                  companyName={companyName}
                  footerLinksForm={footerLinksForm}
                  activeFooterTab={activeFooterTab}
                  setActiveFooterTab={setActiveFooterTab}
                  onSeedDefaultLinks={handleSeedDefaultLinks}
                  onAddFooterLink={handleAddFooterLink}
                  onUpdateFooterLink={handleUpdateFooterLink}
                  onMoveFooterLink={handleMoveFooterLink}
                  onRemoveFooterLink={handleRemoveFooterLink}
                />
              )}

              {activeModal === 'brandVision' && (
                <BrandVisionModal
                  brandVisionForm={brandVisionForm}
                  setBrandVisionForm={setBrandVisionForm}
                  currentTheme={currentTheme}
                />
              )}

              {activeModal === 'thirdParty' && (
                <ThirdPartyConfigModal
                  thirdPartyConfigForm={thirdPartyConfigForm}
                  setThirdPartyConfigForm={setThirdPartyConfigForm}
                  integrationsStatus={settings?.integrationsStatus}
                  onOpenCredentialsVault={() => handleOpenModal('credentials')}
                />
              )}

              {activeModal === 'credentials' && (
                <CredentialsVaultModal
                  unlocked={vaultUnlocked}
                  adminSecret={adminSecretInput}
                  setAdminSecret={setAdminSecretInput}
                  unlocking={unlockingVault}
                  unlockError={unlockVaultError}
                  onUnlock={handleUnlockCredentialsVault}
                  onLock={resetCredentialsVaultState}
                  integrationsStatus={settings?.integrationsStatus}
                  vaultForm={vaultForm}
                  setVaultForm={setVaultForm}
                />
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap-reverse sm:flex-nowrap items-center justify-end gap-2 sm:gap-2.5 px-4 py-3 sm:px-5 sm:py-3.5 border-t border-stone-100 bg-stone-50/70 shrink-0">
              <button
                type="button"
                onClick={closeModal}
                className="flex-1 sm:flex-initial rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {activeModal === 'logos' ? 'Close' : 'Cancel'}
              </button>

              {(() => {
                const saveAction = {
                  compression: {
                    onClick: handleSaveImageCompression,
                    disabled: savingCompression,
                    label: savingCompression ? 'Saving…' : 'Save Changes',
                  },
                  trust: {
                    onClick: handleSaveTrustBadges,
                    disabled: savingTrustBadges,
                    label: savingTrustBadges ? 'Saving…' : 'Save Changes',
                  },
                  business: {
                    onClick: handleSaveBusiness,
                    disabled: savingBusiness,
                    label: savingBusiness ? 'Saving…' : 'Save Changes',
                  },
                  theme: {
                    onClick: handleSaveTheme,
                    disabled: savingTheme,
                    label: savingTheme ? 'Saving…' : 'Save Storefront Colors',
                  },
                  socialProof: {
                    onClick: handleSaveSocialProof,
                    disabled: savingSocialProof,
                    label: savingSocialProof ? 'Saving…' : 'Save Social Proof Settings',
                  },
                  socialMedia: {
                    onClick: handleSaveSocialMedia,
                    disabled: savingSocialMedia,
                    label: savingSocialMedia ? 'Saving…' : 'Save Social Media Links',
                  },
                  otpSettings: {
                    onClick: handleSaveOtpSettings,
                    disabled: savingOtp,
                    label: savingOtp ? 'Saving…' : 'Save OTP Settings',
                  },
                  footerLinks: {
                    onClick: handleSaveFooterLinks,
                    disabled: savingFooterLinks,
                    label: savingFooterLinks ? 'Saving…' : 'Save Footer Settings',
                  },
                  seasonalEffect: {
                    onClick: handleSaveSeasonalEffect,
                    disabled: savingSeasonalEffect,
                    label: savingSeasonalEffect ? 'Saving…' : 'Save Effect Settings',
                  },
                  brandVision: {
                    onClick: handleSaveBrandVision,
                    disabled: savingBrandVision,
                    label: savingBrandVision ? 'Saving…' : 'Save Intro Settings',
                  },
                  thirdParty: {
                    onClick: handleSaveThirdPartyConfig,
                    disabled: savingThirdPartyConfig,
                    label: savingThirdPartyConfig ? 'Saving…' : 'Save Configuration',
                  },
                  ...(vaultUnlocked
                    ? {
                        credentials: {
                          onClick: handleSaveCredentialsVault,
                          disabled: savingCredentials,
                          label: savingCredentials ? 'Encrypting & Saving…' : 'Encrypt & Save Credentials',
                        },
                      }
                    : {}),
                }[activeModal];

                if (!saveAction) return null;
                return (
                  <button
                    type="button"
                    onClick={saveAction.onClick}
                    disabled={saveAction.disabled}
                    style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                    className="flex-1 sm:flex-initial rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
                  >
                    {saveAction.label}
                  </button>
                );
              })()}
            </div>
          </div>
        </div>, document.body)
      )}

      {/* ─── Footer ─── */}
      <div className="pt-4 pb-2 text-center">
        <p className="text-[9px] tracking-[0.2em] text-stone-400 uppercase font-semibold">
          {companyName} GLOBAL ADMIN
        </p>
      </div>
    </div>
  );
}
