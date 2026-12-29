import { useState, type FormEvent } from 'react';
import { Download, FileText, MessageCircle } from 'lucide-react';
import { SERVICE_STATUS_PIPELINE } from '../../data/defaults';
import { useToast } from '../Toast';
import { useSite } from '../../context/SiteContext';
import { createAdminDoc, updateAdminDoc } from '../../services/db';
import type { ServiceRequest } from '../../types/models';
import { buildWhatsAppUrl, formatINR, formatIST } from '../../utils/format';
import { exportToCsv } from '../../utils/csv';
import { downloadServiceReportPdf } from '../../utils/pdf';
import { getReadableErrorMessage } from '../../firebase/errors';

interface AdminServicesProps {
  requests: ServiceRequest[];
  isSuperAdmin: boolean;
  onRefresh: () => Promise<void>;
}

export function AdminServices({ requests, isSuperAdmin, onRefresh }: AdminServicesProps) {
  const { services, refreshSiteData } = useSite();
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<'requests' | 'catalog'>('requests');
  const [draft, setDraft] = useState<Record<string, { tech?: string; diag?: string; fee?: string; cost?: string; notes?: string }>>({});

  const [catGroup, setCatGroup] = useState<'PC' | 'CONSOLE'>('PC');
  const [catSection, setCatSection] = useState('PC Maintenance & Diagnostics');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOnSite, setCatOnSite] = useState('');
  const [catOffSite, setCatOffSite] = useState('');
  const [catNote, setCatNote] = useState('');

  const handleAddCatalogItem = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createAdminDoc(
        'serviceCatalog',
        null,
        {
          group: catGroup,
          section: catSection.trim(),
          name: catName.trim(),
          description: catDesc.trim(),
          onSitePrice: catOnSite.trim() || 'Off-site only',
          offSitePrice: catOffSite.trim(),
          materialsNote: catNote.trim(),
          sortOrder: services.length + 10,
          active: true,
        },
        `Added service catalog item ${catName}`
      );
      showToast('Service catalogue item added', 'success');
      setCatName('');
      setCatDesc('');
      setCatOnSite('');
      setCatOffSite('');
      setCatNote('');
      await refreshSiteData();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg">
          <button onClick={() => setSubTab('requests')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'requests' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Service Queue ({requests.length})
          </button>
          {isSuperAdmin && (
            <button onClick={() => setSubTab('catalog')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'catalog' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
              Editable Catalogue ({services.length})
            </button>
          )}
        </div>

        {subTab === 'requests' && (
          <button
            onClick={() => {
              exportToCsv('theospc-services.csv', [
                { key: 'refId', label: 'Ref' },
                { key: 'customerName', label: 'Customer' },
                { key: 'phone', label: 'Phone' },
                { key: 'brand', label: 'Brand' },
                { key: 'model', label: 'Model' },
                { key: 'serialNumber', label: 'Serial (Private)' },
                { key: 'serviceType', label: 'Service' },
                { key: 'status', label: 'Status' },
                { key: 'technician', label: 'Technician' },
                { key: 'diagnosisFee', label: 'Diag Fee' },
                { key: 'repairCost', label: 'Repair Cost' },
              ], requests as unknown as Record<string, unknown>[]);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        )}
      </div>

      {subTab === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No service requests yet.
            </div>
          ) : (
            requests.map((req) => {
              const d = draft[req.id] || {};
              return (
                <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-slate-500">{req.refId} · {formatIST(req.createdAt)}</p>
                      <h3 className="text-base font-semibold text-slate-900">{req.brand} {req.model} — {req.serviceType}</h3>
                      <p className="text-xs text-slate-600">
                        {req.customerName} · {req.phone} · {req.modePreference} · {req.location} · Serial: <span className="font-mono">{req.serialNumber || '—'}</span>
                      </p>
                      <p className="text-xs text-slate-700 mt-2 bg-slate-50 rounded p-2">{req.issueDescription}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <select
                        value={req.status}
                        onChange={async (e) => {
                          try {
                            await updateAdminDoc('serviceRequests', req.id, { status: e.target.value }, `Service ${req.refId} → ${e.target.value}`);
                            showToast('Service status updated', 'success');
                            await onRefresh();
                          } catch (err) {
                            showToast(getReadableErrorMessage(err), 'error');
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {SERVICE_STATUS_PIPELINE.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                      <button
                        onClick={() => downloadServiceReportPdf(req)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> PDF Report
                      </button>
                      <a
                        href={buildWhatsAppUrl(req.phone, `Hi ${req.customerName}, update on THEOS PC service ${req.refId} (${req.status}):`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-brand-600 text-white rounded-lg"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-100">
                    <input placeholder="Technician (Guna)" value={d.tech ?? req.technician ?? ''} onChange={(e) => setDraft((p) => ({ ...p, [req.id]: { ...d, tech: e.target.value } }))} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    <input type="number" placeholder="Diag Fee ₹" value={d.fee ?? (req.diagnosisFee ?? '')} onChange={(e) => setDraft((p) => ({ ...p, [req.id]: { ...d, fee: e.target.value } }))} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono" />
                    <input type="number" placeholder="Repair Cost ₹" value={d.cost ?? (req.repairCost ?? '')} onChange={(e) => setDraft((p) => ({ ...p, [req.id]: { ...d, cost: e.target.value } }))} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono" />
                    <input placeholder="Diagnosis notes" value={d.diag ?? req.diagnosis ?? ''} onChange={(e) => setDraft((p) => ({ ...p, [req.id]: { ...d, diag: e.target.value } }))} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    <button
                      onClick={async () => {
                        try {
                          const upd: Record<string, unknown> = {
                            technician: d.tech ?? req.technician ?? '',
                            diagnosis: d.diag ?? req.diagnosis ?? '',
                          };
                          if (d.fee !== undefined && d.fee !== '') upd.diagnosisFee = Number(d.fee);
                          if (d.cost !== undefined && d.cost !== '') upd.repairCost = Number(d.cost);
                          await updateAdminDoc('serviceRequests', req.id, upd, `Updated service notes ${req.refId}`);
                          showToast('Service record saved', 'success');
                          await onRefresh();
                        } catch (err) {
                          showToast(getReadableErrorMessage(err), 'error');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-[#0D0D12] text-white rounded-lg cursor-pointer"
                    >
                      Save Update
                    </button>
                  </div>
                  {(req.diagnosisFee !== undefined || req.repairCost !== undefined) && (
                    <p className="text-[11px] font-mono text-slate-500">
                      Current billing: Diag {formatINR(req.diagnosisFee)} · Repair {formatINR(req.repairCost)}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'catalog' && (
        <div className="space-y-5">
          <form onSubmit={handleAddCatalogItem} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Add Service Catalogue Entry</h2>
            <p className="text-xs text-slate-500">Click &ldquo;Initialize Default Catalog&rdquo; on Overview first if editing initial catalogue rates in Firestore.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select value={catGroup} onChange={(e) => setCatGroup(e.target.value as 'PC' | 'CONSOLE')} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option value="PC">PC Services</option>
                <option value="CONSOLE">Console Services</option>
              </select>
              <input required value={catSection} onChange={(e) => setCatSection(e.target.value)} placeholder="Section heading" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Service name *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required value={catOffSite} onChange={(e) => setCatOffSite(e.target.value)} placeholder="Off-site price (e.g. ₹750)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input value={catOnSite} onChange={(e) => setCatOnSite(e.target.value)} placeholder="On-site price" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input value={catNote} onChange={(e) => setCatNote(e.target.value)} placeholder="Materials / disclaimer note" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div className="flex gap-2">
              <input required value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Short description *" className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-4 py-2 bg-brand-600 text-white text-xs font-semibold rounded-lg cursor-pointer">Add Item</button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {services.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.group} · {s.section} · Off-site: {s.offSitePrice} · On-site: {s.onSitePrice}</p>
                </div>
                <span className="text-xs text-slate-400">{s.active !== false ? 'Active' : 'Hidden'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
