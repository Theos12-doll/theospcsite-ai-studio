import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Inbox,
  Package,
  Wrench,
  Briefcase,
  ShieldCheck,
  Settings,
  Star,
  Users,
  LogOut,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { useToast } from '../components/Toast';
import {
  fetchAdminCollection,
  fetchAdminMembers,
  fetchRecentAuditLogs,
  initializeDefaultCatalogData,
} from '../services/db';
import type {
  AdminUser,
  AuditLog,
  CertificationRecord,
  Dealer,
  InventoryRecord,
  MarketplaceDeal,
  Product,
  ProductEnquiry,
  ServiceRequest,
  TransactionRecord,
  WarrantyClaim,
  WarrantyRecord,
  WtbEnquiry,
  WtsEnquiry,
} from '../types/models';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminEnquiries } from '../components/admin/AdminEnquiries';
import { AdminInventory } from '../components/admin/AdminInventory';
import { AdminDeals } from '../components/admin/AdminDeals';
import { AdminServices } from '../components/admin/AdminServices';
import { AdminOperations } from '../components/admin/AdminOperations';
import { AdminTspc } from '../components/admin/AdminTspc';
import { AdminSettings } from '../components/admin/AdminSettings';
import { AdminTeam } from '../components/admin/AdminTeam';
import { AdminTrust } from '../components/admin/AdminTrust';
import { AdminBusinessReviews } from '../components/admin/AdminBusinessReviews';
import { getReadableErrorMessage } from '../firebase/errors';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, superOnly: false },
  { id: 'enquiries', label: 'Enquiries (WTB/WTS)', icon: Inbox, superOnly: false },
  { id: 'inventory', label: 'Listings & Inventory', icon: Package, superOnly: false },
  { id: 'services', label: 'Services & Catalogue', icon: Wrench, superOnly: false },
  { id: 'tspc', label: 'TSPC Certificates', icon: ShieldCheck, superOnly: false },
  { id: 'trust', label: 'Verification, Reviews & Reports', icon: ShieldCheck, superOnly: false },
  { id: 'google-reviews', label: 'Google Customer Reviews', icon: Star, superOnly: false },
  { id: 'deals', label: 'Marketplace Deals', icon: Briefcase, superOnly: true },
  { id: 'operations', label: 'Dealers, Finance & Warranty', icon: Briefcase, superOnly: true },
  { id: 'team', label: 'Team & Roles', icon: Users, superOnly: true },
  { id: 'settings', label: 'Community, Settings & Logs', icon: Settings, superOnly: true },
];

