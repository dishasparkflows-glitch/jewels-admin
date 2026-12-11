import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineArrowLeft,
  HiOutlineCloudUpload,
  HiOutlineDeviceMobile,
  HiOutlineExclamationCircle,
  HiOutlineGlobeAlt,
  HiOutlinePhotograph,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineSparkles,
  HiOutlineX,
} from 'react-icons/hi';
import { IoDiamondOutline } from 'react-icons/io5';
import { TbListDetails } from 'react-icons/tb';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { productsAPI } from '../../api/services';
import { uploadWithPresignedUrl, deleteUploadedFile } from '../../utils/uploadWithPresignedUrl';
import { getCachedOrFetch, clearRequestCache } from '../../utils/requestCache';
import { useImagePreview } from '../../contexts/ImagePreviewContext';
import Dropdown from '../../components/common/Dropdown';
import { DeleteActionButton } from '../../components/common/RowActions';
import { SrNoBadge } from '../../components/common/TableSrNo';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import { useTheme } from '../../contexts/ThemeContext';
import { getMediaUrl } from '../../utils/imageUrl';
import MediaAssetPreview from '../../components/common/MediaAssetPreview';

const STARTER_CARATS = [0.5, 1, 1.5, 2];

const formatINR = (val) => Number(val || 0).toLocaleString('en-IN');

const formatCaratLabel = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return String(val || '');
  return Number.isInteger(num) ? `${num}.00` : num.toFixed(2);
};

const parseCaratTokens = (raw) => {
  const tokens = String(raw || '')
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const parsed = [];
  const invalid = [];

  tokens.forEach((token) => {
    const num = parseFloat(token);
    if (!Number.isFinite(num) || num <= 0 || num > 100) {
      invalid.push(token);
      return;
    }
    const rounded = parseFloat(num.toFixed(2));
    if (!parsed.includes(rounded)) parsed.push(rounded);
  });

  return { parsed, invalid };
};

const matchRuleAttribute = (rule, type, shape, color, clarity) => {
  const typeLower = String(type || '').trim().toLowerCase();
  const shapeLower = String(shape || '').trim().toLowerCase();
  const colorLower = String(color || '').trim().toLowerCase();
  const clarityLower = String(clarity || '').trim().toLowerCase();

  const pTypeName = (rule.diamondTypeId?.name || '').trim().toLowerCase();
  const pShapeName = (rule.diamondShapeId?.name || '').trim().toLowerCase();
  const pColorName = (rule.diamondColorId?.name || '').trim().toLowerCase();
  const pClarityName = (rule.diamondClarityId?.name || '').trim().toLowerCase();

  const isType = pTypeName === typeLower || (!pTypeName && !typeLower);
  const isShape = pShapeName === shapeLower || (!pShapeName && !shapeLower);
  const isColor = pColorName === colorLower || pColorName.split(/[-/\s]+/).includes(colorLower);
  const isClarity = pClarityName === clarityLower;
  return isType && isShape && isColor && isClarity;
};

