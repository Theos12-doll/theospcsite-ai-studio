export type ProductCondition = 'New' | 'Used' | 'Refurbished' | 'Recovered';
export type ProductStatus = 'AVAILABLE' | 'ENQUIRY RECEIVED' | 'RESERVED' | 'SOLD' | 'UNAVAILABLE';
export type SellerType = 'THEOS PC' | 'Dealer' | 'Individual';
export type StockOwnership = 'Owned Inventory' | 'Sourced via Dealer' | 'Seller Consignment';
export type TspcStatus =
  | 'Not Inspected'
  | 'Pending'
  | 'PASSED'
  | 'PASSED WITH DISCLOSED ISSUES'
  | 'FAILED'
  | 'INSPECTION INCOMPLETE';

export type WtbStatus = 'ENQUIRY RECEIVED' | 'SOURCING' | 'QUOTED' | 'CLOSED' | 'CANCELLED';
export type WtsStatus =
  | 'ENQUIRY RECEIVED'
  | 'UNDER REVIEW'
  | 'INSPECTION SCHEDULED'
  | 'NEGOTIATING'
  | 'ACCEPTED'
  | 'CONVERTED'
  | 'REJECTED';
export type ServiceStatus =
  | 'ENQUIRY RECEIVED'
  | 'AWAITING INSPECTION'
  | 'DEVICE RECEIVED'
  | 'UNDER DIAGNOSIS'
  | 'QUOTATION SENT'
  | 'AWAITING CUSTOMER APPROVAL'
  | 'REPAIR IN PROGRESS'
  | 'TESTING'
  | 'COMPLETED'
  | 'DISPATCHED'
  | 'CANCELLED';
export type ProductEnquiryStatus = 'ENQUIRY RECEIVED' | 'CONTACTED' | 'RESERVED' | 'CLOSED';
export type InventoryStatus = 'IN STOCK' | 'RESERVED' | 'SOLD' | 'SOURCED' | 'DEFECTIVE' | 'RETURNED';
export type DealerPaymentStatus = 'SETTLED' | 'PENDING' | 'PARTIAL' | 'CREDIT';
export type TransactionPaymentStatus = 'PAID' | 'PENDING' | 'PARTIAL' | 'REFUNDED';
export type WarrantyStatus = 'ACTIVE' | 'EXPIRED' | 'CLAIMED' | 'VOID';
export type ClaimStatus = 'PENDING' | 'INSPECTING' | 'APPROVED' | 'REJECTED' | 'RESOLVED';
export type CertFinalStatus =
  | 'PASSED'
  | 'PASSED WITH DISCLOSED ISSUES'
  | 'FAILED'
  | 'INSPECTION INCOMPLETE';
export type CommunityEventType =
  | 'Tournament'
  | 'Discussion'
  | 'Community Event'
  | 'Dealer Network'
  | 'Announcement';
export type CommunityEventStatus = 'UPCOMING' | 'OPEN' | 'COMPLETED' | 'DRAFT';

export interface Product {
  id: string;
  productCode: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  condition: ProductCondition;
  price: number;
  negotiable: boolean;
  images: string[];
  description: string;
  knownDefects: string;
  testingStatus: string;
  tspcStatus: TspcStatus;
  tspcCertId?: string;
  warrantyAvailable: boolean;
  warrantyDuration?: string;
  sellerType: SellerType;
  stockOwnership: StockOwnership;
  location: string;
  status: ProductStatus;
  lastConfirmedAt: string;
  viewCount?: number;
  sellerUid?: string;
  quantity?: number;
  conditionGrade?: '' | 'Like new' | 'Good' | 'Fair' | 'For repair / parts';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  active: boolean;
}

export interface ServiceCatalogItem {
  id: string;
  group: 'PC' | 'CONSOLE';
  section: string;
  name: string;
  description: string;
  onSitePrice: string;
  offSitePrice: string;
  materialsNote?: string;
  turnaround?: string;
  sortOrder: number;
  active: boolean;
}

