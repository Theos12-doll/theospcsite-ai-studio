import { addAdminNotice } from './marketplaceNotices';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import type {
  AdminUser,
  AuditLog,
  CertificateVerification,
  CertificationRecord,
  CommunityEvent,
  Dealer,
  InventoryRecord,
  Product,
  ProductEnquiry,
  ServiceCatalogItem,
  ServiceRequest,
  SiteSettings,
  TransactionRecord,
  WarrantyClaim,
  WarrantyRecord,
  WtbEnquiry,
  WtsEnquiry,
} from '../types/models';
import { DEFAULT_SERVICE_CATALOG, DEFAULT_SITE_SETTINGS, HARDWARE_CATEGORIES } from '../data/defaults';
import { generateRefId, sanitizeExternalUrl, sanitizeId } from '../utils/format';

// ---------------------------------------------------------------------------
// Image Upload (Firebase Storage with strict client checks)
// ---------------------------------------------------------------------------
export async function uploadImageFile(
  file: File,
  folder: 'products' | 'certificates' | 'enquiries/wtb' | 'enquiries/wts' | 'enquiries/services'
): Promise<string> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be 5 MB or smaller.');
  }
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `${folder}/${safeName}`);
  try {
    await uploadBytes(storageRef, file, { contentType: file.type });
    return await getDownloadURL(storageRef);
  } catch (err) {
    console.warn('Storage upload unavailable:', err);
    throw new Error(
      'Image upload requires Firebase Storage to be enabled on your project. You can paste a valid image URL instead or continue without an image.'
    );
  }
}

// ---------------------------------------------------------------------------
// Optional Layer-2 Notification Relay (WhatsApp Cloud API via server)
// ---------------------------------------------------------------------------
export interface NotificationDispatchResult {
  sent: boolean;
  mode: string;
  message: string;
}

export async function dispatchAdminNotification(
  type: 'WTB' | 'WTS' | 'SERVICE' | 'PRODUCT',
  refId: string,
  summary: string
): Promise<NotificationDispatchResult> {
  try {
    const res = await fetch('/api/notify/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, refId, summary: summary.slice(0, 580) }),
    });
    return (await res.json()) as NotificationDispatchResult;
  } catch {
    return {
      sent: false,
      mode: 'offline',
      message: 'Saved in database. Use the WhatsApp button below to message THEOS PC directly.',
    };
  }
}

// ---------------------------------------------------------------------------
// Audit Log Helper (Admin-only, append-only)
// ---------------------------------------------------------------------------
export async function logAdminAction(
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: user.uid,
      actorEmail: (user.email || 'unknown').slice(0, 120),
      action: action.slice(0, 60),
      entityType: entityType.slice(0, 60),
      entityId: sanitizeId(entityId),
      summary: summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log skipped:', err);
  }
}

