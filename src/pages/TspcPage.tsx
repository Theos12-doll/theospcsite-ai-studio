import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp, MessageCircle, Search, ShieldCheck } from 'lucide-react';
import { TSPC_CHECKLIST_ITEMS } from '../data/defaults';
import { useSite } from '../context/SiteContext';
import { verifyPublicCertificate } from '../services/db';
import type { CertificateVerification } from '../types/models';
import { buildWhatsAppUrl } from '../utils/format';

export function TspcPage() {
  const { settings } = useSite();
  const [certQuery, setCertQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<CertificateVerification | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openChecklist, setOpenChecklist] = useState(true);

  const runLookup = async (idToLookup: string) => {
    const clean = idToLookup.trim().toUpperCase();
    if (!clean) return;
    setSearching(true);
    setNotFound(false);
    setError(null);
    setResult(null);
    try {
      const rec = await verifyPublicCertificate(clean);
      if (rec) {
        setResult(rec);
      } else {
        setNotFound(true);
      }
    } catch {
      setError('Unable to verify that certificate right now. Please check the ID format (e.g. TSPC-250803-ABC12).');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id) {
      setCertQuery(id);
      void runLookup(id);
    }
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(certQuery);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <p className="text-xs font-medium text-brand-700 mb-2">Independent Hardware Inspection</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">TSPC Certification &amp; Verification</h1>
        <p className="text-sm sm:text-base text-slate-600 mt-3 max-w-3xl leading-relaxed">
          TSPC is THEOS PC’s internal product inspection and condition-verification initiative. It is <strong>not</strong> a government certification or a manufacturer-authorised certification, and it records observations made strictly at the stated inspection date — not an unlimited guarantee of future performance.
        </p>
      </div>

      {/* Public Certificate Verification Lookup */}
      <section data-scroll-reveal className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-start gap-3 mb-4">
          <ShieldCheck className="w-6 h-6 text-brand-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Verify a Certificate ID</h2>
            <p className="text-sm text-slate-600 mt-1">
              Enter the exact TSPC Certificate ID. Only safe public inspection details are returned; customer phone numbers, addresses, serial numbers, and transaction pricing are never exposed.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={certQuery}
              onChange={(e) => setCertQuery(e.target.value)}
              placeholder="e.g. TSPC-250803-ABC12"
              className="w-full pl-9 pr-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg uppercase focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-6 py-2.5 bg-[#0D0D12] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap"
          >
            {searching ? 'Checking...' : 'Verify Record'}
          </button>
        </form>

        {error && <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
        {notFound && (
          <p className="mt-4 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
            No public TSPC record matched <span className="font-mono font-semibold">{certQuery.toUpperCase()}</span>. Double-check the ID or contact THEOS PC to confirm.
          </p>
        )}

        {result && (
          <div className="mt-6 pt-6 border-t border-slate-200 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-mono text-sm text-slate-500">{result.certificateId}</p>
                <h3 className="text-xl font-bold text-slate-900">{result.productName}</h3>
                <p className="text-sm text-slate-600">{result.brand} · {result.model} · {result.category}</p>
              </div>
              <div className="text-left sm:text-right">
                <p
                  className={`text-sm font-bold ${
                    result.status === 'PASSED'
                      ? 'text-emerald-700'
                      : result.status === 'FAILED'
                        ? 'text-red-700'
                        : 'text-amber-700'
                  }`}
                >
                  Result: {result.status}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inspected {result.inspectionDate} · {result.technicianName}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-slate-100 pt-4">
              <div><p className="text-xs text-slate-500">Declared Condition</p><p className="text-slate-900 mt-0.5">{result.condition || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Physical Condition</p><p className="text-slate-900 mt-0.5">{result.physicalCondition || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Port Inspection</p><p className="text-slate-900 mt-0.5">{result.portInspection || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Functional Testing</p><p className="text-slate-900 mt-0.5">{result.functionalTesting || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Stress Testing</p><p className="text-slate-900 mt-0.5">{result.stressTesting || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Temperature Observations</p><p className="text-slate-900 mt-0.5">{result.temperatureNotes || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Component Verification</p><p className="text-slate-900 mt-0.5">{result.componentVerification || '—'}</p></div>
              <div><p className="text-xs text-slate-500">Known Faults</p><p className="text-slate-900 mt-0.5">{result.knownFaults || 'None disclosed'}</p></div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Repair History Summary</p>
                <p className="text-slate-900 mt-0.5">{result.repairHistorySummary || 'None disclosed'}</p>
              </div>
            </div>

            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
              Disclaimer: This record reflects the inspection carried out on {result.inspectionDate} only and does not constitute a manufacturer warranty or unlimited future performance guarantee.
            </p>
          </div>
        )}
      </section>

      {/* Expandable Inspection Framework */}
      <section data-scroll-reveal className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <button
          onClick={() => setOpenChecklist((o) => !o)}
          className="w-full px-6 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-slate-50"
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Expandable Inspection Framework</h2>
            <p className="text-xs text-slate-500 mt-0.5">Exact inspection standards remain configurable as TSPC expands.</p>
          </div>
          {openChecklist ? <ChevronUp className="w-5 h-5 text-slate-500" /> : <ChevronDown className="w-5 h-5 text-slate-500" />}
        </button>
        {openChecklist && (
          <div className="border-t border-slate-200 divide-y divide-slate-100">
            {TSPC_CHECKLIST_ITEMS.map((item, idx) => (
              <div key={item.key} className="px-6 py-3.5 flex gap-4 text-sm">
                <span className="font-mono text-xs text-slate-400 tabular-nums mt-0.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className="font-medium text-slate-900">{item.key}</p>
                  <p className="text-slate-600 text-xs mt-0.5">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Request an Inspection */}
      <div className="bg-[#0D0D12] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Need a Hardware Inspection?</h2>
          <p className="text-sm text-slate-300 mt-1">
            Contact THEOS PC to enquire about TSPC inspection availability for pre-owned hardware deals.
          </p>
        </div>
        <a
          href={buildWhatsAppUrl(
            settings.whatsappPrimary,
            'Hi THEOS PC, I would like to enquire about getting a TSPC hardware inspection / certification.'
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          Request via WhatsApp
        </a>
      </div>
    </div>
  );
}
