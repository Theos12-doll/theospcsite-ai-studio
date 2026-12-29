import { useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Upload } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../data/defaults';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { useToast } from '../components/Toast';
import { dispatchAdminNotification, submitWtbEnquiry, uploadImageFile } from '../services/db';
import { buildWhatsAppUrl, formatINR } from '../utils/format';
import { getReadableErrorMessage } from '../firebase/errors';

interface WtbPageProps {
  onNavigate: (path: string) => void;
}

export function WtbPage({ onNavigate }: WtbPageProps) {
  const { settings } = useSite();
  const { user, authReady, signInWithGoogle } = useAuth();
  const { showToast } = useToast();

  const [customerName, setCustomerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState(HARDWARE_CATEGORIES[0]);
  const [productName, setProductName] = useState('');
  const [preferredBrand, setPreferredBrand] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [conditionPreference, setConditionPreference] = useState<'New' | 'Used' | 'Either'>('Either');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [expectedPurchaseDate, setExpectedPurchaseDate] = useState('');
  const [location, setLocation] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [notes, setNotes] = useState('');
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [notifyNote, setNotifyNote] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file, 'enquiries/wtb');
      setReferenceImageUrl(url);
      showToast('Reference image uploaded.', 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (honeypot) return; // basic spam guard
    if (customerName.trim().length < 2 || whatsapp.trim().length < 8 || productName.trim().length < 2) {
      showToast('Please fill in required customer, WhatsApp, and product fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const refId = await submitWtbEnquiry({
        customerName,
        whatsapp,
        email,
        category,
        productName,
        preferredBrand,
        quantity: Number(quantity) || 1,
        conditionPreference,
        budgetMin: Number(budgetMin) || 0,
        budgetMax: Number(budgetMax) || 0,
        expectedPurchaseDate,
        location,
        pinCode,
        notes,
        referenceImageUrl,
      });
      setSubmittedRef(refId);
      const notify = await dispatchAdminNotification(
        'WTB',
        refId,
        `${productName} (${category}, ${conditionPreference}) Budget: ${formatINR(Number(budgetMin) || 0)}-${formatINR(Number(budgetMax) || 0)} · ${customerName} (${location})`
      );
      setNotifyNote(notify.message);
      showToast(`Want to Buy enquiry saved (${refId})`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    const waText = `Hi THEOS PC, I submitted a WANT TO BUY enquiry.\nRef ID: ${submittedRef}\nProduct: ${productName}\nCategory: ${category}\nCondition: ${conditionPreference}\nQty: ${quantity}\nBudget: ${formatINR(Number(budgetMin) || 0)} – ${formatINR(Number(budgetMax) || 0)}\nLocation: ${location} (${pinCode})\nName: ${customerName}`;
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-slate-900">WTB Request Saved</h1>
          <p className="text-sm text-slate-600 mt-2">
            Your enquiry has been stored securely before opening WhatsApp. Quote this reference ID when following up:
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
              onClick={() => onNavigate('/buy')}
              className="px-5 py-3 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-slate-900">Want to Buy (WTB)</h1>
        <p className="text-sm text-slate-600 mt-1">
          Tell us what PC component, laptop, or console you are looking for. We will check our owned inventory and dealer network and get back to you.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-4 text-sm text-slate-600">{user?.emailVerified ? 'This sourcing request will appear in your private account activity.' : <>Continue as a guest or <button type="button" disabled={!authReady} className="text-brand-700 font-semibold cursor-pointer" onClick={() => void signInWithGoogle().catch(e => showToast(getReadableErrorMessage(e), 'error'))}>sign in with Google</button> to track your request.</>}</div>
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <input type="text" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Customer Name *</span>
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} maxLength={100} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">WhatsApp Number *</span>
            <input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+91 ..." maxLength={20} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Email (optional)</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Product Category *</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-600">
              {HARDWARE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Product Name / Model *</span>
            <input required value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. RTX 3060 12GB" maxLength={140} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Preferred Brand</span>
            <input value={preferredBrand} onChange={(e) => setPreferredBrand(e.target.value)} placeholder="Any / Gigabyte / MSI..." maxLength={60} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Quantity *</span>
            <input type="number" min="1" max="1000" required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Condition *</span>
            <select value={conditionPreference} onChange={(e) => setConditionPreference(e.target.value as 'New' | 'Used' | 'Either')} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-600">
              <option value="Either">Either (New or Used)</option>
              <option value="New">New</option>
              <option value="Used">Used</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Target Purchase Date</span>
            <input type="date" value={expectedPurchaseDate} onChange={(e) => setExpectedPurchaseDate(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Minimum Budget (₹) *</span>
            <input type="number" min="0" required value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} placeholder="15000" className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">Maximum Budget (₹) *</span>
            <input type="number" min="0" required value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} placeholder="22000" className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm">
            <span className="font-medium text-slate-800">City / Location *</span>
            <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Chennai" maxLength={100} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-800">PIN Code *</span>
            <input required value={pinCode} onChange={(e) => setPinCode(e.target.value)} placeholder="600001" maxLength={12} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600" />
          </label>
        </div>

        <label className="block text-sm">
          <span className="font-medium text-slate-800">Additional Requirements</span>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Preferred warranty, bill/box requirements, pickup vs shipping..." className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
        </label>

        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-800">Reference Image (optional)</span>
          <div className="flex flex-col sm:flex-row gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload Image'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="sr-only" disabled={uploading} />
            </label>
            <input
              type="url"
              value={referenceImageUrl}
              onChange={(e) => setReferenceImageUrl(e.target.value)}
              placeholder="Or paste image URL (https://...)"
              maxLength={600}
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Your phone number and request details are stored privately for THEOS PC admin review only and are never published publicly.
        </p>

        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full py-3 px-5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          {submitting ? 'Submitting Request...' : 'Submit Want to Buy Enquiry'}
        </button>
      </form>
    </div>
  );
}