// ---------------------------------------------------------------------------
// Public Reads
// ---------------------------------------------------------------------------
export async function fetchPublicProducts(maxItems = 80): Promise<Product[]> {
  try {
    const result: Product[] = [];
    let cursor: QueryDocumentSnapshot | undefined;
    // Bound reads: look past inactive rows without requiring a new composite index.
    for (let page = 0; page < 3 && result.length < maxItems; page++) {
      const base = query(collection(db, 'products'), orderBy('updatedAt', 'desc'), limit(maxItems));
      const snap = await getDocs(cursor ? query(base, startAfter(cursor)) : base);
      result.push(
        ...snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
          .filter(isActiveListing)
      );
      if (snap.size < maxItems) break;
      cursor = snap.docs[snap.docs.length - 1];
    }
    return result.slice(0, maxItems);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export function isActiveListing(product: Product): boolean {
  return ['AVAILABLE', 'ENQUIRY RECEIVED', 'RESERVED'].includes(product.status) && product.quantity !== 0;
}

// Approximate detail-page visits, once per browser tab session per listing.
// A failed write is not counted as a successful visit. No identity is stored.
const countedViews = new Set<string>();
export async function recordListingView(id: string): Promise<boolean> {
  const key = 'theos-listing-view:' + id;
  if (countedViews.has(key)) return false;
  try {
    if (sessionStorage.getItem(key)) return false;
  } catch {
    /* storage may be blocked */
  }
  countedViews.add(key);
  try {
    await updateDoc(doc(db, 'products', sanitizeId(id)), { viewCount: increment(1) });
    try {
      sessionStorage.setItem(key, '1');
    } catch {
      /* memory fallback */
    }
    return true;
  } catch {
    countedViews.delete(key);
    return false;
  }
}

export async function fetchPublicProductById(id: string): Promise<Product | null> {
  try {
    const snap = await getDoc(doc(db, 'products', sanitizeId(id)));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Product, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `products/${id}`);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'public'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchServiceCatalog(): Promise<ServiceCatalogItem[]> {
  try {
    const q = query(collection(db, 'serviceCatalog'), orderBy('sortOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_SERVICE_CATALOG.map((item, idx) => ({ id: `default-${idx}`, ...item }));
    }
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceCatalogItem, 'id'>) }));
  } catch {
    return DEFAULT_SERVICE_CATALOG.map((item, idx) => ({ id: `default-${idx}`, ...item }));
  }
}

export async function fetchCommunityEvents(maxItems = 30): Promise<CommunityEvent[]> {
  try {
    const q = query(collection(db, 'communityEvents'), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) }));
  } catch {
    return [];
  }
}

export async function verifyPublicCertificate(certificateId: string): Promise<CertificateVerification | null> {
  const cleanId = sanitizeId(certificateId.trim().toUpperCase());
  if (!cleanId) return null;
  try {
    const snap = await getDoc(doc(db, 'certificateVerifications', cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<CertificateVerification, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `certificateVerifications/${cleanId}`);
  }
}

// ---------------------------------------------------------------------------
// Public Intake Creates (Save to Firestore FIRST)
// An activity entry exposes only the submitter's reference, item and status,
// never the private intake's contact information or internal admin notes.
// ---------------------------------------------------------------------------
function accountActivityRef(uid: string, ref: string) {
  return doc(db, 'accountActivity', uid, 'entries', ref);
}

async function saveAccountIntake(
  collectionName: 'productEnquiries' | 'wtbEnquiries' | 'wtsEnquiries',
  refId: string,
  payload: Record<string, unknown>,
  kind: 'BUY' | 'WTB' | 'SELL'
) {
  const user = auth.currentUser;
  const uid = user?.emailVerified ? user.uid : undefined;
  const batch = writeBatch(db);
  if (uid) {
    payload.ownerUid = uid;
    batch.set(accountActivityRef(uid, refId), {
      kind,
      reference: refId,
      title: kind === 'SELL' ? payload.exactModel : payload.productName,
      status: 'ENQUIRY RECEIVED',
      ...(kind === 'BUY' ? { productId: payload.productId } : {}),
      updatedAt: serverTimestamp(),
    });
  }
  batch.set(doc(db, collectionName, refId), payload);
  await batch.commit();
}
export async function submitProductEnquiry(input: {
  productId: string;
  productName: string;
  customerName: string;
  whatsapp: string;
  email?: string;
  location: string;
  message: string;
}): Promise<string> {
  const refId = generateRefId('ENQ');
  const payload: Record<string, unknown> = {
    refId,
    productId: sanitizeId(input.productId),
    productName: input.productName.trim().slice(0, 140),
    customerName: input.customerName.trim().slice(0, 100),
    whatsapp: input.whatsapp.trim().slice(0, 20),
    location: input.location.trim().slice(0, 100),
    message: input.message.trim().slice(0, 1500),
    status: 'ENQUIRY RECEIVED',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.email?.trim()) payload.email = input.email.trim().slice(0, 120);

  try {
    await saveAccountIntake('productEnquiries', refId, payload, 'BUY');
    return refId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `productEnquiries/${refId}`);
  }
}

