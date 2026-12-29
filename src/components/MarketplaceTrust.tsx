import { useEffect, useState, type FormEvent } from 'react';
import { Bell, CheckCircle2, Flag, ShieldCheck, Star, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listenVerification, listenBadge, requestVerification, listenReviewEntitlements, listenMyReviewSubmissions, submitSellerReview, getPublicReviews, submitReport, listenMyReports } from '../services/marketplaceTrust';
import { subscribeNotices, markNoticeRead, markAllNoticesRead } from '../services/marketplaceNotices';
import { verifiedBadgeMatches, noticePath } from '../utils/trust';
import type { SellerProfile } from '../types/models';
import { REPORT_REASONS, type SellerBadge, type SellerVerification, type ReviewEntitlement, type ReviewSubmission, type ReportKind, type ReportReason, type MarketplaceReport, type PublicReview, type MarketplaceNotice } from '../types/trust';
import { formatIST } from '../utils/format';
import { getReadableErrorMessage } from '../firebase/errors';

const panel='rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4';
const field='w-full text-sm border border-slate-300 rounded-lg px-3 py-2.5 mt-1 focus:ring-2 focus:ring-brand-500 focus:outline-none';
const primary='inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg disabled:opacity-50 cursor-pointer';
const secondary='inline-flex items-center justify-center gap-2 border border-slate-300 hover:bg-slate-50 text-sm font-semibold px-4 py-2.5 rounded-lg disabled:opacity-50 cursor-pointer';
function Fault({text}:{text:string}) {return text ? <p role="alert" className="text-xs text-red-800 bg-red-50 border border-red-100 rounded-lg p-3 break-words">{text}</p>:null;}
const errorText=(e:unknown)=>getReadableErrorMessage(e);
function useBadge(profile: SellerProfile|null) {
  const [badge,setBadge]=useState<SellerBadge|null>(null);
  useEffect(()=>{setBadge(null);if(!profile?.uid)return;return listenBadge(profile.uid,setBadge,()=>setBadge(null));},[profile?.uid]);
  return verifiedBadgeMatches(profile,badge);
}
export function SellerVerificationBadge({profile}:{profile:SellerProfile|null}) {
  const verified=useBadge(profile);
  return verified ? <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold" title="THEOS PC reviewed this seller's displayed name and city. Not a hardware inspection or payment guarantee."><ShieldCheck size={15}/> Seller verified</span> : null;
}
export function ReportButton({kind,target}:{kind:ReportKind;target:string}) {
  const {user,signInWithGoogle,authReady}=useAuth();
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState(''),[reason,setReason]=useState<ReportReason>(REPORT_REASONS[0]),[details,setDetails]=useState('');
  useEffect(()=>{setOpen(false);setSent(false);setDetails('');setError('');},[target]);
  useEffect(()=>{setSent(false);setDetails('');setError('');if(!user?.uid)setOpen(false);},[user?.uid]);
  const start=async()=>{setError('');try{if(!user?.emailVerified){await signInWithGoogle();} setOpen(true);}catch(e){setError(errorText(e));}};
  const submit=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setError('');try{await submitReport(kind,target,reason,details);setSent(true);setOpen(false);setDetails('');}catch(e){setError(errorText(e)+' If you already reported this item, check My account.');}finally{setBusy(false);}};
  if(kind==='SELLER'&&user?.uid===target)return null;
  return <div className="space-y-2">
    {sent ? <p role="status" className="inline-flex text-xs text-emerald-700 items-center gap-1"><CheckCircle2 size={14}/>Report sent privately. Track it in My account.</p>:<button type="button" disabled={!authReady} onClick={()=>void start()} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer"><Flag size={14}/>Report {kind==='LISTING'?'listing':kind==='SELLER'?'seller':'conversation'}</button>}
    <Fault text={error}/>
    {open&&user?.emailVerified&&<form onSubmit={submit} className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
      <p className="font-semibold text-sm text-slate-900">Report a concern</p><p className="text-xs text-slate-600">Only you and authorized THEOS PC moderators see this report. Chat history is not automatically shared. Include relevant context, not passwords, IDs or payment details. One report per target.</p>
      <label className="text-xs font-semibold block">Reason<select className={field} value={reason} onChange={e=>setReason(e.target.value as ReportReason)}>{REPORT_REASONS.map(r=><option key={r}>{r}</option>)}</select></label>
      <label className="text-xs font-semibold block">Description<textarea className={field} value={details} onChange={e=>setDetails(e.target.value)} minLength={10} maxLength={1000} required rows={3}/></label>
      <div className="flex flex-wrap gap-2"><button disabled={busy} className={primary}>{busy?'Submitting…':'Submit report'}</button><button type="button" className={secondary} onClick={()=>setOpen(false)}>Cancel</button></div>
    </form>}
  </div>;
}
function VerificationCard({profile,uid}:{profile:SellerProfile|null;uid:string}) {
  const verified=useBadge(profile);
  const [request,setRequest]=useState<SellerVerification|null>(null),[note,setNote]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[ready,setReady]=useState(false);
  useEffect(()=>listenVerification(uid,v=>{setRequest(v);setReady(true);},e=>{setError(errorText(e));setReady(true);}),[uid]);
  const submit=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setError('');try{await requestVerification(note);setNote('');}catch(e){setError(errorText(e));}finally{setBusy(false);}};
  const pending=request?.status==='PENDING';
  return <section className={panel}>
    <div className="flex items-center gap-3 justify-between flex-wrap"><h2 className="font-bold text-lg flex gap-2 items-center"><ShieldCheck className="text-brand-600" size={20}/>Seller verification</h2>{verified&&<span className="rounded-full bg-emerald-50 text-emerald-800 px-3 py-1 text-xs font-bold">Verified</span>}</div>
    <p className="text-sm text-slate-600">Optional manual review by THEOS PC. A verified seller badge confirms the reviewed seller contact and profile identity, not product quality or warranty.</p>
    <Fault text={error}/>
    {!ready?<p className="text-sm text-slate-500">Checking verification…</p>:request?<div className="rounded-lg bg-slate-50 p-3 text-sm"><p className="font-semibold">{request.status.replaceAll('_',' ')}</p>{request.status==='VERIFIED'&&!verified&&<p className="text-xs mt-1">Your current profile name or city no longer matches the reviewed identity. Request a new check.</p>}{request.response&&<p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap break-words">{request.response}</p>}</div>:<p className="text-xs text-slate-500">Not yet verified.</p>}
    {ready&&!pending&&!verified&&<form onSubmit={submit} className="space-y-3">
      <p className="text-xs text-slate-600">Your verified Google email, public name and city go to the private review queue. Do not upload ID documents or share financial details. We may contact you for confirmation outside the website.</p>
      <label className="block text-xs font-semibold">Optional context<textarea className={field} rows={2} value={note} onChange={e=>setNote(e.target.value)} maxLength={500} placeholder="Tell us about your seller activity"/></label>
      <button className={primary} disabled={!profile?.published||busy}>{busy?'Sending…':'Request verification'}</button>
      {!profile?.published&&<p className="text-xs text-slate-500">Save a public seller profile before requesting verification.</p>}
    </form>}
  </section>;
}
function ReviewForm({ent}:{ent:ReviewEntitlement}){
  const [rating,setRating]=useState(0),[body,setBody]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[sent,setSent]=useState(false);
  const submit=async(e:FormEvent)=>{e.preventDefault();setError('');setBusy(true);try{await submitSellerReview(ent,rating,body);setSent(true);}catch(e){setError(errorText(e));}finally{setBusy(false);}};
  return <form onSubmit={submit} className="rounded-lg border border-slate-200 p-4 space-y-3"><p className="font-semibold text-sm">{ent.productName}</p><p className="text-xs text-slate-500">Completed-deal review • Your account identity is not published.</p>
    <div className="flex gap-1" role="group" aria-label="Rating">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={n+' stars'} aria-pressed={rating===n} className="p-1 text-amber-500 hover:scale-105 cursor-pointer" onClick={()=>setRating(n)}><Star size={26} fill={n<=rating?'currentColor':'none'}/></button>)}</div>
    <label className="block text-xs font-semibold">Your honest experience<textarea className={field} rows={3} minLength={10} maxLength={800} value={body} onChange={e=>setBody(e.target.value)} required placeholder="Describe condition, communication and delivery. No personal details."/></label><p className="text-xs text-slate-500">All ratings, positive or negative, undergo the same content review. One review per confirmed deal invitation.</p>
    <Fault text={error}/><button disabled={busy||sent||!rating} className={primary}>{sent?'Submitted':busy?'Sending…':'Submit review'}</button>
  </form>;
}
export function AccountTrustPanels({profile,uid}:{profile:SellerProfile|null;uid:string}){
  const [ents,setEnts]=useState<ReviewEntitlement[]>([]),[reviews,setReviews]=useState<ReviewSubmission[]>([]),[reports,setReports]=useState<MarketplaceReport[]>([]);
  const [err,setErr]=useState(''),[loaded,setLoaded]=useState({ents:false,reviews:false,reports:false});
  useEffect(()=>{const fail=(e:Error)=>setErr(errorText(e)); const a=listenReviewEntitlements(uid,v=>{setEnts(v);setLoaded(l=>({...l,ents:true}));},fail), b=listenMyReviewSubmissions(uid,v=>{setReviews(v);setLoaded(l=>({...l,reviews:true}));},fail),c=listenMyReports(uid,v=>{setReports(v);setLoaded(l=>({...l,reports:true}));},fail);return()=>{a();b();c();};},[uid]);
  return <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
    <VerificationCard profile={profile} uid={uid}/>
    <section className={panel}><h2 className="text-lg font-bold flex gap-2 items-center"><Star size={20} className="text-brand-600"/>My seller reviews</h2><p className="text-sm text-slate-600">Reviews unlock when THEOS PC confirms a completed account-linked deal.</p><Fault text={err}/>
      {!loaded.ents||!loaded.reviews?<p className="text-sm text-slate-500">Loading reviews…</p>:!ents.length?<p className="text-sm text-slate-500">No eligible completed deals yet.</p>:ents.map(ent=>{const review=reviews.find(r=>r.id===ent.id);return review?<div key={ent.id} className="rounded-lg border border-slate-200 p-3 text-sm"><p className="font-semibold">{ent.productName}</p><p className="text-amber-700">{review.rating}/5 · {review.status}</p><p className="mt-1 whitespace-pre-wrap break-words">{review.body}</p>{review.response&&<p className="mt-2 text-xs text-slate-600">{review.response}</p>}</div>:<ReviewForm key={ent.id} ent={ent}/>;})}
    </section>
    <section className={panel+' lg:col-span-2'}><h2 className="font-bold text-lg flex gap-2 items-center"><Flag size={20} className="text-brand-600"/>My reports</h2><p className="text-xs text-slate-500">Reports are private. For urgent safety concerns, contact THEOS PC directly.</p>
      {!loaded.reports?<p className="text-sm text-slate-500">Loading reports…</p>:!reports.length?<p className="text-sm text-slate-500">No reports submitted.</p>:reports.map(r=><div key={r.id} className="border-t border-slate-100 pt-3 space-y-1 text-sm"><p className="font-semibold">{r.kind} · {r.reason} <span className="text-brand-700 text-xs">{r.status.replaceAll('_',' ')}</span></p><p className="text-xs text-slate-500 break-all">{r.target} · {formatIST(r.createdAt)}</p><p className="whitespace-pre-wrap break-words">{r.details}</p>{r.response&&<p className="text-xs text-slate-600">THEOS PC: {r.response}</p>}</div>)}
    </section>
  </div>;
}
export function SellerReviewsPanel({uid}:{uid:string}){
  const [items,setItems]=useState<PublicReview[]>([]),[count,setCount]=useState<number|null>(null),[rating,setRating]=useState<number|null>(null),[error,setError]=useState('');
  useEffect(()=>{let live=true;setCount(null);setItems([]);setRating(null);setError('');getPublicReviews(uid).then(r=>{if(live){setItems(r.items);setRating(r.rating);setCount(r.count);}}).catch(e=>{if(live)setError(errorText(e));});return()=>{live=false;};},[uid]);
  return <section className={panel}>
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Seller ratings &amp; reviews</h2>{count!==null&&count>0&&rating!==null&&<div className="flex items-center gap-2"><Star size={20} className="text-amber-500" fill="currentColor"/><strong className="text-lg">{rating.toFixed(1)} / 5</strong><span className="text-sm text-slate-500">({count} published {count===1?'review':'reviews'})</span></div>}</div>
    <p className="text-xs text-slate-500">Reviews are from completed, account-linked marketplace deals. Ratings are not Google Business reviews.</p>
    <Fault text={error}/>
    {!error&&count===null?<p className="text-sm text-slate-500">Loading seller reviews…</p>:count===0?<p className="text-sm text-slate-500">No published reviews yet.</p>:items.map(r=><article key={r.id} className="border-t border-slate-200 pt-4 space-y-2"><div className="flex items-center gap-2 flex-wrap"><span className="text-amber-600 font-semibold flex items-center gap-1"><Star size={16} fill="currentColor"/>{r.rating}/5</span><span className="text-xs text-emerald-800 font-semibold bg-emerald-50 rounded-full px-2 py-1">Completed deal</span><span className="text-xs text-slate-500">{formatIST(r.publishedAt)}</span></div><p className="font-semibold text-sm">{r.productName}</p><p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{r.body}</p></article>)}
    {count!==null&&count>items.length&&<p className="text-xs text-slate-500">Showing the latest {items.length} published reviews. Rating reflects all published reviews.</p>}
  </section>;
}
export function NoticeBell({uid,onNavigate}:{uid:string;onNavigate:(path:string)=>void}){
  const [notices,setNotices]=useState<MarketplaceNotice[]>([]),[ready,setReady]=useState(false);
  useEffect(()=>{setNotices([]);setReady(false);return subscribeNotices(uid,i=>{setNotices(i);setReady(true);},()=>setReady(false));},[uid]);
  const unread=notices.filter(n=>!n.read).length;
  return <button className="relative w-9 h-9 rounded-lg hover:bg-slate-800 flex items-center justify-center cursor-pointer" onClick={()=>onNavigate('/notifications')} aria-label={ready?'Notifications, '+unread+' unread in latest 100':'Notifications'} title="Notifications"><Bell size={20}/>{ready&&unread>0&&<span className="absolute -top-1 -right-1 bg-red-600 rounded-full min-w-4 px-1 text-[10px] font-bold text-white text-center leading-4">{unread>99?'99+':unread}</span>}</button>;
}
export function NotificationsPage({onNavigate}:{onNavigate:(path:string)=>void}){
  const {user}=useAuth();
  if(!user?.emailVerified)return <div className="max-w-2xl p-8 mx-auto"><div className={panel}><h1 className="text-xl font-bold">Notifications</h1><p>Sign in to see private marketplace updates.</p><button className={primary} onClick={()=>onNavigate('/account')}>My account</button></div></div>;
  return <Notices key={user.uid} uid={user.uid} onNavigate={onNavigate}/>;
}
function Notices({uid,onNavigate}:{uid:string;onNavigate:(path:string)=>void}){
  const [items,setItems]=useState<MarketplaceNotice[]>([]),[ready,setReady]=useState(false),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>subscribeNotices(uid,v=>{setItems(v);setReady(true);},e=>{setErr(errorText(e));setReady(true);}),[uid]);
  const open=async(n:MarketplaceNotice)=>{try{if(!n.read)await markNoticeRead(uid,n.id);onNavigate(noticePath(n));}catch(e){setErr(errorText(e));}};
  const markAll=async()=>{setBusy(true);try{await markAllNoticesRead(uid,items);}catch(e){setErr(errorText(e));}finally{setBusy(false);}};
  return <div className="max-w-4xl px-4 sm:px-6 py-9 mx-auto space-y-5"><div className="flex flex-wrap justify-between items-center gap-3"><div><h1 className="font-display font-bold text-3xl">Notifications</h1><p className="text-sm text-slate-600 mt-1">Your latest 100 marketplace updates. Read status syncs across devices.</p></div><button className={secondary} disabled={busy||!items.some(i=>!i.read)} onClick={()=>void markAll()}>Mark all displayed as read</button></div><Fault text={err}/><section className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">{!ready?<p className="p-6 text-slate-500 text-sm">Loading…</p>:!items.length?<p className="p-6 text-slate-500 text-sm">No notifications yet.</p>:items.map(n=><button key={n.id} className={'p-4 sm:p-5 w-full text-left flex items-center gap-3 hover:bg-slate-50 cursor-pointer '+(!n.read?'bg-brand-50':'')} onClick={()=>void open(n)}><span className={'w-2 h-2 rounded-full shrink-0 '+(!n.read?'bg-brand-600':'bg-slate-300')}/><div className="flex-1 min-w-0"><p className="text-xs text-brand-700 font-semibold">{n.kind}</p><p className="font-semibold text-sm break-words">{n.kind==='MESSAGE'?'New message about '+n.title:n.title}</p><p className="text-xs text-slate-500">{formatIST(n.createdAt)}</p></div><ArrowUpRight size={17}/></button>)}</section></div>;
}
