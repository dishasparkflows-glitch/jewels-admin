import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineDocumentText,
  HiOutlineLibrary,
  HiOutlineUser,
  HiOutlineClipboardList,
  HiOutlineSparkles,
  HiOutlineRefresh,
  HiOutlineShoppingBag,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Dropdown from '../common/Dropdown';
import DatePicker, { formatDateToISO } from '../common/DatePicker';
import ProductPickerModal from '../common/ProductPickerModal';
import { invoicesAPI, ordersAPI, productsAPI, usersAPI } from '../../api/services';
import { formatCurrency } from '../../utils/formatters';

const round2 = (num) => Math.round(((Number(num) || 0) + Number.EPSILON) * 100) / 100;

const INVOICE_TYPE_OPTIONS = [
  { value: 'tax_invoice', label: 'Tax Invoice' },
  { value: 'proforma', label: 'Proforma Invoice' },
  { value: 'retail_invoice', label: 'Retail Invoice' },
];

const INVOICE_STATUS_OPTIONS = [
  { value: 'issued', label: 'Issued' },
  { value: 'draft', label: 'Draft' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: 'bank_transfer', label: 'Bank Transfer (NEFT/RTGS/IMPS)' },
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'online', label: 'Online Gateway' },
  { value: 'cod', label: 'Cash On Delivery' },
  { value: 'other', label: 'Other' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partially_paid', label: 'Partially Paid' },
  { value: 'paid', label: 'Paid' },
];

function extractThumb(product) {
  if (!product) return '';
  if (product.image?.url) return product.image.url;
  if (Array.isArray(product.images)) {
    const img = product.images.find((i) => i?.url);
    if (img?.url) return img.url;
  }
  if (Array.isArray(product.ornate?.ornateImages)) {
    const img = product.ornate.ornateImages.find((i) => i?.url);
    if (img?.url) return img.url;
  }
  if (Array.isArray(product.colorImages)) {
    for (const ci of product.colorImages) {
      const img = Array.isArray(ci.images)
        ? ci.images.find((i) => i?.url && i.mediaType !== 'video')
        : null;
      if (img?.url) return img.url;
    }
  }
  return '';
}

function buildBreakupFromVariant(variant = {}, product = {}) {
  const metalWeight = Number(variant.metalWeight ?? product.specifications?.metalWeight ?? 0);
  const metalRate = Number(variant.metalRate ?? 0);
  const metalCost = round2(variant.metalCost ?? metalWeight * metalRate);

  const centerDiamondWeight = Number(variant.centerDiamondWeight ?? 0);
  const centerDiamondCost = round2(variant.centerDiamondCost ?? 0);
  const centerDiamondRate = round2(
    variant.centerDiamondRate ??
      (centerDiamondWeight > 0 && centerDiamondCost > 0
        ? centerDiamondCost / centerDiamondWeight
        : 0)
  );

  const colorStoneWeight = Number(variant.colorStoneWeight ?? 0);
  const colorStoneRate = Number(variant.colorStoneRate ?? 0);
  const colorStoneCost = round2(variant.colorStoneCost ?? 0);

  const sideDiamondWeight = Number(variant.sideDiamondWeight ?? 0);
  const sideDiamondCost = round2(variant.sideDiamondCost ?? 0);
  const sideDiamondRate = round2(
    sideDiamondWeight > 0 && sideDiamondCost > 0 ? sideDiamondCost / sideDiamondWeight : 0
  );

  const sideColorStoneWeight = Number(variant.sideColorStoneWeight ?? 0);
  const sideColorStoneRate = Number(variant.sideColorStoneRate ?? 0);
  const sideColorStoneCost = round2(variant.sideColorStoneCost ?? 0);

  const labourCharge = round2(variant.labourCharge ?? variant.computedMakingCharge ?? 0);
  const certificateCharge = round2(product.pricing?.certificateCharge ?? 0);
  const otherAmount = 0;

  const subtotal = round2(
    metalCost +
      centerDiamondCost +
      colorStoneCost +
      sideDiamondCost +
      sideColorStoneCost +
      labourCharge +
      certificateCharge +
      otherAmount
  );
  const gstPercentage = Number(product.pricing?.gstPercentage ?? 3);
  const gstAmount = round2((subtotal * gstPercentage) / 100);
  const unitFinalPrice = round2(subtotal + gstAmount);

  return {
    metalWeight,
    metalRate,
    metalCost,
    centerDiamondWeight,
    centerDiamondRate,
    centerDiamondCost,
    colorStoneWeight,
    colorStoneRate,
    colorStoneCost,
    sideDiamondWeight,
    sideDiamondRate,
    sideDiamondCost,
    sideColorStoneWeight,
    sideColorStoneRate,
    sideColorStoneCost,
    labourCharge,
    certificateCharge,
    otherAmount,
    subtotal,
    gstPercentage,
    gstAmount,
    unitFinalPrice,
  };
}

function recalculateGoldBreakup(raw = {}) {
  const metalCost = round2(raw.metalCost ?? 0);
  const centerDiamondCost = round2(raw.centerDiamondCost ?? 0);
  const colorStoneCost = round2(raw.colorStoneCost ?? 0);
  const sideDiamondCost = round2(raw.sideDiamondCost ?? 0);
  const sideColorStoneCost = round2(raw.sideColorStoneCost ?? 0);
  const labourCharge = round2(raw.labourCharge ?? 0);
  const certificateCharge = round2(raw.certificateCharge ?? 0);
  const otherAmount = round2(raw.otherAmount ?? 0);

  const subtotal = round2(
    metalCost +
      centerDiamondCost +
      colorStoneCost +
      sideDiamondCost +
      sideColorStoneCost +
      labourCharge +
      certificateCharge +
      otherAmount
  );
  const gstPercentage = round2(raw.gstPercentage ?? 3);
  const gstAmount = round2((subtotal * gstPercentage) / 100);
  const unitFinalPrice = round2(subtotal + gstAmount);

  return {
    ...raw,
    subtotal,
    gstPercentage,
    gstAmount,
    unitFinalPrice,
  };
}

