import { useMemo, useState } from 'react';
import { Download, MessageCircle, ArrowUpRight, Trash2 } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../../data/defaults';
import { useToast } from '../Toast';
import { deleteDocumentByPath, convertWtsToDraft, updateAdminDoc } from '../../services/db';
import type {
  ProductEnquiry,
  ProductEnquiryStatus,
  WtbEnquiry,
  WtbStatus,
  WtsEnquiry,
  WtsStatus,
} from '../../types/models';
import { buildWhatsAppUrl, formatINR, formatIST, sanitizeExternalUrl } from '../../utils/format';
import { exportToCsv } from '../../utils/csv';
import { getReadableErrorMessage } from '../../firebase/errors';

interface AdminEnquiriesProps {
  wtb: WtbEnquiry[];
  wts: WtsEnquiry[];
  productEnquiries: ProductEnquiry[];
  isSuperAdmin: boolean;
  onRefresh: () => Promise<void>;
}

const WTB_STATUSES: WtbStatus[] = ['ENQUIRY RECEIVED', 'SOURCING', 'QUOTED', 'CLOSED', 'CANCELLED'];
const WTS_STATUSES: WtsStatus[] = ['ENQUIRY RECEIVED', 'UNDER REVIEW', 'INSPECTION SCHEDULED', 'NEGOTIATING', 'ACCEPTED', 'CONVERTED', 'REJECTED'];
const ENQ_STATUSES: ProductEnquiryStatus[] = ['ENQUIRY RECEIVED', 'CONTACTED', 'RESERVED', 'CLOSED'];

