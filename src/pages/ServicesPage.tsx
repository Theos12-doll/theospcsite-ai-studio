import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Calendar, CheckCircle2, MessageCircle, Upload, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useToast } from '../components/Toast';
import { dispatchAdminNotification, submitServiceRequest, uploadImageFile } from '../services/db';
import { buildWhatsAppUrl } from '../utils/format';
import { getReadableErrorMessage } from '../firebase/errors';

interface ServicesPageProps {
  group: 'PC' | 'CONSOLE';
  onNavigate: (path: string) => void;
}

export function ServicesPage({ group, onNavigate }: ServicesPageProps) {
  const { services, settings } = useSite();
  const { showToast } = useToast();

  const groupItems = useMemo(
    () => services.filter((s) => s.group === group && s.active !== false),
    [services, group]
  );

  const sections = useMemo(() => {
    const map = new Map<string, typeof groupItems>();
    for (const item of groupItems) {
      const list = map.get(item.section) || [];
      list.push(item);
      map.set(item.section, list);
    }
    return Array.from(map.entries());
  }, [groupItems]);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [deviceCategory, setDeviceCategory] = useState(group === 'PC' ? 'Desktop PC / GPU' : 'Gaming Console / Controller');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [previousRepairHistory, setPreviousRepairHistory] = useState('');
  const [serviceType, setServiceType] = useState(groupItems[0]?.name || 'General Diagnostic Inspection');
  const [modePreference, setModePreference] = useState<'Off-site' | 'On-site' | 'Flexible'>('Off-site');
  const [location, setLocation] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('Upcoming Weekend');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [notifyNote, setNotifyNote] = useState<string | null>(null);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 5);
    if (!files.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        const u = await uploadImageFile(file, 'enquiries/services');
        urls.push(u);
      }
      setImageUrls((prev) => [...prev, ...urls].slice(0, 8));
      showToast(`${urls.length} image(s) uploaded.`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (honeypot) return;
    if (issueDescription.trim().length < 5) {
      showToast('Please briefly describe the issue (at least 5 characters).', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const refId = await submitServiceRequest({
        customerName,
        phone,
        email,
        deviceCategory,
        brand,
        model,
        serialNumber,
        issueDescription,
        previousRepairHistory,
        serviceType,
        modePreference,
        location,
        preferredSlot,
        imageUrls,
        additionalInfo,
      });
      setSubmittedRef(refId);
      const notify = await dispatchAdminNotification(
        'SERVICE',
        refId,
        `${serviceType} · ${brand} ${model} (${modePreference}) · ${customerName} (${location})`
      );
      setNotifyNote(notify.message);
      showToast(`Service request saved (${refId})`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header & Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {group === 'PC' ? 'PC & GPU Services' : 'Console & Controller Services'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Transparent Chennai service rates. Repair outcomes are never guaranteed prior to physical bench inspection.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-200/80 rounded-lg self-start">
          <button
            onClick={() => onNavigate('/services/pc')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              group === 'PC' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PC Services
          </button>
          <button
            onClick={() => onNavigate('/services/console')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              group === 'CONSOLE' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Console Services
          </button>
        </div>
      </div>

      {/* Weekend Availability Banner */}
      <div className="bg-[#0D0D12] text-slate-200 rounded-xl px-5 py-4 flex items-start gap-3">
        <Calendar className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
        <div className="text-sm space-y-1">
          <p className="font-semibold text-white">Weekend-Primary Service Schedule</p>
          <p className="text-slate-300">{settings.weekendServiceNote}</p>
          <p className="text-xs text-slate-400">
            {settings.acceptingBookings ? settings.bookingSlotsNote : 'Service bookings are currently paused — contact us on WhatsApp for updates.'}
          </p>
        </div>
      </div>

      {/* Service Catalogue */}
      <div className="space-y-8">
        {sections.map(([sectionName, items]) => (
          <div key={sectionName} data-scroll-reveal>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">{sectionName}</h2>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
              {items.map((item) => (
                <div key={item.id} className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="max-w-2xl">
                    <h3 className="text-base font-semibold text-slate-900">{item.name}</h3>
                    <p className="text-sm text-slate-600 mt-1">{item.description}</p>
                    {(item.materialsNote || item.turnaround) && (
                      <p className="text-xs text-slate-500 mt-2">
                        {item.turnaround ? `Turnaround: ${item.turnaround}` : ''}
                        {item.turnaround && item.materialsNote ? ' · ' : ''}
                        {item.materialsNote || ''}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-2 shrink-0 text-sm">
                    <div className="text-left md:text-right">
                      <p className="font-mono font-semibold text-slate-900 tabular-nums">Off-site: {item.offSitePrice}</p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">On-site: {item.onSitePrice}</p>
                    </div>
                    <button
                      onClick={() => {
                        setServiceType(item.name);
                        document.getElementById('service-booking-form')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
                      }}
                      className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                    >
                      Select for booking
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Service Booking Form */}
      <section id="service-booking-form" className="pt-4 scroll-mt-20">
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl font-bold text-slate-900">Book a Service</h2>
          <p className="text-sm text-slate-600 mt-1">
            A diagnosis fee may apply and will always be confirmed before service begins. Off-site shipping is borne by the customer unless agreed otherwise.
          </p>

          {submittedRef ? (
            <div className="mt-6 bg-white border border-slate-200 rounded-xl p-8 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto mb-3" />
              <h3 className="text-xl font-bold text-slate-900">Service Request Saved</h3>
              <p className="text-sm text-slate-600 mt-2">Your unique service reference number:</p>
              <p className="font-mono text-xl font-semibold text-slate-900 mt-3 bg-slate-50 border border-slate-200 rounded-lg py-3 px-4 inline-block">
                {submittedRef}
              </p>
              {notifyNote && <p className="text-xs text-slate-500 mt-3">{notifyNote}</p>}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappPrimary,
                    `Hi THEOS PC, I booked a service.\nRef: ${submittedRef}\nService: ${serviceType}\nDevice: ${brand} ${model}\nMode: ${modePreference}\nLocation: ${location}\nName: ${customerName}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  Confirm Slot on WhatsApp
                </a>
                <button
                  onClick={() => setSubmittedRef(null)}
                  className="px-5 py-3 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium cursor-pointer"
                >
                  Book Another Device
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
              <input type="text" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Customer Name *</span>
                  <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} maxLength={100} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Phone / WhatsApp *</span>
                  <input required value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Email (optional)</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Preferred Service Type *</span>
                  <input required value={serviceType} onChange={(e) => setServiceType(e.target.value)} list="service-options" maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600" />
                  <datalist id="service-options">
                    {services.map((s) => <option key={s.id} value={s.name} />)}
                  </datalist>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Device Category *</span>
                  <input required value={deviceCategory} onChange={(e) => setDeviceCategory(e.target.value)} maxLength={60} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Brand *</span>
                  <input required value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="ASUS / Sony / MSI" maxLength={60} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Model *</span>
                  <input required value={model} onChange={(e) => setModel(e.target.value)} placeholder="Exact model" maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Serial Number (Private)</span>
                  <input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Service Mode *</span>
                  <select value={modePreference} onChange={(e) => setModePreference(e.target.value as 'Off-site' | 'On-site' | 'Flexible')} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    <option value="Off-site">Off-site</option>
                    <option value="On-site">On-site (where available)</option>
                    <option value="Flexible">Flexible</option>
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-800">Preferred Slot</span>
                  <input value={preferredSlot} onChange={(e) => setPreferredSlot(e.target.value)} placeholder="Saturday / Sunday" maxLength={80} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </label>
              </div>

              <label className="block text-sm">
                <span className="font-medium text-slate-800">Location / Area *</span>
                <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Chennai area or city for courier" maxLength={120} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-800">Issue Description *</span>
                <textarea required rows={3} value={issueDescription} onChange={(e) => setIssueDescription(e.target.value)} maxLength={2000} placeholder="Symptoms, error lights, temperatures, noise, stick drift..." className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-800">Previous Repair History</span>
                <input value={previousRepairHistory} onChange={(e) => setPreviousRepairHistory(e.target.value)} maxLength={1000} placeholder="None or prior service details" className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-800">Additional Information</span>
                <textarea rows={2} value={additionalInfo} onChange={(e) => setAdditionalInfo(e.target.value)} maxLength={1500} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </label>

              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-800">Upload Device / Fault Photos (optional)</span>
                <label className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {uploading ? 'Uploading...' : 'Select Photos'}
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleUpload} className="sr-only" disabled={uploading} />
                </label>
                {imageUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {imageUrls.map((url, idx) => (
                      <span key={url + idx} className="inline-flex items-center gap-1 text-xs bg-slate-100 px-2.5 py-1 rounded">
                        <span className="max-w-[140px] truncate">Photo {idx + 1}</span>
                        <button type="button" onClick={() => setImageUrls((p) => p.filter((_, i) => i !== idx))}>
                          <X className="w-3.5 h-3.5 text-slate-500 cursor-pointer" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || uploading}
                className="w-full py-3 px-5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Saving Booking...' : 'Submit Service Booking'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