function buildInvoiceItemFromProduct(product, preferredVariantId = null) {
  const isOrnate = Boolean(product.isOrnate);
  const rawType = String(product.productType || 'gold').toLowerCase();
  const productType = isOrnate
    ? 'silver'
    : (['gold', 'silver', 'diamond'].includes(rawType) ? rawType : 'gold');

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const selectedVariant =
    variants.find((v) => String(v._id) === String(preferredVariantId)) || variants[0] || null;

  const baseTitle = product.basicInfo?.title || 'Jewellery Item';
  const baseSku = selectedVariant?.sku || product.basicInfo?.sku || '';
  const imageUrl = extractThumb(product);

  if (productType === 'silver') {
    const mrp = round2(product.pricing?.mrp ?? product.pricing?.salePrice ?? 0);
    return {
      key: `${product._id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product._id,
      variantId: null,
      productType: 'silver',
      isOrnate,
      title: baseTitle,
      sku: baseSku,
      hsnCode: '7113',
      imageUrl,
      variantLabel: '',
      size: '',
      quantity: 1,
      showPriceBreakup: false,
      mrp,
      unitPrice: mrp,
      gstPercentage: 0,
      gstAmount: 0,
      lineTotal: mrp,
      variants: [],
    };
  }

  if (productType === 'gold') {
    const priceBreakup = buildBreakupFromVariant(selectedVariant || {}, product);
    return {
      key: `${product._id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product._id,
      variantId: selectedVariant?._id || null,
      productType: 'gold',
      isOrnate: false,
      title: baseTitle,
      sku: baseSku,
      hsnCode: '7113',
      imageUrl,
      variantLabel: selectedVariant?.combination || '',
      size: '',
      quantity: 1,
      showPriceBreakup: true,
      priceBreakup,
      mrp: priceBreakup.unitFinalPrice,
      unitPrice: priceBreakup.subtotal,
      gstPercentage: priceBreakup.gstPercentage,
      gstAmount: priceBreakup.gstAmount,
      lineTotal: priceBreakup.unitFinalPrice,
      variants,
      productPricingMeta: product.pricing || {},
      productSpecsMeta: product.specifications || {},
    };
  }

  // Diamond
  const unitPrice = round2(product.pricing?.salePrice ?? product.price ?? 0);
  const gstPercentage = Number(product.pricing?.gstPercentage ?? 3);
  const gstAmount = round2((unitPrice * gstPercentage) / 100);
  return {
    key: `${product._id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: product._id,
    variantId: null,
    productType: 'diamond',
    isOrnate: false,
    title: baseTitle,
    sku: baseSku,
    hsnCode: '7102',
    imageUrl,
    variantLabel: product.carat ? `${product.carat} ct` : '',
    size: '',
    quantity: 1,
    showPriceBreakup: false,
    mrp: unitPrice,
    unitPrice,
    gstPercentage,
    gstAmount,
    lineTotal: round2(unitPrice + gstAmount),
    variants: [],
  };
}

function matchOrderVariant(variants = [], orderItem = {}) {
  if (!Array.isArray(variants) || variants.length === 0) return null;
  const attrs = orderItem.selectedAttributes || {};
  const attrTokens = [
    attrs.diamondType,
    attrs.diamondColor,
    attrs.diamondClarity,
    attrs.metalPurity,
    attrs.caratWeight ? `${attrs.caratWeight}ct` : '',
  ]
    .filter(Boolean)
    .map((val) => String(val).trim().toLowerCase());

  if (attrTokens.length > 0) {
    const attrMatched = variants.find((v) => {
      const combo = String(v.combination || '').toLowerCase();
      const caratMatches =
        !attrs.caratWeight || Number(v.caratWeight || 0) === Number(attrs.caratWeight);
      return caratMatches && attrTokens.every((tok) => combo.includes(tok));
    });
    if (attrMatched) return attrMatched;
  }

  const orderPrice = Number(orderItem.price || 0);
  if (orderPrice > 0) {
    const priceMatched = variants.find(
      (v) => Math.abs(Number(v.price || 0) - orderPrice) < 1
    );
    if (priceMatched) return priceMatched;
  }

  if (orderItem.sku) {
    const skuMatched = variants.find((v) => v.sku === orderItem.sku);
    if (skuMatched) return skuMatched;
  }

  return variants[0] || null;
}

function formatOrderAttributesLabel(orderItem = {}, matchedVariant = null) {
  const attrs = orderItem.selectedAttributes || {};
  const parts = [
    attrs.diamondType,
    attrs.diamondColor,
    attrs.diamondClarity,
    attrs.diamondShape,
    attrs.caratWeight ? `${attrs.caratWeight}ct` : '',
    attrs.metalPurity,
    attrs.metalColor,
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(' · ');
  return orderItem.selectedMetal || matchedVariant?.combination || '';
}

function buildInvoiceItemFromOrderItem(orderItem = {}, idx = 0) {
  const product = orderItem.refId && typeof orderItem.refId === 'object' ? orderItem.refId : {};
  const isOrnate = Boolean(product.isOrnate);
  const rawType = String(product.productType || 'gold').toLowerCase();
  const productType = isOrnate
    ? 'silver'
    : (['gold', 'silver', 'diamond'].includes(rawType) ? rawType : 'gold');

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const matchedVariant = matchOrderVariant(variants, orderItem);
  const variantLabel = formatOrderAttributesLabel(orderItem, matchedVariant);

  const qty = Math.max(1, Number(orderItem.quantity) || 1);
  const title = orderItem.title || product.basicInfo?.title || 'Jewellery Item';
  const sku = orderItem.sku || matchedVariant?.sku || product.basicInfo?.sku || '';
  const imageUrl = extractThumb(product);

  if (productType === 'silver') {
    const mrp = round2(orderItem.price ?? product.pricing?.mrp ?? product.pricing?.salePrice ?? 0);
    return {
      key: `ord-${product._id || idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product._id || null,
      variantId: null,
      productType: 'silver',
      isOrnate,
      title,
      sku,
      hsnCode: '7113',
      imageUrl,
      variantLabel,
      size: orderItem.selectedSize || '',
      quantity: qty,
      showPriceBreakup: false,
      mrp,
      unitPrice: mrp,
      gstPercentage: 0,
      gstAmount: 0,
      lineTotal: round2(mrp * qty),
      variants: [],
    };
  }

  if (productType === 'gold') {
    let priceBreakup;
    if (matchedVariant) {
      priceBreakup = buildBreakupFromVariant(matchedVariant, product);
    } else {
      const gstPercentage = Number(product.pricing?.gstPercentage ?? 3);
      const unitFinal = round2(orderItem.price || product.pricing?.salePrice || 0);
      const subtotal = round2(unitFinal / (1 + gstPercentage / 100));
      const gstAmount = round2(unitFinal - subtotal);
      priceBreakup = {
        metalWeight: Number(product.specifications?.metalWeight || 0),
        metalRate: 0,
        metalCost: subtotal,
        centerDiamondWeight: 0,
        centerDiamondRate: 0,
        centerDiamondCost: 0,
        colorStoneWeight: 0,
        colorStoneRate: 0,
        colorStoneCost: 0,
        sideDiamondWeight: 0,
        sideDiamondRate: 0,
        sideDiamondCost: 0,
        sideColorStoneWeight: 0,
        sideColorStoneRate: 0,
        sideColorStoneCost: 0,
        labourCharge: 0,
        certificateCharge: 0,
        otherAmount: 0,
        subtotal,
        gstPercentage,
        gstAmount,
        unitFinalPrice: unitFinal,
      };
    }

    return {
      key: `ord-${product._id || idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product._id || null,
      variantId: matchedVariant?._id || null,
      productType: 'gold',
      isOrnate: false,
      title,
      sku,
      hsnCode: '7113',
      imageUrl,
      variantLabel,
      size: orderItem.selectedSize || '',
      quantity: qty,
      showPriceBreakup: true,
      priceBreakup,
      mrp: priceBreakup.unitFinalPrice,
      unitPrice: priceBreakup.subtotal,
      gstPercentage: priceBreakup.gstPercentage,
      gstAmount: round2(priceBreakup.gstAmount * qty),
      lineTotal: round2(priceBreakup.unitFinalPrice * qty),
      variants: [],
      productPricingMeta: product.pricing || {},
      productSpecsMeta: product.specifications || {},
    };
  }

  // Diamond
  const unitPrice = round2(orderItem.price ?? product.pricing?.salePrice ?? product.price ?? 0);
  const gstPercentage = Number(product.pricing?.gstPercentage ?? 3);
  const lineTaxable = round2(unitPrice * qty);
  const gstAmount = round2((lineTaxable * gstPercentage) / 100);
  return {
    key: `ord-${product._id || idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: product._id || null,
    variantId: null,
    productType: 'diamond',
    isOrnate: false,
    title,
    sku,
    hsnCode: '7102',
    imageUrl,
    variantLabel: variantLabel || (product.carat ? `${product.carat} ct` : ''),
    size: orderItem.selectedSize || '',
    quantity: qty,
    showPriceBreakup: false,
    mrp: unitPrice,
    unitPrice,
    gstPercentage,
    gstAmount,
    lineTotal: round2(lineTaxable + gstAmount),
    variants: [],
  };
}

export default function InvoiceFormModal({ isOpen, onClose, editingInvoice, onSaved }) {
  const isEditing = Boolean(editingInvoice?._id);

  const [loadingDefaults, setLoadingDefaults] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [defaultTermsRef, setDefaultTermsRef] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [ordersLookup, setOrdersLookup] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectedOrderNumber, setSelectedOrderNumber] = useState('');

  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceType, setInvoiceType] = useState('tax_invoice');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('issued');

  const [seller, setSeller] = useState({
    companyName: '',
    gstNumber: '',
    panNumber: '',
    email: '',
    phone: '',
    address: '',
  });

  const [customer, setCustomer] = useState({
    userId: '',
    name: '',
    phone: '',
    email: '',
    gstNumber: '',
    billingAddress: '',
    shippingAddress: '',
  });

  const [bankDetails, setBankDetails] = useState({
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    branchName: '',
  });

  const [items, setItems] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [shipping, setShipping] = useState(0);

  const [payment, setPayment] = useState({
    method: 'bank_transfer',
    status: 'unpaid',
    paidAmount: 0,
    reference: '',
  });

  const [termsAndConditions, setTermsAndConditions] = useState('');
  const [notes, setNotes] = useState('');
  const termsTextareaRef = useRef(null);

  useEffect(() => {
    const el = termsTextareaRef.current;
    if (!el || !isOpen || loadingDefaults) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 84)}px`;
  }, [termsAndConditions, isOpen, loadingDefaults]);

  // Load customers & orders lookup lists for quick selection
  useEffect(() => {
    if (!isOpen) return;
    usersAPI
      .getAll({ role: 'user', limit: 100 })
      .then((res) => {
        const list = res?.data?.data;
        setCustomers(Array.isArray(list) ? list : []);
      })
      .catch(() => setCustomers([]));

    setLoadingOrders(true);
    ordersAPI
      .getLookup({ limit: 50 })
      .then((res) => {
        const list = res?.data?.data?.items;
        setOrdersLookup(Array.isArray(list) ? list : []);
      })
      .catch(() => setOrdersLookup([]))
      .finally(() => setLoadingOrders(false));
  }, [isOpen]);

  // Initialize form for Create vs Edit
  useEffect(() => {
    if (!isOpen) return;

    if (editingInvoice?._id) {
      setSelectedOrderId(editingInvoice.orderId || '');
      setSelectedOrderNumber(editingInvoice.orderNumber || '');
      setInvoiceNumber(editingInvoice.invoiceNumber || '');
      setInvoiceType(editingInvoice.invoiceType || 'tax_invoice');
      setInvoiceDate(formatDateToISO(editingInvoice.invoiceDate || new Date()));
      setDueDate(formatDateToISO(editingInvoice.dueDate));
      setStatus(editingInvoice.status || 'issued');
      setSeller({
        companyName: editingInvoice.seller?.companyName || '',
        gstNumber: editingInvoice.seller?.gstNumber || '',
        panNumber: editingInvoice.seller?.panNumber || '',
        email: editingInvoice.seller?.email || '',
        phone: editingInvoice.seller?.phone || '',
        address: editingInvoice.seller?.address || '',
      });
      setSelectedCustomerId(editingInvoice.customer?.userId || '');
      setCustomer({
        userId: editingInvoice.customer?.userId || '',
        name: editingInvoice.customer?.name || '',
        phone: editingInvoice.customer?.phone || '',
        email: editingInvoice.customer?.email || '',
        gstNumber: editingInvoice.customer?.gstNumber || '',
        billingAddress: editingInvoice.customer?.billingAddress || '',
        shippingAddress: editingInvoice.customer?.shippingAddress || '',
      });
      setBankDetails({
        accountHolderName: editingInvoice.bankDetails?.accountHolderName || '',
        bankName: editingInvoice.bankDetails?.bankName || '',
        accountNumber: editingInvoice.bankDetails?.accountNumber || '',
        ifscCode: editingInvoice.bankDetails?.ifscCode || '',
        branchName: editingInvoice.bankDetails?.branchName || '',
      });
      setItems(
        (editingInvoice.items || []).map((it, idx) => ({
          ...it,
          key: it._id || `${idx}-${Date.now()}`,
          variants: [],
        }))
      );
      setDiscount(Number(editingInvoice.pricing?.discount || 0));
      setShipping(Number(editingInvoice.pricing?.shipping || 0));
      setPayment({
        method: editingInvoice.payment?.method || 'bank_transfer',
        status: editingInvoice.payment?.status || 'unpaid',
        paidAmount: Number(editingInvoice.payment?.paidAmount || 0),
        reference: editingInvoice.payment?.reference || '',
      });
      setTermsAndConditions(editingInvoice.termsAndConditions || '');
      setNotes(editingInvoice.notes || '');
      return;
    }

    // Create Mode: Fetch defaults from backend (Settings GST, Bank Details, Terms, Next Invoice #)
    setLoadingDefaults(true);
    setSelectedCustomerId('');
    setSelectedOrderId('');
    setSelectedOrderNumber('');
    setCustomer({
      userId: '',
      name: '',
      phone: '',
      email: '',
      gstNumber: '',
      billingAddress: '',
      shippingAddress: '',
    });
    setItems([]);
    setDiscount(0);
    setShipping(0);
    setPayment({
      method: 'bank_transfer',
      status: 'unpaid',
      paidAmount: 0,
      reference: '',
    });
    setNotes('');
    setInvoiceType('tax_invoice');
    setStatus('issued');
    setInvoiceDate(formatDateToISO(new Date()));
    setDueDate('');

    invoicesAPI
      .getDefaults()
      .then((res) => {
        const d = res?.data?.data || {};
        setInvoiceNumber(d.nextInvoiceNumber || '');
        setSeller({
          companyName: d.seller?.companyName || '',
          gstNumber: d.seller?.gstNumber || '',
          panNumber: d.seller?.panNumber || '',
          email: d.seller?.email || '',
          phone: d.seller?.phone || '',
          address: d.seller?.address || '',
        });
        setBankDetails({
          accountHolderName: d.bankDetails?.accountHolderName || '',
          bankName: d.bankDetails?.bankName || '',
          accountNumber: d.bankDetails?.accountNumber || '',
          ifscCode: d.bankDetails?.ifscCode || '',
          branchName: d.bankDetails?.branchName || '',
        });
        setDefaultTermsRef(d.defaultTerms || '');
        setTermsAndConditions(d.defaultTerms || '');
      })
      .catch(() => {
        toast.error('Could not load invoice defaults');
      })
      .finally(() => setLoadingDefaults(false));
  }, [isOpen, editingInvoice]);

  const orderOptions = useMemo(() => {
    const base = [{ value: '', label: 'Custom Invoice (No Linked Order)' }];
    const mapped = ordersLookup.map((ord) => ({
      value: String(ord._id),
      label: `${ord.orderNumber} — ${ord.customerName} (${formatCurrency(ord.pricing?.total || 0)})`,
    }));
    return [...base, ...mapped];
  }, [ordersLookup]);

  const handleSelectOrder = async (orderId) => {
    setSelectedOrderId(orderId || '');
    if (!orderId) {
      setSelectedOrderNumber('');
      return;
    }

    let orderDoc = ordersLookup.find((o) => String(o._id) === String(orderId)) || null;
    try {
      const detailRes = await ordersAPI.getLookup({ id: orderId });
      if (detailRes?.data?.data?._id) {
        orderDoc = detailRes.data.data;
      }
    } catch {
      // Keep lookup entry if detail call fails
    }

    if (!orderDoc) return;

    setSelectedOrderNumber(orderDoc.orderNumber || '');

    const addr = orderDoc.shippingAddress || {};
    const formattedAddress = [
      addr.addressLine,
      addr.apartment,
      addr.city,
      addr.state,
      addr.postalCode,
      addr.country,
    ]
      .filter(Boolean)
      .join(', ');

    const custName = (
      addr.fullName ||
      [orderDoc.customer?.firstName, orderDoc.customer?.lastName].filter(Boolean).join(' ').trim() ||
      [addr.firstName, addr.lastName].filter(Boolean).join(' ').trim() ||
      orderDoc.customerName ||
      ''
    ).trim();

    const phone = orderDoc.customer?.phone || addr.phone || orderDoc.customerPhone || '';
    const email = orderDoc.customer?.email || addr.email || orderDoc.customerEmail || '';
    const linkedUserId = orderDoc.userId?._id || orderDoc.userId || '';

    setSelectedCustomerId(linkedUserId ? String(linkedUserId) : '');
    setCustomer({
      userId: linkedUserId ? String(linkedUserId) : '',
      name: custName,
      phone,
      email,
      gstNumber: '',
      billingAddress: formattedAddress,
      shippingAddress: formattedAddress,
    });

    const mappedItems = (Array.isArray(orderDoc.items) ? orderDoc.items : []).map((it, idx) =>
      buildInvoiceItemFromOrderItem(it, idx)
    );
    if (mappedItems.length > 0) {
      setItems(mappedItems);
    }

    setDiscount(Number(orderDoc.pricing?.discount || 0));
    setShipping(Number(orderDoc.pricing?.shipping || 0));

    const ordPayStatus = orderDoc.payment?.status;
    const mappedPayStatus =
      ordPayStatus === 'paid'
        ? 'paid'
        : ordPayStatus === 'partially_paid'
        ? 'partially_paid'
        : 'unpaid';
    const mappedPayMethod = orderDoc.payment?.method === 'cod' ? 'cod' : 'online';

    setPayment({
      method: mappedPayMethod,
      status: mappedPayStatus,
      paidAmount: Number(orderDoc.pricing?.paidAmount || 0),
      reference: orderDoc.payment?.transactionId || '',
    });
    if (mappedPayStatus === 'paid') {
      setStatus('paid');
    }

    toast.success(`Loaded order ${orderDoc.orderNumber} into invoice`);
  };

  const customerOptions = useMemo(() => {
    const base = [{ value: '', label: 'Walk-in / Enter Customer Manually' }];
    const mapped = customers.map((u) => {
      const fullName = [u.profile?.firstName, u.profile?.lastName].filter(Boolean).join(' ').trim();
      const contact = u.profile?.phone || u.auth?.email || '';
      return {
        value: String(u._id),
        label: contact ? `${fullName || u.auth?.email} (${contact})` : (fullName || u.auth?.email),
      };
    });
    return [...base, ...mapped];
  }, [customers]);

  const handleSelectCustomer = async (userId) => {
    setSelectedCustomerId(userId || '');
    if (!userId) {
      setCustomer((prev) => ({ ...prev, userId: '' }));
      return;
    }
    const found = customers.find((u) => String(u._id) === String(userId));
    if (!found) return;

    const fullName = [found.profile?.firstName, found.profile?.lastName].filter(Boolean).join(' ').trim();
    const phone = found.profile?.phone
      ? `${found.profile?.countryCode || '+91'} ${found.profile.phone}`.trim()
      : '';
    let addressText = found.profile?.location || '';

    try {
      const detailRes = await usersAPI.getById(userId);
      const userDetail = detailRes?.data?.data;
      const addrList = userDetail?.addressesList || [];
      const defaultAddr = addrList.find((a) => a.isDefault) || addrList[0];
      if (defaultAddr) {
        addressText = [
          defaultAddr.addressLine,
          defaultAddr.apartment,
          defaultAddr.city,
          defaultAddr.state,
          defaultAddr.postalCode,
          defaultAddr.country,
        ]
          .filter(Boolean)
          .join(', ');
      }
    } catch {
      // Keep profile location when no dedicated address is present
    }

    setCustomer((prev) => ({
      ...prev,
      userId,
      name: fullName || prev.name,
      phone: phone || prev.phone,
      email: found.auth?.email || prev.email,
      billingAddress: addressText || prev.billingAddress,
      shippingAddress: addressText || prev.shippingAddress,
    }));
  };

  // Add selected products from ProductPickerModal (fetch full admin doc for variants/breakup)
  const handleProductsPicked = useCallback(async (selectedList = []) => {
    if (!Array.isArray(selectedList) || selectedList.length === 0) return;

    setLoadingProducts(true);
    try {
      const loaded = await Promise.all(
        selectedList.map(async (item) => {
          const prodId = item?._id || item?.id || item?.productId;
          if (!prodId) return null;
          const res = await productsAPI.getById(prodId, { mode: 'admin' });
          return res?.data?.data || null;
        })
      );

      const newItems = loaded.filter(Boolean).map((prod) => buildInvoiceItemFromProduct(prod));
      setItems((prev) => [...prev, ...newItems]);
      if (newItems.length > 0) {
        toast.success(`${newItems.length} product(s) added to invoice`);
      }
    } catch (err) {
      console.error('Failed to load selected products for invoice:', err);
      toast.error('Failed to load full product pricing details');
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const handleItemQuantityChange = (itemKey, nextQtyRaw) => {
    const qty = Math.max(1, parseInt(nextQtyRaw, 10) || 1);
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== itemKey) return item;
        if (item.productType === 'silver') {
          const mrp = round2(item.mrp ?? item.unitPrice ?? 0);
          return { ...item, quantity: qty, gstAmount: 0, lineTotal: round2(mrp * qty) };
        }
        if (item.productType === 'gold' && item.priceBreakup) {
          const unitGst = Number(item.priceBreakup.gstAmount || 0);
          const unitFinal = Number(item.priceBreakup.unitFinalPrice || 0);
          return {
            ...item,
            quantity: qty,
            gstAmount: round2(unitGst * qty),
            lineTotal: round2(unitFinal * qty),
          };
        }
        const unitPrice = Number(item.unitPrice || 0);
        const gstPct = Number(item.gstPercentage || 0);
        const lineTaxable = round2(unitPrice * qty);
        const lineGst = round2((lineTaxable * gstPct) / 100);
        return {
          ...item,
          quantity: qty,
          gstAmount: lineGst,
          lineTotal: round2(lineTaxable + lineGst),
        };
      })
    );
  };

  const handleGoldBreakupFieldChange = (itemKey, field, rawValue) => {
    const val = Number(rawValue) || 0;
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== itemKey) return item;
        const nextBreakupRaw = { ...(item.priceBreakup || {}), [field]: val };
        if (field === 'metalWeight' || field === 'metalRate') {
          nextBreakupRaw.metalCost = round2(
            Number(nextBreakupRaw.metalWeight || 0) * Number(nextBreakupRaw.metalRate || 0)
          );
        }
        const nextBreakup = recalculateGoldBreakup(nextBreakupRaw);
        const qty = Number(item.quantity || 1);
        return {
          ...item,
          priceBreakup: nextBreakup,
          mrp: nextBreakup.unitFinalPrice,
          unitPrice: nextBreakup.subtotal,
          gstPercentage: nextBreakup.gstPercentage,
          gstAmount: round2(nextBreakup.gstAmount * qty),
          lineTotal: round2(nextBreakup.unitFinalPrice * qty),
        };
      })
    );
  };

  const handleSilverMrpChange = (itemKey, rawMrp) => {
    const mrp = Math.max(0, Number(rawMrp) || 0);
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== itemKey) return item;
        const qty = Number(item.quantity || 1);
        return {
          ...item,
          mrp,
          unitPrice: mrp,
          gstPercentage: 0,
          gstAmount: 0,
          lineTotal: round2(mrp * qty),
        };
      })
    );
  };

  const handleItemFieldChange = (itemKey, field, val) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== itemKey) return item;
        const updated = { ...item, [field]: val };
        if (item.productType === 'diamond' && (field === 'unitPrice' || field === 'gstPercentage')) {
          const qty = Number(updated.quantity || 1);
          const lineTaxable = round2(Number(updated.unitPrice || 0) * qty);
          const lineGst = round2((lineTaxable * Number(updated.gstPercentage || 0)) / 100);
          updated.gstAmount = lineGst;
          updated.lineTotal = round2(lineTaxable + lineGst);
        }
        return updated;
      })
    );
  };

  const handleRemoveItem = (itemKey) => {
    setItems((prev) => prev.filter((item) => item.key !== itemKey));
  };

  const totals = useMemo(() => {
    let goldTaxableSubtotal = 0;
    let silverMrpSubtotal = 0;
    let diamondSubtotal = 0;
    let gstTotal = 0;

    items.forEach((item) => {
      const qty = Number(item.quantity || 1);
      if (item.productType === 'silver') {
        silverMrpSubtotal = round2(silverMrpSubtotal + round2((item.mrp ?? item.unitPrice ?? 0) * qty));
      } else if (item.productType === 'gold') {
        goldTaxableSubtotal = round2(goldTaxableSubtotal + round2((item.unitPrice || 0) * qty));
        gstTotal = round2(gstTotal + Number(item.gstAmount || 0));
      } else {
        diamondSubtotal = round2(diamondSubtotal + round2((item.unitPrice || 0) * qty));
        gstTotal = round2(gstTotal + Number(item.gstAmount || 0));
      }
    });

    const subtotal = round2(goldTaxableSubtotal + silverMrpSubtotal + diamondSubtotal);
    const disc = round2(Math.max(0, Number(discount || 0)));
    const ship = round2(Math.max(0, Number(shipping || 0)));
    const grandTotal = round2(Math.max(0, subtotal - disc + gstTotal + ship));

    return {
      goldTaxableSubtotal,
      silverMrpSubtotal,
      diamondSubtotal,
      subtotal,
      discount: disc,
      shipping: ship,
      gstTotal,
      grandTotal,
    };
  }, [items, discount, shipping]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customer.name.trim()) {
      toast.error('Customer name is required');
      return;
    }
    if (items.length === 0) {
      toast.error('Please add at least one product to the invoice');
      return;
    }

    const payload = {
      invoiceNumber: invoiceNumber.trim() || undefined,
      orderId: selectedOrderId || null,
      orderNumber: selectedOrderNumber || '',
      invoiceType,
      invoiceDate: invoiceDate || undefined,
      dueDate: dueDate || null,
      status,
      seller,
      customer: {
        ...customer,
        userId: customer.userId || null,
      },
      bankDetails,
      items: items.map((it) => ({
        productId: it.productId || null,
        variantId: it.variantId || null,
        productType: it.productType,
        isOrnate: Boolean(it.isOrnate),
        title: it.title,
        sku: it.sku,
        hsnCode: it.hsnCode,
        imageUrl: it.imageUrl,
        variantLabel: it.variantLabel,
        size: it.size,
        quantity: Number(it.quantity || 1),
        ...(it.productType === 'gold'
          ? { priceBreakup: it.priceBreakup }
          : it.productType === 'silver'
          ? { mrp: Number(it.mrp ?? it.unitPrice ?? 0) }
          : { unitPrice: Number(it.unitPrice || 0), gstPercentage: Number(it.gstPercentage ?? 3) }),
      })),
      pricing: {
        discount: Number(discount || 0),
        shipping: Number(shipping || 0),
      },
      payment,
      termsAndConditions,
      notes,
    };

    try {
      setSubmitting(true);
      if (isEditing) {
        await invoicesAPI.update(editingInvoice._id, payload);
        toast.success('Invoice updated successfully');
      } else {
        await invoicesAPI.create(payload);
        toast.success('Invoice created successfully');
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save invoice');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isEditing ? `Edit Invoice — ${editingInvoice.invoiceNumber}` : 'Create Product Invoice'}
        subtitle="Configure GST details, customer info, Gold price breakup / Silver MRP items, Bank details, and Terms & Conditions."
        maxWidth="max-w-6xl"
        className="p-4 sm:p-6"
      >
        {loadingDefaults ? (
          <div className="py-16 text-center text-xs font-semibold text-stone-500">
            Loading business GST, bank details, and invoice defaults...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 overflow-y-auto pr-1 flex-1">
            {/* 0. Import From Order (Order Lookup) */}
            <div className="rounded-2xl border border-[#e5d8c5] bg-[#faf5ec] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white border border-[#e5d8c5] flex items-center justify-center shrink-0 text-[#8b6f4e]">
                  <HiOutlineShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-stone-900">Select Order (Order Lookup)</p>
                  <p className="text-[11px] text-stone-500">
                    {loadingOrders
                      ? 'Loading orders...'
                      : 'Choose an existing order to auto-fill customer details and Gold/Silver items.'}
                  </p>
                </div>
              </div>
              <div className="w-full sm:w-96 shrink-0">
                <Dropdown
                  value={selectedOrderId}
                  onChange={handleSelectOrder}
                  options={orderOptions}
                  searchable
                  placeholder={loadingOrders ? 'Loading orders...' : 'Select an order (Optional)'}
                  buttonClassName="!h-9 !rounded-lg !text-xs"
                />
              </div>
            </div>

            {/* 1. Invoice Header & Seller GST Details */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                <HiOutlineDocumentText className="w-4 h-4 text-[#8b6f4e]" />
                <span>Invoice &amp; Seller GST Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Invoice No.</label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="Auto-generated"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Invoice Type</label>
                  <Dropdown
                    value={invoiceType}
                    onChange={(val) => setInvoiceType(val || 'tax_invoice')}
                    options={INVOICE_TYPE_OPTIONS}
                    buttonClassName="!h-9 !rounded-lg !text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Invoice Date</label>
                  <DatePicker
                    value={invoiceDate}
                    onChange={(val) => setInvoiceDate(val || '')}
                    placeholder="Select invoice date"
                    buttonClassName="!h-9 !rounded-lg !px-3 !text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Due Date (Optional)</label>
                  <DatePicker
                    value={dueDate}
                    onChange={(val) => setDueDate(val || '')}
                    placeholder="Select due date"
                    buttonClassName="!h-9 !rounded-lg !px-3 !text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Status</label>
                  <Dropdown
                    value={status}
                    onChange={(val) => setStatus(val || 'issued')}
                    options={INVOICE_STATUS_OPTIONS}
                    buttonClassName="!h-9 !rounded-lg !text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 border-t border-stone-200/70">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Seller Company Name</label>
                  <input
                    type="text"
                    value={seller.companyName}
                    onChange={(e) => setSeller((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder="Business Legal Name"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    GST Number (GSTIN)
                  </label>
                  <input
                    type="text"
                    value={seller.gstNumber}
                    onChange={(e) => setSeller((p) => ({ ...p, gstNumber: e.target.value.toUpperCase() }))}
                    placeholder="e.g. 24ABCDE1234F1Z5"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs uppercase text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">PAN Number</label>
                  <input
                    type="text"
                    value={seller.panNumber}
                    onChange={(e) => setSeller((p) => ({ ...p, panNumber: e.target.value.toUpperCase() }))}
                    placeholder="e.g. ABCDE1234F"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs uppercase text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Seller Phone</label>
                  <input
                    type="text"
                    value={seller.phone}
                    onChange={(e) => setSeller((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 ..."
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Seller Store Address</label>
                  <input
                    type="text"
                    value={seller.address}
                    onChange={(e) => setSeller((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Registered business / showroom address"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Seller Email</label>
                  <input
                    type="email"
                    value={seller.email}
                    onChange={(e) => setSeller((p) => ({ ...p, email: e.target.value }))}
                    placeholder="billing@company.com"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Customer / Buyer Details */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                  <HiOutlineUser className="w-4 h-4 text-[#8b6f4e]" />
                  <span>Customer Details</span>
                </div>
                <div className="w-full sm:w-80">
                  <Dropdown
                    value={selectedCustomerId}
                    onChange={handleSelectCustomer}
                    options={customerOptions}
                    searchable
                    placeholder="Pick Existing Customer (Optional)"
                    buttonClassName="!h-9 !rounded-lg !text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    Customer Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customer.name}
                    onChange={(e) => setCustomer((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Full Name / Business Name"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={customer.phone}
                    onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={customer.email}
                    onChange={(e) => setCustomer((p) => ({ ...p, email: e.target.value }))}
                    placeholder="customer@email.com"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    Customer GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    value={customer.gstNumber}
                    onChange={(e) => setCustomer((p) => ({ ...p, gstNumber: e.target.value.toUpperCase() }))}
                    placeholder="B2B GSTIN if applicable"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs uppercase text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Billing Address</label>
                  <input
                    type="text"
                    value={customer.billingAddress}
                    onChange={(e) => setCustomer((p) => ({ ...p, billingAddress: e.target.value }))}
                    placeholder="Street, City, State, Pincode"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Shipping Address</label>
                  <input
                    type="text"
                    value={customer.shippingAddress}
                    onChange={(e) => setCustomer((p) => ({ ...p, shippingAddress: e.target.value }))}
                    placeholder="Same as billing address if blank"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-[#8b6f4e]"
                  />
                </div>
              </div>
            </div>

            {/* 3. Product Invoice Line Items (Gold Breakup vs Silver MRP Only) */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                    <HiOutlineSparkles className="w-4 h-4 text-[#8b6f4e]" />
                    <span>Product Invoice Items</span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Gold products show full <strong>Price Breakup</strong>; Silver products display <strong>MRP only</strong>.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPickerOpen(true)}
                  disabled={loadingProducts}
                  style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-bold text-white shadow-xs hover:brightness-95 cursor-pointer disabled:opacity-60"
                >
                  <HiOutlinePlus className="w-4 h-4 stroke-[2.5]" />
                  <span>{loadingProducts ? 'Loading Product...' : 'Add Product'}</span>
                </button>
              </div>

              {items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/70 py-10 text-center space-y-2">
                  <p className="text-xs font-semibold text-stone-500">No products added to this invoice yet.</p>
                  <button
                    type="button"
                    onClick={() => setIsPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <HiOutlinePlus className="w-3.5 h-3.5" />
                    Select Gold or Silver Product
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item, idx) => {
                    const isGold = item.productType === 'gold';
                    const isSilver = item.productType === 'silver';
                    const pb = item.priceBreakup || {};

                    return (
                      <div
                        key={item.key}
                        className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className="w-12 h-12 rounded-lg object-cover border border-stone-200 bg-white shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg border border-stone-200 bg-white flex items-center justify-center text-[10px] font-bold text-stone-400 shrink-0">
                                #{idx + 1}
                              </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    isGold
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : isSilver
                                      ? 'bg-slate-200 text-slate-800 border border-slate-300'
                                      : 'bg-sky-100 text-sky-800 border border-sky-200'
                                  }`}
                                >
                                  {isGold ? 'Gold · Price Breakup' : isSilver ? 'Silver · MRP Only' : 'Diamond'}
                                </span>
                                {item.sku && (
                                  <span className="font-mono text-[11px] text-stone-500">
                                    SKU: {item.sku}
                                  </span>
                                )}
                                {item.variantLabel && (
                                  <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200 text-[10px] font-semibold">
                                    {item.variantLabel}
                                  </span>
                                )}
                              </div>

                              <input
                                type="text"
                                value={item.title}
                                onChange={(e) => handleItemFieldChange(item.key, 'title', e.target.value)}
                                className="w-full h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-bold text-stone-900"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-end gap-2">
                            <div className="w-20">
                              <label className="block text-[10px] font-bold text-stone-500 mb-0.5">HSN</label>
                              <input
                                type="text"
                                value={item.hsnCode || '7113'}
                                onChange={(e) => handleItemFieldChange(item.key, 'hsnCode', e.target.value)}
                                className="w-full h-8 px-2 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-800"
                              />
                            </div>

                            <div className="w-16">
                              <label className="block text-[10px] font-bold text-stone-500 mb-0.5">Qty</label>
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => handleItemQuantityChange(item.key, e.target.value)}
                                className="w-full h-8 px-2 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-900"
                              />
                            </div>

                            {isSilver && (
                              <div className="w-32">
                                <label className="block text-[10px] font-bold text-stone-500 mb-0.5">
                                  MRP (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={item.mrp ?? item.unitPrice ?? 0}
                                  onChange={(e) => handleSilverMrpChange(item.key, e.target.value)}
                                  className="w-full h-8 px-2.5 rounded-lg border border-stone-300 bg-white font-mono text-xs font-bold text-stone-900"
                                />
                              </div>
                            )}

                            {!isGold && !isSilver && (
                              <>
                                <div className="w-28">
                                  <label className="block text-[10px] font-bold text-stone-500 mb-0.5">
                                    Unit Price (₹)
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={item.unitPrice}
                                    onChange={(e) => handleItemFieldChange(item.key, 'unitPrice', Number(e.target.value) || 0)}
                                    className="w-full h-8 px-2 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-900"
                                  />
                                </div>
                                <div className="w-16">
                                  <label className="block text-[10px] font-bold text-stone-500 mb-0.5">GST %</label>
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    value={item.gstPercentage}
                                    onChange={(e) => handleItemFieldChange(item.key, 'gstPercentage', Number(e.target.value) || 0)}
                                    className="w-full h-8 px-2 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-900"
                                  />
                                </div>
                              </>
                            )}

                            <div className="min-w-[96px] text-right">
                              <span className="block text-[10px] font-bold text-stone-500">Line Total</span>
                              <span className="font-mono text-sm font-bold text-stone-900">
                                {formatCurrency(item.lineTotal, { includeDecimals: true })}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.key)}
                              title="Remove item"
                              className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                            >
                              <HiOutlineTrash className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Gold Product: Price Breakup Grid */}
                        {isGold && (
                          <div className="rounded-xl border border-amber-200/80 bg-[#fcf9f2] p-3 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                                Gold Price Breakup (Per Unit)
                              </span>
                              <span className="text-[11px] font-mono font-bold text-amber-900">
                                Subtotal: {formatCurrency(pb.subtotal, { includeDecimals: true })} + GST ({pb.gstPercentage}%):{' '}
                                {formatCurrency(pb.gstAmount, { includeDecimals: true })} ={' '}
                                {formatCurrency(pb.unitFinalPrice, { includeDecimals: true })}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Metal Wt (g)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.001"
                                  value={pb.metalWeight ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'metalWeight', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Metal Rate (₹/g)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.metalRate ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'metalRate', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Metal Cost (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.metalCost ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'metalCost', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px] font-semibold"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Center Diamond (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.centerDiamondCost ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'centerDiamondCost', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Side Diamonds (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.sideDiamondCost ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'sideDiamondCost', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Color Stone (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.colorStoneCost ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'colorStoneCost', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Side Stone (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.sideColorStoneCost ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'sideColorStoneCost', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Labour / Making (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.labourCharge ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'labourCharge', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Certificate (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.certificateCharge ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'certificateCharge', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Other Charge (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={pb.otherAmount ?? 0}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'otherAmount', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  GST (%)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.1"
                                  value={pb.gstPercentage ?? 3}
                                  onChange={(e) => handleGoldBreakupFieldChange(item.key, 'gstPercentage', e.target.value)}
                                  className="w-full h-7 px-2 rounded border border-stone-200 bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 mb-0.5">
                                  Unit Final (₹)
                                </label>
                                <input
                                  type="text"
                                  readOnly
                                  value={formatCurrency(pb.unitFinalPrice ?? 0, { includeDecimals: true })}
                                  className="w-full h-7 px-2 rounded border border-amber-200 bg-amber-50 font-mono text-[11px] font-bold text-amber-900"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Silver Product: Explicit MRP-Only Notice */}
                        {isSilver && (
                          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-700">
                            <span>Silver Product — Price Breakup hidden; billed strictly on MRP.</span>
                            <span className="font-mono font-bold text-slate-900">
                              MRP: {formatCurrency(item.mrp ?? item.unitPrice ?? 0, { includeDecimals: true })}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Bank Details & Payment Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                  <HiOutlineLibrary className="w-4 h-4 text-[#8b6f4e]" />
                  <span>Bank Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Account Holder Name</label>
                    <input
                      type="text"
                      value={bankDetails.accountHolderName}
                      onChange={(e) => setBankDetails((p) => ({ ...p, accountHolderName: e.target.value }))}
                      placeholder="Beneficiary Account Name"
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={bankDetails.bankName}
                      onChange={(e) => setBankDetails((p) => ({ ...p, bankName: e.target.value }))}
                      placeholder="e.g. HDFC Bank"
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Account Number</label>
                    <input
                      type="text"
                      value={bankDetails.accountNumber}
                      onChange={(e) => setBankDetails((p) => ({ ...p, accountNumber: e.target.value }))}
                      placeholder="Bank Account Number"
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={bankDetails.ifscCode}
                      onChange={(e) => setBankDetails((p) => ({ ...p, ifscCode: e.target.value.toUpperCase() }))}
                      placeholder="e.g. HDFC0000123"
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs uppercase text-stone-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Branch Name</label>
                    <input
                      type="text"
                      value={bankDetails.branchName}
                      onChange={(e) => setBankDetails((p) => ({ ...p, branchName: e.target.value }))}
                      placeholder="Branch city / area"
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900"
                    />
                  </div>
                </div>
              </div>

              {/* Payment & Extra Adjustments */}
              <div className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Payment &amp; Summary Adjustments
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Payment Method</label>
                    <Dropdown
                      value={payment.method}
                      onChange={(val) => setPayment((p) => ({ ...p, method: val || 'bank_transfer' }))}
                      options={PAYMENT_METHOD_OPTIONS}
                      buttonClassName="!h-9 !rounded-lg !text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Payment Status</label>
                    <Dropdown
                      value={payment.status}
                      onChange={(val) => setPayment((p) => ({ ...p, status: val || 'unpaid' }))}
                      options={PAYMENT_STATUS_OPTIONS}
                      buttonClassName="!h-9 !rounded-lg !text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={discount}
                      onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">Shipping / Handling (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={shipping}
                      onChange={(e) => setShipping(Number(e.target.value) || 0)}
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white font-mono text-xs text-stone-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">
                      Payment Reference / UTR (Optional)
                    </label>
                    <input
                      type="text"
                      value={payment.reference}
                      onChange={(e) => setPayment((p) => ({ ...p, reference: e.target.value }))}
                      placeholder="UTR / Cheque No. / Transaction ID"
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Terms & Conditions + Final Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 rounded-2xl border border-stone-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                    <HiOutlineClipboardList className="w-4 h-4 text-[#8b6f4e]" />
                    <span>Terms &amp; Conditions</span>
                  </div>
                  {defaultTermsRef && (
                    <button
                      type="button"
                      onClick={() => setTermsAndConditions(defaultTermsRef)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
                    >
                      <HiOutlineRefresh className="w-3 h-3" />
                      Reset Default
                    </button>
                  )}
                </div>
                <textarea
                  ref={termsTextareaRef}
                  rows={3}
                  value={termsAndConditions}
                  onChange={(e) => setTermsAndConditions(e.target.value)}
                  placeholder="Enter invoice terms & conditions..."
                  className="w-full min-h-[84px] px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 text-xs leading-relaxed text-stone-800 resize-y overflow-hidden focus:outline-none focus:border-[#8b6f4e]"
                />
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">Internal / Invoice Notes (Optional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional remarks or special delivery note"
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs text-stone-900"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-stone-200 bg-stone-50/80 p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2 text-xs">
                  <div className="font-bold uppercase tracking-wider text-stone-700 pb-1 border-b border-stone-200">
                    Invoice Total Summary
                  </div>
                  {totals.goldTaxableSubtotal > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Gold Taxable Subtotal</span>
                      <span className="font-mono font-semibold text-stone-900">
                        {formatCurrency(totals.goldTaxableSubtotal, { includeDecimals: true })}
                      </span>
                    </div>
                  )}
                  {totals.silverMrpSubtotal > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Silver Items (MRP)</span>
                      <span className="font-mono font-semibold text-stone-900">
                        {formatCurrency(totals.silverMrpSubtotal, { includeDecimals: true })}
                      </span>
                    </div>
                  )}
                  {totals.diamondSubtotal > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Diamond Subtotal</span>
                      <span className="font-mono font-semibold text-stone-900">
                        {formatCurrency(totals.diamondSubtotal, { includeDecimals: true })}
                      </span>
                    </div>
                  )}
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span className="font-mono font-semibold">
                        -{formatCurrency(totals.discount, { includeDecimals: true })}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-stone-600">
                    <span>Total GST</span>
                    <span className="font-mono font-semibold text-stone-900">
                      {formatCurrency(totals.gstTotal, { includeDecimals: true })}
                    </span>
                  </div>
                  {totals.shipping > 0 && (
                    <div className="flex justify-between text-stone-600">
                      <span>Shipping</span>
                      <span className="font-mono font-semibold text-stone-900">
                        {formatCurrency(totals.shipping, { includeDecimals: true })}
                      </span>
                    </div>
                  )}
                </div>

                <div
                  style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                  className="rounded-xl px-4 py-3 text-white flex items-center justify-between shadow-sm"
                >
                  <span className="text-xs font-bold uppercase tracking-wider">Grand Total</span>
                  <span className="text-lg font-mono font-bold">
                    {formatCurrency(totals.grandTotal, { includeDecimals: true })}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="h-10 px-4 rounded-xl border border-stone-200 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: 'var(--theme-primary, #8b6f4e)' }}
                className="h-10 px-5 rounded-xl text-xs font-bold text-white shadow-xs hover:brightness-95 cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Saving Invoice...'
                  : isEditing
                  ? 'Update Invoice'
                  : 'Create Invoice'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ProductPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onApply={handleProductsPicked}
        initialSelected={[]}
        defaultTab="gold"
        statusFilter="all"
        title="Select Products for Invoice"
        subtitle="Select Gold, Silver, or Ornate products to add to this invoice."
      />
    </>
  );
}
