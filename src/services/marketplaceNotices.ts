import { collection, doc, onSnapshot, query, orderBy, limit, serverTimestamp, updateDoc, writeBatch, type Transaction } from 'firebase/firestore';
import { db } from '../firebase/config';
import type { MarketplaceNotice, NoticeKind } from '../types/trust';
export const noticeRef = (uid: string, id?: string) => id ? doc(db, 'marketplaceNotices', uid, 'items', id) : doc(collection(db, 'marketplaceNotices', uid, 'items'));
export const noticePayload = (kind: NoticeKind, reference: string, title: string) => ({ kind, reference, title: title.slice(0, 180), read: false, createdAt: serverTimestamp() });
export function addAdminNotice(tx: Transaction, uid: string, kind: Exclude<NoticeKind,'MESSAGE'>, reference: string, title: string) {
  tx.set(noticeRef(uid), noticePayload(kind, reference, title));
}
export function subscribeNotices(uid: string, onValue: (items: MarketplaceNotice[]) => void, onError: (error: Error) => void) {
  return onSnapshot(query(collection(db, 'marketplaceNotices', uid, 'items'), orderBy('createdAt','desc'), limit(100)),
    s => onValue(s.docs.map(d => ({ ...d.data(), id: d.id }) as MarketplaceNotice)), onError);
}
export async function markNoticeRead(uid: string, id: string) {
  await updateDoc(noticeRef(uid, id), { read: true });
}
export async function markAllNoticesRead(uid: string, items: MarketplaceNotice[]) {
  const batch = writeBatch(db); const unread = items.filter(i => !i.read).slice(0,100);
  unread.forEach(i => batch.update(noticeRef(uid, i.id), { read: true }));
  if (unread.length) await batch.commit();
}