export default function AddDiamonds() {
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const { openImagePreview } = useImagePreview();
  const themePrimary = currentTheme?.primary || 'var(--theme-primary, #8b6f4e)';

  const fileInputRef = useRef(null);
  const caratInputRef = useRef(null);
  const rowFileInputRefs = useRef({});

  // Attributes lookups (loaded from API)
  const [types, setTypes] = useState([]);
  const [shapes, setShapes] = useState([]);
  const [colors, setColors] = useState([]);
  const [clarities, setClarities] = useState([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  // Price Master Matrix (Loaded from /center-diamond-prices/lookup)
  const [pricingMatrix, setPricingMatrix] = useState([]);

  // Card 1: Diamond Information & Storefront Defaults
  const [selectedType, setSelectedType] = useState('');
  const [selectedShape, setSelectedShape] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedClarity, setSelectedClarity] = useState('');
  const [globalImage, setGlobalImage] = useState('');
  const [globalImageKey, setGlobalImageKey] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isRemovingImage, setIsRemovingImage] = useState(false);
  const [uploadingRowId, setUploadingRowId] = useState(null);

  const [visibilityWeb, setVisibilityWeb] = useState(true);
  const [visibilityApp, setVisibilityApp] = useState(true);
  const [defaultVariantStatus, setDefaultVariantStatus] = useState('approved');
  const [showDescription, setShowDescription] = useState(false);
  const [sharedDescription, setSharedDescription] = useState('');

  // Card 2: Carat Weight Configuration
  const [caratInput, setCaratInput] = useState('');
  const [caratWeights, setCaratWeights] = useState([]);

  // Card 3: Generated Variants
  const [variants, setVariants] = useState([]);
  const [bulkRate, setBulkRate] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  // Fetch Lookups from API (shared & deduplicated)
  useEffect(() => {
    let active = true;
    const fetchLookups = async () => {
      try {
        setLoadingLookups(true);
        const data = await getCachedOrFetch(
          'lookup:diamonds-masters',
          async () => {
            const res = await api.get('/diamonds/masters');
            return res.data?.data || {};
          },
          300_000
        );
        if (!active) return;
        if (data?.diamondTypes?.length) {
          setTypes(data.diamondTypes);
          setSelectedType(data.diamondTypes[0].name);
        }
        if (data?.diamondShapes?.length) {
          setShapes(data.diamondShapes);
          setSelectedShape(data.diamondShapes[0].name);
        }
        if (data?.diamondColors?.length) {
          setColors(data.diamondColors);
          setSelectedColor(data.diamondColors[0].name);
        }
        if (data?.diamondClarities?.length) {
          setClarities(data.diamondClarities);
          setSelectedClarity(data.diamondClarities[0].name);
        }
      } catch (err) {
        if (!active) return;
        console.error('Failed to load diamond attribute lookups:', err);
        toast.error('Failed to load diamond attributes');
      } finally {
        if (active) setLoadingLookups(false);
      }
    };
    fetchLookups();
    return () => { active = false; };
  }, []);

  // Fetch Center Diamond Price Lookup Matrix (shared & deduplicated)
  useEffect(() => {
    let active = true;
    getCachedOrFetch(
      'lookup:center-diamond-prices',
      async () => {
        const res = await api.get('/center-diamond-prices/lookup');
        return res.data?.data || [];
      },
      300_000
    )
      .then((rows) => {
        if (active) setPricingMatrix(Array.isArray(rows) ? rows : []);
      })
      .catch((err) => {
        if (active) console.warn('Failed to load center diamond price matrix:', err);
      });
    return () => { active = false; };
  }, []);

  // Matrix rules matching the currently chosen 4C combination
  const matchingMatrixRules = useMemo(() => {
    if (!pricingMatrix.length || !selectedType || !selectedShape || !selectedColor || !selectedClarity) {
      return [];
    }
    return pricingMatrix.filter((rule) =>
      matchRuleAttribute(rule, selectedType, selectedShape, selectedColor, selectedClarity)
    );
  }, [pricingMatrix, selectedType, selectedShape, selectedColor, selectedClarity]);

  const lookupMatrixRate = (type, shape, color, clarity, carat) => {
    if (!pricingMatrix || pricingMatrix.length === 0) return 0;
    const ct = parseFloat(carat) || 0;
    const match = pricingMatrix.find(
      (p) =>
        matchRuleAttribute(p, type, shape, color, clarity) &&
        ct >= (p.sizeFrom || 0) &&
        ct <= (p.sizeTo || 0)
    );
    return match?.priceINR || 0;
  };

  // Standardized deterministic SKU & Title generators
  const generateSku = (type, shape, color, clarity, carat) => {
    const typePrefix = type ? type.trim().split(/\s+/)[0].toUpperCase() : 'NATURAL';
    const shapePrefix = shape ? shape.trim().toUpperCase() : 'ROUND';
    const colorCode = color ? color.trim().toUpperCase() : 'D-E';
    const clarityCode = clarity ? clarity.trim().toUpperCase() : 'VS';
    const caratCode = Number(carat).toFixed(2);
    return `RJ-${typePrefix}-${caratCode}-${shapePrefix}-${colorCode}-${clarityCode}`;
  };

  const generateTitle = (type, shape, color, clarity, carat) => {
    const caratCode = Number(carat).toFixed(2);
    const shapeTitle = shape ? shape.charAt(0).toUpperCase() + shape.slice(1).toLowerCase() : 'Round';
    const typeTitle = type || 'Natural Diamond';
    return `${caratCode} Carat ${shapeTitle} ${typeTitle} Diamond`;
  };

  // Batch Validation against existing diamond products in MongoDB
  useEffect(() => {
    if (variants.length === 0) return;

    const typeObj = types.find((t) => t.name === selectedType);
    const shapeObj = shapes.find((s) => s.name === selectedShape);
    const colorObj = colors.find((c) => c.name === selectedColor);
    const clarityObj = clarities.find((cl) => cl.name === selectedClarity);

    let cancelled = false;
    const checkBatch = async () => {
      setIsValidating(true);
      try {
        const res = await api.get('/products/admin-list', {
          params: {
            productType: 'diamond',
            status: 'all',
            limit: 200,
            ...(typeObj?._id ? { typeId: typeObj._id } : {}),
            ...(shapeObj?._id ? { shapeId: shapeObj._id } : {}),
            ...(colorObj?._id ? { colorId: colorObj._id } : {}),
            ...(clarityObj?._id ? { clarityId: clarityObj._id } : {}),
          },
        });
        if (cancelled) return;
        const existing = Array.isArray(res.data?.data)
          ? res.data.data
          : (res.data?.data?.items || []);

        setVariants((prev) =>
          prev.map((v) => {
            const match = existing.find(
              (e) =>
                e.basicInfo?.sku === v.sku ||
                e.sku === v.sku ||
                (parseFloat(e.carat) === parseFloat(v.carat) &&
                  String(e.typeId?._id || e.typeId) === String(typeObj?._id) &&
                  String(e.shapeId?._id || e.shapeId) === String(shapeObj?._id) &&
                  String(e.colorId?._id || e.colorId) === String(colorObj?._id) &&
                  String(e.clarityId?._id || e.clarityId) === String(clarityObj?._id))
            );

            if (match) {
              return {
                ...v,
                _id: match._id,
                isSaved: true,
                image: !v.hasCustomImage && match.image?.url ? { url: match.image.url } : v.image,
              };
            }
            return { ...v, isSaved: false, _id: undefined };
          })
        );
      } catch (err) {
        console.warn('Batch validation check skipped:', err);
      } finally {
        if (!cancelled) setIsValidating(false);
      }
    };

    checkBatch();
    return () => {
      cancelled = true;
    };
  }, [variants.length, selectedType, selectedShape, selectedColor, selectedClarity, types, shapes, colors, clarities]);

  const buildVariantRecord = (caratVal, typeVal = selectedType, shapeVal = selectedShape, colorVal = selectedColor, clarityVal = selectedClarity) => {
    const matrixRate = lookupMatrixRate(typeVal, shapeVal, colorVal, clarityVal, caratVal);
    const defaultRate = matrixRate > 0 ? matrixRate : (Number(bulkRate) || 0);
    return {
      id: `${caratVal}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      carat: caratVal,
      type: typeVal,
      shape: shapeVal,
      color: colorVal,
      clarity: clarityVal,
      sku: generateSku(typeVal, shapeVal, colorVal, clarityVal, caratVal),
      title: generateTitle(typeVal, shapeVal, colorVal, clarityVal, caratVal),
      rate: defaultRate,
      price: Math.round(caratVal * defaultRate),
      image: globalImage ? { url: globalImage, ...(globalImageKey ? { key: globalImageKey } : {}) } : null,
      status: defaultVariantStatus,
      isSaved: false,
      isMatrixPriced: matrixRate > 0,
    };
  };

  // Add one or multiple carat weights
  const addCaratWeights = (rawWeights, { clearInput = false, silentEmpty = false } = {}) => {
    if (!selectedType || !selectedShape || !selectedColor || !selectedClarity) {
      toast.error('Select diamond type, shape, color, and clarity first');
      return;
    }

    const freshWeights = rawWeights.filter((w) => !caratWeights.includes(w));
    const skippedCount = rawWeights.length - freshWeights.length;

    if (freshWeights.length === 0) {
      if (!silentEmpty && rawWeights.length > 0) {
        toast.error(
          rawWeights.length === 1
            ? `Carat weight ${rawWeights[0]} ct is already added`
            : 'All specified carat weights are already added'
        );
      }
      if (clearInput) setCaratInput('');
      return;
    }

    const newVariants = freshWeights.map((ct) => buildVariantRecord(ct));
    const firstMatrixVariant = newVariants.find((v) => v.isMatrixPriced && v.rate > 0);
    if (firstMatrixVariant && !bulkRate) {
      setBulkRate(String(firstMatrixVariant.rate));
    }

    setCaratWeights((prev) => [...prev, ...freshWeights].sort((a, b) => a - b));
    setVariants((prev) => [...prev, ...newVariants].sort((a, b) => Number(a.carat) - Number(b.carat)));
    if (clearInput) setCaratInput('');

    if (freshWeights.length > 1) {
      toast.success(
        `Added ${freshWeights.length} carat variant${freshWeights.length > 1 ? 's' : ''}${
          skippedCount > 0 ? ` (${skippedCount} already present)` : ''
        }`
      );
    }
    caratInputRef.current?.focus();
  };

  const handleAddCarat = (value) => {
    const raw = value !== undefined ? String(value) : caratInput;
    if (!raw.trim()) {
      toast.error('Please enter a carat weight (e.g. 1.05 or 0.5, 1.0, 2.0)');
      caratInputRef.current?.focus();
      return;
    }

    const { parsed, invalid } = parseCaratTokens(raw);
    if (parsed.length === 0) {
      toast.error('Enter valid carat weights between 0.01 and 100 ct');
      caratInputRef.current?.focus();
      return;
    }
    if (invalid.length > 0) {
      toast.error(`Skipped invalid values: ${invalid.join(', ')}`);
    }

    addCaratWeights(parsed, { clearInput: value === undefined });
  };

  const handleClearAllCarats = () => {
    variants
      .filter((v) => !v.isSaved && v.hasCustomImage && v.image?.url)
      .forEach((v) => deleteUploadedFile(v.image));
    setCaratWeights([]);
    setVariants([]);
    caratInputRef.current?.focus();
  };

  // Remove a Carat Weight
  const handleRemoveCarat = (weightToRemove) => {
    variants
      .filter((v) => v.carat === weightToRemove && !v.isSaved && v.hasCustomImage && v.image?.url)
      .forEach((v) => deleteUploadedFile(v.image));
    setCaratWeights((prev) => prev.filter((w) => w !== weightToRemove));
    setVariants((prev) => prev.filter((v) => v.carat !== weightToRemove));
    caratInputRef.current?.focus();
  };

  // Update variants when 4C master selection changes
  const handleBaseInfoChange = (typeVal, shapeVal, colorVal, clarityVal) => {
    const t = typeVal !== undefined ? typeVal : selectedType;
    const s = shapeVal !== undefined ? shapeVal : selectedShape;
    const c = colorVal !== undefined ? colorVal : selectedColor;
    const cl = clarityVal !== undefined ? clarityVal : selectedClarity;

    setVariants((prev) =>
      prev.map((v) => {
        const matrixRate = lookupMatrixRate(t, s, c, cl, v.carat);
        const rate = matrixRate > 0 ? matrixRate : v.rate;
        return {
          ...v,
          type: t,
          shape: s,
          color: c,
          clarity: cl,
          rate,
          price: Math.round(v.carat * rate),
          sku: generateSku(t, s, c, cl, v.carat),
          title: generateTitle(t, s, c, cl, v.carat),
          isMatrixPriced: matrixRate > 0,
        };
      })
    );
  };

  // Re-sync existing rows to matrix rates
  const handleResyncMatrixRates = () => {
    let matched = 0;
    setVariants((prev) =>
      prev.map((v) => {
        const matrixRate = lookupMatrixRate(selectedType, selectedShape, selectedColor, selectedClarity, v.carat);
        if (matrixRate > 0) {
          matched += 1;
          return {
            ...v,
            rate: matrixRate,
            price: Math.round(v.carat * matrixRate),
            isMatrixPriced: true,
          };
        }
        return v;
      })
    );
    if (matched > 0) {
      toast.success(`Synced Price Master rates for ${matched} variant${matched > 1 ? 's' : ''}`);
    } else {
      toast.error('No Price Master rules match the configured carat weights');
    }
  };

  // Handle Global Image Upload
  const handleGlobalImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const prevUrl = globalImage;
    const prevKey = globalImageKey;

    try {
      setIsUploadingImage(true);
      const res = await uploadWithPresignedUrl(file, 'diamonds');
      const url = res.fileUrl;
      const key = res.key || '';
      const imageObj = key ? { url, key } : { url };
      setGlobalImage(url);
      setGlobalImageKey(key);

      if (prevKey || prevUrl) {
        await deleteUploadedFile({ key: prevKey, url: prevUrl });
      }

      setVariants((prev) =>
        prev.map((v) => ({
          ...v,
          image: v.hasCustomImage ? v.image : imageObj,
        }))
      );
      toast.success('Global diamond image uploaded');
    } catch (err) {
      console.error('Failed to upload image:', err);
      toast.error('Failed to upload diamond image');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveGlobalImage = async () => {
    if ((!globalImage && !globalImageKey) || isRemovingImage) return;
    const prevUrl = globalImage;
    const prevKey = globalImageKey;

    try {
      setIsRemovingImage(true);
      const deleted = await deleteUploadedFile({ key: prevKey, url: prevUrl });

      setGlobalImage('');
      setGlobalImageKey('');
      if (fileInputRef.current) fileInputRef.current.value = '';

      setVariants((prev) =>
        prev.map((v) =>
          !v.hasCustomImage && v.image?.url === prevUrl
            ? { ...v, image: null }
            : v
        )
      );

      if (deleted) {
        toast.success('Global diamond image removed');
      } else {
        toast.error('Cleared image preview, but failed to delete file from storage');
      }
    } finally {
      setIsRemovingImage(false);
    }
  };

  // Handle Variant-Specific Image Upload
  const handleRowImageUpload = async (variantId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const existingVariant = variants.find((v) => v.id === variantId);
    const prevUnsavedCustom =
      existingVariant && !existingVariant.isSaved && existingVariant.hasCustomImage && existingVariant.image?.url
        ? existingVariant.image
        : null;

    try {
      setUploadingRowId(variantId);
      const res = await uploadWithPresignedUrl(file, 'diamonds');
      const url = res.fileUrl;
      const key = res.key || '';
      const imageObj = key ? { url, key } : { url };

      if (prevUnsavedCustom) {
        await deleteUploadedFile(prevUnsavedCustom);
      }

      setVariants((prev) =>
        prev.map((v) =>
          v.id === variantId
            ? { ...v, image: imageObj, hasCustomImage: true }
            : v
        )
      );
      toast.success('Custom stone image uploaded');
    } catch (err) {
      console.error('Failed to upload custom stone image:', err);
      toast.error('Failed to upload image');
    } finally {
      setUploadingRowId(null);
      if (e.target) e.target.value = '';
    }
  };

  // Apply Bulk Rate to all variants
  const handleApplyBulkRate = () => {
    const r = parseFloat(bulkRate);
    if (isNaN(r) || r < 0) {
      toast.error('Please enter a valid rate per carat');
      return;
    }

    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        rate: r,
        price: Math.round(v.carat * r),
        isMatrixPriced: false,
      }))
    );
    toast.success(`Applied ₹ ${formatINR(r)} / ct to all variants`);
  };

  const handleBulkStatusChange = (nextStatus) => {
    setDefaultVariantStatus(nextStatus);
    setVariants((prev) => prev.map((v) => ({ ...v, status: nextStatus })));
  };

  // Two-Way Reactive Calculation
  const handleUpdateVariant = (id, field, value) => {
    setVariants((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const updated = { ...v, [field]: value };
        const ct = Math.max(0, parseFloat(updated.carat) || 0);

        if (field === 'rate') {
          const r = Math.max(0, parseFloat(value) || 0);
          updated.price = Math.round(ct * r);
          updated.isMatrixPriced = false;
        } else if (field === 'price') {
          const p = Math.max(0, parseFloat(value) || 0);
          if (ct > 0) {
            updated.rate = Math.round(p / ct);
          }
          updated.isMatrixPriced = false;
        } else if (field === 'carat') {
          const r = Math.max(0, parseFloat(updated.rate) || 0);
          updated.price = Math.round(ct * r);
          if (ct > 0) {
            updated.sku = generateSku(updated.type, updated.shape, updated.color, updated.clarity, ct);
            updated.title = generateTitle(updated.type, updated.shape, updated.color, updated.clarity, ct);
          }
        }
        return updated;
      })
    );
  };

  const handleRemoveVariant = (id) => {
    const vToRemove = variants.find((v) => v.id === id);
    setVariants((prev) => prev.filter((v) => v.id !== id));
    if (vToRemove) {
      setCaratWeights((prev) => prev.filter((w) => w !== vToRemove.carat));
      if (!vToRemove.isSaved && vToRemove.hasCustomImage && vToRemove.image?.url) {
        deleteUploadedFile(vToRemove.image);
      }
    }
  };

  // Summary metrics & duplicate SKU check
  const summaryStats = useMemo(() => {
    const skuCounts = {};
    let totalCarats = 0;
    let totalValue = 0;
    let newCount = 0;
    let existingCount = 0;

    variants.forEach((v) => {
      const normalizedSku = String(v.sku || '').trim().toUpperCase();
      if (normalizedSku) {
        skuCounts[normalizedSku] = (skuCounts[normalizedSku] || 0) + 1;
      }
      totalCarats += Number(v.carat) || 0;
      totalValue += Number(v.price) || 0;
      if (v.isSaved) existingCount += 1;
      else newCount += 1;
    });

    const duplicateSkus = new Set(
      Object.entries(skuCounts)
        .filter(([, count]) => count > 1)
        .map(([sku]) => sku)
    );

    return {
      totalCarats: Number(totalCarats.toFixed(2)),
      totalValue,
      newCount,
      existingCount,
      duplicateSkus,
      hasDuplicateSkus: duplicateSkus.size > 0,
    };
  }, [variants]);

  // Publish All Variants into Product Table
  const handlePublishVariants = async () => {
    if (variants.length === 0) {
      toast.error('Please add at least one carat weight to generate variants');
      return;
    }
    if (summaryStats.hasDuplicateSkus) {
      toast.error('Resolve duplicate SKUs in the variants table before publishing');
      return;
    }

    const typeObj = types.find((t) => t.name === selectedType);
    const shapeObj = shapes.find((s) => s.name === selectedShape);
    const colorObj = colors.find((c) => c.name === selectedColor);
    const clarityObj = clarities.find((cl) => cl.name === selectedClarity);
    if (!typeObj?._id || !shapeObj?._id || !colorObj?._id || !clarityObj?._id) {
      toast.error('Select valid diamond attributes from the loaded master data');
      return;
    }

    const invalidVariant = variants.find(
      (v) => !String(v.sku || '').trim() || !String(v.title || '').trim() || !(Number(v.carat) > 0)
    );
    if (invalidVariant) {
      toast.error('Every variant requires a valid SKU, Title, and positive Carat weight');
      return;
    }

    try {
      setPublishing(true);

      for (const v of variants) {
        const cleanTitle = v.title.trim();
        const cleanSku = v.sku.trim();
        const generatedSlug = cleanTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        const imgUrl = v.image?.url || globalImage || '';
        const imgKey = v.image?.url ? (v.image.key || '') : (globalImageKey || '');
        const imageObj = imgUrl ? { url: imgUrl, ...(imgKey ? { key: imgKey } : {}) } : undefined;
        const priceNum = Number(v.price) || 0;
        const rateNum = Number(v.rate) || 0;
        const caratNum = Number(v.carat);

        const productPayload = {
          productType: 'diamond',
          basicInfo: {
            title: cleanTitle,
            sku: cleanSku,
            slug: generatedSlug || cleanSku.toLowerCase(),
            description: sharedDescription.trim(),
          },
          pricing: {
            mrp: priceNum,
            salePrice: priceNum,
            rate: rateNum,
            baseCarat: caratNum,
          },
          carat: caratNum,
          rate: rateNum,
          price: priceNum,
          typeId: typeObj._id,
          shapeId: shapeObj._id,
          colorId: colorObj._id,
          clarityId: clarityObj._id,
          ...(imageObj
            ? {
                image: imageObj,
                images: [{ url: imageObj.url, ...(imageObj.key ? { key: imageObj.key } : {}) }],
              }
            : {}),
          status: v.status || 'approved',
          visibility: { web: visibilityWeb, app: visibilityApp },
          stockStatus: 'in_stock',
        };

        if (v._id) {
          await productsAPI.update(v._id, productPayload);
          await api.patch(`/products/${v._id}/status`, { status: productPayload.status });
        } else {
          const createdRes = await productsAPI.create(productPayload);
          const createdId = createdRes?.data?.data?._id || createdRes?.data?._id;
          if (createdId) {
            setVariants((prev) =>
              prev.map((row) => (row.id === v.id ? { ...row, _id: createdId, isSaved: true } : row))
            );
          }
        }
      }

      clearRequestCache('diamonds:');
      clearRequestCache('products:');
      toast.success(`Successfully published ${variants.length} diamond variant${variants.length > 1 ? 's' : ''}!`);
      navigate('/diamonds');
    } catch (err) {
      console.error('Failed to publish variants:', err);
      toast.error(err.response?.data?.message || 'Failed to publish diamond variants');
    } finally {
      setPublishing(false);
    }
  };

  const publishButtonLabel = () => {
    if (variants.length === 0) return 'Publish Variants';
    if (summaryStats.existingCount > 0 && summaryStats.newCount > 0) {
      return `Publish (${summaryStats.newCount} New · ${summaryStats.existingCount} Update)`;
    }
    if (summaryStats.existingCount > 0) {
      return `Update ${summaryStats.existingCount} Variant${summaryStats.existingCount > 1 ? 's' : ''}`;
    }
    return `Publish ${variants.length} Variant${variants.length > 1 ? 's' : ''}`;
  };

  return (
    <div className="space-y-5 pb-20 max-w-[1440px] mx-auto font-sans">
      {/* ─── Top Header Bar ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pt-1">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => navigate('/diamonds')}
            className="mt-0.5 w-9 h-9 rounded-xl bg-white border border-stone-200 hover:border-stone-300 hover:bg-stone-50 flex items-center justify-center text-stone-600 transition-all shadow-2xs shrink-0 cursor-pointer"
            title="Back to Diamonds Stock"
          >
            <HiOutlineArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              Add Diamonds
            </h1>
            <p className="text-xs sm:text-[13px] text-stone-500 mt-0.5">
              Configure 4Cs and carat weights to auto-match Price Master rates and publish diamond stock to inventory.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => navigate('/diamonds')}
            className="flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs sm:text-[13px] font-semibold rounded-xl transition-all shadow-2xs cursor-pointer text-center"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={variants.length === 0 || publishing || summaryStats.hasDuplicateSkus}
            onClick={handlePublishVariants}
            style={
              variants.length > 0 && !publishing && !summaryStats.hasDuplicateSkus
                ? { backgroundColor: themePrimary }
                : undefined
            }
            className={`flex-1 sm:flex-initial px-4 sm:px-6 py-2.5 text-xs sm:text-[13px] font-bold rounded-xl transition-all shadow-xs text-center whitespace-nowrap ${
              variants.length > 0 && !publishing && !summaryStats.hasDuplicateSkus
                ? 'hover:brightness-95 text-white active:scale-[0.98] cursor-pointer'
                : 'bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed'
            }`}
          >
            {publishing ? (
              <span className="inline-flex items-center justify-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Publishing...</span>
              </span>
            ) : (
              publishButtonLabel()
            )}
          </button>
        </div>
      </div>

      {/* ─── Card 1: 1. Diamond Information ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#faf5ee] border border-[#ebdcc9] flex items-center justify-center text-[#8b6f4e] shadow-2xs">
            <IoDiamondOutline className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-stone-900 tracking-tight">
            1. Diamond Information
          </h2>
        </div>

        {/* 5-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
          {/* Type */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              DIAMOND TYPE <span className="text-rose-500">*</span>
            </label>
            <Dropdown
              value={selectedType}
              onChange={(val) => {
                setSelectedType(val);
                handleBaseInfoChange(val, undefined, undefined, undefined);
              }}
              options={types.map((t) => ({ value: t.name, label: t.name }))}
              placeholder={loadingLookups ? 'Loading...' : 'Select Diamond Type'}
              size="md"
              buttonClassName="bg-stone-50/60 hover:bg-stone-50 border-stone-200/90 rounded-xl px-3.5 text-xs font-semibold text-stone-800"
            />
          </div>

          {/* Shape */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              DIAMOND SHAPE <span className="text-rose-500">*</span>
            </label>
            <Dropdown
              value={selectedShape}
              onChange={(val) => {
                setSelectedShape(val);
                handleBaseInfoChange(undefined, val, undefined, undefined);
              }}
              options={shapes.map((s) => ({ value: s.name, label: s.name }))}
              placeholder={loadingLookups ? 'Loading...' : 'Select Diamond Shape'}
              size="md"
              buttonClassName="bg-stone-50/60 hover:bg-stone-50 border-stone-200/90 rounded-xl px-3.5 text-xs font-semibold text-stone-800 uppercase"
            />
          </div>

          {/* Color */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              DIAMOND COLOR <span className="text-rose-500">*</span>
            </label>
            <Dropdown
              value={selectedColor}
              onChange={(val) => {
                setSelectedColor(val);
                handleBaseInfoChange(undefined, undefined, val, undefined);
              }}
              options={colors.map((c) => ({ value: c.name, label: c.name }))}
              placeholder={loadingLookups ? 'Loading...' : 'Select Diamond Color'}
              size="md"
              buttonClassName="bg-stone-50/60 hover:bg-stone-50 border-stone-200/90 rounded-xl px-3.5 text-xs font-semibold text-stone-800"
            />
          </div>

          {/* Clarity */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              DIAMOND CLARITY <span className="text-rose-500">*</span>
            </label>
            <Dropdown
              value={selectedClarity}
              onChange={(val) => {
                setSelectedClarity(val);
                handleBaseInfoChange(undefined, undefined, undefined, val);
              }}
              options={clarities.map((cl) => ({ value: cl.name, label: cl.name }))}
              placeholder={loadingLookups ? 'Loading...' : 'Select Diamond Clarity'}
              size="md"
              buttonClassName="bg-stone-50/60 hover:bg-stone-50 border-stone-200/90 rounded-xl px-3.5 text-xs font-semibold text-stone-800"
            />
          </div>

          {/* Global Image */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              GLOBAL IMAGE (OPTIONAL)
            </label>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              onChange={handleGlobalImageUpload}
            />

            {globalImage ? (
              <div className="flex items-center gap-2 p-1.5 border border-[#8b6f4e]/30 bg-[#faf6f0] rounded-xl h-[40px]">
                <div
                  onClick={() => openImagePreview(getMediaUrl(globalImage), { title: 'Global Diamond Media' })}
                  className="w-7 h-7 rounded-lg overflow-hidden border border-stone-200 shrink-0 cursor-zoom-in"
                >
                  <MediaAssetPreview
                    url={getMediaUrl(globalImage)}
                    alt="Global Diamond"
                    mode="thumb"
                    className="w-7 h-7 object-cover"
                  />
                </div>
                <span className="text-xs text-stone-700 truncate font-medium flex-1">Uploaded</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingImage || isRemovingImage}
                  className="px-1.5 py-0.5 text-[10px] font-semibold text-[#8b6f4e] hover:bg-white rounded cursor-pointer"
                  title="Replace image"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={handleRemoveGlobalImage}
                  disabled={isRemovingImage || isUploadingImage}
                  className="p-1 text-stone-400 hover:text-rose-600 rounded transition-colors cursor-pointer disabled:opacity-50"
                  title="Remove image"
                >
                  {isRemovingImage ? (
                    <div className="w-3.5 h-3.5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <HiOutlineX className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-upload-trigger="true"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingImage}
                className="w-full h-[40px] flex items-center justify-center gap-2 px-3 bg-stone-50/70 hover:bg-stone-100 border border-dashed border-stone-300 rounded-xl text-xs font-semibold text-stone-600 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isUploadingImage ? (
                  <div className="w-4 h-4 border-2 border-[#8b6f4e] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <HiOutlineCloudUpload className="w-4 h-4 text-stone-400" />
                    <span>UPLOAD</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Storefront & Inventory Defaults Bar */}
        <div className="pt-3.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mr-1">
              Publishing Defaults:
            </span>

            {/* Visibility Web / App */}
            <button
              type="button"
              onClick={() => setVisibilityWeb((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                visibilityWeb
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-stone-50 text-stone-400 border-stone-200'
              }`}
            >
              <HiOutlineGlobeAlt className="w-3.5 h-3.5" />
              <span>Web: {visibilityWeb ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setVisibilityApp((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                visibilityApp
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-stone-50 text-stone-400 border-stone-200'
              }`}
            >
              <HiOutlineDeviceMobile className="w-3.5 h-3.5" />
              <span>App: {visibilityApp ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowDescription((p) => !p)}
            className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
          >
            {showDescription ? 'Hide shared description' : '+ Add shared description (optional)'}
          </button>
        </div>

        {showDescription && (
          <div className="pt-1">
            <textarea
              rows={2}
              value={sharedDescription}
              onChange={(e) => setSharedDescription(e.target.value)}
              placeholder="Optional description saved across all generated diamond variants (e.g. IGI/GIA certified loose stones)..."
              className="w-full px-3.5 py-2 text-xs bg-stone-50/60 focus:bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:border-[#8b6f4e] text-stone-800 placeholder-stone-400"
            />
          </div>
        )}
      </div>

      {/* ─── Card 2: 2. Carat Weight Configuration ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-2xs">
              <TbListDetails className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900 tracking-tight">
                2. Carat Weight Configuration
              </h2>
            </div>
          </div>

          {caratWeights.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllCarats}
              className="px-2.5 py-1 rounded-xl text-[11px] font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200/80 transition-colors cursor-pointer"
            >
              Clear All ({caratWeights.length})
            </button>
          )}
        </div>

        {/* Manual / Multi-Value Carat Input */}
        <div className="space-y-2 max-w-xl">
          <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider">
            CARAT WEIGHT(S) (CT) <span className="text-rose-500">*</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              ref={caratInputRef}
              type="text"
              value={caratInput}
              onChange={(e) => setCaratInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCarat();
                }
              }}
              placeholder="e.g. 1.05 or 0.5, 1.0, 1.5, 2.0"
              className="flex-1 min-w-0 px-3.5 py-2 text-xs bg-white border border-stone-200/90 rounded-xl focus:outline-hidden focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 font-semibold text-stone-800 placeholder-stone-400"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleAddCarat()}
              style={{ backgroundColor: themePrimary }}
              className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl hover:brightness-95 text-white text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 shrink-0"
              title="Add Carat Weight(s)"
            >
              <HiOutlinePlus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {/* Active Carat Weight Chips */}
        {caratWeights.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-stone-100">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              Configured Carats ({caratWeights.length}):
            </span>
            {caratWeights.map((w) => (
              <span
                key={w}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#fbf5ed] border border-[#e8d7be] text-[#8b6f4e] text-xs font-bold rounded-lg shadow-2xs"
              >
                <span>{formatCaratLabel(w)} ct</span>
                <button
                  type="button"
                  onClick={() => handleRemoveCarat(w)}
                  className="hover:text-rose-600 transition-colors cursor-pointer"
                  title={`Remove ${w} ct`}
                >
                  <HiOutlineX className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ─── Card 3: 3. Generated Stock Variants ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden">
        {/* Table Header & Bulk Toolbar */}
        <div className="p-4 sm:p-6 pb-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 sm:gap-4 border-b border-stone-100">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-2xs shrink-0">
              <HiOutlineSparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900 tracking-tight flex flex-wrap items-center gap-2">
                <span>3. Generated Stock Variants</span>
                <span className="px-2.5 py-0.5 text-xs bg-[#faf5ee] text-[#8b6f4e] border border-[#e8d7be] rounded-full font-semibold">
                  {variants.length} {variants.length === 1 ? 'Variant' : 'Variants'}
                </span>
                {isValidating && (
                  <span className="text-[11px] text-stone-400 font-normal animate-pulse">
                    Checking inventory...
                  </span>
                )}
              </h3>
            </div>
          </div>

          {/* Bulk Controls */}
          {variants.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {/* Bulk Rate Apply */}
              <div className="flex items-center gap-1.5 bg-stone-50 p-1 rounded-xl border border-stone-200/80">
                <span className="text-[10.5px] font-bold text-stone-500 pl-2 whitespace-nowrap">
                  SET RATE / CT:
                </span>
                <div className="relative w-28">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">₹</span>
                  <input
                    type="number"
                    placeholder="45000"
                    value={bulkRate}
                    onChange={(e) => setBulkRate(e.target.value)}
                    className="w-full pl-6 pr-2 py-1 text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#8b6f4e] font-semibold text-stone-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyBulkRate}
                  style={{ backgroundColor: themePrimary }}
                  className="px-3 py-1 hover:brightness-95 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0"
                >
                  Apply All
                </button>
              </div>

              {/* Re-sync Matrix */}
              {matchingMatrixRules.length > 0 && (
                <button
                  type="button"
                  onClick={handleResyncMatrixRates}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  title="Reset variant rates to matching Price Master rules"
                >
                  <HiOutlineRefresh className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Sync Matrix</span>
                </button>
              )}

              {/* Bulk Status */}
              <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5">
                <button
                  type="button"
                  onClick={() => handleBulkStatusChange('approved')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    variants.every((v) => v.status === 'approved')
                      ? 'bg-white text-emerald-700 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-700'
                  }`}
                >
                  Approve All
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkStatusChange('draft')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    variants.every((v) => v.status === 'draft')
                      ? 'bg-white text-stone-800 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-700'
                  }`}
                >
                  All Draft
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary Strip when variants exist */}
        {variants.length > 0 && (
          <div className="px-4 sm:px-6 py-2.5 bg-stone-50/60 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-stone-500">
                Total Carats: <strong className="text-stone-900">{summaryStats.totalCarats.toFixed(2)} ct</strong>
              </span>
              <span className="text-stone-500">
                Total Stock Value: <strong className="text-stone-900">₹ {formatINR(summaryStats.totalValue)}</strong>
              </span>
              <span className="text-stone-500">
                Batch Split:{' '}
                <strong className="text-emerald-700">{summaryStats.newCount} New</strong>
                {summaryStats.existingCount > 0 && (
                  <>
                    {' · '}
                    <strong className="text-blue-700">{summaryStats.existingCount} Update</strong>
                  </>
                )}
              </span>
            </div>

            {summaryStats.hasDuplicateSkus && (
              <span className="inline-flex items-center gap-1.5 text-rose-600 font-semibold">
                <HiOutlineExclamationCircle className="w-4 h-4" />
                <span>Duplicate SKU detected — make every SKU unique before publishing</span>
              </span>
            )}
          </div>
        )}

        {/* Variants List or Actionable Empty State */}
        <div className="p-3 sm:p-6 pt-3 overflow-x-auto">
          {variants.length === 0 ? (
            <div className="py-12 sm:py-14 text-center space-y-4">
              <div className="w-12 h-12 bg-[#faf5ee] border border-[#e8d7be] text-[#8b6f4e] rounded-2xl flex items-center justify-center mx-auto">
                <IoDiamondOutline className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-stone-800 font-bold text-sm">No diamond variants generated yet</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addCaratWeights(STARTER_CARATS)}
                  disabled={loadingLookups || !selectedType || !selectedShape || !selectedColor || !selectedClarity}
                  style={{ backgroundColor: themePrimary }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs hover:brightness-95 transition-all cursor-pointer disabled:opacity-50"
                >
                  <HiOutlineSparkles className="w-3.5 h-3.5" />
                  <span>Quick Fill Starter Carats (0.50, 1.00, 1.50, 2.00 ct)</span>
                </button>
              </div>
            </div>
          ) : (
            <table className="w-full text-left border-separate border-spacing-y-2">
              <thead>
                <tr className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  <th className="w-12 pb-1 text-center whitespace-nowrap">SR NO</th>
                  <th className="pb-1 w-16 text-center">IMAGE</th>
                  <th className="pb-1 min-w-[210px]">SKU (DETERMINISTIC)</th>
                  <th className="pb-1 min-w-[230px]">DIAMOND TITLE</th>
                  <th className="pb-1 w-24 text-center">CARAT</th>
                  <th className="pb-1 min-w-[140px]">RATE / CT (₹)</th>
                  <th className="pb-1 min-w-[135px]">TOTAL PRICE (₹)</th>
                  <th className="pb-1 w-28 text-center">INVENTORY</th>
                  <th className="pb-1 w-20 text-center">STATUS</th>
                  <th className="pb-1 w-14 text-right pr-2">ACTION</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v, index) => {
                  const displayImg = v.image?.url || globalImage;
                  const normalizedSku = String(v.sku || '').trim().toUpperCase();
                  const isDupSku = normalizedSku && summaryStats.duplicateSkus.has(normalizedSku);
                  return (
                    <tr
                      key={v.id}
                      className={`group transition-colors ${
                        v.isSaved
                          ? 'bg-blue-50/25 hover:bg-blue-50/45'
                          : 'hover:bg-stone-50/70'
                      }`}
                    >
                      {/* # */}
                      <td className="text-center align-middle">
                        <SrNoBadge value={index + 1} />
                      </td>

                      {/* Image */}
                      <td className="text-center align-middle px-1">
                        <input
                          type="file"
                          className="hidden"
                          ref={(el) => (rowFileInputRefs.current[v.id] = el)}
                          onChange={(e) => handleRowImageUpload(v.id, e)}
                        />
                        <div className="relative inline-block group/img">
                          {displayImg ? (
                            <div className="w-9 h-9 rounded-lg overflow-hidden border border-stone-200 mx-auto shadow-2xs">
                              <MediaAssetPreview
                                url={getMediaUrl(displayImg)}
                                alt={v.title}
                                mode="thumb"
                                className="w-9 h-9 object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-stone-100 border border-dashed border-stone-300 flex items-center justify-center text-stone-400 mx-auto">
                              <HiOutlinePhotograph className="w-4 h-4" />
                            </div>
                          )}

                          <button
                            type="button"
                            data-upload-trigger="true"
                            onClick={() => rowFileInputRefs.current[v.id]?.click()}
                            disabled={uploadingRowId === v.id}
                            className="absolute inset-0 bg-black/60 rounded-lg text-white opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                            title="Upload Custom Stone Image"
                          >
                            {uploadingRowId === v.id ? (
                              <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <HiOutlineCloudUpload className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="align-middle px-2">
                        <input
                          type="text"
                          value={v.sku}
                          onChange={(e) => handleUpdateVariant(v.id, 'sku', e.target.value)}
                          className={`w-full px-3 py-1.5 text-xs bg-white border rounded-xl font-mono text-stone-800 focus:outline-hidden ${
                            isDupSku
                              ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                              : 'border-stone-200/90 focus:border-[#8b6f4e]'
                          }`}
                        />
                      </td>

                      {/* Title */}
                      <td className="align-middle px-2">
                        <input
                          type="text"
                          value={v.title}
                          onChange={(e) => handleUpdateVariant(v.id, 'title', e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-stone-200/90 rounded-xl font-medium text-stone-800 focus:outline-hidden focus:border-[#8b6f4e]"
                        />
                      </td>

                      {/* Carat */}
                      <td className="text-center align-middle px-2">
                        <span className="inline-block px-2.5 py-1 text-xs font-bold bg-[#fbf5ed] text-[#8b6f4e] border border-[#e8d7be] rounded-lg whitespace-nowrap">
                          {formatCaratLabel(v.carat)} ct
                        </span>
                      </td>

                      {/* Rate / ct */}
                      <td className="align-middle px-2">
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">₹</span>
                          <input
                            type="number"
                            min="0"
                            value={v.rate}
                            onChange={(e) => handleUpdateVariant(v.id, 'rate', e.target.value)}
                            className="w-full pl-6 pr-14 py-1.5 text-xs bg-white border border-stone-200/90 rounded-xl font-semibold text-stone-800 focus:outline-hidden focus:border-[#8b6f4e]"
                          />
                          <span
                            className={`absolute right-1.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              v.isMatrixPriced
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-stone-100 text-stone-500'
                            }`}
                            title={v.isMatrixPriced ? 'Auto-filled from Price Master' : 'Manual rate'}
                          >
                            {v.isMatrixPriced ? 'Matrix' : 'Manual'}
                          </span>
                        </div>
                      </td>

                      {/* Total Price */}
                      <td className="align-middle px-2">
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">₹</span>
                          <input
                            type="number"
                            min="0"
                            value={v.price}
                            onChange={(e) => handleUpdateVariant(v.id, 'price', e.target.value)}
                            className="w-full pl-6 pr-2.5 py-1.5 text-xs bg-white border border-stone-200/90 rounded-xl font-bold text-stone-900 focus:outline-hidden focus:border-[#8b6f4e]"
                          />
                        </div>
                      </td>

                      {/* Inventory Validation Status */}
                      <td className="text-center align-middle px-2">
                        {v.isSaved ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                            Update Existing
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                            New Stone
                          </span>
                        )}
                      </td>

                      {/* Status Toggle */}
                      <td className="text-center align-middle px-2">
                        <ToggleSwitch
                          checked={v.status === 'approved'}
                          onChange={() =>
                            handleUpdateVariant(v.id, 'status', v.status === 'approved' ? 'draft' : 'approved')
                          }
                          size="sm"
                          ariaLabel={`Set variant ${v.status === 'approved' ? 'draft' : 'approved'}`}
                        />
                      </td>

                      {/* Action */}
                      <td className="text-right align-middle pr-2">
                        <DeleteActionButton
                          onClick={() => handleRemoveVariant(v.id)}
                          title="Remove Variant"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