export async function submitWtbEnquiry(input: {
  customerName: string;
  whatsapp: string;
  email?: string;
  category: string;
  productName: string;
  preferredBrand?: string;
  quantity: number;
  conditionPreference: 'New' | 'Used' | 'Either';
  budgetMin: number;
  budgetMax: number;
  expectedPurchaseDate?: string;
  location: string;
  pinCode: string;
  notes?: string;
  referenceImageUrl?: string;
}): Promise<string> {
  const refId = generateRefId('WTB');
  const payload: Record<string, unknown> = {
    refId,
    customerName: input.customerName.trim().slice(0, 100),
    whatsapp: input.whatsapp.trim().slice(0, 20),
    category: input.category.trim().slice(0, 60),
    productName: input.productName.trim().slice(0, 140),
    quantity: Math.max(1, Math.min(1000, Math.round(input.quantity || 1))),
    conditionPreference: input.conditionPreference,
    budgetMin: Math.max(0, Number(input.budgetMin) || 0),
    budgetMax: Math.max(0, Number(input.budgetMax) || 0),
    location: input.location.trim().slice(0, 100),
    pinCode: input.pinCode.trim().slice(0, 12),
    status: 'ENQUIRY RECEIVED',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.email?.trim()) payload.email = input.email.trim().slice(0, 120);
  if (input.preferredBrand?.trim()) payload.preferredBrand = input.preferredBrand.trim().slice(0, 60);
  if (input.expectedPurchaseDate?.trim()) payload.expectedPurchaseDate = input.expectedPurchaseDate.trim().slice(0, 40);
  if (input.notes?.trim()) payload.notes = input.notes.trim().slice(0, 2000);
  if (input.referenceImageUrl?.trim()) payload.referenceImageUrl = input.referenceImageUrl.trim().slice(0, 600);

  try {
    await saveAccountIntake('wtbEnquiries', refId, payload, 'WTB');
    return refId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `wtbEnquiries/${refId}`);
  }
}

export async function submitWtsEnquiry(input: {
  sellerName: string;
  whatsapp: string;
  email?: string;
  category: string;
  brand: string;
  exactModel: string;
  quantity: number;
  expectedPrice: number;
  condition: 'New' | 'Used' | 'Refurbished' | 'Recovered';
  purchaseDate?: string;
  remainingWarranty?: string;
  hasInvoice: boolean;
  knownIssues?: string;
  previousRepairs?: string;
  physicalDamage?: string;
  missingComponents?: string;
  serialNumber?: string;
  imageUrls?: string[];
  location: string;
  pinCode: string;
  notes?: string;
  ownerConfirmed: boolean;
  inspectionAgreed: boolean;
  assuranceRequested?: boolean;
  linkSellerProfile?: boolean;
}): Promise<string> {
  const refId = generateRefId('WTS');
  const payload: Record<string, unknown> = {
    refId,
    sellerName: input.sellerName.trim().slice(0, 100),
    whatsapp: input.whatsapp.trim().slice(0, 20),
    category: input.category.trim().slice(0, 60),
    brand: input.brand.trim().slice(0, 60),
    exactModel: input.exactModel.trim().slice(0, 140),
    quantity: Math.max(1, Math.min(1000, Math.round(input.quantity || 1))),
    expectedPrice: Math.max(0, Number(input.expectedPrice) || 0),
    condition: input.condition,
    hasInvoice: Boolean(input.hasInvoice),
    location: input.location.trim().slice(0, 100),
    pinCode: input.pinCode.trim().slice(0, 12),
    ownerConfirmed: Boolean(input.ownerConfirmed),
    inspectionAgreed: Boolean(input.inspectionAgreed),
    assuranceRequested: Boolean(input.assuranceRequested),
    status: 'ENQUIRY RECEIVED',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.email?.trim()) payload.email = input.email.trim().slice(0, 120);
  if (input.purchaseDate?.trim()) payload.purchaseDate = input.purchaseDate.trim().slice(0, 40);
  if (input.remainingWarranty?.trim()) payload.remainingWarranty = input.remainingWarranty.trim().slice(0, 120);
  if (input.knownIssues?.trim()) payload.knownIssues = input.knownIssues.trim().slice(0, 1200);
  if (input.previousRepairs?.trim()) payload.previousRepairs = input.previousRepairs.trim().slice(0, 1000);
  if (input.physicalDamage?.trim()) payload.physicalDamage = input.physicalDamage.trim().slice(0, 1000);
  if (input.missingComponents?.trim()) payload.missingComponents = input.missingComponents.trim().slice(0, 600);
  if (input.serialNumber?.trim()) payload.serialNumber = input.serialNumber.trim().slice(0, 120);
  if (input.imageUrls?.length) payload.imageUrls = input.imageUrls.slice(0, 8);
  if (input.notes?.trim()) payload.notes = input.notes.trim().slice(0, 2000);

  try {
    if (input.linkSellerProfile) {
      const user = auth.currentUser;
      if (!user?.emailVerified) throw new Error('Sign in to link a seller profile.');
      // The rule checks that this is the caller's own published profile.
      payload.sellerUid = user.uid;
    }
    await saveAccountIntake('wtsEnquiries', refId, payload, 'SELL');
    return refId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `wtsEnquiries/${refId}`);
  }
}

