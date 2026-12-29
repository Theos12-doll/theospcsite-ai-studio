import { GOOGLE_BUSINESS_LINK, type BusinessReviewInput } from '../types/googleReviews';

// Restrict individual review links to Google Maps or Google share links.
export function validGoogleReviewUrl(value: string): boolean {
  if (!value.trim()) return true;
  if (value.length > 600) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
      (['share.google','maps.app.goo.gl','g.page'].includes(u.hostname) ||
        (['google.com','www.google.com'].includes(u.hostname) && (u.pathname === '/maps' || u.pathname.startsWith('/maps/'))));
  } catch { return false; }
}
export function businessReviewUrl(value: string) {
  return value.trim() && validGoogleReviewUrl(value.trim()) ? value.trim() : GOOGLE_BUSINESS_LINK;
}
export function businessReviewInput(input: BusinessReviewInput): BusinessReviewInput {
  const { rating, excerpt, permissionConfirmed, published, displayOrder } = input;
  const name = input.name.trim(), text = input.text.trim(), sourceUrl = input.sourceUrl.trim();
  if (name.length < 2 || name.length > 80) throw Error('Use the reviewer’s approved display name (2–80 characters).');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw Error('Enter the actual Google rating (1–5 stars).');
  if (text.length < 2 || text.length > 1000) throw Error('Enter the genuine review or approved excerpt (2–1,000 characters).');
  if (!validGoogleReviewUrl(sourceUrl)) throw Error('Use a Google Maps or Google share link, or leave it blank.');
  if (!Number.isInteger(displayOrder) || displayOrder < 0 || displayOrder > 999) throw Error('Display order must be a whole number from 0 to 999.');
  if (published && !permissionConfirmed) throw Error('Confirm the reviewer’s permission before publishing.');
  return { name, rating, text, sourceUrl, excerpt, permissionConfirmed, published, displayOrder };
}
export function sortBusinessReviews<T extends { id: string; displayOrder: number }>(reviews: T[]): T[] {
  return [...reviews].sort((a,b)=>a.displayOrder-b.displayOrder||a.id.localeCompare(b.id));
}
