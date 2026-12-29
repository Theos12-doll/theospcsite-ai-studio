export const GOOGLE_BUSINESS_LINK = 'https://share.google/cxe6fHSJsPbxdqIC1';
export interface BusinessReviewInput {
  name: string;
  rating: number;
  text: string;
  sourceUrl: string;
  excerpt: boolean;
  permissionConfirmed: boolean;
  published: boolean;
  displayOrder: number;
}
export interface BusinessReview extends BusinessReviewInput {
  id: string;
  createdAt: unknown;
  updatedAt: unknown;
}
