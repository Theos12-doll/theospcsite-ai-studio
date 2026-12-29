export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'DECLINED' | 'REVOKED';
export interface SellerVerification {
  uid: string; displayName: string; city: string; email: string; note: string;
  status: VerificationStatus; response: string; createdAt: unknown; updatedAt: unknown;
}
export interface SellerBadge { uid: string; displayName: string; city: string; verified: boolean; updatedAt: unknown }
export type ReviewStatus = 'PENDING' | 'PUBLISHED' | 'DECLINED' | 'HIDDEN';
export interface ReviewEntitlement {
  id: string; dealId: string; buyerUid: string; sellerUid: string; productId: string; productName: string;
  publicReviewId: string; createdAt: unknown;
}
export interface ReviewSubmission {
  id: string; buyerUid: string; sellerUid: string; rating: number; body: string; status: ReviewStatus;
  response: string; createdAt: unknown; updatedAt: unknown;
}
export interface PublicReview { id: string; rating: number; body: string; productName: string; publishedAt: unknown }
export type ReportKind = 'LISTING' | 'SELLER' | 'CONVERSATION';
export const REPORT_REASONS = ['Misleading information', 'Suspected scam', 'Harassment or abuse', 'Prohibited or stolen item', 'Other'] as const;
export type ReportReason = typeof REPORT_REASONS[number];
export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
export interface MarketplaceReport {
  id: string; reporterUid: string; kind: ReportKind; target: string; reason: ReportReason; details: string;
  status: ReportStatus; response: string; createdAt: unknown; updatedAt: unknown;
}
export type NoticeKind = 'MESSAGE' | 'ACTIVITY' | 'VERIFICATION' | 'REVIEW' | 'REPORT';
export interface MarketplaceNotice {
  id: string; kind: NoticeKind; reference: string; title: string; read: boolean; createdAt: unknown;
}
