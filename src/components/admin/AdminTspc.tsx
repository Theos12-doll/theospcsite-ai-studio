import { useState, type FormEvent } from 'react';
import { FileDown, Plus } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../../data/defaults';
import { useToast } from '../Toast';
import { saveCertificationAndPublicProjection } from '../../services/db';
import type { CertFinalStatus, CertificationRecord } from '../../types/models';
import { generateRefId, todayIST } from '../../utils/format';
import { downloadTspcCertificatePdf } from '../../utils/pdf';
import { getReadableErrorMessage } from '../../firebase/errors';

interface AdminTspcProps {
  certs: CertificationRecord[];
  onRefresh: () => Promise<void>;
}

const EMPTY_CERT = {
  certificateId: '',
  productName: '',
  brand: '',
  model: '',
  category: HARDWARE_CATEGORIES[0],
  serialNumber: '',
  condition: 'Used',
  physicalCondition: '',
  portInspection: '',
  functionalTesting: '',
  stressTesting: '',
  temperatureNotes: '',
  componentVerification: '',
  knownFaults: 'None disclosed.',
  repairHistory: 'None disclosed.',
  inspectionDate: todayIST(),
  technicianName: 'Guna',
  status: 'PASSED' as CertFinalStatus,
  privateNotes: '',
};

export function AdminTspc({ certs, onRefresh }: AdminTspcProps) {
  const { showToast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_CERT });

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const certId = (form.certificateId.trim() || generateRefId('TSPC')).toUpperCase();
    try {
      await saveCertificationAndPublicProjection(
        { ...form, certificateId: certId, supportingImages: [] },
        false
      );
      showToast(`TSPC certificate ${certId} saved & public verification published.`, 'success');
      setShowForm(false);
      setForm({ ...EMPTY_CERT, inspectionDate: todayIST() });
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">TSPC Inspection Certificates</h2>
          <p className="text-xs text-slate-500">
            Saving publishes a sanitized verification record publicly (serial number &amp; private notes stay internal).
          </p>
        </div>
        <button
          onClick={() => {
            setForm({ ...EMPTY_CERT, certificateId: generateRefId('TSPC'), inspectionDate: todayIST() });
            setShowForm((s) => !s);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Issue Certificate
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required value={form.certificateId} onChange={(e) => setForm({ ...form, certificateId: e.target.value })} placeholder="TSPC-..." className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono uppercase" />
            <input required value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} placeholder="Product Name *" className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Brand *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Model *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              {HARDWARE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} placeholder="Serial Number (Private)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="date" required value={form.inspectionDate} onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input required value={form.technicianName} onChange={(e) => setForm({ ...form, technicianName: e.target.value })} placeholder="Technician Name *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CertFinalStatus })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="PASSED">PASSED</option>
              <option value="PASSED WITH DISCLOSED ISSUES">PASSED WITH DISCLOSED ISSUES</option>
              <option value="FAILED">FAILED</option>
              <option value="INSPECTION INCOMPLETE">INSPECTION INCOMPLETE</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={form.physicalCondition} onChange={(e) => setForm({ ...form, physicalCondition: e.target.value })} placeholder="Physical condition" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={form.portInspection} onChange={(e) => setForm({ ...form, portInspection: e.target.value })} placeholder="Port inspection notes" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={form.functionalTesting} onChange={(e) => setForm({ ...form, functionalTesting: e.target.value })} placeholder="Functional testing notes" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={form.stressTesting} onChange={(e) => setForm({ ...form, stressTesting: e.target.value })} placeholder="Stress testing notes" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={form.temperatureNotes} onChange={(e) => setForm({ ...form, temperatureNotes: e.target.value })} placeholder="Temperature observations (e.g. Peak 71°C)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={form.componentVerification} onChange={(e) => setForm({ ...form, componentVerification: e.target.value })} placeholder="Component verification" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={form.knownFaults} onChange={(e) => setForm({ ...form, knownFaults: e.target.value })} placeholder="Known faults" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={form.repairHistory} onChange={(e) => setForm({ ...form, repairHistory: e.target.value })} placeholder="Repair history summary" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <input value={form.privateNotes} onChange={(e) => setForm({ ...form, privateNotes: e.target.value })} placeholder="Private internal notes (never published)" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <div className="flex gap-2">
            <button type="submit" className="px-5 py-2.5 bg-brand-600 text-white text-xs font-semibold rounded-lg cursor-pointer">Save &amp; Publish Verification</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2.5 border border-slate-300 text-xs rounded-lg cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {certs.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No TSPC certificates issued yet.</p>
        ) : (
          certs.map((c) => (
            <div key={c.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-slate-500">{c.certificateId} · {c.inspectionDate} · {c.technicianName}</p>
                <p className="font-semibold text-slate-900 mt-0.5">{c.productName}</p>
                <p className="text-xs text-slate-600">
                  {c.brand} {c.model} · Status: <strong>{c.status}</strong> · Serial (Private): <span className="font-mono">{c.serialNumber || '—'}</span>
                </p>
              </div>
              <button
                onClick={() => downloadTspcCertificatePdf(c)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0D0D12] hover:bg-slate-800 text-white rounded-lg cursor-pointer shrink-0"
              >
                <FileDown className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
