import { SellerVerificationBadge, ReportButton } from '../components/MarketplaceTrust';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, MessageCircle, ShieldCheck, Eye, CalendarDays, Share2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSellerProfile, openListingConversation } from '../services/marketplaceAccounts';
import { useSite } from '../context/SiteContext';
import { useToast } from '../components/Toast';
import {
  dispatchAdminNotification,
  fetchPublicProductById,
  recordListingView,
  isActiveListing,
  submitProductEnquiry,
} from '../services/db';
import type { Product, SellerProfile } from '../types/models';
import { buildWhatsAppUrl, formatINR, formatIST } from '../utils/format';
import { HardwareVisual } from '../components/HardwareVisual';
import { getReadableErrorMessage } from '../firebase/errors';

interface ProductDetailPageProps {
  productId: string;
  onNavigate: (path: string) => void;
}

export function ProductDetailPage({ productId, onNavigate }: ProductDetailPageProps) {
  const { settings } = useSite();
  const { user, authReady, signInWithGoogle } = useAuth();
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [openingChat, setOpeningChat] = useState(false);
  const { showToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [assuranceRequested, setAssuranceRequested] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('Hi, I would like to confirm availability for this item.');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [notifyNote, setNotifyNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedImage(0);
    setSubmittedRef(null);
    setAssuranceRequested(false);
    fetchPublicProductById(productId)
      .then((item) => {
        if (active) {
          setProduct(item);
          if (item && isActiveListing(item)) void recordListingView(item.id).then(counted => {
            if (counted && active) setProduct(current => current?.id === item.id ? { ...current, viewCount: (current.viewCount ?? 0) + 1 } : current);
          });
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    let live = true; setSeller(null);
    if (product?.sellerUid) getSellerProfile(product.sellerUid).then(p => { if (live && p?.published) setSeller(p); }).catch(() => {});
    return () => { live = false; };
  }, [product?.sellerUid, user?.uid]);

  const startChat = async () => {
    if (!product || !seller) return;
    setOpeningChat(true);
    try {
      if (!user) await signInWithGoogle();
      const id = await openListingConversation(product);
      onNavigate('/messages/' + id);
    } catch (e) { showToast(getReadableErrorMessage(e), 'error'); }
    finally { setOpeningChat(false); }
  };

  const handleEnquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product || !isActiveListing(product)) return;
    if (customerName.trim().length < 2 || whatsapp.trim().length < 8 || !location.trim()) {
      showToast('Please enter your name, WhatsApp number, and location.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const refId = await submitProductEnquiry({
        productId: product.id,
        productName: product.name,
        customerName,
        whatsapp,
        email,
        location,
        message: (assuranceRequested ? '[Request: THEOS PC inspection, shipping and warranty quote]\n' : '') + message,
      });
      setSubmittedRef(refId);
      const notify = await dispatchAdminNotification(
        'PRODUCT',
        refId,
        `${product.name} (${formatINR(product.price)}) — ${customerName} (${location})`
      );
      setNotifyNote(notify.message);
      showToast(`Enquiry saved (${refId})`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 bg-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Listing not found</h1>
        <p className="text-sm text-slate-600 mt-2">This product may have been removed or is unavailable.</p>
        <button
          onClick={() => onNavigate('/buy')}
          className="mt-6 px-5 py-2.5 bg-[#0D0D12] text-white text-sm font-medium rounded-lg cursor-pointer"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  const images = product.images?.filter(Boolean) || [];
  const activeListing = isActiveListing(product);
  const waMessage = submittedRef
    ? `Hi THEOS PC, I submitted a product enquiry.\nRef: ${submittedRef}\nProduct: ${product.name} (${product.productCode})\nPrice Listed: ${formatINR(product.price)}\nName: ${customerName}\nLocation: ${location}`
    : `Hi THEOS PC, I would like to confirm availability for:\n${product.name} (${product.productCode}) — ${formatINR(product.price)}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={() => onNavigate('/buy')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Buy Hardware
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Gallery & Technical Specs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <HardwareVisual
              src={images[selectedImage]}
              alt={product.name}
              category={product.category}
              productCode={product.productCode}
              className="aspect-[4/3]"
            />
            {images.length > 1 && (
              <div className="p-3 border-t border-slate-100 flex gap-2 overflow-x-auto">
                {images.map((img, idx) => (
                  <button
                    key={img + idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      idx === selectedImage ? 'border-brand-600' : 'border-slate-200'
                    }`}
                  >
                    <img src={img} alt={`${product.name} view ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">Product Description</h2>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{product.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 pt-5 border-t border-slate-100 text-sm">
              <div>
                <p className="text-xs text-slate-500">Brand / Model</p>
                <p className="font-medium text-slate-900 mt-0.5">{product.brand} · {product.model}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Condition</p>
                <p className="font-medium text-slate-900 mt-0.5">{product.condition}{product.conditionGrade ? ` — ${product.conditionGrade}` : ''}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Testing Status</p>
                <p className="font-medium text-slate-900 mt-0.5">{product.testingStatus || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Warranty</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {product.warrantyAvailable ? product.warrantyDuration || 'Included (see invoice)' : 'No THEOS PC warranty stated'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Seller Type &amp; Stock Ownership</p>
                <p className="font-medium text-slate-900 mt-0.5">{product.sellerType} · {product.stockOwnership}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Last Availability Confirmation</p>
                <p className="font-mono text-xs text-slate-900 mt-0.5 tabular-nums">{product.lastConfirmedAt}</p>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">Known Defects / Disclosures</h3>
              <p className="text-sm text-slate-600">{product.knownDefects || 'None disclosed at the time of listing.'}</p>
            </div>

            {product.tspcStatus !== 'Not Inspected' && (
              <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">TSPC Inspection Status: {product.tspcStatus}</p>
                    {product.tspcCertId && (
                      <p className="text-xs font-mono text-slate-600 mt-0.5">ID: {product.tspcCertId}</p>
                    )}
                  </div>
                </div>
                {product.tspcCertId && (
                  <button
                    onClick={() => onNavigate(`/tspc?id=${encodeURIComponent(product.tspcCertId || '')}`)}
                    className="text-xs font-semibold text-brand-700 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Verify Record
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Purchase / Enquiry Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <ReportButton kind="LISTING" target={product.id} />
          {seller && <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-brand-50 text-brand-700 rounded-xl flex items-center justify-center font-bold uppercase shrink-0">{seller.displayName.slice(0, 2)}</div>
              <div className="min-w-0"><p className="text-xs text-slate-500">Listed by</p><button className="font-bold text-brand-700 text-left break-words cursor-pointer" onClick={() => onNavigate('/seller/' + seller.uid)}>{seller.displayName}</button><p className="text-xs text-slate-500">{seller.city}</p><SellerVerificationBadge profile={seller} /></div>
            </div>
            {activeListing && (user?.uid === seller.uid ? <button className="w-full px-4 py-2.5 border border-brand-300 text-brand-700 rounded-lg text-sm font-semibold cursor-pointer" onClick={() => onNavigate('/messages')}>Your listing · View messages</button> : <button disabled={!authReady || openingChat} onClick={startChat} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold cursor-pointer"><MessageCircle size={16}/>{openingChat ? 'Opening chat…' : user ? 'Message seller' : 'Sign in to message seller'}</button>)}
            <p className="text-xs text-slate-500">Seller-provided profile. For managed transactions or THEOS PC assurance, use the enquiry below.</p>
          </section>}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="text-xs text-slate-500">
              {product.category} · Code: <span className="font-mono">{product.productCode}</span>
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-1.5">{product.name}</h1>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 items-center text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5" title="Approximate listing detail visits"><Eye className="w-4 h-4" /> {(product.viewCount ?? 0).toLocaleString('en-IN')} views</span>
              {product.createdAt ? <span className="inline-flex items-center gap-1.5"><CalendarDays className="w-4 h-4" /> Listed {formatIST(product.createdAt).split(',')[0]}</span> : null}
              <button type="button" onClick={async () => {
                try { await navigator.clipboard.writeText(window.location.href); showToast('Listing link copied', 'success'); }
                catch { showToast('Copy the URL from your address bar.', 'info'); }
              }} className="inline-flex items-center gap-1.5 font-semibold text-brand-700 cursor-pointer"><Share2 className="w-4 h-4" /> Share</button>
            </div>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {formatINR(product.price)}
              </span>
              <span className="text-xs text-slate-500">{product.negotiable ? 'Negotiable' : 'Fixed price'} · No GST added</span>
            </div>

            <p className="mt-3 text-sm font-medium text-slate-800">
              Status: {product.status} · Location: {product.location}{product.quantity !== undefined ? ` · ${product.quantity} listed` : ''}
            </p>

            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 text-xs text-amber-900 leading-relaxed">
              {settings.availabilityDisclaimer}
            </div>

            <div className="mt-5 pt-5 border-t border-slate-100">
              {!activeListing ? <p className="text-sm text-slate-600">This listing is no longer accepting purchase enquiries.</p> : submittedRef ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">Enquiry Saved</h3>
                      <p className="text-sm text-slate-600 mt-1">
                        Reference ID: <span className="font-mono font-semibold text-slate-900">{submittedRef}</span>
                      </p>
                      {notifyNote && <p className="text-xs text-slate-500 mt-1">{notifyNote}</p>}
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppUrl(settings.whatsappPrimary, waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send Follow-Up on WhatsApp
                  </a>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900">Submit Availability Enquiry</h2>
                  <p className="text-xs text-slate-500">
                    Your enquiry is saved first, then confirmed manually. Online payment is not enabled.
                  </p>
                  <p className="text-xs text-slate-500">{user?.emailVerified ? 'This enquiry will appear in your account activity.' : 'You can enquire as a guest. Sign in to track it in your account.'} {!user && <button type="button" disabled={!authReady} className="font-semibold text-brand-700 cursor-pointer" onClick={() => void signInWithGoogle().catch(e => showToast(getReadableErrorMessage(e), 'error'))}>Sign in</button>}</p>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name *"
                    maxLength={100}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="WhatsApp number *"
                      maxLength={20}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                    />
                    <input
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="City / Area *"
                      maxLength={100}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                    />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (optional)"
                    maxLength={120}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  <label className="flex items-start gap-2 text-sm text-slate-700 bg-brand-50 border border-brand-200 rounded-lg p-3">
                    <input type="checkbox" checked={assuranceRequested} onChange={e => setAssuranceRequested(e.target.checked)} className="mt-1 accent-brand-600" />
                    <span><strong>Request THEOS PC assurance</strong><br /><span className="text-xs">Ask for physical testing, dispatch and an eligible warranty quote. Extra charges apply only as agreed.</span></span>
                  </label>
                  <button type="button" onClick={() => onNavigate('/marketplace-guide')} className="text-xs font-semibold text-brand-700 cursor-pointer">Read buying & selling guide</button>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={1500}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 bg-[#0D0D12] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    {submitting ? 'Saving Enquiry...' : 'Submit Enquiry'}
                  </button>
                  <a
                    href={buildWhatsAppUrl(settings.whatsappPrimary, waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-medium rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-brand-700" />
                    Direct WhatsApp Message
                  </a>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