export function AdminEnquiries({ wtb, wts, productEnquiries, isSuperAdmin, onRefresh }: AdminEnquiriesProps) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<'wtb' | 'wts' | 'product'>('wtb');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('');
  const [minBudgetFilter, setMinBudgetFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [priceDraft, setPriceDraft] = useState<Record<string, string>>({});
  const [assignDraft, setAssignDraft] = useState<Record<string, string>>({});

  const filteredWtb = useMemo(() => {
    return wtb.filter((row) => {
      if (categoryFilter !== 'ALL' && row.category !== categoryFilter) return false;
      if (locationFilter.trim() && !row.location.toLowerCase().includes(locationFilter.toLowerCase())) return false;
      if (minBudgetFilter && row.budgetMax < Number(minBudgetFilter)) return false;
      if (dateFilter && !formatIST(row.createdAt).includes(dateFilter)) return false;
      return true;
    });
  }, [wtb, categoryFilter, locationFilter, minBudgetFilter, dateFilter]);

  const convertWtsToListing = async (item: WtsEnquiry) => {
    try {
      const code = 'PRD-' + item.id;
      const productId = await convertWtsToDraft(item.id, {
        productCode: code,
        name: `${item.brand} ${item.exactModel}`,
        brand: item.brand,
        model: item.exactModel,
        category: item.category,
        condition: item.condition,
        quantity: item.quantity,
        price: Number(priceDraft[item.id] ?? item.negotiatedPrice ?? item.expectedPrice) || 0,
        negotiable: true,
        images: item.imageUrls || [],
        description: `${item.brand} ${item.exactModel}. Seller-described condition: ${item.condition}. Review specifications, inclusions, photos and disclosures before publishing.`,
        knownDefects: [item.knownIssues, item.physicalDamage, item.previousRepairs].filter(Boolean).join(' · ') || 'No defects disclosed by seller; condition not independently verified.',
        testingStatus: 'Seller-reported; not independently inspected',
        tspcStatus: 'Not Inspected',
        warrantyAvailable: false,
        sellerType: 'Individual',
        stockOwnership: 'Seller Consignment',
        location: item.location,
        status: 'UNAVAILABLE',
        lastConfirmedAt: '',
      });
      showToast(`Private draft ${productId} created. Review in Listings & Inventory → Review Drafts, then publish.`, 'success');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg">
          <button onClick={() => setSubTab('wtb')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'wtb' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            WTB ({wtb.length})
          </button>
          <button onClick={() => setSubTab('wts')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'wts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            WTS ({wts.length})
          </button>
          <button onClick={() => setSubTab('product')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'product' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Listing Enquiries ({productEnquiries.length})
          </button>
        </div>

        <button
          onClick={() => {
            if (subTab === 'wtb') {
              exportToCsv('theospc-wtb-enquiries.csv', [
                { key: 'refId', label: 'Ref ID' },
                { key: 'customerName', label: 'Customer' },
                { key: 'whatsapp', label: 'WhatsApp' },
                { key: 'category', label: 'Category' },
                { key: 'productName', label: 'Product' },
                { key: 'conditionPreference', label: 'Condition' },
                { key: 'budgetMin', label: 'Budget Min' },
                { key: 'budgetMax', label: 'Budget Max' },
                { key: 'location', label: 'Location' },
                { key: 'pinCode', label: 'PIN' },
                { key: 'status', label: 'Status' },
                { key: 'adminNotes', label: 'Notes' },
              ], filteredWtb as unknown as Record<string, unknown>[]);
            } else if (subTab === 'wts') {
              exportToCsv('theospc-wts-enquiries.csv', [
                { key: 'refId', label: 'Ref ID' },
                { key: 'sellerName', label: 'Seller' },
                { key: 'whatsapp', label: 'WhatsApp' },
                { key: 'brand', label: 'Brand' },
                { key: 'exactModel', label: 'Model' },
                { key: 'condition', label: 'Condition' },
                { key: 'expectedPrice', label: 'Asking Price' },
                { key: 'negotiatedPrice', label: 'Negotiated Price' },
                { key: 'serialNumber', label: 'Serial (Private)' },
                { key: 'location', label: 'Location' },
                { key: 'status', label: 'Status' },
              ], wts as unknown as Record<string, unknown>[]);
            } else {
              exportToCsv('theospc-product-enquiries.csv', [
                { key: 'refId', label: 'Ref ID' },
                { key: 'productName', label: 'Product' },
                { key: 'customerName', label: 'Customer' },
                { key: 'whatsapp', label: 'WhatsApp' },
                { key: 'location', label: 'Location' },
                { key: 'message', label: 'Message' },
                { key: 'status', label: 'Status' },
              ], productEnquiries as unknown as Record<string, unknown>[]);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* WTB Tab */}
      {subTab === 'wtb' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="ALL">All Categories</option>
              {HARDWARE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} placeholder="Filter by location" className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
            <input type="number" value={minBudgetFilter} onChange={(e) => setMinBudgetFilter(e.target.value)} placeholder="Min max-budget (₹)" className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono" />
            <input value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} placeholder="Date text (e.g. Aug 2025)" className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
          </div>

          {filteredWtb.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No WTB enquiries match your filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWtb.map((item) => (
                <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-slate-500">{item.refId} · {formatIST(item.createdAt)}</p>
                      <h3 className="text-base font-semibold text-slate-900 mt-0.5">{item.productName} ({item.conditionPreference})</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {item.customerName} · {item.whatsapp} · {item.location} ({item.pinCode}) · Qty {item.quantity} · Budget {formatINR(item.budgetMin)}–{formatINR(item.budgetMax)}
                      </p>
                      {item.notes && <p className="text-xs text-slate-600 mt-2 bg-slate-50 rounded p-2">{item.notes}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={item.status}
                        onChange={async (e) => {
                          try {
                            await updateAdminDoc('wtbEnquiries', item.id, { status: e.target.value }, `WTB ${item.refId} → ${e.target.value}`);
                            showToast('Status updated', 'success');
                            await onRefresh();
                          } catch (err) {
                            showToast(getReadableErrorMessage(err), 'error');
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {WTB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <a
                        href={buildWhatsAppUrl(item.whatsapp, `Hi ${item.customerName}, regarding your THEOS PC WTB request ${item.refId} for ${item.productName}:`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-brand-600 text-white rounded-lg"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                      {isSuperAdmin && (
                        <button
                          onClick={async () => {
                            try {
                              await deleteDocumentByPath('wtbEnquiries', item.id, item.refId);
                              showToast(`Deleted ${item.refId}`, 'info');
                              await onRefresh();
                            } catch (err) {
                              showToast(getReadableErrorMessage(err), 'error');
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Delete enquiry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <input
                      value={notesDraft[item.id] ?? item.adminNotes ?? ''}
                      onChange={(e) => setNotesDraft((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder="Private admin notes..."
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      onClick={async () => {
                        try {
                          await updateAdminDoc('wtbEnquiries', item.id, { adminNotes: notesDraft[item.id] ?? item.adminNotes ?? '' }, `Updated notes for ${item.refId}`);
                          showToast('Notes saved', 'success');
                          await onRefresh();
                        } catch (err) {
                          showToast(getReadableErrorMessage(err), 'error');
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* WTS Tab */}
      {subTab === 'wts' && (
        <div className="space-y-3">
          {wts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No WTS seller submissions yet.
            </div>
          ) : (
            wts.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-mono text-xs text-slate-500">{item.refId} · {formatIST(item.createdAt)}</p>
                    <h3 className="text-base font-semibold text-slate-900">{item.brand} {item.exactModel} ({item.condition})</h3>
                    <p className="text-xs text-slate-600">
                      Seller: {item.sellerName} · {item.whatsapp} · {item.location} ({item.pinCode}) · Ask: <strong className="font-mono">{formatINR(item.expectedPrice)}</strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      Serial (Private): <span className="font-mono">{item.serialNumber || 'Not provided'}</span> · Invoice: {item.hasInvoice ? 'Yes' : 'No'} · Warranty: {item.remainingWarranty || 'None'}
                    </p>
                    <p className="text-xs text-slate-600">
                      {item.ownerUid ? 'Account-linked submission' : 'Guest submission'}
                      {item.sellerUid ? (
                        <>
                          {' · '}Seller consented to a public profile and messaging.{' '}
                          <a
                            className="text-brand-700 font-semibold hover:underline"
                            href={'/seller/' + encodeURIComponent(item.sellerUid)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View seller profile
                          </a>
                        </>
                      ) : (
                        ' · Managed enquiries only'
                      )}
                    </p>
                    <p className="text-xs text-slate-600">Requested support: {item.assuranceRequested ? 'Physical testing, shipping and warranty quote' : 'Standard marketplace'}</p>
                    {(item.knownIssues || item.physicalDamage || item.previousRepairs) && (
                      <p className="text-xs text-amber-800 bg-amber-50 rounded p-2">
                        Issues: {item.knownIssues || 'None'} · Damage: {item.physicalDamage || 'None'} · Repairs: {item.previousRepairs || 'None'}
                      </p>
                    )}
                    {item.imageUrls && item.imageUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {item.imageUrls.map((u, i) => {
                          const safeUrl = sanitizeExternalUrl(u);
                          if (!safeUrl) return null;
                          return (
                            <a key={safeUrl + i} href={safeUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-700 underline">
                              Photo {i + 1}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={item.status}
                      onChange={async (e) => {
                        try {
                          await updateAdminDoc('wtsEnquiries', item.id, { status: e.target.value }, `WTS ${item.refId} → ${e.target.value}`);
                          showToast('WTS status updated', 'success');
                          await onRefresh();
                        } catch (err) {
                          showToast(getReadableErrorMessage(err), 'error');
                        }
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {WTS_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <a
                      href={buildWhatsAppUrl(item.whatsapp, `Hi ${item.sellerName}, regarding your THEOS PC WTS submission ${item.refId} (${item.brand} ${item.exactModel}):`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-brand-600 text-white rounded-lg"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                    {item.status !== 'CONVERTED' && item.status !== 'REJECTED' && !item.convertedProductId && (
                      <button
                        onClick={() => void convertWtsToListing(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#0D0D12] text-white rounded-lg cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" /> Create Private Draft
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="number"
                    placeholder="Negotiated ₹"
                    value={priceDraft[item.id] ?? (item.negotiatedPrice ?? '')}
                    onChange={(e) => setPriceDraft((p) => ({ ...p, [item.id]: e.target.value }))}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
                  />
                  <input
                    placeholder="Assign inspection (e.g. Guna)"
                    value={assignDraft[item.id] ?? item.inspectionAssigned ?? ''}
                    onChange={(e) => setAssignDraft((p) => ({ ...p, [item.id]: e.target.value }))}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    placeholder="Private notes..."
                    value={notesDraft[item.id] ?? item.adminNotes ?? ''}
                    onChange={(e) => setNotesDraft((p) => ({ ...p, [item.id]: e.target.value }))}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    onClick={async () => {
                      try {
                        const updates: Record<string, unknown> = {
                          adminNotes: notesDraft[item.id] ?? item.adminNotes ?? '',
                          inspectionAssigned: assignDraft[item.id] ?? item.inspectionAssigned ?? '',
                        };
                        const rawP = priceDraft[item.id];
                        if (rawP !== undefined && rawP !== '') updates.negotiatedPrice = Number(rawP);
                        await updateAdminDoc('wtsEnquiries', item.id, updates, `Updated WTS review ${item.refId}`);
                        showToast('WTS review saved', 'success');
                        await onRefresh();
                      } catch (err) {
                        showToast(getReadableErrorMessage(err), 'error');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Save Review
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Product Enquiries Tab */}
      {subTab === 'product' && (
        <div className="space-y-3">
          {productEnquiries.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No product enquiries yet.
            </div>
          ) : (
            productEnquiries.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-slate-500">{item.refId} · {formatIST(item.createdAt)}</p>
                  <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{item.productName}</h3>
                  <p className="text-xs text-slate-600">{item.customerName} · {item.whatsapp} · {item.location}</p>
                  <p className="text-xs text-slate-500 mt-1">{item.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={item.status}
                    onChange={async (e) => {
                      try {
                        await updateAdminDoc('productEnquiries', item.id, { status: e.target.value }, `Product enquiry ${item.refId} → ${e.target.value}`);
                        showToast('Updated status', 'success');
                        await onRefresh();
                      } catch (err) {
                        showToast(getReadableErrorMessage(err), 'error');
                      }
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {ENQ_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <a
                    href={buildWhatsAppUrl(item.whatsapp, `Hi ${item.customerName}, regarding your enquiry ${item.refId} for ${item.productName}:`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-brand-600 text-white rounded-lg"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