export interface ProductEnquiry {
  id: string;
  ownerUid?: string;
  refId: string;
  productId: string;
  productName: string;
  customerName: string;
  whatsapp: string;
  email?: string;
  location: string;
  message: string;
  status: ProductEnquiryStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WtbEnquiry {
  id: string;
  ownerUid?: string;
  refId: string;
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
  status: WtbStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WtsEnquiry {
  id: string;
  ownerUid?: string;
  sellerUid?: string;
  refId: string;
  sellerName: string;
  whatsapp: string;
  email?: string;
  category: string;
  brand: string;
  exactModel: string;
  quantity: number;
  expectedPrice: number;
  condition: ProductCondition;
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
  status: WtsStatus;
  negotiatedPrice?: number;
  inspectionAssigned?: string;
  adminNotes?: string;
  convertedProductId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceRequest {
  id: string;
  refId: string;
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
  status: ServiceStatus;
  technician?: string;
  diagnosis?: string;
  diagnosisFee?: number;
  repairCost?: number;
  afterImageUrls?: string[];
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryRecord {
  id: string;
  sku: string;
  productId?: string;
  productName: string;
  brand?: string;
  model?: string;
  category: string;
  serialNumber?: string;
  acquisitionCost: number;
  directExpenses?: number;
  stockOwnership?: string;
  dealerId?: string;
  dealerName?: string;
  testingResults?: string;
  warrantyDuration?: string;
  status: InventoryStatus;
  lastConfirmedAt?: string;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Dealer {
  id: string;
  name: string;
  location: string;
  contactName?: string;
  phone: string;
  email?: string;
  productsSourced?: string;
  paymentStatus: DealerPaymentStatus;
  reliabilityNotes?: string;
  totalPurchases?: number;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  refId: string;
  productId?: string;
  productName: string;
  invoiceRef?: string;
  purchasePrice: number;
  sellingPrice: number;
  directExpenses: number;
  grossMargin: number;
  netDistributableProfit: number;
  royaltyAmount?: number;
  partnerAllocation?: number;
  paymentStatus: TransactionPaymentStatus;
  buyerRef?: string;
  sellerRef?: string;
  transactionDate: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WarrantyRecord {
  id: string;
  refId: string;
  productId?: string;
  productName: string;
  invoiceRef: string;
  serialNumber?: string;
  buyerName: string;
  buyerPhone?: string;
  startDate: string;
  endDate: string;
  type: 'Standard THEOS PC' | 'Extended Warranty';
  extendedFeePercent?: number;
  status: WarrantyStatus;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WarrantyClaim {
  id: string;
  refId: string;
  warrantyId: string;
  productName: string;
  claimDate: string;
  claimDescription: string;
  inspectionResults?: string;
  decision?: string;
  outcome?: string;
  refundAmount?: number;
  status: ClaimStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificationRecord {
  id: string;
  certificateId: string;
  productId?: string;
  productName: string;
  brand: string;
  model: string;
  category: string;
  serialNumber?: string;
  condition?: string;
  physicalCondition?: string;
  portInspection?: string;
  functionalTesting?: string;
  stressTesting?: string;
  temperatureNotes?: string;
  componentVerification?: string;
  knownFaults?: string;
  repairHistory?: string;
  inspectionDate: string;
  technicianName: string;
  status: CertFinalStatus;
  supportingImages?: string[];
  privateNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificateVerification {
  id: string;
  certificateId: string;
  productName: string;
  brand: string;
  model: string;
  category: string;
  condition?: string;
  physicalCondition?: string;
  portInspection?: string;
  functionalTesting?: string;
  stressTesting?: string;
  temperatureNotes?: string;
  componentVerification?: string;
  knownFaults?: string;
  repairHistorySummary?: string;
  inspectionDate: string;
  technicianName: string;
  status: CertFinalStatus;
  supportingImages?: string[];
}

export interface CommunityEvent {
  id: string;
  title: string;
  type: CommunityEventType;
  summary: string;
  eventDate?: string;
  platform?: string;
  externalUrl?: string;
  status: CommunityEventStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettings {
  whatsappPrimary: string;
  whatsappSecondary: string;
  email: string;
  location: string;
  whatsappCommunityUrl: string;
  whatsappCommunityCount: string;
  redditUrl: string;
  instagramUrl: string;
  weekendServiceNote: string;
  bookingSlotsNote: string;
  acceptingBookings: boolean;
  availabilityDisclaimer: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: unknown;
}

export type AdminRole = 'super_admin' | 'admin';

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  active: boolean;
  addedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MarketplaceDeal {
  id: string;
  enquiryRef: string;
  productName: string;
  mode: import('../utils/dealQuote').DealMode;
  salePrice: number;
  successFeePct: number;
  successFee: number;
  assuranceCharge: number;
  shippingCharge: number;
  buyerTotal: number;
  sellerNet: number;
  warrantyTerms: string;
  status: import('../utils/dealQuote').DealStatus;
  tracking: string;
  deliveredOn: string;
  packingEvidence: boolean;
  unboxingEvidence: boolean;
  inspectionPassed: boolean;
  resolutionNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Public seller identity is deliberately separate from private Google Auth/user records.
export interface SellerProfile {
  uid: string;
  displayName: string;
  city: string;
  bio: string;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccountActivity {
  id: string;
  kind: 'SELL' | 'BUY' | 'WTB';
  reference: string;
  title: string;
  status: string;
  productId?: string;
  updatedAt?: unknown;
}

export interface MarketplaceConversation {
  id: string;
  productId: string;
  productName: string;
  buyerUid: string;
  sellerUid: string;
  participantUids: string[];
  createdAt?: unknown;
  lastMessageAt?: unknown;
  lastMessageId: string;
  lastSenderUid: string;
  closedBy: string;
}

export interface MarketplaceMessage {
  id: string;
  senderUid: string;
  text: string;
  createdAt?: unknown;
}