export function AdminPage() {
  const { user, authReady, isAdmin, isSuperAdmin, checkingAdmin, signInWithGoogle, logout } = useAuth();
  const { refreshSiteData } = useSite();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<Product[]>([]);
  const [deals, setDeals] = useState<MarketplaceDeal[]>([]);
  const [wtb, setWtb] = useState<WtbEnquiry[]>([]);
  const [wts, setWts] = useState<WtsEnquiry[]>([]);
  const [productEnquiries, setProductEnquiries] = useState<ProductEnquiry[]>([]);
  const [services, setServices] = useState<ServiceRequest[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [warranties, setWarranties] = useState<WarrantyRecord[]>([]);
  const [claims, setClaims] = useState<WarrantyClaim[]>([]);
  const [certs, setCerts] = useState<CertificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);

  const visibleTabs = ADMIN_TABS.filter((item) => !item.superOnly || isSuperAdmin);

  useEffect(() => {
    const activeTab = ADMIN_TABS.find((item) => item.id === tab);
    if (activeTab?.superOnly && !isSuperAdmin) {
      setTab('overview');
    }
  }, [tab, isSuperAdmin]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [p, dr, b, s, pe, sr, inv, ct] = await Promise.all([
        fetchAdminCollection<Product>('products', 'updatedAt', 150),
        fetchAdminCollection<Product>('listingDrafts'),
        fetchAdminCollection<WtbEnquiry>('wtbEnquiries'),
        fetchAdminCollection<WtsEnquiry>('wtsEnquiries'),
        fetchAdminCollection<ProductEnquiry>('productEnquiries'),
        fetchAdminCollection<ServiceRequest>('serviceRequests'),
        fetchAdminCollection<InventoryRecord>('inventory'),
        fetchAdminCollection<CertificationRecord>('certifications'),
      ]);
      setProducts(p);
      setDrafts(dr);
      setWtb(b);
      setWts(s);
      setProductEnquiries(pe);
      setServices(sr);
      setInventory(inv);
      setCerts(ct);

      if (isSuperAdmin) {
        const [md, dl, tx, wr, cl, al, ad] = await Promise.all([
          fetchAdminCollection<MarketplaceDeal>('marketplaceDeals'),
          fetchAdminCollection<Dealer>('dealers'),
          fetchAdminCollection<TransactionRecord>('transactions'),
          fetchAdminCollection<WarrantyRecord>('warranties'),
          fetchAdminCollection<WarrantyClaim>('warrantyClaims'),
          fetchRecentAuditLogs(),
          fetchAdminMembers(),
        ]);
        setDeals(md);
        setDealers(dl);
        setTransactions(tx);
        setWarranties(wr);
        setClaims(cl);
        setAuditLogs(al);
        setAdmins(ad);
      } else {
        setDeals([]);
        setDealers([]);
        setTransactions([]);
        setWarranties([]);
        setClaims([]);
        setAuditLogs([]);
        setAdmins([]);
      }
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, isSuperAdmin, showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAll();
    }
  }, [authReady, isAdmin, loadAll]);

  const handleSeedDefaults = async () => {
    if (!isSuperAdmin) return;
    setSeeding(true);
    try {
      await initializeDefaultCatalogData();
      await refreshSiteData();
      await loadAll();
      showToast('Default categories, service pricing, and site settings initialized in Firestore.', 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <p className="text-sm text-slate-600">Checking administrator session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
          <Lock className="w-8 h-8 text-brand-700 mx-auto" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Admin Portal</h1>
            <p className="text-sm text-slate-600 mt-1">
              Sign in with an authorized THEOS PC Google account. Access is enforced by Firestore security rules.
            </p>
          </div>
          <button
            onClick={async () => {
              try {
                await signInWithGoogle();
              } catch (err) {
                showToast(getReadableErrorMessage(err), 'error');
              }
            }}
            className="w-full py-3 px-4 bg-[#0D0D12] hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-mono text-xs">{user.email}</span>, which is not currently active in the THEOS PC admin role allowlist. Ask a Super Admin to grant access in <strong>Team &amp; Roles</strong>.
          </p>
          <button
            onClick={() => void logout()}
            className="px-5 py-2.5 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-[#0D0D12] text-slate-200 rounded-xl p-4 space-y-1">
          <div className="px-3 py-2 mb-2 border-b border-slate-800">
            <p className="text-xs font-semibold text-brand-400">
              {isSuperAdmin ? 'Super Admin' : 'Admin (Moderator)'}
            </p>
            <p className="text-xs text-slate-400 truncate mt-0.5">{user.email}</p>
          </div>
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          <div className="pt-3 mt-3 border-t border-slate-800">
            <button
              onClick={() => void logout()}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Workspace */}
        <div className="flex-1 min-w-0 w-full">
          {loadingData && tab === 'overview' && (
            <p className="text-xs text-slate-500 mb-3">Syncing records from Firestore...</p>
          )}
          {tab === 'overview' && (
            <AdminOverview
              products={products}
              wtb={wtb}
              wts={wts}
              productEnquiries={productEnquiries}
              services={services}
              transactions={transactions}
              claims={claims}
              certs={certs}
              isSuperAdmin={isSuperAdmin}
              onRefresh={() => void loadAll()}
              onSeedDefaults={() => void handleSeedDefaults()}
              seeding={seeding}
              onSelectTab={setTab}
            />
          )}
          {tab === 'enquiries' && (
            <AdminEnquiries
              wtb={wtb}
              wts={wts}
              productEnquiries={productEnquiries}
              isSuperAdmin={isSuperAdmin}
              onRefresh={loadAll}
            />
          )}
          {tab === 'inventory' && (
            <AdminInventory
              products={products}
              drafts={drafts}
              inventory={inventory}
              isSuperAdmin={isSuperAdmin}
              onRefresh={loadAll}
            />
          )}
          {tab === 'services' && (
            <AdminServices requests={services} isSuperAdmin={isSuperAdmin} onRefresh={loadAll} />
          )}
          {tab === 'tspc' && <AdminTspc certs={certs} onRefresh={loadAll} />}
          {tab === 'trust' && <AdminTrust />}
          {tab === 'google-reviews' && <AdminBusinessReviews />}
          {isSuperAdmin && tab === 'deals' && <AdminDeals deals={deals} onRefresh={loadAll} />}
          {isSuperAdmin && tab === 'operations' && (
            <AdminOperations
              dealers={dealers}
              transactions={transactions}
              warranties={warranties}
              claims={claims}
              onRefresh={loadAll}
            />
          )}
          {isSuperAdmin && tab === 'team' && <AdminTeam admins={admins} onRefresh={loadAll} />}
          {isSuperAdmin && tab === 'settings' && <AdminSettings auditLogs={auditLogs} onRefresh={loadAll} />}
        </div>
      </div>
    </div>
  );
}
