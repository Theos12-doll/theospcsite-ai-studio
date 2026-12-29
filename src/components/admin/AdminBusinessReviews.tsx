import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { GOOGLE_BUSINESS_LINK, type BusinessReview, type BusinessReviewInput } from '../../types/googleReviews';
import { deleteBusinessReview, listBusinessReviews, saveBusinessReview } from '../../services/businessReviews';
import { getReadableErrorMessage } from '../../firebase/errors';

const empty: BusinessReviewInput = { name:'',rating:5,text:'',sourceUrl:'',excerpt:false,permissionConfirmed:false,published:false,displayOrder:0 };
const field='w-full rounded-lg border border-slate-300 px-3 py-2 mt-1 text-sm';
const primary='bg-brand-600 text-white hover:bg-brand-700 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 cursor-pointer';
const secondary='border border-slate-300 bg-white hover:bg-slate-50 rounded-lg px-3 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50';
export function AdminBusinessReviews(){
  const [items,setItems]=useState<BusinessReview[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
  const [form,setForm]=useState<BusinessReviewInput|null>(null),[id,setId]=useState<string|undefined>(),[error,setError]=useState(''),[success,setSuccess]=useState('');
  const refresh=async()=>{setLoading(true);try{setItems(await listBusinessReviews());}catch(e){setError(getReadableErrorMessage(e));}finally{setLoading(false);}};
  useEffect(()=>{void refresh();},[]);
  const edit=(item?:BusinessReview)=>{setError('');setSuccess('');setId(item?.id);setForm(item?{name:item.name,rating:item.rating,text:item.text,sourceUrl:item.sourceUrl,excerpt:item.excerpt,permissionConfirmed:item.permissionConfirmed,published:item.published,displayOrder:item.displayOrder}:{...empty,displayOrder:Math.min(999,items.length*10)});};
  // Changes to the quoted identity or review content require renewed confirmation.
  const changeContent=(patch:Partial<BusinessReviewInput>)=>setForm(current=>current?{...current,...patch,permissionConfirmed:false,published:false}:current);
  const change=(patch:Partial<BusinessReviewInput>)=>setForm(current=>current?{...current,...patch}:current);
  const submit=async(e:FormEvent)=>{e.preventDefault();if(!form)return;setBusy(true);setError('');setSuccess('');try{
    await saveBusinessReview(form,id);setSuccess(form.published?'Review published to the homepage.':'Review saved privately.');setForm(null);setId(undefined);await refresh();
  }catch(e){setError(getReadableErrorMessage(e));}finally{setBusy(false);}};
  const hide=async(r:BusinessReview)=>{setBusy(true);setError('');setSuccess('');try{await saveBusinessReview({...r,published:false},r.id);setSuccess('Review removed from the homepage.');if(id===r.id)setForm(null);await refresh();}catch(e){setError(getReadableErrorMessage(e));}finally{setBusy(false);}};
  const remove=async(r:BusinessReview)=>{if(!window.confirm('Permanently delete this curated review? This does not affect the original Google review.'))return;setBusy(true);setError('');setSuccess('');try{await deleteBusinessReview(r.id);setSuccess('Review deleted.');if(id===r.id)setForm(null);await refresh();}catch(e){setError(getReadableErrorMessage(e));}finally{setBusy(false);}};
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-display text-xl font-bold">Google customer reviews</h2><p className="text-sm text-slate-600 mt-1">Add genuine, permission-approved reviews to the homepage carousel. No Google API or paid widget is used.</p></div>
      <button onClick={()=>edit()} disabled={busy} className={primary+' inline-flex items-center gap-2'}><Plus size={16}/> Add review</button>
    </div>
    <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-700 space-y-2">
      <p>Open your Google Business Profile, copy the approved reviewer display name, actual star rating and exact review text (or a faithful, approved excerpt). Do not copy private details, profile photos or invent ratings. Obtain permission before publishing, and remove a review on request.</p>
      <a href={GOOGLE_BUSINESS_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-700 font-semibold">Open Google reviews <ArrowUpRight size={15}/></a>
    </div>
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
    {success&&<p role="status" className="text-sm text-emerald-700">{success}</p>}
    {form&&<form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <h3 className="font-semibold">{id?'Edit review':'New review'}</h3>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-medium">Approved display name<input required minLength={2} maxLength={80} className={field} value={form.name} onChange={e=>changeContent({name:e.target.value})}/></label>
        <label className="text-sm font-medium">Actual rating<select value={form.rating} className={field} onChange={e=>changeContent({rating:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} / 5 stars</option>)}</select></label>
      </div>
      <label className="block text-sm font-medium">Review text<textarea rows={5} required minLength={2} maxLength={1000} value={form.text} className={field} onChange={e=>changeContent({text:e.target.value})}/><span className="text-xs font-normal text-slate-500">Use the original wording, not a rewritten testimonial.</span></label>
      <label className="block text-sm font-medium">Individual Google review link (optional)<input type="url" maxLength={600} className={field} value={form.sourceUrl} onChange={e=>changeContent({sourceUrl:e.target.value})} placeholder="https://maps.app.goo.gl/…"/><span className="text-xs text-slate-500 font-normal">If blank, the card links to the THEOS PC Google profile.</span></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.excerpt} onChange={e=>changeContent({excerpt:e.target.checked})}/><span>Label this as an excerpt rather than a full review.</span></label>
      <label className="block text-sm font-medium max-w-xs">Display order<input type="number" min={0} max={999} step={1} required className={field} value={form.displayOrder} onChange={e=>change({displayOrder:Number(e.target.value)})}/><span className="font-normal text-xs text-slate-500">Smaller numbers appear first.</span></label>
      <div className="bg-slate-50 rounded-lg p-3 space-y-3">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.permissionConfirmed} onChange={e=>change({permissionConfirmed:e.target.checked,...(!e.target.checked?{published:false}:{})})}/><span>I have confirmed permission to republish this review and approved display name, checked the rating and text against the original, and excluded private details.</span></label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" disabled={!form.permissionConfirmed} checked={form.published} onChange={e=>change({published:e.target.checked})}/><span>Publish on the homepage (otherwise save as a private draft).</span></label>
      </div>
      <div className="flex flex-wrap gap-2"><button disabled={busy} className={primary}>{busy?'Saving…':form.published?'Publish review':'Save draft'}</button><button type="button" className={secondary} onClick={()=>setForm(null)} disabled={busy}>Cancel</button></div>
    </form>}
    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
      {loading?<p className="p-5 text-sm text-slate-500">Loading reviews…</p>:!items.length?<p className="p-5 text-sm text-slate-500">No reviews added yet. The homepage shows the direct Google link without placeholder reviews.</p>:items.map(r=><div key={r.id} className="p-4 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap gap-2 items-center"><p className="font-semibold text-sm">{r.name}</p><span className={'text-xs rounded-full px-2 py-1 '+(r.published?'bg-emerald-50 text-emerald-800':'bg-slate-100 text-slate-700')}>{r.published?'Published':'Draft'}</span><span className="text-xs text-amber-700">{r.rating}/5 stars</span></div><p className="mt-2 text-sm text-slate-600 break-words whitespace-pre-wrap">{r.text}</p><p className="text-xs text-slate-500 mt-1">Order {r.displayOrder}{r.excerpt?' · Excerpt':''}</p></div><div className="flex gap-2 flex-wrap"><button className={secondary} disabled={busy} onClick={()=>edit(r)}><Pencil size={14} className="inline mr-1"/>Edit</button>{r.published&&<button className={secondary} disabled={busy} onClick={()=>void hide(r)}>Unpublish</button>}<button disabled={busy} onClick={()=>void remove(r)} className={secondary+' text-red-700'}><Trash2 size={14} className="inline mr-1"/>Delete</button></div></div>)}
    </div>
    <p className="text-xs text-slate-500">Admin list: up to 100 entries. The carousel displays up to 24 published entries. Keep the collection small and maintain it manually.</p>
  </div>;
}
