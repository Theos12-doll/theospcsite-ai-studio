import {
  collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, runTransaction,
  serverTimestamp, setDoc, updateDoc, where, writeBatch, startAfter,
  type QueryDocumentSnapshot
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import type { AccountActivity, MarketplaceConversation, MarketplaceMessage, Product, SellerProfile } from '../types/models';
import { cleanChatText, conversationId, publicProfileInput, validMarketplaceId } from '../utils/accountChat';
import { noticeRef, noticePayload } from './marketplaceNotices';
import { isActiveListing } from './db';

function signedInUid() {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('Sign in with a verified Google account first.');
  return user.uid;
}

export async function getSellerProfile(uid: string): Promise<SellerProfile | null> {
  if (!validMarketplaceId(uid)) return null;
  const snapshot = await getDoc(doc(db, 'sellerProfiles', uid));
  return snapshot.exists() ? { ...snapshot.data(), uid } as SellerProfile : null;
}
export async function saveSellerProfile(name: string, city: string, bio: string, published: boolean) {
  const uid = signedInUid();
  const payload = publicProfileInput(name, city, bio, published);
  const ref = doc(db, 'sellerProfiles', uid);
  await runTransaction(db, async tx => {
    const prior = await tx.get(ref);
    if (prior.exists()) tx.update(ref, { ...payload, updatedAt: serverTimestamp() });
    else tx.set(ref, { uid, ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
}

export async function fetchSellerListings(uid: string): Promise<Product[]> {
  if (!validMarketplaceId(uid)) return [];
  const snap = await getDocs(query(collection(db, 'products'), where('sellerUid', '==', uid), limit(150)));
  return snap.docs.map(d => ({ ...d.data(), id: d.id }) as Product).filter(isActiveListing);
}

export function subscribeActivity(uid: string, onValue: (items: AccountActivity[]) => void, onError: (error: Error) => void) {
  return onSnapshot(query(collection(db, 'accountActivity', uid, 'entries'), orderBy('updatedAt', 'desc'), limit(100)),
    s => onValue(s.docs.map(d => ({ ...d.data(), id: d.id }) as AccountActivity)), onError);
}

// The deterministic ID is enforced by Firestore rules. Existing threads are
// returned without modifying membership, even if the original listing later sells.
export async function openListingConversation(product: Product): Promise<string> {
  const buyerUid = signedInUid();
  const sellerUid = product.sellerUid;
  if (!sellerUid || !isActiveListing(product)) throw new Error('This listing does not accept new chats. Contact THEOS PC instead.');
  const id = conversationId(product.id, buyerUid, sellerUid);
  const target = doc(db, 'marketplaceConversations', id);
  try {
    await setDoc(target, {
      productId: product.id, productName: product.name, buyerUid, sellerUid,
      participantUids: [buyerUid, sellerUid], createdAt: serverTimestamp(),
      lastMessageAt: serverTimestamp(), lastMessageId: '', lastSenderUid: '', closedBy: '',
    });
  } catch (error) {
    // A concurrent or prior creation may fail because updates cannot overwrite a thread.
    const prior = await getDoc(target).catch(() => null);
    if (!prior?.exists() || prior.data().buyerUid !== buyerUid || prior.data().sellerUid !== sellerUid) throw error;
  }
  return id;
}
export function subscribeConversations(uid: string, onValue: (items: MarketplaceConversation[]) => void, onError: (error: Error) => void) {
  return onSnapshot(query(collection(db, 'marketplaceConversations'), where('participantUids', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc'), limit(100)), s => onValue(s.docs.map(d => ({ ...d.data(), id: d.id }) as MarketplaceConversation)), onError);
}
export function subscribeMessages(id: string, onValue: (items: MarketplaceMessage[], oldest?: QueryDocumentSnapshot) => void, onError: (error: Error) => void) {
  return onSnapshot(query(collection(db, 'marketplaceConversations', id, 'messages'), orderBy('createdAt', 'desc'), limit(50)),
    s => onValue(s.docs.map(d => ({ ...d.data(), id: d.id }) as MarketplaceMessage).reverse(), s.docs.at(-1)), onError);
}
export async function loadOlderMessages(id: string, cursor: QueryDocumentSnapshot) {
  const s = await getDocs(query(collection(db, 'marketplaceConversations', id, 'messages'), orderBy('createdAt', 'desc'), startAfter(cursor), limit(50)));
  return { items: s.docs.map(d => ({ ...d.data(), id: d.id }) as MarketplaceMessage).reverse(), oldest: s.docs.at(-1) };
}
export async function sendMarketplaceMessage(id: string, text: string) {
  const senderUid = signedInUid(), clean = cleanChatText(text);
  const thread = doc(db, 'marketplaceConversations', id);
  const current = await getDoc(thread);
  const data = current.data();
  if (!data || !data.participantUids?.includes(senderUid) || data.closedBy) {
    throw Error('This conversation is unavailable or closed.');
  }
  const recipient = data.buyerUid === senderUid ? data.sellerUid : data.buyerUid;
  const message = doc(collection(thread, 'messages'));
  const batch = writeBatch(db);
  batch.set(message, { senderUid, text: clean, createdAt: serverTimestamp() });
  batch.update(thread, { lastMessageAt: serverTimestamp(), lastMessageId: message.id, lastSenderUid: senderUid });
  batch.set(noticeRef(recipient, message.id), noticePayload('MESSAGE', id, data.productName));
  await batch.commit();
}
export async function closeMarketplaceConversation(id: string) {
  const uid = signedInUid();
  await updateDoc(doc(db, 'marketplaceConversations', id), { closedBy: uid });
}
