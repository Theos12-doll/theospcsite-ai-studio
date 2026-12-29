import { useEffect, useState } from 'react';
import { ArrowUpRight, Pause, Play, Star } from 'lucide-react';
import { GOOGLE_BUSINESS_LINK, type BusinessReview } from '../types/googleReviews';
import { subscribeBusinessReviews } from '../services/businessReviews';
import { businessReviewUrl } from '../utils/businessReviews';
import './businessReviews.css';

function ReviewCard({review, duplicate=false}:{review:BusinessReview;duplicate?:boolean}) {
  return <article aria-hidden={duplicate||undefined} className="theos-review-card flex flex-col gap-4 bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-1" aria-label={review.rating+' out of 5 stars'}>{Array.from({length:5},(_,i)=><Star key={i} size={16} aria-hidden className={i<review.rating?'text-amber-500 fill-amber-500':'text-slate-300'}/>)}</span>
      <span className="text-xs font-semibold text-slate-600">Google review</span>
    </div>
    <p className="whitespace-pre-wrap break-words text-sm text-slate-700 leading-relaxed flex-1">“{review.text}”{review.excerpt && <span className="block text-xs text-slate-500 mt-2">(Excerpt)</span>}</p>
    <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
      <span className="w-9 h-9 rounded-full bg-brand-50 text-brand-700 inline-flex items-center justify-center font-semibold shrink-0" aria-hidden>{Array.from(review.name)[0]?.toUpperCase()}</span>
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold break-words text-slate-900">{review.name}</p><span className="text-xs text-slate-500">Originally posted on Google</span></div>
      {!duplicate&&<a href={businessReviewUrl(review.sourceUrl)} target="_blank" rel="noopener noreferrer" title="Open on Google" aria-label={'Open Google review by '+review.name} className="shrink-0 text-brand-700"><ArrowUpRight size={16}/></a>}
    </div>
  </article>;
}
export function GoogleBusinessReviews(){
  const [reviews,setReviews]=useState<BusinessReview[]>([]),[paused,setPaused]=useState(false),[ready,setReady]=useState(false);
  useEffect(()=>subscribeBusinessReviews(items=>{setReviews(items);setReady(true);},()=>{setReviews([]);setReady(true);}),[]);
  // Two equal tracks, each long enough to fill the desktop viewport. Only the
  // first occurrence is accessible; duplicated cards are purely visual.
  const copies=reviews.length>1?Math.ceil(4/reviews.length):1;
  const group=Array.from({length:copies},()=>reviews).flat();
  const moving=reviews.length>1;
  return <section data-scroll-reveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12" aria-labelledby="google-review-heading">
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-5 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div><h2 id="google-review-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Trusted by our customers</h2><p className="text-sm text-slate-600 mt-2 max-w-xl">{reviews.length?'Selected customer reviews originally posted on Google.':'Read genuine customer feedback on our Google Business Profile.'}</p></div>
        <div className="flex flex-wrap gap-2 items-center">
          <a href={GOOGLE_BUSINESS_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-4 py-3 text-sm font-semibold">View all reviews on Google <ArrowUpRight size={16}/></a>
          {moving&&<button type="button" onClick={()=>setPaused(p=>!p)} aria-label={paused?'Resume review carousel':'Pause review carousel'} aria-pressed={paused} title={paused?'Resume carousel':'Pause carousel'} className="theos-review-pause p-3 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100">{paused?<Play size={18}/>:<Pause size={18}/>}</button>}
        </div>
      </div>
      {!ready&&<p className="text-sm text-slate-500" role="status">Loading customer reviews…</p>}
      {!!reviews.length&&<div className={'theos-review-window '+(moving?'theos-review-moving ':'')+(paused?'theos-review-paused':'')}>
        <div className="theos-review-track" style={{animationDuration:Math.max(24,group.length*8)+'s'}}>
          <div className="theos-review-group">{group.map((r,i)=><ReviewCard key={r.id+'-'+i} review={r} duplicate={i>=reviews.length}/>)}</div>
          {moving&&<div className="theos-review-group theos-review-duplicate" aria-hidden="true">{group.map((r,i)=><ReviewCard key={r.id+'-copy-'+i} review={r} duplicate/>)}</div>}
        </div>
      </div>}
      {!!reviews.length&&<p className="text-xs text-slate-500">Manually curated and displayed with permission; not a live feed or a complete set of Google reviews. Marketplace seller reviews are separate.</p>}
    </div>
  </section>;
}
