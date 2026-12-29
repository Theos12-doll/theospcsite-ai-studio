import { grantReview } from '../../services/marketplaceTrust';
import { useState, type FormEvent } from 'react';
import { createAdminDoc, updateAdminDoc } from '../../services/db';
import { useToast } from '../Toast';
import type { MarketplaceDeal } from '../../types/models';
import { calculateDealQuote, NEXT_DEAL_STATUS, type DealMode, type DealStatus } from '../../utils/dealQuote';
import { formatIST, todayIST } from '../../utils/format';
import { getReadableErrorMessage } from '../../firebase/errors';

const field = 'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white';
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
const statusLabel = (s: string) => s.replaceAll('_', ' ');

function DealRecord({ deal, onRefresh }: { deal: MarketplaceDeal; onRefresh: () => Promise<void> }) {
  const { showToast } = useToast();
  const [next, setNext] = useState<DealStatus>(deal.status);
  const [tracking, setTracking] = useState(deal.tracking);
  const [deliveredOn, setDeliveredOn] = useState(deal.deliveredOn);
  const [packing, setPacking] = useState(deal.packingEvidence);
  const [unboxing, setUnboxing] = useState(deal.unboxingEvidence);
  const [inspection, setInspection] = useState(deal.inspectionPassed);
  const [notes, setNotes] = useState(deal.resolutionNotes);
  const [saving, setSaving] = useState(false);
  const [inviting, setInviting] = useState(false);
  const choices = [deal.status, ...(NEXT_DEAL_STATUS[deal.status] || [])];
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !choices.includes(next)) return;
    if (next === 'SHIPPED' && !tracking.trim()) return showToast('Record courier and tracking details first.', 'error');
    if (['DELIVERED', 'COMPLETED'].includes(next) && (!deliveredOn || deliveredOn > todayIST())) return showToast('Enter the actual confirmed delivery date.', 'error');
    if (deal.mode === 'ASSURANCE' && ['READY_TO_SHIP','SHIPPED','DELIVERED','COMPLETED'].includes(next) && !inspection) return showToast('Confirm completed, passed inspection before proceeding with assurance.', 'error');
    if (next !== deal.status && !notes.trim()) return showToast('Add the reason or confirmation reference for this change.', 'error');
    setSaving(true);
    try {
      await updateAdminDoc('marketplaceDeals', deal.id, {
        status: next, tracking: tracking.trim().slice(0, 200), deliveredOn,
        packingEvidence: packing, unboxingEvidence: unboxing, inspectionPassed: inspection,
        resolutionNotes: notes.trim().slice(0, 2000),
      }, 'Marketplace deal ' + deal.id + ': ' + deal.status + ' → ' + next);
      showToast('Deal record saved. No payment was moved.', 'success');
      await onRefresh();
    } catch (err) { showToast(getReadableErrorMessage(err), 'error'); }
    finally { setSaving(false); }
  };
  return (
    <form onSubmit={save} className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">{deal.productName}</h3>
          <p className="mt-1 text-xs text-slate-500">{deal.enquiryRef} · {deal.mode === 'ASSURANCE' ? 'Physical assurance' : 'Standard'} · {formatIST(deal.createdAt)}</p>
        </div>
        <span className="self-start text-xs font-semibold rounded-full bg-brand-50 text-brand-700 px-3 py-1.5">{statusLabel(deal.status)}</span>
      </div>
      <div className="grid sm:grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
        <div><p className="text-xs text-slate-500">Agreed buyer total</p><p className="font-semibold">{money(deal.buyerTotal)}</p></div>
        <div><p className="text-xs text-slate-500">Agreed seller net</p><p className="font-semibold">{money(deal.sellerNet)}</p></div>
        <div><p className="text-xs text-slate-500">Success fee ({deal.successFeePct}%)</p><p className="font-semibold">{money(deal.successFee)}</p><p className="text-xs text-slate-500">{deal.status === 'COMPLETED' ? 'Due per agreed quote (verify collection)' : deal.status === 'CANCELLED' ? 'Not due' : 'Not due yet'}</p></div>
      </div>
      <p className="text-xs text-slate-500">Item {money(deal.salePrice)} · Testing / assurance {money(deal.assuranceCharge)} · Shipping {money(deal.shippingCharge)}. Warranty: {deal.warrantyTerms || 'None agreed'}</p>
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-xs font-medium text-slate-600">Workflow status<select value={next} onChange={e => setNext(e.target.value as DealStatus)} className={field}>{choices.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
        <label className="text-xs font-medium text-slate-600">Courier / tracking<input value={tracking} onChange={e => setTracking(e.target.value)} maxLength={200} className={field} placeholder="Courier + AWB" /></label>
        <label className="text-xs font-medium text-slate-600">Confirmed delivery date<input type="date" value={deliveredOn} onChange={e => setDeliveredOn(e.target.value)} max={todayIST()} className={field} /></label>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label><input type="checkbox" className="accent-brand-600 mr-2" checked={packing} onChange={e => setPacking(e.target.checked)} />Packing evidence received</label>
        <label><input type="checkbox" className="accent-brand-600 mr-2" checked={unboxing} onChange={e => setUnboxing(e.target.checked)} />Unboxing evidence received</label>
        {deal.mode === 'ASSURANCE' && <label><input type="checkbox" className="accent-brand-600 mr-2" checked={inspection} onChange={e => setInspection(e.target.checked)} />Inspection passed / documented</label>}
      </div>
      <label className="block text-xs font-medium text-slate-600">Private notes / dispute history / confirmation reference<textarea rows={3} maxLength={2000} className={field} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Document acceptance, delivery confirmation, dispute reason, evidence reviewed, and agreed outcome. No card or bank credentials." /></label>
      {deal.status === 'COMPLETED' && (
        <div className="bg-brand-50 rounded-lg p-3 space-y-2">
          <p className="text-xs text-slate-700">If this is a real completed sale linked to a signed-in buyer&apos;s product enquiry, invite the buyer to review the listing seller. Only one invitation per exact enquiry.</p>
          <button
            type="button"
            className="text-xs font-semibold text-brand-700 cursor-pointer disabled:opacity-50"
            disabled={inviting}
            onClick={async () => {
              if (!window.confirm('Confirm this is the actual completed transaction for the exact product enquiry and the linked seller. Invite the buyer to review?')) return;
              setInviting(true);
              try {
                await grantReview(deal.id);
                showToast('Buyer review invitation created.', 'success');
              } catch (e) {
                showToast(getReadableErrorMessage(e), 'error');
              } finally {
                setInviting(false);
              }
            }}
          >
            {inviting ? 'Creating invitation…' : 'Invite buyer to review'}
          </button>
        </div>
      )}
      <button type="submit" disabled={saving} className="bg-brand-600 text-white px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer">{saving ? 'Saving…' : 'Save tracking update'}</button>
    </form>
  );
}

