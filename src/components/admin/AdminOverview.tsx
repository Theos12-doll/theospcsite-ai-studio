import { Database, RefreshCw } from 'lucide-react';
import type {
  CertificationRecord,
  Product,
  ProductEnquiry,
  ServiceRequest,
  TransactionRecord,
  WarrantyClaim,
  WtbEnquiry,
  WtsEnquiry,
} from '../../types/models';
import { formatINR } from '../../utils/format';

interface AdminOverviewProps {
  products: Product[];
  wtb: WtbEnquiry[];
  wts: WtsEnquiry[];
  productEnquiries: ProductEnquiry[];
  services: ServiceRequest[];
  transactions: TransactionRecord[];
  claims: WarrantyClaim[];
  certs: CertificationRecord[];
  isSuperAdmin: boolean;
  onRefresh: () => void;
  onSeedDefaults: () => void;
  seeding: boolean;
  onSelectTab: (tab: string) => void;
}

function isToday(val: unknown): boolean {
  if (!val) return false;
  let d: Date | null = null;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    d = (val as { toDate: () => Date }).toDate();
  }
  if (!d) return false;
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
  return fmt.format(d) === fmt.format(new Date());
}

export function AdminOverview({
  products,
  wtb,
  wts,
  productEnquiries,
  services,
  transactions,
  claims,
  certs,
  isSuperAdmin,
  onRefresh,
  onSeedDefaults,
  seeding,
  onSelectTab,
}: AdminOverviewProps) {
  const todayEnquiries =
    wtb.filter((x) => isToday(x.createdAt)).length +
    wts.filter((x) => isToday(x.createdAt)).length +
    productEnquiries.filter((x) => isToday(x.createdAt)).length +
    services.filter((x) => isToday(x.createdAt)).length;

  const activeListings = products.filter((p) => p.status === 'AVAILABLE' || p.status === 'ENQUIRY RECEIVED').length;
  const reservedProducts = products.filter((p) => p.status === 'RESERVED').length;
  const soldProducts = products.filter((p) => p.status === 'SOLD').length;
  const pendingInspections =
    certs.filter((c) => c.status === 'INSPECTION INCOMPLETE').length +
    wts.filter((w) => w.status === 'INSPECTION SCHEDULED').length;
  const completedServices = services.filter((s) => s.status === 'COMPLETED' || s.status === 'DISPATCHED').length;
  const pendingClaims = claims.filter((c) => c.status === 'PENDING' || c.status === 'INSPECTING').length;
  const totalRevenue = transactions
    .filter((t) => t.paymentStatus === 'PAID' || t.paymentStatus === 'PARTIAL')
    .reduce((sum, t) => sum + (Number(t.sellingPrice) || 0), 0);
  const totalNetProfit = transactions
    .filter((t) => t.paymentStatus === 'PAID' || t.paymentStatus === 'PARTIAL')
    .reduce((sum, t) => sum + (Number(t.netDistributableProfit) || 0), 0);

  const kpis = [
    { label: 'Enquiries Today', value: String(todayEnquiries), tab: 'enquiries' },
    { label: 'WTB Submissions', value: String(wtb.length), tab: 'enquiries' },
    { label: 'WTS Submissions', value: String(wts.length), tab: 'enquiries' },
    { label: 'Service Requests', value: String(services.length), tab: 'services' },
    { label: 'Active Listings', value: String(activeListings), tab: 'inventory' },
    { label: 'Reserved Products', value: String(reservedProducts), tab: 'inventory' },
    { label: 'Sold Products', value: String(soldProducts), tab: 'inventory' },
    { label: 'Pending Inspections', value: String(pendingInspections), tab: 'tspc' },
    { label: 'Completed Services', value: String(completedServices), tab: 'services' },
    ...(isSuperAdmin
      ? [
          { label: 'Pending Warranty Claims', value: String(pendingClaims), tab: 'operations' },
          { label: 'Recorded Revenue', value: formatINR(totalRevenue), tab: 'operations' },
          { label: 'Net Distributable Profit', value: formatINR(totalNetProfit), tab: 'operations' },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Operations Overview</h1>
          <p className="text-sm text-slate-600">Snapshot of live THEOS PC records (IST timezone).</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isSuperAdmin && (
            <button
              onClick={onSeedDefaults}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-slate-800 cursor-pointer disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Initializing...' : 'Initialize Default Catalog'}
            </button>
          )}
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#0D0D12] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Data
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            onClick={() => onSelectTab(kpi.tab)}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-brand-400 transition-colors cursor-pointer"
          >
            <p className="text-xs text-slate-500">{kpi.label}</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums">{kpi.value}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent WTB Requests</h2>
            <button onClick={() => onSelectTab('enquiries')} className="text-xs font-medium text-brand-700 hover:underline cursor-pointer">
              Manage
            </button>
          </div>
          {wtb.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No WTB enquiries recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {wtb.slice(0, 5).map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{item.productName}</p>
                    <p className="text-xs text-slate-500 truncate">{item.customerName} · {item.location} · {item.refId}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-600 shrink-0 tabular-nums">
                    {formatINR(item.budgetMax)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent Service Queue</h2>
            <button onClick={() => onSelectTab('services')} className="text-xs font-medium text-brand-700 hover:underline cursor-pointer">
              Manage
            </button>
          </div>
          {services.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No service requests recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {services.slice(0, 5).map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{item.brand} {item.model} — {item.serviceType}</p>
                    <p className="text-xs text-slate-500 truncate">{item.customerName} · {item.status}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 shrink-0">{item.refId}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
