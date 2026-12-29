import { validMarketplaceId } from './accountChat';
import type { SellerBadge, MarketplaceNotice, ReportKind } from '../types/trust';
import type { SellerProfile } from '../types/models';

export function verifiedBadgeMatches(profile: SellerProfile | null, badge: SellerBadge | null): boolean {
  return !!(profile && badge && badge.verified && badge.uid === profile.uid &&
    badge.displayName === profile.displayName && badge.city === profile.city);
}
export function reviewInput(rating: number, text: string) {
  const body = text.trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.length < 10 || body.length > 800)
    throw Error('Choose 1–5 stars and write a review of 10–800 characters.');
  return { rating, body };
}
export function reportId(uid: string, kind: ReportKind, target: string) {
  if (!validMarketplaceId(uid) || !['LISTING','SELLER','CONVERSATION'].includes(kind)) throw Error('Invalid report.');
  const parts = target.split('~');
  if (!parts.every(validMarketplaceId) || (kind === 'CONVERSATION' ? parts.length !== 3 : parts.length !== 1)) throw Error('Invalid report target.');
  return uid + '~' + kind + '~' + target;
}
export function noticePath(notice: Pick<MarketplaceNotice,'kind'|'reference'>): string {
  if (notice.kind === 'MESSAGE' && notice.reference.split('~').length === 3 && notice.reference.split('~').every(validMarketplaceId)) return '/messages/' + notice.reference;
  return '/account';
}
