import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../Toast';
import { createAdminDoc, deleteDocumentByPath, saveSiteSettings } from '../../services/db';
import type { AuditLog, CommunityEventStatus, CommunityEventType, SiteSettings } from '../../types/models';
import { formatIST } from '../../utils/format';
import { getReadableErrorMessage } from '../../firebase/errors';

interface AdminSettingsProps {
  auditLogs: AuditLog[];
  onRefresh: () => Promise<void>;
}

export function AdminSettings({ auditLogs, onRefresh }: AdminSettingsProps) {
  const { settings, events, refreshSiteData } = useSite();
  const { showToast } = useToast();

  const [siteForm, setSiteForm] = useState<SiteSettings>({ ...settings });
  const [savingSettings, setSavingSettings] = useState(false);

  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<CommunityEventType>('Tournament');
  const [evSummary, setEvSummary] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evPlatform, setEvPlatform] = useState('');
  const [evUrl, setEvUrl] = useState('');
  const [evStatus, setEvStatus] = useState<CommunityEventStatus>('UPCOMING');

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSiteSettings(siteForm);
      await refreshSiteData();
      await onRefresh();
      showToast('Site & community settings saved.', 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddEvent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createAdminDoc(
        'communityEvents',
        null,
        {
          title: evTitle.trim(),
          type: evType,
          summary: evSummary.trim(),
          eventDate: evDate.trim(),
          platform: evPlatform.trim(),
          externalUrl: evUrl.trim(),
          status: evStatus,
        },
        `Published community event: ${evTitle}`
      );
      showToast('Event / announcement published.', 'success');
      setEvTitle('');
      setEvSummary('');
      setEvDate('');
      setEvPlatform('');
      setEvUrl('');
      await refreshSiteData();
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Community Links, Contact &amp; Booking Availability</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Primary WhatsApp</span>
            <input value={siteForm.whatsappPrimary} onChange={(e) => setSiteForm({ ...siteForm, whatsappPrimary: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Secondary WhatsApp</span>
            <input value={siteForm.whatsappSecondary} onChange={(e) => setSiteForm({ ...siteForm, whatsappSecondary: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">WhatsApp Community URL</span>
            <input value={siteForm.whatsappCommunityUrl} onChange={(e) => setSiteForm({ ...siteForm, whatsappCommunityUrl: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Community Member Count Label</span>
            <input value={siteForm.whatsappCommunityCount} onChange={(e) => setSiteForm({ ...siteForm, whatsappCommunityCount: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Reddit Community URL</span>
            <input value={siteForm.redditUrl} onChange={(e) => setSiteForm({ ...siteForm, redditUrl: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Business Email</span>
            <input value={siteForm.email} onChange={(e) => setSiteForm({ ...siteForm, email: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
          <input type="checkbox" checked={siteForm.acceptingBookings} onChange={(e) => setSiteForm({ ...siteForm, acceptingBookings: e.target.checked })} className="accent-brand-600" />
          Accepting new weekend service bookings
        </label>

        <label className="block text-sm">
          <span className="text-xs font-medium text-slate-600">Weekend Service Availability Notice</span>
          <textarea rows={2} value={siteForm.weekendServiceNote} onChange={(e) => setSiteForm({ ...siteForm, weekendServiceNote: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
        </label>

        <label className="block text-sm">
          <span className="text-xs font-medium text-slate-600">Marketplace Availability Disclaimer</span>
          <textarea rows={2} value={siteForm.availabilityDisclaimer} onChange={(e) => setSiteForm({ ...siteForm, availabilityDisclaimer: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
        </label>

        <button type="submit" disabled={savingSettings} className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
          {savingSettings ? 'Saving...' : 'Save Site Settings'}
        </button>
      </form>

      {/* Community & Gaming Tournament Announcements */}
      <form onSubmit={handleAddEvent} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Publish Community / Tournament Announcement</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Title *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <select value={evType} onChange={(e) => setEvType(e.target.value as CommunityEventType)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="Tournament">Tournament</option>
            <option value="Discussion">Discussion</option>
            <option value="Community Event">Community Event</option>
            <option value="Dealer Network">Dealer Network</option>
            <option value="Announcement">Announcement</option>
          </select>
          <select value={evStatus} onChange={(e) => setEvStatus(e.target.value as CommunityEventStatus)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="UPCOMING">UPCOMING</option>
            <option value="OPEN">OPEN</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="DRAFT">DRAFT</option>
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input value={evDate} onChange={(e) => setEvDate(e.target.value)} placeholder="Date / Schedule text" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <input value={evPlatform} onChange={(e) => setEvPlatform(e.target.value)} placeholder="Platform (PC / PS5 / WhatsApp)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <input value={evUrl} onChange={(e) => setEvUrl(e.target.value)} placeholder="Link URL (optional)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        </div>
        <div className="flex gap-2">
          <input required value={evSummary} onChange={(e) => setEvSummary(e.target.value)} placeholder="Short summary *" className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <button type="submit" className="px-4 py-2 bg-[#0D0D12] text-white text-xs font-semibold rounded-lg cursor-pointer">Publish</button>
        </div>

        {events.length > 0 && (
          <div className="pt-3 border-t border-slate-100 divide-y divide-slate-100">
            {events.map((ev) => (
              <div key={ev.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                <div>
                  <p className="font-medium text-slate-900">{ev.title}</p>
                  <p className="text-slate-500">{ev.type} · {ev.status}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDocumentByPath('communityEvents', ev.id, ev.title);
                    await refreshSiteData();
                    await onRefresh();
                  }}
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Append-Only Audit Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Admin Audit Log (Immutable)</h2>
        </div>
        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
          {auditLogs.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">No admin actions recorded yet.</p>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <span className="font-mono text-slate-500 mr-2">[{log.action}]</span>
                  <span className="text-slate-800">{log.summary}</span>
                </div>
                <span className="font-mono text-slate-400 whitespace-nowrap">{log.actorEmail} · {formatIST(log.createdAt)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