export function AdminDeals({ deals, onRefresh }: { deals: MarketplaceDeal[]; onRefresh: () => Promise<void> }) {
  const { showToast } = useToast();
  const [enquiryRef, setEnquiryRef] = useState('');
  const [productName, setProductName] = useState('');
  const [mode, setMode] = useState<DealMode>('STANDARD');
  const [sale, setSale] = useState('');
  const [fee, setFee] = useState('');
  const [assurance, setAssurance] = useState('0');
  const [shipping, setShipping] = useState('0');
  const [warranty, setWarranty] = useState('');
  const [saving, setSaving] = useState(false);
  let quote: ReturnType<typeof calculateDealQuote> | null = null;
  try { if (sale.trim() && fee.trim()) quote = calculateDealQuote(Number(sale), Number(fee), mode === 'ASSURANCE' ? Number(assurance) : 0, Number(shipping)); } catch { /* invalid quote */ }
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !quote || !enquiryRef.trim() || !productName.trim()) return;
    if (mode === 'ASSURANCE' && !warranty.trim()) return showToast('Record warranty duration/coverage or explicitly state no warranty.', 'error');
    setSaving(true);
    try {
      await createAdminDoc('marketplaceDeals', null, {
        enquiryRef: enquiryRef.trim().slice(0, 80), productName: productName.trim().slice(0, 140), mode, ...quote,
        warrantyTerms: warranty.trim().slice(0, 1000), status: 'QUOTED',
        tracking: '', deliveredOn: '', packingEvidence: false, unboxingEvidence: false, inspectionPassed: false, resolutionNotes: '',
      }, 'Created manual marketplace quote for ' + productName);
      showToast('Quote saved privately. Share and confirm it with both parties before accepting.', 'success');
      setEnquiryRef(''); setProductName(''); setSale(''); setFee(''); setAssurance('0'); setShipping('0'); setWarranty('');
      await onRefresh();
    } catch (err) { showToast(getReadableErrorMessage(err), 'error'); }
    finally { setSaving(false); }
  };
  return <div className="space-y-5">
    <div className="bg-brand-50 border border-brand-200 rounded-xl p-4 text-sm text-slate-700">
      <strong>Manual marketplace operations.</strong> Track agreed quotes, evidence and delivery. No checkout, escrow, payout, refund or automatic deduction is enabled. Confirm payment separately through the approved method.
    </div>
    <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <h2 className="font-semibold">Create final quote record</h2>
      <p className="text-xs text-slate-500">Posting is free. Choose the success fee per deal (including 0%); seller fee is due only on completion. The proposed quote charges the buyer for agreed extras and shipping; include any applicable taxes or payment costs in the separately approved final terms.</p>
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-xs font-medium">Enquiry / listing reference<input required maxLength={80} className={field} value={enquiryRef} onChange={e => setEnquiryRef(e.target.value)} placeholder="ENQ-… / PRD-…" /></label>
        <label className="text-xs font-medium">Product<input required maxLength={140} className={field} value={productName} onChange={e => setProductName(e.target.value)} placeholder="Exact model" /></label>
        <label className="text-xs font-medium">Service tier<select className={field} value={mode} onChange={e => setMode(e.target.value as DealMode)}><option value="STANDARD">Standard marketplace</option><option value="ASSURANCE">Physical assurance</option></select></label>
        <label className="text-xs font-medium">Agreed item price (₹)<input required type="number" min="0.01" max="10000000" step="0.01" className={field} value={sale} onChange={e => setSale(e.target.value)} /></label>
        <label className="text-xs font-medium">Success fee (%)<input required type="number" min="0" max="100" step="0.01" className={field} value={fee} onChange={e => setFee(e.target.value)} placeholder="Enter agreed %" /></label>
        <label className="text-xs font-medium">Shipping charge (₹)<input required type="number" min="0" max="10000000" step="0.01" className={field} value={shipping} onChange={e => setShipping(e.target.value)} /></label>
        {mode === 'ASSURANCE' && <label className="text-xs font-medium">Inspection / warranty charge (₹)<input required type="number" min="0" max="10000000" step="0.01" className={field} value={assurance} onChange={e => setAssurance(e.target.value)} /></label>}
        <label className="text-xs font-medium sm:col-span-2">Warranty terms / exclusions<textarea required={mode === 'ASSURANCE'} rows={2} maxLength={1000} className={field} value={warranty} onChange={e => setWarranty(e.target.value)} placeholder="What is covered, duration and exclusions; or none" /></label>
      </div>
      {quote && <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-lg p-4 text-sm">
        <div><p className="text-xs text-slate-500">Buyer total</p><p className="font-semibold">{money(quote.buyerTotal)}</p></div>
        <div><p className="text-xs text-slate-500">Seller net</p><p className="font-semibold">{money(quote.sellerNet)}</p></div>
        <div><p className="text-xs text-slate-500">Success fee on completion</p><p className="font-semibold">{money(quote.successFee)}</p></div>
      </div>}
      <button type="submit" disabled={!quote || saving} className="bg-brand-600 text-white px-5 py-2.5 rounded-lg font-semibold text-sm cursor-pointer disabled:opacity-50">{saving ? 'Saving…' : 'Save private quote'}</button>
    </form>
    <h2 className="font-semibold">Deal records ({deals.length})</h2>
    {deals.length === 0 ? <p className="text-sm text-slate-500">No marketplace quotes yet.</p> : deals.map(deal => <DealRecord key={deal.id + ':' + formatIST(deal.updatedAt) + ':' + deal.status} deal={deal} onRefresh={onRefresh} />)}
  </div>;
}
