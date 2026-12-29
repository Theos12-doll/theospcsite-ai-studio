import { collection, doc, getDocs, limit, onSnapshot, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { logAdminAction } from './db';
import type { BusinessReview, BusinessReviewInput } from '../types/googleReviews';
import { businessReviewInput, sortBusinessReviews } from '../utils/businessReviews';
import { validMarketplaceId } from '../utils/accountChat';

const reviews = collection(db, 'businessReviews');
const toReview = (d: { id: string; data: () => any }) => ({ ...d.data(), id: d.id } as BusinessReview);
export function subscribeBusinessReviews(next: (items: BusinessReview[])=>void, error: (error: Error)=>void) {
  return onSnapshot(query(reviews,where('published','==',true),limit(100)), s => next(sortBusinessReviews(s.docs.map(toReview)).slice(0,24)),error);
}
export async function listBusinessReviews() {
  const result = await getDocs(query(reviews,limit(100)));
  return sortBusinessReviews(result.docs.map(toReview));
}
export async function saveBusinessReview(value: BusinessReviewInput,id?: string) {
  const payload = businessReviewInput(value);
  if (id && !validMarketplaceId(id)) throw Error('Invalid review.');
  const ref = id ? doc(reviews,id) : doc(reviews);
  await runTransaction(db,async tx => {
    if(id) {
      const prior=await tx.get(ref);
      if(!prior.exists()) throw Error('Review no longer exists.');
      tx.update(ref,{...payload,updatedAt:serverTimestamp()});
    } else {
      tx.set(ref,{...payload,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    }
  });
  await logAdminAction(id?'UPDATE':'CREATE','businessReviews',ref.id,payload.published?'Saved published Google customer review':'Saved private Google customer review draft');
  return ref.id;
}
export async function deleteBusinessReview(id: string) {
  if(!validMarketplaceId(id)) throw Error('Invalid review.');
  await runTransaction(db,async tx => {
    const ref=doc(reviews,id), snap=await tx.get(ref);
    if(!snap.exists()) throw Error('Review no longer exists.');
    tx.delete(ref);
  });
  await logAdminAction('DELETE','businessReviews',id,'Deleted curated Google customer review');
}
