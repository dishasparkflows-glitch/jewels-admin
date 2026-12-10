import { createPortal } from "react-dom";
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';
import {
  HiOutlineChevronRight,
  HiOutlineUpload,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineX,
  HiOutlineOfficeBuilding,
  HiOutlineRefresh,
  HiOutlinePhotograph,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
  HiOutlineSearch,
  HiOutlineColorSwatch,
  HiOutlineFire,
  HiOutlineShare,
  HiOutlineExternalLink,
  HiOutlineTrash,
  HiOutlineLink,
  HiOutlinePlus,
  HiOutlineArrowUp,
  HiOutlineArrowDown,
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
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { seasonalEffectsAPI } from '../../api/services';
import { VITE_FRONT_URL } from '../../config/env';
import { STOREFRONT_TEMPLATES, getStorefrontTemplateMeta } from '../../config/storefrontTemplates';
import {
  DEFAULT_UPLOAD_COMPRESSION_SETTINGS,
  setUploadCompressionSettings,
  uploadWithPresignedUrl,
} from '../../utils/uploadWithPresignedUrl';
import { getMediaUrl } from '../../utils/imageUrl';
import ImageCompressionDemo from '../../components/common/ImageCompressionDemo';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import Dropdown from '../../components/common/Dropdown';

const FOOTER_LINK_COLUMNS = [
  { key: 'brand', label: 'Explore / Brand Links', description: 'Main discovery links (e.g., All Jewellery, Bespoke Design Studio, Store Locator).' },
  { key: 'support', label: 'Customer Care / Support', description: 'Service & support links (e.g., Book An Appointment, Lifetime Exchange, Diamond Care).' },
  { key: 'policies', label: 'Our Policies & Legal', description: 'Policy & legal links (e.g., Privacy Policy, Terms & Conditions, Shipping Policy).' },
];

const DEFAULT_FOOTER_LINKS_PRESETS = {
  brand: [
    { name: 'All Jewellery', path: '/shop', status: 'active' },
    { name: 'Bespoke Design Studio', path: '/custom-design', status: 'active' },
    { name: 'Locate Our Store', path: '/stores', status: 'active' },
    { name: 'Gift Ideas', path: '/shop?tag=gifts', status: 'active' },
  ],
  support: [
    { name: 'Contact Us', path: '/contact-us', status: 'active' },
    { name: 'Book An Appointment', path: '/stores', status: 'active' },
    { name: 'Certified Diamond Care', path: '/shop', status: 'active' },
    { name: 'Lifetime Exchange & Buyback', path: '/shop', status: 'active' },
    { name: 'Insured Pan-India Delivery', path: '/shop', status: 'active' },
  ],
  policies: [
    { name: 'Privacy Policy', path: '/shop', status: 'active' },
    { name: 'Terms & Conditions', path: '/shop', status: 'active' },
    { name: 'Shipping & Return Policy', path: '/shop', status: 'active' },
    { name: 'IGI & BIS Certification', path: '/shop', status: 'active' },
  ],
};

const DEFAULT_FOOTER_CONFIG = {
  brandTitle: 'Explore',
  supportTitle: 'Customer Care',
  categoriesTitle: 'Categories',
  policiesTitle: 'Our Policies',
  tagline: 'Fine lab-grown & natural diamond jewellery crafted with ethical precision.',
  showCategories: true,
  showContactInfo: true,
  showSocialLinks: true,
  showNewsletter: true,
  showAppLinks: true,
  showPaymentBadges: true,
  copyrightText: '',
};

const normalizeFooterConfigState = (config = {}) => ({
  brandTitle: config?.brandTitle ?? DEFAULT_FOOTER_CONFIG.brandTitle,
  supportTitle: config?.supportTitle ?? DEFAULT_FOOTER_CONFIG.supportTitle,
  categoriesTitle: config?.categoriesTitle ?? DEFAULT_FOOTER_CONFIG.categoriesTitle,
  policiesTitle: config?.policiesTitle ?? DEFAULT_FOOTER_CONFIG.policiesTitle,
  tagline: config?.tagline ?? DEFAULT_FOOTER_CONFIG.tagline,
  showCategories: config?.showCategories !== false,
  showContactInfo: config?.showContactInfo !== false,
  showSocialLinks: config?.showSocialLinks !== false,
  showNewsletter: config?.showNewsletter !== false,
  showAppLinks: config?.showAppLinks !== false,
  showPaymentBadges: config?.showPaymentBadges !== false,
  copyrightText: config?.copyrightText ?? '',
});

const normalizeFooterLinkItems = (items) =>
  Array.isArray(items)
    ? items.map((item) => ({
        name: item?.name ?? '',
        path: item?.path ?? '',
        status: item?.status === 'inactive' ? 'inactive' : 'active',
      }))
    : [];

const normalizeFooterLinksState = (footerLinks) => ({
  brand: normalizeFooterLinkItems(footerLinks?.brand),
  support: normalizeFooterLinkItems(footerLinks?.support),
  policies: normalizeFooterLinkItems(footerLinks?.policies),
});

const DEFAULT_HEADER_FOOTER_COLORS = {
  topBarBgColor: '#201e1b',
  topBarTextColor: '#ffffff',
  headerBgColor: '#201e1b',
  headerTextColor: '#ffffff',
  navBgColor: '#201e1b',
  navTextColor: '#d6d3d1',
  megaMenuBgColor: '#1c1a19',
  megaMenuTextColor: '#e7e5e4',
  couponBgColor: '#201e1b',
  couponTextColor: '#ffffff',
  footerBgColor: '#0f0d0b',
  footerTextColor: '#c8b89e',
};

const normalizeThemeColors = (colors = {}) =>
  Object.fromEntries(
    Object.entries(DEFAULT_HEADER_FOOTER_COLORS).map(([key, fallback]) => [
      key,
      colors[key] || fallback,
    ])
  );

const THEME_COLOR_SECTIONS = [
  {
    key: 'topBar',
    title: 'Top Announcement Bar',
    resetTitle: 'Reset top bar colors to default',
    bgKey: 'topBarBgColor',
    textKey: 'topBarTextColor',
  },
  {
    key: 'header',
    title: 'Main Header',
    resetTitle: 'Reset main header colors to default',
    bgKey: 'headerBgColor',
    textKey: 'headerTextColor',
  },
  {
    key: 'nav',
    title: 'Category Nav Bar',
    resetTitle: 'Reset category nav bar colors to default',
    bgKey: 'navBgColor',
    textKey: 'navTextColor',
  },
  {
    key: 'megaMenu',
    title: 'Mega Menu Dropdown',
    resetTitle: 'Reset mega menu dropdown colors to default',
    bgKey: 'megaMenuBgColor',
    textKey: 'megaMenuTextColor',
  },
  {
    key: 'coupon',
    title: 'Coupon Banner Strip',
    resetTitle: 'Reset coupon banner colors to default',
    bgKey: 'couponBgColor',
    textKey: 'couponTextColor',
  },
  {
    key: 'footer',
    title: 'Footer Section',
    resetTitle: 'Reset footer colors to default',
    bgKey: 'footerBgColor',
    textKey: 'footerTextColor',
  },
];

export default function SettingsView() {
  const navigate = useNavigate();
  const { currentTheme, companyName, applyStoreSettings } = useTheme();
  const [settings, setSettings] = useState(null);
  const [, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Active modal: null | 'logos' | 'compression' | 'trust' | 'business' | 'theme' | 'socialProof' | 'socialMedia' | 'otpSettings' | 'footerLinks' | 'seasonalEffect'
  const [activeModal, setActiveModal] = useState(null);

  // Storefront Theme state
  const [selectedFrontend, setSelectedFrontend] = useState('frontend-a');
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
    paymentProvider: 'razorpay',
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

  const fetchSeasonalEffectLookup = async () => {
    try {
      setLoadingSeasonalPresets(true);
      const res = await seasonalEffectsAPI.getLookup();
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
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
      const [res] = await Promise.all([
        api.get('/settings'),
        fetchSeasonalEffectLookup(),
      ]);
      const data = res.data?.data || {};
      setSettings(data);
      setTrustBadges(Array.isArray(data.trustBadges) ? data.trustBadges : []);
      const compressionSettings = { ...DEFAULT_UPLOAD_COMPRESSION_SETTINGS, ...(data.mediaCompression || {}) };
      setImageCompression(compressionSettings);
      setUploadCompressionSettings(compressionSettings);
      setFooterLinksForm(normalizeFooterLinksState(data.footerLinks));
      setFooterConfigForm(normalizeFooterConfigState(data.footerConfig));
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
      const legacyBank = data.bankDetails || {};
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
        bankName: bDetails.bankName ?? legacyBank.bankName ?? '',
        bankAccountNumber: bDetails.bankAccountNumber ?? legacyBank.bankAccountNumber ?? '',
        ifscCode: bDetails.ifscCode ?? legacyBank.ifscCode ?? '',
        paymentProvider: data.paymentProvider ?? 'razorpay',
      });

      if (data.selectedFrontend) {
        setSelectedFrontend(data.selectedFrontend);
      }
      if (data.currentThemeId) {
        const themeId = typeof data.currentThemeId === 'object' ? data.currentThemeId._id : data.currentThemeId;
        const themeName = typeof data.currentThemeId === 'object' ? data.currentThemeId.name : '';
        setSelectedThemeId(themeId || '');
        if (themeName) setSelectedThemeName(themeName);
      }
      setThemeColors(normalizeThemeColors(data.themeColors));
    } catch (err) {
      console.error('Failed to load settings:', err);
      toast.error('Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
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
    // Reset forms to saved settings on cancel
    if (settings) {
      const bDetails = settings.businessDetails || {};
      const legacyBank = settings.bankDetails || {};
      setBusinessForm({
        companyName: bDetails.companyName ?? '',
        emailAddress: bDetails.emailAddress ?? '',
        mobileNumber: bDetails.mobileNumber ?? '',
        storeAddress: bDetails.storeAddress ?? '',
        gstCode: bDetails.gstCode ?? '',
        panCode: bDetails.panCode ?? '',
        playStoreUrl: bDetails.playStoreUrl ?? settings.playStoreUrl ?? '',
        appStoreUrl: bDetails.appStoreUrl ?? settings.appStoreUrl ?? '',
        googleReviewUrl: bDetails.googleReviewUrl ?? settings.googleReviewUrl ?? '',
        trustpilotReviewUrl: bDetails.trustpilotReviewUrl ?? settings.trustpilotReviewUrl ?? '',
        manufacturer: bDetails.manufacturer ?? '',
        countryOfOrigin: bDetails.countryOfOrigin ?? '',
        certificateImageUrl: settings.certificateImage?.url ?? '',
        bankName: bDetails.bankName ?? legacyBank.bankName ?? '',
        bankAccountNumber: bDetails.bankAccountNumber ?? legacyBank.bankAccountNumber ?? '',
        ifscCode: bDetails.ifscCode ?? legacyBank.ifscCode ?? '',
        paymentProvider: settings.paymentProvider ?? 'razorpay',
      });
      setTrustBadges(Array.isArray(settings.trustBadges) ? settings.trustBadges : []);
      setImageCompression({ ...DEFAULT_UPLOAD_COMPRESSION_SETTINGS, ...(settings.mediaCompression || {}) });
      const initialThemeId = typeof settings.currentThemeId === 'object' ? settings.currentThemeId?._id : settings.currentThemeId;
      setSelectedThemeId(initialThemeId || '');
      setThemeColors(normalizeThemeColors(settings.themeColors));
      if (settings.featureFlags) {
        setOtpForm({
          enableRegistrationOtp: settings.featureFlags.enableRegistrationOtp !== false,
          enableOrderOtp: settings.featureFlags.enableOrderOtp !== false,
        });
      }
      setFooterLinksForm(normalizeFooterLinksState(settings.footerLinks));
      setFooterConfigForm(normalizeFooterConfigState(settings.footerConfig));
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
      const response = await api.put('/settings', {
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
      const response = await api.put('/settings', {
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
      const response = await api.put('/settings', payload);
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
      const response = await api.put('/settings', payload);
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
        playStoreUrl: businessForm.playStoreUrl,
        appStoreUrl: businessForm.appStoreUrl,
        paymentProvider: businessForm.paymentProvider || 'razorpay',
        certificateImage: {
          url: businessForm.certificateImageUrl,
        },
      };

      const res = await api.put('/settings', payload);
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
      const res = await api.get('/themes/lookup');
      const list = res.data?.data || [];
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

  // Reset Storefront Header, Nav, Mega Menu & Footer Colors to Defaults
  const handleResetHeaderFooterDefaults = () => {
    setThemeColors(DEFAULT_HEADER_FOOTER_COLORS);
    toast.success('Header, navigation, mega menu & footer colors reset to defaults');
  };

  // Save Storefront Theme
  const handleSaveTheme = async () => {
    try {
      setSavingTheme(true);
      const payload = {
        selectedFrontend: selectedFrontend || 'frontend-a',
        themeColors: { ...themeColors },
      };
      if (selectedThemeId) payload.currentThemeId = selectedThemeId;
      const res = await api.put('/settings', payload);
      const updated = res.data?.data || {};
      setSettings(updated);
      const themeObj = updated.currentThemeId || settings?.currentThemeId;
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
      const res = await api.put('/settings', {
        socialProof: {
          showSoldCounter: Boolean(socialProofForm.showSoldCounter),
          soldTimeHours: Number(socialProofForm.soldTimeHours) || 3,
          defaultSoldCount: Number(socialProofForm.defaultSoldCount) || 24,
          showReviews: Boolean(socialProofForm.showReviews),
          defaultReviewCount: Number(socialProofForm.defaultReviewCount) || 13,
          defaultRating: Number(socialProofForm.defaultRating) || 5,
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
      const res = await api.put('/settings', {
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
      const res = await api.put('/settings', {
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
      const res = await api.put('/settings', {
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
      const res = await api.put('/settings', {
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

  const handleOpenModal = (id) => {
    setActiveModal(id);
    if (id === 'theme') {
      fetchThemesLookup();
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
      subtitle: 'Select storefront frontend design, active theme, and header, nav, mega menu & footer styling.',
      icon: HiOutlineColorSwatch,
      badgeText: `${getStorefrontTemplateMeta(selectedFrontend).name}${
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
      id: 'compression',
      title: 'Global Image Compression',
      subtitle: 'Optimize product images automatically with WebP and quality presets.',
      icon: HiOutlineSparkles,
      badgeText: `${imageCompression.enabled ? 'Automatic' : 'Manual'} · WebP · ${imageCompression.quality}% quality`,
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
      subtitle: 'Configure dummy sold count, review rating badge, and dynamic sale hours.',
      icon: HiOutlineFire,
      badgeText: `${socialProofForm.showSoldCounter ? 'Sold ON' : 'Sold OFF'} · ${socialProofForm.showReviews ? 'Reviews ON' : 'Reviews OFF'}`,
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {filteredBoxes.map((box) => {
          const Icon = box.icon;
          return (
            <div
              key={box.id}
              onClick={() => (box.route ? navigate(box.route) : handleOpenModal(box.id))}
              className="group relative flex flex-col justify-between rounded-xl border border-[var(--theme-primary,#8b6f4e)] bg-white p-4 shadow-2xs hover:ring-1 hover:ring-[var(--theme-primary,#8b6f4e)]/40 hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              <div>
                {/* Top Row: Icon + Number Badge + Right Chevron */}
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-50 border border-stone-200/80 text-[var(--theme-primary,#8b6f4e)] group-hover:bg-[var(--theme-primary,#8b6f4e)] group-hover:border-[var(--theme-primary,#8b6f4e)] group-hover:text-white transition-all duration-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex min-w-[22px] h-[22px] px-1.5 items-center justify-center rounded-full border border-stone-200/90 bg-stone-50 text-[11px] font-bold text-stone-600 tabular-nums group-hover:border-[var(--theme-primary,#8b6f4e)]/40 group-hover:text-[var(--theme-primary,#8b6f4e)] transition-colors duration-200">
                      {box.number}
                    </span>
                    <span className="text-stone-300 group-hover:text-[var(--theme-primary,#8b6f4e)] group-hover:translate-x-0.5 transition-all duration-200">
                      <HiOutlineChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>

                {/* Title & Description */}
                <h3 className="mt-3 text-sm font-bold text-stone-900 group-hover:text-[var(--theme-primary,#8b6f4e)] transition-colors">
                  {box.title}
                </h3>
                <p className="mt-1 text-xs text-stone-500 leading-relaxed">
                  {box.subtitle}
                </p>
              </div>

              {/* Bottom Row: Status Badge or Thumbnail */}
              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                {box.hasPreview && box.logoUrl ? (
                  <div className="flex items-center gap-2">
                    <img
                      src={getMediaUrl(box.logoUrl)}
                      alt="Logo thumbnail"
                      className="h-6 max-w-[80px] object-contain rounded bg-stone-50 px-1 border border-stone-100"
                    />
                    <span className="text-[11px] font-semibold text-stone-600 truncate">
                      {box.badgeText}
                    </span>
                  </div>
                ) : (
                  <span className="inline-flex items-center rounded-md bg-stone-50 border border-stone-200/80 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                    {box.badgeText}
                  </span>
                )}
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-primary,#8b6f4e)] opacity-0 group-hover:opacity-100 transition-opacity">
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/40 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            className={`relative flex flex-col w-full my-auto rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden transition-all duration-200 ${
              activeModal === 'theme'
                ? 'max-w-5xl lg:max-w-6xl h-[92vh] max-h-[920px]'
                : activeModal === 'business'
                ? businessModalSize === 'full'
                  ? 'max-w-[96vw] sm:max-w-[92vw]'
                  : businessModalSize === 'wide'
                  ? 'max-w-5xl'
                  : 'max-w-3xl'
                : activeModal === 'compression'
                ? 'max-w-4xl'
                : activeModal === 'logos' || activeModal === 'footerLinks'
                ? 'max-w-3xl'
                : 'max-w-2xl'
            }`}
          >
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-stone-100 bg-[#fdfcfb] shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {activeModal === 'business' && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 shadow-2xs">
                    <HiOutlineOfficeBuilding className="h-4.5 w-4.5" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-stone-900 tracking-tight">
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
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">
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
              className={`${
                activeModal === 'theme'
                  ? 'flex-1 min-h-0 overflow-hidden p-0'
                  : activeModal === 'business'
                  ? 'p-4 sm:p-5 overflow-y-auto max-h-[calc(88vh-130px)] bg-stone-50/75'
                  : 'p-5 sm:p-6 overflow-y-auto max-h-[calc(85vh-130px)]'
              } space-y-4`}
            >
              {/* 1. Website Logos Modal */}
              {activeModal === 'logos' && (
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
                        removable: true,
                      },
                    ].map(({ label, field, inputRef, busy, type, desc, removable }) => (
                      <div key={field} className="rounded-xl border border-stone-200 bg-[#fbfaf8] p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-bold text-stone-800">{label}</p>
                            {removable && settings?.[field]?.url && (
                              <button
                                type="button"
                                onClick={handleRemoveLoginModalImage}
                                disabled={busy}
                                className="text-[10px] text-red-500 hover:text-red-700 font-medium underline"
                              >
                                Reset to Default
                              </button>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-stone-500">{desc}</p>
                        </div>
                        <input
                          ref={inputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={(event) => handleLogoUpload(event, type)}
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
              )}

              {/* 2. Global Image Compression Modal */}
              {activeModal === 'compression' && (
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
              )}

              {/* 3. Trust Strip Modal */}
              {activeModal === 'trust' && (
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
                              onChange={(event) => handleTrustBadgeImageUpload(event, index)}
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
              )}

              {/* 4. Business & Identity Modal */}
              {activeModal === 'business' && (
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
                          onChange={handleImageUpload}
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
              )}

              {/* Theme & Button Color Modal Body */}
              {activeModal === 'theme' && (
                <div className="h-full min-h-0 overflow-y-auto p-4 sm:p-5 lg:p-6 space-y-4 scrollbar-thin">

                  {/* ── Section 0: Storefront Frontend Design Selector ── */}
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                          Storefront Frontend Design
                        </h4>
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          Choose which isolated frontend layout renders for your customers using the common backend APIs.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {STOREFRONT_TEMPLATES.map((tpl) => {
                        const isSelected = selectedFrontend === tpl.key;
                        const previewBase = VITE_FRONT_URL || 'http://localhost:5173';
                        return (
                          <div
                            key={tpl.key}
                            onClick={() => setSelectedFrontend(tpl.key)}
                            className={`relative rounded-xl border p-3.5 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[var(--theme-primary,#8b6f4e)] bg-[rgba(var(--theme-primary-rgb,139,111,78),0.06)] ring-1 ring-[var(--theme-primary,#8b6f4e)]'
                                : 'border-stone-200 bg-white hover:border-stone-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="h-9 w-9 rounded-lg border border-stone-200 shrink-0 flex items-center justify-center"
                                  style={{ backgroundColor: tpl.previewBg }}
                                >
                                  <span
                                    className="h-3.5 w-3.5 rounded-full"
                                    style={{ backgroundColor: tpl.previewAccent }}
                                  />
                                </span>
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-stone-900">{tpl.name}</span>
                                    <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                                      {tpl.key}
                                    </span>
                                  </div>
                                  <p className="text-[10.5px] font-medium text-stone-500">{tpl.tagline}</p>
                                </div>
                              </div>

                              {isSelected && (
                                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-200">
                                  Selected
                                </span>
                              )}
                            </div>

                            <p className="mt-2 text-[11px] leading-relaxed text-stone-500">
                              {tpl.description}
                            </p>

                            <div className="mt-2.5 flex items-center justify-end">
                              <a
                                href={`${previewBase}?previewFrontend=${tpl.key}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 transition"
                              >
                                <HiOutlineExternalLink className="h-3 w-3" />
                                Preview
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ── Section A: Global Storefront Button Styling ── */}
                  {/* ── Section A2: Header, Nav, Mega Menu, Banner & Footer Colors ── */}
                  <div className="rounded-2xl border border-stone-200/80 bg-stone-50/50 p-4 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                          Storefront Header, Navigation, Mega Menu & Footer Colors
                        </h4>
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          Customize background and text colors for the top bar, main header, category nav bar, mega menu dropdown, coupon banner, and footer.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetHeaderFooterDefaults}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-50 active:scale-95 border border-stone-200 rounded-lg shadow-2xs transition-all cursor-pointer self-start sm:self-auto shrink-0"
                        title="Reset header and footer colors to the Warm Gold defaults"
                      >
                        <HiOutlineRefresh className="w-3.5 h-3.5 text-stone-500" />
                        <span>Reset to Default</span>
                      </button>
                    </div>

                    {/* Live Header, Nav, Mega Menu & Footer Preview */}
                    <div className="rounded-xl border border-stone-200 overflow-hidden shadow-2xs text-[11px]">
                      {/* Top Bar Preview */}
                      <div
                        style={{ backgroundColor: themeColors.topBarBgColor, color: themeColors.topBarTextColor }}
                        className="px-3 py-1 flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-1 font-medium text-[10px]">
                          <span>🎥</span> Virtual Appointment
                        </span>
                        <span className="truncate max-w-[200px] text-[10px]">BIS Hallmarked & Certified Jewellery</span>
                        <span className="text-[10px]">+91 84600-91955</span>
                      </div>

                      {/* Main Header Preview */}
                      <div
                        style={{ backgroundColor: themeColors.headerBgColor, color: themeColors.headerTextColor }}
                        className="px-3 py-2 flex items-center justify-between transition-colors border-t border-black/10"
                      >
                        <span className="font-serif font-bold tracking-widest text-xs uppercase">{companyName}</span>
                        <span className="text-[10px] opacity-75">Search jewellery, diamonds...</span>
                        <button
                          type="button"
                          style={{ backgroundColor: themeColors.topBarBgColor, color: themeColors.topBarTextColor }}
                          className="px-2.5 py-1 rounded-md text-[10px] font-semibold"
                        >
                          Explore
                        </button>
                      </div>

                      {/* Category Nav Bar Preview */}
                      <div
                        style={{ backgroundColor: themeColors.navBgColor, color: themeColors.navTextColor }}
                        className="px-3 py-1.5 flex items-center justify-center gap-4 text-[10px] font-medium uppercase tracking-wider border-t border-black/10 transition-colors"
                      >
                        <span>RINGS</span>
                        <span>EARRINGS</span>
                        <span>PENDANTS</span>
                        <span className="underline underline-offset-4">COLLECTION</span>
                      </div>

                      {/* Mega Menu Dropdown Preview */}
                      <div
                        style={{ backgroundColor: themeColors.megaMenuBgColor, color: themeColors.megaMenuTextColor }}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-4 border-t border-black/10 transition-colors"
                      >
                        <div className="space-y-0.5 text-left">
                          <div className="text-[9px] font-bold uppercase tracking-wider opacity-65">COLLECTION</div>
                          <div className="text-[10px] opacity-90">Discover our exclusive collection of handcrafted jewellery.</div>
                          <div className="text-[9.5px] font-bold uppercase tracking-widest underline">EXPLORE ALL</div>
                        </div>
                        <span className="text-[9px] opacity-70 shrink-0">Featured Preview</span>
                      </div>

                      {/* Coupon Banner Strip Preview */}
                      <div
                        style={{ backgroundColor: themeColors.couponBgColor, color: themeColors.couponTextColor }}
                        className="px-3 py-1.5 flex items-center justify-center gap-1.5 transition-colors border-t border-b border-black/10"
                      >
                        <span className="font-medium text-[10px] tracking-wide">
                          🏷️ USE CODE &apos;FLAT500&apos; GET 500 RS OFF
                        </span>
                      </div>

                      {/* Footer Preview */}
                      <div
                        style={{ backgroundColor: themeColors.footerBgColor, color: themeColors.footerTextColor }}
                        className="px-3 py-2 flex items-center justify-between transition-colors"
                      >
                        <span className="font-serif font-semibold text-[10px] uppercase">{companyName} FINE JEWELLERY</span>
                        <span className="text-[9px] opacity-75">© {new Date().getFullYear()} {companyName}. All rights reserved.</span>
                      </div>
                    </div>

                    {/* Pickers Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                      {THEME_COLOR_SECTIONS.map((sec) => (
                        <div key={sec.key} className="p-3 bg-white rounded-xl border border-stone-200 shadow-2xs space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-stone-800">{sec.title}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setThemeColors((prev) => ({
                                  ...prev,
                                  [sec.bgKey]: DEFAULT_HEADER_FOOTER_COLORS[sec.bgKey],
                                  [sec.textKey]: DEFAULT_HEADER_FOOTER_COLORS[sec.textKey],
                                }))
                              }
                              className="text-[10px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
                              title={sec.resetTitle}
                            >
                              Default
                            </button>
                          </div>
                          {[
                            { field: sec.bgKey, label: 'Background Color' },
                            { field: sec.textKey, label: 'Text Color' },
                          ].map(({ field, label }) => {
                            const val = themeColors[field] || DEFAULT_HEADER_FOOTER_COLORS[field];
                            const pickerVal = /^#[0-9a-f]{6}$/i.test(val)
                              ? val
                              : DEFAULT_HEADER_FOOTER_COLORS[field];
                            return (
                              <div key={field}>
                                <label className="block text-[10px] font-medium text-stone-500 mb-1">{label}</label>
                                <div className="flex items-center gap-1.5 h-8 px-2 rounded-lg border border-stone-200 bg-white">
                                  <input
                                    type="color"
                                    value={pickerVal}
                                    onChange={(e) => setThemeColors((prev) => ({ ...prev, [field]: e.target.value }))}
                                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                                  />
                                  <input
                                    type="text"
                                    value={val}
                                    onChange={(e) => setThemeColors((prev) => ({ ...prev, [field]: e.target.value }))}
                                    className="w-full text-[11px] font-mono font-medium text-stone-800 outline-none uppercase"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ── Section B: Current Storefront Theme ── */}
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(var(--theme-primary-rgb,139,111,78),0.1)] text-[var(--theme-primary,#8b6f4e)]">
                          <HiOutlineColorSwatch className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                            Current Storefront Theme
                          </div>
                          <div className="text-base font-bold text-stone-900 flex items-center gap-2 mt-0.5">
                            <span>
                              {selectedThemeName ||
                                themesList.find((t) => String(t._id) === String(selectedThemeId))?.name ||
                                (typeof settings?.currentThemeId === 'object' ? settings.currentThemeId?.name : '') ||
                                'Default Theme'}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Active
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => { setActiveModal(null); navigate('/themes'); }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 hover:border-stone-300 transition-colors"
                      >
                        <HiOutlineExternalLink className="h-3.5 w-3.5 text-stone-500" />
                        Manage in Themes
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Social Proof Modal Body */}
              {activeModal === 'socialProof' && (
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

                      {!socialProofForm.showReviews && !socialProofForm.showSoldCounter && (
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


                </div>
              )}

              {activeModal === 'socialMedia' && (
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
              )}

              {/* 9. OTP Verification & Security Settings Modal */}
              {activeModal === 'otpSettings' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-stone-200/90 bg-stone-50/60 p-4 space-y-4">
                    {/* Item 1: Registration OTP */}
                    <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-stone-200 bg-white shadow-2xs">
                      <div className="space-y-1 pr-2">
                        <div className="flex items-center gap-2">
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

                      {/* Toggle Switch */}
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
                    <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-stone-200 bg-white shadow-2xs">
                      <div className="space-y-1 pr-2">
                        <div className="flex items-center gap-2">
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

                      {/* Toggle Switch */}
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
              )}

              {/* 10. Footer Section & Navigation Links Modal */}
              {activeModal === 'footerLinks' && (
                <div className="space-y-4">
                  {/* Top-Level Mode Switcher: Sections & Toggles vs Navigation Links */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-1.5">
                    <div className="flex items-center gap-1.5">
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
                        onClick={() => handleOpenModal('business')}
                        className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Contact Info →
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenModal('socialMedia')}
                        className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Social Links →
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenModal('theme')}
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
                              onClick={() => handleSeedDefaultLinks(activeFooterTab)}
                              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                            >
                              Fill Defaults
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleAddFooterLink(activeFooterTab)}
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
                                          onChange={(e) => handleUpdateFooterLink(activeFooterTab, idx, 'name', e.target.value)}
                                          placeholder="Link label (e.g. Our Story)"
                                          className="h-9 px-3 text-xs rounded-lg border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                                        />
                                        <input
                                          type="text"
                                          value={item.path}
                                          onChange={(e) => handleUpdateFooterLink(activeFooterTab, idx, 'path', e.target.value)}
                                          placeholder="Path or URL (e.g. /shop or https://...)"
                                          className="h-9 px-3 text-xs font-mono rounded-lg border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8b6f4e]/20 focus:border-[#8b6f4e]"
                                        />
                                      </div>

                                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                                        <ToggleSwitch
                                          checked={isActive}
                                          onChange={(nextChecked) =>
                                            handleUpdateFooterLink(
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
                                            onClick={() => handleMoveFooterLink(activeFooterTab, idx, -1)}
                                            disabled={idx === 0}
                                            title="Move up"
                                            className="flex h-7 w-7 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                          >
                                            <HiOutlineArrowUp className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleMoveFooterLink(activeFooterTab, idx, 1)}
                                            disabled={idx === items.length - 1}
                                            title="Move down"
                                            className="flex h-7 w-7 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                          >
                                            <HiOutlineArrowDown className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveFooterLink(activeFooterTab, idx)}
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
              )}

              {activeModal === 'seasonalEffect' && (
                <div className="space-y-4">
                  {/* Master Toggle */}
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-[#fbfaf8] p-4">
                    <div>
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

                  {/* Effect Type Selector (Loaded from Seasonal Effects Lookup API) */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-bold text-stone-800">
                        Select Festival or Seasonal Style
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveModal(null);
                          navigate('/seasonal-effects');
                        }}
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
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[250px] overflow-y-auto pr-1">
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
                              onChange={handleSeasonalImageUpload}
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
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-stone-100 bg-stone-50/70 shrink-0">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition-colors"
              >
                {activeModal === 'logos' ? 'Close' : 'Cancel'}
              </button>

              {activeModal === 'compression' && (
                <button
                  type="button"
                  onClick={handleSaveImageCompression}
                  disabled={savingCompression}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingCompression ? 'Saving…' : 'Save Changes'}
                </button>
              )}

              {activeModal === 'trust' && (
                <button
                  type="button"
                  onClick={handleSaveTrustBadges}
                  disabled={savingTrustBadges}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingTrustBadges ? 'Saving…' : 'Save Changes'}
                </button>
              )}

              {activeModal === 'business' && (
                <button
                  type="button"
                  onClick={handleSaveBusiness}
                  disabled={savingBusiness}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingBusiness ? 'Saving…' : 'Save Changes'}
                </button>
              )}

              {activeModal === 'theme' && (
                <button
                  type="button"
                  onClick={handleSaveTheme}
                  disabled={savingTheme}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingTheme ? 'Saving…' : 'Save Storefront Colors'}
                </button>
              )}

              {activeModal === 'socialProof' && (
                <button
                  type="button"
                  onClick={handleSaveSocialProof}
                  disabled={savingSocialProof}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingSocialProof ? 'Saving…' : 'Save Social Proof Settings'}
                </button>
              )}

              {activeModal === 'socialMedia' && (
                <button
                  type="button"
                  onClick={handleSaveSocialMedia}
                  disabled={savingSocialMedia}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingSocialMedia ? 'Saving…' : 'Save Social Media Links'}
                </button>
              )}

              {activeModal === 'otpSettings' && (
                <button
                  type="button"
                  onClick={handleSaveOtpSettings}
                  disabled={savingOtp}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingOtp ? 'Saving…' : 'Save OTP Settings'}
                </button>
              )}

              {activeModal === 'footerLinks' && (
                <button
                  type="button"
                  onClick={handleSaveFooterLinks}
                  disabled={savingFooterLinks}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingFooterLinks ? 'Saving…' : 'Save Footer Settings'}
                </button>
              )}

              {activeModal === 'seasonalEffect' && (
                <button
                  type="button"
                  onClick={handleSaveSeasonalEffect}
                  disabled={savingSeasonalEffect}
                  style={{ backgroundColor: currentTheme?.primary || 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {savingSeasonalEffect ? 'Saving…' : 'Save Effect Settings'}
                </button>
              )}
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
