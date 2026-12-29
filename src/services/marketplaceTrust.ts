import { average, collection, count, doc, getDoc, getDocs, getAggregateFromServer, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { validMarketplaceId } from '../utils/accountChat';
import { reviewInput, reportId } from '../utils/trust';
import { addAdminNotice } from './marketplaceNotices';
import type { SellerVerification, SellerBadge, ReviewEntitlement, ReviewSubmission, PublicReview, MarketplaceReport, VerificationStatus, ReviewStatus, ReportKind, ReportReason, ReportStatus } from '../types/trust';
import { REPORT_REASONS } from '../types/trust';

function uid() {
  const user = auth.currentUser;
  if (!user?.emailVerified) throw Error('Sign in with a verified Google account.');
  return user.uid;
}
const map = <T>(s: { docs: { id: string; data: () => any }[] }): T[] => s.docs.map(d => ({ ...d.data(), id: d.id }) as T);
export function listenVerification(id: string, next: (v: SellerVerification|null) => void, error: (e: Error) => void) {
  return onSnapshot(doc(db,'sellerVerifications',id), s => next(s.exists() ? s.data() as SellerVerification : null),error);
}
export function listenBadge(id: string, next: (v: SellerBadge|null) => void, error: (e: Error) => void) {
  return onSnapshot(doc(db,'sellerTrust',id), s => next(s.exists() ? s.data() as SellerBadge : null),error);
}
export async function requestVerification(note: string) {
  const id=uid(), email=auth.currentUser?.email;
  if (!email) throw Error('Google account email is missing.');
  await runTransaction(db, async tx => {
    const profile=await tx.get(doc(db,'sellerProfiles',id)), ref=doc(db,'sellerVerifications',id), prior=await tx.get(ref);
    if (!profile.exists() || !profile.data().published) throw Error('Publish your seller profile first.');
    const p=profile.data(), v=prior.data();
    if (v?.status==='PENDING') throw Error('A request is already awaiting review.');
    if (v?.status==='VERIFIED' && v.displayName===p.displayName && v.city===p.city) throw Error('This profile is already verified.');
    tx.set(ref,{uid:id,displayName:p.displayName,city:p.city,email,note:note.trim().slice(0,500),status:'PENDING',response:'',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    // Remove any previous active badge when a changed identity requests a fresh check.
    // Old badge naturally stops matching changed profile fields; admin owns all badge writes.
  });
}
export async function decideVerification(id:string, status: Exclude<VerificationStatus,'PENDING'>, response:string, confirmed:boolean) {
  const reason=response.trim();
  if (reason.length<5||reason.length>500) throw Error('Enter a clear outcome (5–500 characters).');
  if(status==='VERIFIED'&&!confirmed)throw Error('Confirm you actually checked the seller contact and identity.');
  await runTransaction(db,async tx=>{
    const ref=doc(db,'sellerVerifications',id), snap=await tx.get(ref), profile=await tx.get(doc(db,'sellerProfiles',id));
    if(!snap.exists())throw Error('Verification request no longer exists.');
    const v=snap.data(), p=profile.data();
    if(status==='VERIFIED'&&(v.status!=='PENDING'||!p?.published||p.displayName!==v.displayName||p.city!==v.city))throw Error('Profile changed or is no longer public. Decline and ask for a new request.');
    if(status==='DECLINED'&&v.status!=='PENDING'||status==='REVOKED'&&v.status!=='VERIFIED')throw Error('Invalid verification transition.');
    tx.update(ref,{status,response:reason,updatedAt:serverTimestamp()});
    tx.set(doc(db,'sellerTrust',id),{uid:id,displayName:v.displayName,city:v.city,verified:status==='VERIFIED',updatedAt:serverTimestamp()});
    addAdminNotice(tx,id,'VERIFICATION',id,'Seller verification: '+status.toLowerCase());
  });
}
export async function listVerificationRequests(status:VerificationStatus){return map<SellerVerification>(await getDocs(query(collection(db,'sellerVerifications'),where('status','==',status),limit(100))));}
export async function grantReview(dealId: string) {
  if(!validMarketplaceId(dealId))throw Error('Invalid deal.');
  await runTransaction(db,async tx=>{
    const d=await tx.get(doc(db,'marketplaceDeals',dealId));
    if(!d.exists()||d.data().status!=='COMPLETED')throw Error('Only completed deals qualify.');
    const enquiryId=d.data().enquiryRef;
    if(!validMarketplaceId(enquiryId))throw Error('Deal needs an exact product enquiry reference.');
    const q=await tx.get(doc(db,'productEnquiries',enquiryId)), ent=doc(db,'reviewEntitlements',enquiryId), existing=await tx.get(ent);
    if(existing.exists())throw Error('A review invitation already exists for this enquiry.');
    const e=q.data();
    if(!q.exists()||!e?.ownerUid||!e.productId)throw Error('A signed-in buyer product enquiry is required.');
    const item=await tx.get(doc(db,'products',e.productId)), p=item.data();
    if(!p?.sellerUid||p.sellerUid===e.ownerUid)throw Error('Listing must be linked to a different seller account.');
    const publicReviewId=doc(collection(db,'sellerReviews',p.sellerUid,'items')).id;
    tx.set(ent,{dealId,buyerUid:e.ownerUid,sellerUid:p.sellerUid,productId:e.productId,productName:e.productName,publicReviewId,createdAt:serverTimestamp()});
    tx.set(doc(db,'reviewPublicationKeys',publicReviewId),{enquiryId,sellerUid:p.sellerUid,createdAt:serverTimestamp()});
    addAdminNotice(tx,e.ownerUid,'REVIEW',enquiryId,'Your completed deal is eligible for a seller review.');
  });
}
export function listenReviewEntitlements(buyer: string,next:(v:ReviewEntitlement[])=>void,error:(e:Error)=>void){return onSnapshot(query(collection(db,'reviewEntitlements'),where('buyerUid','==',buyer),limit(100)),s=>next(map<ReviewEntitlement>(s)),error);}
export function listenMyReviewSubmissions(buyer:string,next:(v:ReviewSubmission[])=>void,error:(e:Error)=>void){return onSnapshot(query(collection(db,'marketplaceReviewSubmissions'),where('buyerUid','==',buyer),limit(100)),s=>next(map<ReviewSubmission>(s)),error);}
export async function submitSellerReview(ent:ReviewEntitlement,rating:number,text:string){
  const buyer=uid();
  if(buyer!==ent.buyerUid||buyer===ent.sellerUid)throw Error('This review invitation is not yours.');
  await setDoc(doc(db,'marketplaceReviewSubmissions',ent.id),{buyerUid:buyer,sellerUid:ent.sellerUid,...reviewInput(rating,text),status:'PENDING',response:'',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
}
export async function listReviewRequests(status:ReviewStatus){return map<ReviewSubmission>(await getDocs(query(collection(db,'marketplaceReviewSubmissions'),where('status','==',status),limit(100))));}
export async function moderateReview(id:string,status:Exclude<ReviewStatus,'PENDING'>,response:string){
  const reason=response.trim();
  if(reason.length<5||reason.length>500)throw Error('Enter a moderation reason (5–500 characters).');
  await runTransaction(db,async tx=>{
    const ref=doc(db,'marketplaceReviewSubmissions',id), s=await tx.get(ref), e=await tx.get(doc(db,'reviewEntitlements',id));
    if(!s.exists()||!e.exists())throw Error('Review or completed deal invitation is missing.');
    const r=s.data(), ent=e.data();
    if((status==='PUBLISHED'||status==='DECLINED')&&r.status!=='PENDING'||status==='HIDDEN'&&r.status!=='PUBLISHED')throw Error('Invalid review transition.');
    const pub=doc(db,'sellerReviews',ent.sellerUid,'items',ent.publicReviewId);
    if(status==='PUBLISHED')tx.set(pub,{rating:r.rating,body:r.body,productName:ent.productName,publishedAt:serverTimestamp()});
    if(status==='HIDDEN')tx.delete(pub);
    tx.update(ref,{status,response:reason,updatedAt:serverTimestamp()});
    addAdminNotice(tx,r.buyerUid,'REVIEW',id,'Your seller review: '+status.toLowerCase());
    if(status==='PUBLISHED'||status==='HIDDEN')addAdminNotice(tx,r.sellerUid,'REVIEW',id,status==='PUBLISHED'?'A completed-deal review was published.':'A seller review was removed after moderation.');
  });
}
export async function getPublicReviews(seller:string){
  if(!validMarketplaceId(seller))throw Error('Invalid seller.');
  const rows=collection(db,'sellerReviews',seller,'items');
  const [result,aggregate]=await Promise.all([getDocs(query(rows,orderBy('publishedAt','desc'),limit(20))),getAggregateFromServer(query(rows),{total:count(),rating:average('rating')})]);
  const data=aggregate.data();
  return {items:map<PublicReview>(result),count:data.total,rating:data.rating};
}
export async function submitReport(kind:ReportKind,target:string,reason:ReportReason,details:string){
  const reporterUid=uid(), id=reportId(reporterUid,kind,target), text=details.trim();
  if(!REPORT_REASONS.includes(reason)||text.length<10||text.length>1000)throw Error('Choose a reason and describe the concern in 10–1,000 characters.');
  await setDoc(doc(db,'marketplaceReports',id),{reporterUid,kind,target,reason,details:text,status:'OPEN',response:'',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
}
export function listenMyReports(reporterUid:string,next:(v:MarketplaceReport[])=>void,error:(e:Error)=>void){return onSnapshot(query(collection(db,'marketplaceReports'),where('reporterUid','==',reporterUid),limit(100)),s=>next(map<MarketplaceReport>(s)),error);}
export async function listReports(status:ReportStatus){return map<MarketplaceReport>(await getDocs(query(collection(db,'marketplaceReports'),where('status','==',status),limit(100))));}
export async function resolveReport(id:string,status:Exclude<ReportStatus,'OPEN'>,response:string){
  const reason=response.trim();
  if(reason.length<5||reason.length>500)throw Error('Enter a response (5–500 characters).');
  await runTransaction(db,async tx=>{
    const ref=doc(db,'marketplaceReports',id), s=await tx.get(ref), r=s.data();
    if(!s.exists()||!r||!['OPEN','UNDER_REVIEW'].includes(r.status))throw Error('Report is no longer open.');
    if(status===r.status)throw Error('Choose a new status.');
    tx.update(ref,{status,response:reason,updatedAt:serverTimestamp()});
    addAdminNotice(tx,r.reporterUid,'REPORT',id,'Your marketplace report: '+status.toLowerCase().replaceAll('_',' '));
  });
}