export async function submitServiceRequest(input: {
  customerName: string;
  phone: string;
  email?: string;
  deviceCategory: string;
  brand: string;
  model: string;
  serialNumber?: string;
  issueDescription: string;
  previousRepairHistory?: string;
  serviceType: string;
  modePreference: 'Off-site' | 'On-site' | 'Flexible';
  location: string;
  preferredSlot?: string;
  imageUrls?: string[];
  additionalInfo?: string;
}): Promise<string> {
  const refId = generateRefId('SRV');
  const payload: Record<string, unknown> = {
    refId,
    customerName: input.customerName.trim().slice(0, 100),
    phone: input.phone.trim().slice(0, 20),
    deviceCategory: input.deviceCategory.trim().slice(0, 60),
    brand: input.brand.trim().slice(0, 60),
    model: input.model.trim().slice(0, 120),
    issueDescription: input.issueDescription.trim().slice(0, 2000),
    serviceType: input.serviceType.trim().slice(0, 120),
    modePreference: input.modePreference,
    location: input.location.trim().slice(0, 120),
    status: 'ENQUIRY RECEIVED',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.email?.trim()) payload.email = input.email.trim().slice(0, 120);
  if (input.serialNumber?.trim()) payload.serialNumber = input.serialNumber.trim().slice(0, 120);
  if (input.previousRepairHistory?.trim()) payload.previousRepairHistory = input.previousRepairHistory.trim().slice(0, 1000);
  if (input.preferredSlot?.trim()) payload.preferredSlot = input.preferredSlot.trim().slice(0, 80);
  if (input.imageUrls?.length) payload.imageUrls = input.imageUrls.slice(0, 8);
  if (input.additionalInfo?.trim()) payload.additionalInfo = input.additionalInfo.trim().slice(0, 1500);

  try {
    await setDoc(doc(db, 'serviceRequests', refId), payload);
    return refId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `serviceRequests/${refId}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Helpers
// ---------------------------------------------------------------------------
export async function fetchAdminCollection<T extends { id: string }>(
  colName: string,
  orderField = 'createdAt',
  maxItems = 150
): Promise<T[]> {
  try {
    const q = query(collection(db, colName), orderBy(orderField, 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Record<string, unknown>), id: d.id }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'viewCount'>;

function productPayload(product: ProductInput): Record<string, unknown> {
  const cleanPayload: Record<string, unknown> = {
    productCode: product.productCode.trim().slice(0, 40),
    name: product.name.trim().slice(0, 140),
    brand: product.brand.trim().slice(0, 60),
    model: product.model.trim().slice(0, 80),
    category: product.category.trim().slice(0, 60),
    condition: product.condition,
    ...(product.quantity !== undefined
      ? { quantity: Math.max(0, Math.min(1000, Math.round(Number(product.quantity) || 0))) }
      : {}),
    conditionGrade: product.conditionGrade || '',
    price: Math.max(0, Number(product.price) || 0),
    negotiable: Boolean(product.negotiable),
    images: (product.images || [])
      .map(sanitizeExternalUrl)
      .filter((url): url is string => !!url && url.length <= 600)
      .slice(0, 10),
    description: product.description.trim().slice(0, 3000),
    knownDefects: product.knownDefects.trim().slice(0, 1000),
    testingStatus: product.testingStatus.trim().slice(0, 120),
    tspcStatus: product.tspcStatus,
    warrantyAvailable: Boolean(product.warrantyAvailable),
    sellerType: product.sellerType,
    ...(product.sellerUid ? { sellerUid: product.sellerUid } : {}),
    stockOwnership: product.stockOwnership,
    location: product.location.trim().slice(0, 100),
    status: product.status,
    lastConfirmedAt: product.lastConfirmedAt.trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  cleanPayload.warrantyDuration = product.warrantyAvailable
    ? (product.warrantyDuration || '').trim().slice(0, 80)
    : '';
  cleanPayload.tspcCertId = (product.tspcCertId || '').trim().slice(0, 60);
  return cleanPayload;
}

export async function saveProduct(product: ProductInput, existingId?: string): Promise<string> {
  const docId = existingId ? sanitizeId(existingId) : sanitizeId(product.productCode || generateRefId('PRD'));
  const cleanPayload = productPayload(product);
  try {
    if (existingId) {
      await updateDoc(doc(db, 'products', docId), {
        ...cleanPayload,
        ...(product.quantity === undefined ? { quantity: deleteField() } : {}),
      });
      await logAdminAction('UPDATE', 'product', docId, `Updated listing ${product.name} (${product.status})`);
    } else {
      await runTransaction(db, async (tx) => {
        const target = doc(db, 'products', docId);
        if ((await tx.get(target)).exists()) throw new Error('Listing code already exists.');
        tx.set(target, { ...cleanPayload, viewCount: 0, createdAt: serverTimestamp() });
      });
      await logAdminAction('CREATE', 'product', docId, `Created listing ${product.name}`);
    }
    return docId;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `products/${docId}`);
  }
}

// Only a reviewed, sanitized projection can move from the private draft queue
// to the public marketplace. Both transitions are atomic and safe on retry.
export async function convertWtsToDraft(enquiryId: string, product: ProductInput): Promise<string> {
  const id = sanitizeId('PRD-' + enquiryId);
  const source = doc(db, 'wtsEnquiries', enquiryId);
  const draft = doc(db, 'listingDrafts', id);
  const publicRef = doc(db, 'products', id);
  await runTransaction(db, async (tx) => {
    const enquiry = await tx.get(source);
    const previous = await tx.get(draft);
    const published = await tx.get(publicRef);
    if (
      !enquiry.exists() ||
      enquiry.data().convertedProductId ||
      enquiry.data().status === 'REJECTED' ||
      previous.exists() ||
      published.exists()
    ) {
      throw new Error('This submission cannot be converted again.');
    }
    const submitted = enquiry.data();
    tx.set(draft, {
      ...productPayload({
        ...product,
        sellerUid: submitted.sellerUid || undefined,
        productCode: id,
        status: 'UNAVAILABLE',
      }),
      createdAt: serverTimestamp(),
    });
    tx.update(source, { status: 'CONVERTED', convertedProductId: id, updatedAt: serverTimestamp() });
    if (submitted.ownerUid) {
      addAdminNotice(tx, submitted.ownerUid, 'ACTIVITY', enquiryId, 'Your sell submission was reviewed and converted to a draft.');
      tx.set(accountActivityRef(submitted.ownerUid, enquiryId), {
        kind: 'SELL',
        reference: enquiryId,
        title: submitted.exactModel,
        status: 'CONVERTED',
        productId: id,
        updatedAt: serverTimestamp(),
      });
    }
  });
  await logAdminAction('CREATE', 'listingDrafts', id, 'Created private draft from WTS ' + enquiryId);
  return id;
}

export async function publishListingDraft(id: string, product: ProductInput): Promise<void> {
  if (!isActiveListing({ ...product, id })) {
    throw new Error('Choose an active listing status before publishing.');
  }
  if (!product.description.trim() || !product.name.trim() || !Number.isFinite(product.price) || product.price <= 0) {
    throw new Error('Add a name, description and positive price.');
  }
  const draft = doc(db, 'listingDrafts', id);
  const target = doc(db, 'products', id);
  await runTransaction(db, async (tx) => {
    const source = await tx.get(draft);
    const existing = await tx.get(target);
    if (!source.exists() || existing.exists()) {
      throw new Error('Draft no longer exists or is already published.');
    }
    const original = id.startsWith('PRD-') ? await tx.get(doc(db, 'wtsEnquiries', id.slice(4))) : null;
    tx.set(target, {
      ...productPayload({
        ...product,
        sellerUid: source.data().sellerUid,
        productCode: source.data().productCode,
      }),
      viewCount: source.data().viewCount ?? 0,
      createdAt: serverTimestamp(),
    });
    tx.delete(draft);
    if (original?.exists() && original.data().convertedProductId === id && original.data().ownerUid) {
      const submitted = original.data();
      addAdminNotice(tx, submitted.ownerUid, 'ACTIVITY', original.id, 'Your reviewed listing was published.');
      tx.set(accountActivityRef(submitted.ownerUid, original.id), {
        kind: 'SELL',
        reference: original.id,
        title: submitted.exactModel,
        status: 'PUBLISHED',
        productId: id,
        updatedAt: serverTimestamp(),
      });
    }
  });
  await logAdminAction('PUBLISH', 'products', id, 'Reviewed and published listing ' + product.name);
}

// For old UNAVAILABLE records that were intentionally meant to be drafts.
// An admin selects them explicitly; never move old stock automatically.
export async function moveInactiveListingToDraft(id: string): Promise<void> {
  const source = doc(db, 'products', id);
  const draft = doc(db, 'listingDrafts', id);
  await runTransaction(db, async (tx) => {
    const current = await tx.get(source);
    const previous = await tx.get(draft);
    if (!current.exists() || current.data().status !== 'UNAVAILABLE' || previous.exists()) {
      throw new Error('Only an unavailable public listing can be moved to the private queue.');
    }
    const product = current.data() as ProductInput & { viewCount?: number };
    tx.set(draft, {
      ...productPayload({ ...product, sellerUid: product.sellerUid }),
      viewCount: product.viewCount ?? 0,
      createdAt: serverTimestamp(),
    });
    tx.delete(source);
  });
  await logAdminAction(
    'MOVE_TO_DRAFT',
    'listingDrafts',
    id,
    'Removed unavailable listing from public collection for private review'
  );
}

export async function deleteDocumentByPath(colName: string, docId: string, label: string): Promise<void> {
  try {
    if (['wtsEnquiries', 'wtbEnquiries', 'productEnquiries'].includes(colName)) {
      await runTransaction(db, async (tx) => {
        const target = doc(db, colName, docId);
        const source = await tx.get(target);
        if (source.exists() && source.data().ownerUid) {
          tx.delete(accountActivityRef(source.data().ownerUid, docId));
        }
        tx.delete(target);
      });
    } else {
      await deleteDoc(doc(db, colName, docId));
    }
    await logAdminAction('DELETE', colName, docId, `Deleted ${label}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function updateAdminDoc(
  colName: string,
  docId: string,
  updates: Record<string, unknown>,
  auditSummary: string
): Promise<void> {
  try {
    if (
      (colName === 'wtsEnquiries' || colName === 'productEnquiries' || colName === 'wtbEnquiries') &&
      'status' in updates
    ) {
      await runTransaction(db, async (tx) => {
        const target = doc(db, colName, docId);
        const existing = await tx.get(target);
        if (!existing.exists()) throw new Error('Enquiry no longer exists.');
        const current = existing.data();
        const isSell = colName === 'wtsEnquiries';
        tx.update(target, { ...updates, updatedAt: serverTimestamp() });
        if (current.ownerUid) {
          if (updates.status !== current.status) {
            addAdminNotice(tx, current.ownerUid, 'ACTIVITY', docId, 'Request updated: ' + String(updates.status));
          }
          const linkedProductId = isSell ? current.convertedProductId : current.productId;
          tx.set(accountActivityRef(current.ownerUid, docId), {
            kind: isSell ? 'SELL' : colName === 'wtbEnquiries' ? 'WTB' : 'BUY',
            reference: docId,
            title: isSell ? current.exactModel : current.productName,
            status: updates.status,
            ...(linkedProductId ? { productId: linkedProductId } : {}),
            updatedAt: serverTimestamp(),
          });
        }
      });
    } else {
      await updateDoc(doc(db, colName, docId), { ...updates, updatedAt: serverTimestamp() });
    }
    await logAdminAction('UPDATE', colName, docId, auditSummary);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${colName}/${docId}`);
  }
}

export async function createAdminDoc(
  colName: string,
  customId: string | null,
  payload: Record<string, unknown>,
  auditSummary: string
): Promise<string> {
  try {
    let id: string;
    if (customId) {
      id = sanitizeId(customId);
      await setDoc(doc(db, colName, id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const refDoc = await addDoc(collection(db, colName), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      id = refDoc.id;
    }
    await logAdminAction('CREATE', colName, id, auditSummary);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colName);
  }
}

export async function saveCertificationAndPublicProjection(
  cert: Omit<CertificationRecord, 'id' | 'createdAt' | 'updatedAt'>,
  isEdit: boolean
): Promise<string> {
  const certId = sanitizeId(cert.certificateId.trim().toUpperCase());
  const internalPayload: Record<string, unknown> = {
    ...cert,
    certificateId: certId,
    updatedAt: serverTimestamp(),
  };
  // Public sanitized projection strictly omits serialNumber & privateNotes
  const publicPayload: Record<string, unknown> = {
    certificateId: certId,
    productName: cert.productName.trim().slice(0, 140),
    brand: cert.brand.trim().slice(0, 60),
    model: cert.model.trim().slice(0, 100),
    category: cert.category.trim().slice(0, 60),
    condition: (cert.condition || '').slice(0, 40),
    physicalCondition: (cert.physicalCondition || '').slice(0, 600),
    portInspection: (cert.portInspection || '').slice(0, 600),
    functionalTesting: (cert.functionalTesting || '').slice(0, 600),
    stressTesting: (cert.stressTesting || '').slice(0, 600),
    temperatureNotes: (cert.temperatureNotes || '').slice(0, 400),
    componentVerification: (cert.componentVerification || '').slice(0, 600),
    knownFaults: (cert.knownFaults || '').slice(0, 800),
    repairHistorySummary: (cert.repairHistory || '').slice(0, 800),
    inspectionDate: cert.inspectionDate.slice(0, 40),
    technicianName: cert.technicianName.slice(0, 80),
    status: cert.status,
    supportingImages: (cert.supportingImages || []).filter(Boolean).slice(0, 8),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isEdit) {
      await updateDoc(doc(db, 'certifications', certId), internalPayload);
      await setDoc(doc(db, 'certificateVerifications', certId), publicPayload, { merge: true });
    } else {
      await setDoc(doc(db, 'certifications', certId), { ...internalPayload, createdAt: serverTimestamp() });
      await setDoc(doc(db, 'certificateVerifications', certId), { ...publicPayload, createdAt: serverTimestamp() });
    }
    await logAdminAction(isEdit ? 'UPDATE' : 'CREATE', 'certifications', certId, `Saved TSPC certificate ${certId} (${cert.status})`);
    return certId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `certifications/${certId}`);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(
      doc(db, 'siteSettings', 'public'),
      { ...settings, updatedAt: serverTimestamp() },
      { merge: true }
    );
    await logAdminAction('UPDATE', 'siteSettings', 'public', 'Updated public site settings & community links');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteSettings/public');
  }
}

// Explicit one-time admin initialization (never runs on mount)
export async function initializeDefaultCatalogData(): Promise<void> {
  try {
    await setDoc(
      doc(db, 'siteSettings', 'public'),
      { ...DEFAULT_SITE_SETTINGS, updatedAt: serverTimestamp() },
      { merge: true }
    );

    for (let i = 0; i < HARDWARE_CATEGORIES.length; i++) {
      const name = HARDWARE_CATEGORIES[i];
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      await setDoc(
        doc(db, 'categories', slug),
        { name, slug, sortOrder: i + 1, active: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        { merge: true }
      );
    }

    for (const item of DEFAULT_SERVICE_CATALOG) {
      const id = sanitizeId(`${item.group}-${item.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
      await setDoc(
        doc(db, 'serviceCatalog', id),
        { ...item, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        { merge: true }
      );
    }

    await logAdminAction('SEED', 'catalog', 'defaults', 'Initialized default categories, service rates, and site settings');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'serviceCatalog');
  }
}

export async function fetchAdminMembers(): Promise<AdminUser[]> {
  return fetchAdminCollection<AdminUser>('admins', 'createdAt', 100);
}

export async function checkUserAdminRole(
  email: string
): Promise<{ exists: boolean; role: 'super_admin' | 'admin' | null }> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return { exists: false, role: null };
  try {
    const snap = await getDoc(doc(db, 'admins', normalized));
    if (!snap.exists()) return { exists: false, role: null };
    const data = snap.data() as Partial<AdminUser>;
    if (data.active !== true) return { exists: true, role: null };
    if (data.role === 'super_admin' || data.role === 'admin') {
      return { exists: true, role: data.role };
    }
    return { exists: true, role: null };
  } catch {
    return { exists: false, role: null };
  }
}

export async function saveAdminMember(input: {
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin';
  active: boolean;
  isEdit: boolean;
}): Promise<string> {
  const user = auth.currentUser;
  const emailId = input.email.trim().toLowerCase();
  if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(emailId)) {
    throw new Error('Please enter a valid Google email address.');
  }
  const cleanPayload: Record<string, unknown> = {
    email: emailId.slice(0, 120),
    displayName: (input.displayName.trim() || emailId.split('@')[0]).slice(0, 100),
    role: input.role,
    active: Boolean(input.active),
    addedBy: (user?.email || 'super-admin').toLowerCase().slice(0, 120),
    updatedAt: serverTimestamp(),
  };

  try {
    if (input.isEdit) {
      await updateDoc(doc(db, 'admins', emailId), cleanPayload);
      await logAdminAction(
        'UPDATE',
        'admins',
        emailId,
        `Updated admin ${emailId} (${input.role}, ${input.active ? 'active' : 'paused'})`
      );
    } else {
      await setDoc(doc(db, 'admins', emailId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
      await logAdminAction(
        'CREATE',
        'admins',
        emailId,
        `Added ${input.role === 'super_admin' ? 'Super Admin' : 'Admin'} ${emailId}`
      );
    }
    return emailId;
  } catch (err) {
    handleFirestoreError(err, input.isEdit ? OperationType.UPDATE : OperationType.CREATE, `admins/${emailId}`);
  }
}

export async function deleteAdminMember(email: string): Promise<void> {
  const emailId = email.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, 'admins', emailId));
    await logAdminAction('DELETE', 'admins', emailId, `Removed admin access for ${emailId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admins/${emailId}`);
  }
}

export async function fetchRecentAuditLogs(): Promise<AuditLog[]> {
  return fetchAdminCollection<AuditLog>('auditLogs', 'createdAt', 80);
}

export type {
  Dealer,
  InventoryRecord,
  ProductEnquiry,
  ServiceRequest,
  TransactionRecord,
  WarrantyClaim,
  WarrantyRecord,
  WtbEnquiry,
  WtsEnquiry,
};
export { where };
