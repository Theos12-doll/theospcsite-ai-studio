// No user-supplied identifier may inject a document path or the thread separator.
const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;
export function validMarketplaceId(value: string): boolean { return SAFE_ID.test(value); }
export function conversationId(productId: string, buyerUid: string, sellerUid: string): string {
  if (![productId, buyerUid, sellerUid].every(validMarketplaceId) || buyerUid === sellerUid) throw new Error('Invalid conversation participants.');
  return [productId, buyerUid, sellerUid].join('~');
}
export function cleanChatText(value: string): string {
  const text = value.trim();
  if (!text || text.length > 2000) throw new Error('Enter a message between 1 and 2,000 characters.');
  return text;
}
export function publicProfileInput(name: string, city: string, bio: string, published: boolean) {
  const displayName = name.trim(), location = city.trim(), about = bio.trim();
  if (displayName.length < 2 || displayName.length > 60 || location.length < 2 || location.length > 80 || about.length > 500) throw new Error('Enter a public display name (2–60 characters), city (2–80) and short bio (up to 500).');
  return { displayName, city: location, bio: about, published };
}
