import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Upload, X } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../data/defaults';
import { useAuth } from '../context/AuthContext';
import { getSellerProfile } from '../services/marketplaceAccounts';
import { useSite } from '../context/SiteContext';
import { useToast } from '../components/Toast';
import { dispatchAdminNotification, submitWtsEnquiry, uploadImageFile } from '../services/db';
import type { ProductCondition } from '../types/models';
import { buildWhatsAppUrl, formatINR } from '../utils/format';
import { getReadableErrorMessage } from '../firebase/errors';

interface WtsPageProps {
  onNavigate: (path: string) => void;
}

export function WtsPage({ onNavigate }: WtsPageProps) {
  const { settings } = useSite();
  const { user, authReady, signInWithGoogle } = useAuth();
  const [profilePublished, setProfilePublished] = useState(false);
  const [linkSellerProfile, setLinkSellerProfile] = useState(false);
  useEffect(() => {
    let active = true;
    setLinkSellerProfile(false); setProfilePublished(false);
    if (user?.emailVerified) getSellerProfile(user.uid).then(p => { if (active) setProfilePublished(p?.published === true); }).catch(() => {});
    return () => { active = false; };
  }, [user?.uid]);
  const { showToast } = useToast();

  const [sellerName, setSellerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState(HARDWARE_CATEGORIES[0]);
  const [brand, setBrand] = useState('');
  const [exactModel, setExactModel] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Used');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [remainingWarranty, setRemainingWarranty] = useState('');
  const [hasInvoice, setHasInvoice] = useState(false);
  const [knownIssues, setKnownIssues] = useState('');
  const [previousRepairs, setPreviousRepairs] = useState('');
  const [physicalDamage, setPhysicalDamage] = useState('');
  const [missingComponents, setMissingComponents] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [manualUrl, setManualUrl] = useState('');
  const [location, setLocation] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [notes, setNotes] = useState('');
  const [ownerConfirmed, setOwnerConfirmed] = useState(false);
  const [inspectionAgreed, setInspectionAgreed] = useState(false);
  const [assuranceRequested, setAssuranceRequested] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [notifyNote, setNotifyNote] = useState<string | null>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadImageFile(file, 'enquiries/wts');
        uploaded.push(url);
      }
      setImageUrls((prev) => [...prev, ...uploaded].slice(0, 8));
      showToast(`${uploaded.length} image(s) uploaded.`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const addManualUrl = () => {
    if (!manualUrl.trim()) return;
    setImageUrls((prev) => [...prev, manualUrl.trim()].slice(0, 8));
    setManualUrl('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (honeypot) return;
    if (!ownerConfirmed || !inspectionAgreed) {
      showToast('Both ownership and inspection consent checkboxes are required.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const refId = await submitWtsEnquiry({
        sellerName,
        whatsapp,
        email,
        category,
        brand,
        exactModel,
        quantity: Number(quantity) || 1,
        expectedPrice: Number(expectedPrice) || 0,
        condition,
        purchaseDate,
        remainingWarranty,
        hasInvoice,
        knownIssues,
        previousRepairs,
        physicalDamage,
        missingComponents,
        serialNumber,
        imageUrls,
        location,
        pinCode,
        notes,
        ownerConfirmed,
        inspectionAgreed,
        assuranceRequested,
        linkSellerProfile: linkSellerProfile && profilePublished,
      });
      setSubmittedRef(refId);
      const notify = await dispatchAdminNotification(
        'WTS',
        refId,
        `${brand} ${exactModel} (${condition}) Ask: ${formatINR(Number(expectedPrice) || 0)} · ${sellerName} (${location})`
      );
      setNotifyNote(notify.message);
      showToast(`Selling enquiry submitted (${refId})`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    const waText = `Hi THEOS PC, I submitted a WANT TO SELL enquiry.\nRef ID: ${submittedRef}\nItem: ${brand} ${exactModel}\nCondition: ${condition}\nAsking Price: ${formatINR(Number(expectedPrice) || 0)}\nInvoice: ${hasInvoice ? 'Yes' : 'No'}\nLocation: ${location} (${pinCode})\nSeller: ${sellerName}`;
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-slate-900">WTS Submission Received</h1>
          <p className="text-sm text-slate-600 mt-2">
            Your seller submission is saved privately. Submitting does not guarantee acceptance or a purchase offer.
          </p>
          <p className="font-mono text-xl font-semibold text-slate-900 mt-4 bg-slate-50 border border-slate-200 rounded-lg py-3 px-4 inline-block">
            {submittedRef}
          </p>
          {notifyNote && <p className="text-xs text-slate-500 mt-3 max-w-md mx-auto">{notifyNote}</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={buildWhatsAppUrl(settings.whatsappPrimary, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              Follow Up on WhatsApp
            </a>
            <button
              onClick={() => onNavigate('/')}
              className="px-5 py-3 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-slate-900">Sell Your Hardware (WTS)</h1>
        <p className="text-sm text-slate-600 mt-1">
          List your hardware for free. Submit photographs and details for review; approved listings appear on Buy Hardware. Your contact details and serial number are not public.
        </p>
      </div>

      <div className="bg-brand-50 border border-brand-200 rounded-xl px-4 py-3 text-sm text-slate-700 mb-4">
        <p><strong>₹0 listing fee.</strong> A completed transaction handled by THEOS PC may incur an agreed success fee. Optional inspection, shipping and warranty services are quoted separately before commitment.</p>
        <button className="text-brand-700 font-semibold mt-2 cursor-pointer" onClick={() => onNavigate('/marketplace-guide')}>Read the marketplace guide</button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-4 space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Optional Concierge Package</p>
          <h2 className="text-base font-bold text-slate-900 mt-0.5">Send-to-THEOS Refurb &amp; Sell Service</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Ship your PC or component to us. We handle full testing, deep cleaning, fresh thermal paste, condition photos, listing prep, buyer coordination, and <strong>WhatsApp updates</strong> (packing proof, courier tracking, and confirmation) with an agreed checking/warranty window. Customer covers shipping both ways.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <p className="text-slate-500">Item value under ₹10,000</p>
            <p className="font-mono font-bold text-slate-900 mt-0.5">₹1,299 – ₹1,499</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <p className="text-slate-500">Item value ₹10,000 – ₹30,000</p>
            <p className="font-mono font-bold text-slate-900 mt-0.5">₹2,000</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <p className="text-slate-500">Item value ₹30,000+</p>
            <p className="font-mono font-bold text-slate-900 mt-0.5">₹2,500 – ₹3,000</p>
          </div>
        </div>
        <p className="text-[11px] text-slate-500">Exact fee is confirmed in writing based on item value and work required before you ship.</p>
      </div>

      <div className="bg-slate-100 border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-700 mb-6">
        Submitting a selling enquiry does not guarantee acceptance or a purchase offer. THEOS PC may inspect, negotiate, reject, or decline any product.
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 space-y-2">
        <p className="font-semibold text-sm">Seller account</p>
        {user?.emailVerified ? <><p className="text-sm text-slate-600">This submission will appear in your private account activity.</p>{profilePublished ? <label className="flex gap-2 items-start text-sm"><input type="checkbox" className="mt-1 accent-brand-600" checked={linkSellerProfile} onChange={e => setLinkSellerProfile(e.target.checked)}/><span>Link my public seller profile to this listing if THEOS PC approves it. Buyers can then message me privately.</span></label> : <button type="button" className="text-brand-700 font-semibold text-sm cursor-pointer" onClick={() => onNavigate('/account')}>Create or publish your optional seller profile before linking it</button>}</> : <><p className="text-sm text-slate-600">Continue as a guest, or sign in to track this submission and optionally link a public seller profile.</p><button type="button" disabled={!authReady} className="text-brand-700 font-semibold text-sm cursor-pointer" onClick={() => void signInWithGoogle().catch(e => showToast(getReadableErrorMessage(e), 'error'))}>Sign in with Google</button></>}
      </div>
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <input type="text" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Seller Name *</span>
            <input required value={sellerName} onChange={(e) => setSellerName(e.target.value)} maxLength={100} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">WhatsApp Number *</span>
            <input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} maxLength={20} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Email (optional)</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Category *</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-600">
              {HARDWARE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Brand *</span>
            <input required value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={60} placeholder="e.g. Sapphire, AMD, Sony" className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Exact Model *</span>
            <input required value={exactModel} onChange={(e) => setExactModel(e.target.value)} maxLength={140} placeholder="e.g. RX 6700 XT Pulse 12GB" className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Quantity *</span>
            <input type="number" min="1" max="1000" required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Expected Price (₹) *</span>
            <input type="number" min="0" required value={expectedPrice} onChange={(e) => setExpectedPrice(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Condition *</span>
            <select value={condition} onChange={(e) => setCondition(e.target.value as ProductCondition)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-600">
              <option value="New">New</option>
              <option value="Used">Used</option>
              <option value="Refurbished">Refurbished</option>
              <option value="Recovered">Recovered</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Purchase Date (if known)</span>
            <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Remaining Manufacturer Warranty</span>
            <input value={remainingWarranty} onChange={(e) => setRemainingWarranty(e.target.value)} placeholder="e.g. 14 months / None" maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
            <input type="checkbox" checked={hasInvoice} onChange={(e) => setHasInvoice(e.target.checked)} className="w-4 h-4 accent-brand-600" />
            Original invoice / bill available
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Serial Number (Private — Admin Only)</span>
            <input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Known Issues</span>
            <textarea rows={2} value={knownIssues} onChange={(e) => setKnownIssues(e.target.value)} maxLength={1200} placeholder="None, or describe honestly" className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Previous Repairs</span>
            <textarea rows={2} value={previousRepairs} onChange={(e) => setPreviousRepairs(e.target.value)} maxLength={1000} placeholder="Repaste, fan swap, none..." className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Physical Damage</span>
            <input value={physicalDamage} onChange={(e) => setPhysicalDamage(e.target.value)} maxLength={1000} placeholder="Scratches, bent fins, none..." className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Missing Components</span>
            <input value={missingComponents} onChange={(e) => setMissingComponents(e.target.value)} maxLength={600} placeholder="Original box, adapter, cables..." className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-800">Product Images</span>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload Photos'}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="sr-only" disabled={uploading} />
            </label>
            <input
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="Or paste photo URL (https://...)"
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button type="button" onClick={addManualUrl} className="px-4 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 cursor-pointer">
              Add
            </button>
          </div>
          {imageUrls.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {imageUrls.map((url, idx) => (
                <div key={url + idx} className="inline-flex items-center gap-1.5 text-xs bg-slate-100 px-2.5 py-1 rounded">
                  <span className="max-w-[160px] truncate">{url}</span>
                  <button type="button" onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))} aria-label="Remove image">
                    <X className="w-3.5 h-3.5 text-slate-500 hover:text-red-600 cursor-pointer" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">City / Location *</span>
            <input required value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">PIN Code *</span>
            <input required value={pinCode} onChange={(e) => setPinCode(e.target.value)} maxLength={12} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <label className="block text-sm">
          <span className="font-medium text-slate-800">Additional Notes</span>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
        </label>

        <label className="flex items-start gap-2.5 text-sm text-slate-800 bg-brand-50 border border-brand-200 rounded-lg p-4 cursor-pointer">
          <input type="checkbox" checked={assuranceRequested} onChange={(e) => setAssuranceRequested(e.target.checked)} className="w-4 h-4 mt-0.5 accent-brand-600 shrink-0" />
          <span><strong>Request physical assurance (optional)</strong><br /><span className="text-xs">Ask THEOS PC about receiving, testing and shipping your product, with eligible warranty terms. Any additional price will be quoted separately.</span></span>
        </label>
        <div className="pt-3 border-t border-slate-200 space-y-3">
          <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
            <input type="checkbox" required checked={ownerConfirmed} onChange={(e) => setOwnerConfirmed(e.target.checked)} className="w-4 h-4 mt-0.5 accent-brand-600 shrink-0" />
            <span>I confirm that I am the rightful owner or authorised to sell this product.</span>
          </label>
          <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
            <input type="checkbox" required checked={inspectionAgreed} onChange={(e) => setInspectionAgreed(e.target.checked)} className="w-4 h-4 mt-0.5 accent-brand-600 shrink-0" />
            <span>I agree that THEOS PC may inspect and verify the product before any certification or sale representation.</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full py-3 px-5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          {submitting ? 'Submitting...' : 'Submit Want to Sell Enquiry'}
        </button>
      </form>
    </div>
  );
}
