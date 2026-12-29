import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Plus, Trash2, Upload, Edit3 } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../../data/defaults';
import { useToast } from '../Toast';
import {
  createAdminDoc,
  deleteDocumentByPath,
  saveProduct,
  publishListingDraft,
  moveInactiveListingToDraft,
  updateAdminDoc,
  uploadImageFile,
} from '../../services/db';
import type {
  InventoryRecord,
  InventoryStatus,
  Product,
  ProductCondition,
  ProductStatus,
  SellerType,
  StockOwnership,
  TspcStatus,
} from '../../types/models';
import { formatINR, generateRefId, todayIST } from '../../utils/format';
import { exportToCsv } from '../../utils/csv';
import { getReadableErrorMessage } from '../../firebase/errors';

interface AdminInventoryProps {
  products: Product[];
  drafts: Product[];
  inventory: InventoryRecord[];
  isSuperAdmin: boolean;
  onRefresh: () => Promise<void>;
}

const EMPTY_PRODUCT: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> = {
  productCode: '',
  name: '',
  brand: '',
  model: '',
  category: HARDWARE_CATEGORIES[0],
  condition: 'Used',
  conditionGrade: '',
  quantity: 1,
  price: 0,
  negotiable: true,
  images: [],
  description: '',
  knownDefects: 'None disclosed.',
  testingStatus: 'Not independently inspected',
  tspcStatus: 'Not Inspected',
  tspcCertId: '',
  warrantyAvailable: false,
  warrantyDuration: '',
  sellerType: 'THEOS PC',
  stockOwnership: 'Owned Inventory',
  location: 'Chennai',
  status: 'AVAILABLE',
  lastConfirmedAt: todayIST(),
};

export function AdminInventory({ products, drafts, inventory, isSuperAdmin, onRefresh }: AdminInventoryProps) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<'listings' | 'drafts' | 'private'>('listings');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState({ ...EMPTY_PRODUCT });
  const [imgUrlDraft, setImgUrlDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [saving, setSaving] = useState(false);

  // Private inventory form
  const [invSku, setInvSku] = useState('');
  const [invName, setInvName] = useState('');
  const [invCat, setInvCat] = useState(HARDWARE_CATEGORIES[0]);
  const [invSerial, setInvSerial] = useState('');
  const [invCost, setInvCost] = useState('');
  const [invDealer, setInvDealer] = useState('');
  const [invStatus, setInvStatus] = useState<InventoryStatus>('IN STOCK');
  const [invNotes, setInvNotes] = useState('');

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file, 'products');
      setForm((p) => ({ ...p, images: [...p.images, url].slice(0, 10) }));
      showToast('Product photo uploaded.', 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || uploading || (subTab === 'drafts' && !reviewed)) return;
    setSaving(true);
    try {
      const code = form.productCode.trim() || generateRefId('PRD');
      if (form.description.includes('Review specifications, inclusions, photos and disclosures before publishing.')) throw new Error('Replace the draft reminder with the actual reviewed product description.');
      if (form.quantity === 0 && ['AVAILABLE','RESERVED','ENQUIRY RECEIVED'].includes(form.status)) throw new Error('Zero stock requires Sold or Unavailable status.');
      if (form.warrantyAvailable && !form.warrantyDuration?.trim()) throw new Error('Enter the agreed warranty duration or uncheck warranty.');
      if (subTab === 'drafts' && editingId) {
        await publishListingDraft(editingId, { ...form, productCode: code, lastConfirmedAt: todayIST() });
        setSubTab('listings');
        showToast('Reviewed listing published to Buy Hardware.', 'success');
      } else {
        await saveProduct({ ...form, productCode: code }, editingId);
        showToast(editingId ? 'Listing updated' : 'Listing published', 'success');
      }
      setShowForm(false);
      setEditingId(undefined);
      setForm({ ...EMPTY_PRODUCT, lastConfirmedAt: todayIST() });
      setReviewed(false);
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddInventory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createAdminDoc(
        'inventory',
        null,
        {
          sku: invSku.trim() || generateRefId('PRD'),
          productName: invName.trim(),
          category: invCat,
          serialNumber: invSerial.trim(),
          acquisitionCost: Number(invCost) || 0,
          dealerName: invDealer.trim(),
          status: invStatus,
          lastConfirmedAt: todayIST(),
          adminNotes: invNotes.trim(),
        },
        `Added inventory SKU ${invSku || invName}`
      );
      showToast('Private inventory item saved', 'success');
      setInvSku('');
      setInvName('');
      setInvSerial('');
      setInvCost('');
      setInvDealer('');
      setInvNotes('');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg">
          <button onClick={() => { setSubTab('listings'); setShowForm(false); setEditingId(undefined); }} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'listings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Public Listings ({products.length})
          </button>
          <button onClick={() => { setSubTab('drafts'); setShowForm(false); setEditingId(undefined); setReviewed(false); }} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'drafts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Review Drafts ({drafts.length})
          </button>
          <button onClick={() => { setSubTab('private'); setShowForm(false); setEditingId(undefined); }} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'private' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Private Inventory ({inventory.length})
          </button>
        </div>

        <div className="flex gap-2">
          {subTab !== 'drafts' && <button
            onClick={() => {
              if (subTab === 'listings') {
                exportToCsv('theospc-public-listings.csv', [
                  { key: 'productCode', label: 'Code' },
                  { key: 'name', label: 'Name' },
                  { key: 'category', label: 'Category' },
                  { key: 'condition', label: 'Condition' },
                  { key: 'price', label: 'Price' },
                  { key: 'sellerType', label: 'Seller Type' },
                  { key: 'stockOwnership', label: 'Ownership' },
                  { key: 'status', label: 'Status' },
                  { key: 'lastConfirmedAt', label: 'Last Confirmed' },
                ], products as unknown as Record<string, unknown>[]);
              } else {
                exportToCsv('theospc-private-inventory.csv', [
                  { key: 'sku', label: 'SKU' },
                  { key: 'productName', label: 'Product' },
                  { key: 'serialNumber', label: 'Serial' },
                  { key: 'acquisitionCost', label: 'Cost' },
                  { key: 'dealerName', label: 'Dealer' },
                  { key: 'status', label: 'Status' },
                ], inventory as unknown as Record<string, unknown>[]);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>}
          {subTab === 'listings' && (
            <button
              onClick={() => {
                setEditingId(undefined);
                setForm({ ...EMPTY_PRODUCT, productCode: generateRefId('PRD'), lastConfirmedAt: todayIST() });
                setShowForm((s) => !s);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Listing
            </button>
          )}
        </div>
      </div>

      {(subTab === 'listings' || subTab === 'drafts') && showForm && (
        <form onSubmit={handleSaveProduct} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            {subTab === 'drafts' ? 'Review Before Publishing' : editingId ? 'Edit Public Listing' : 'Create Public Listing'}
          </h2>
          <p className="text-xs text-slate-500">
            Never enter serial numbers, purchase prices, or dealer phone numbers in a public listing. Record those in Private Inventory.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product Name *" className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input readOnly={subTab === 'drafts'} value={form.productCode} onChange={(e) => setForm({ ...form, productCode: e.target.value })} placeholder="Code (auto)" className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Brand *" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Model *" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              {HARDWARE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as ProductCondition })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="New">New</option>
              <option value="Used">Used</option>
              <option value="Refurbished">Refurbished</option>
              <option value="Recovered">Recovered</option>
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-xs font-medium text-slate-600">Condition detail
              <select value={form.conditionGrade || ''} onChange={e => setForm({ ...form, conditionGrade: e.target.value as Product['conditionGrade'] })} className="block mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="">Not graded</option><option>Like new</option><option>Good</option><option>Fair</option><option>For repair / parts</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">Quantity available (optional)
              <input type="number" min="0" max="1000" step="1" value={form.quantity ?? ''} onChange={e => setForm({ ...form, quantity: e.target.value === '' ? undefined : Number(e.target.value) })} className="block mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="number" required min="0" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} placeholder="Asking Price ₹" className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="ENQUIRY RECEIVED">ENQUIRY RECEIVED</option>
              <option value="RESERVED">RESERVED</option>
              <option value="SOLD">SOLD</option>
              <option value="UNAVAILABLE">UNAVAILABLE</option>
            </select>
            <select value={form.sellerType} onChange={(e) => setForm({ ...form, sellerType: e.target.value as SellerType })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="THEOS PC">Seller: THEOS PC</option>
              <option value="Dealer">Seller: Dealer</option>
              <option value="Individual">Seller: Individual</option>
            </select>
            <select value={form.stockOwnership} onChange={(e) => setForm({ ...form, stockOwnership: e.target.value as StockOwnership })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="Owned Inventory">Owned Inventory</option>
              <option value="Sourced via Dealer">Sourced via Dealer</option>
              <option value="Seller Consignment">Seller Consignment</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Location" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={form.testingStatus} onChange={(e) => setForm({ ...form, testingStatus: e.target.value })} placeholder="Testing Status" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <select value={form.tspcStatus} onChange={(e) => setForm({ ...form, tspcStatus: e.target.value as TspcStatus })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="Not Inspected">TSPC: Not Inspected</option>
              <option value="Pending">TSPC: Pending</option>
              <option value="PASSED">TSPC: PASSED</option>
              <option value="PASSED WITH DISCLOSED ISSUES">TSPC: PASSED WITH ISSUES</option>
              <option value="FAILED">TSPC: FAILED</option>
              <option value="INSPECTION INCOMPLETE">TSPC: INCOMPLETE</option>
            </select>
            <input value={form.tspcCertId || ''} onChange={(e) => setForm({ ...form, tspcCertId: e.target.value })} placeholder="TSPC Cert ID (optional)" className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.negotiable} onChange={(e) => setForm({ ...form, negotiable: e.target.checked })} className="accent-brand-600" />
              Negotiable
            </label>
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.warrantyAvailable} onChange={(e) => setForm({ ...form, warrantyAvailable: e.target.checked })} className="accent-brand-600" />
              THEOS PC Warranty
            </label>
            <input value={form.warrantyDuration || ''} onChange={(e) => setForm({ ...form, warrantyDuration: e.target.value })} placeholder="Duration (e.g. 30 days)" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Product description *" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          <input value={form.knownDefects} onChange={(e) => setForm({ ...form, knownDefects: e.target.value })} placeholder="Known defects / disclosures" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload Photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="sr-only" disabled={uploading} />
              </label>
              <input value={imgUrlDraft} onChange={(e) => setImgUrlDraft(e.target.value)} placeholder="Or image URL (https://...)" className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <button type="button" onClick={() => { if (imgUrlDraft.trim()) { setForm((p) => ({ ...p, images: [...p.images, imgUrlDraft.trim()].slice(0, 10) })); setImgUrlDraft(''); } }} className="px-3 py-2 text-xs border border-slate-300 rounded-lg cursor-pointer">
                Add URL
              </button>
            </div>
            {form.images.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {form.images.map((url, index) => (
                  <div key={index} className="relative w-24">
                    <img src={url} alt={`Listing photo ${index + 1}`} referrerPolicy="no-referrer" className="h-20 w-24 rounded-lg border object-cover" />
                    <button type="button" onClick={() => setForm(p => ({ ...p, images: p.images.filter((_, i) => i !== index) }))} className="mt-1 text-xs text-red-700 cursor-pointer">Remove photo</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {subTab === 'drafts' && <label className="flex items-start gap-2 text-sm text-slate-700 bg-brand-50 border border-brand-200 p-3 rounded-lg">
            <input type="checkbox" required checked={reviewed} onChange={e => setReviewed(e.target.checked)} className="mt-1 accent-brand-600" />
            I reviewed the asking price, condition, description and every image; removed private information; confirmed seller consent and availability; and verified any warranty or inspection claims.
          </label>}
          <div className="flex gap-2">
            <button type="submit" disabled={saving || uploading || (subTab === 'drafts' && !reviewed)} className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer">
              {saving ? 'Saving…' : subTab === 'drafts' ? 'Approve & Publish' : 'Save Listing'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2.5 border border-slate-300 text-sm rounded-lg cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      )}

      {subTab === 'drafts' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold">Private seller drafts</h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">These are not visible on the marketplace. Review the seller enquiry and approve its public details first.</p>
          {drafts.length === 0 ? <p className="text-sm text-slate-500 py-4">No drafts awaiting review.</p> : drafts.map(p => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-slate-100">
              <div><p className="font-semibold text-sm">{p.name}</p><p className="text-xs text-slate-500">{p.condition} · {p.location} · {formatINR(p.price)}</p></div>
              <button type="button" onClick={() => { setEditingId(p.id); setForm({ ...EMPTY_PRODUCT, ...p, quantity: p.quantity, status: 'AVAILABLE' }); setReviewed(false); setShowForm(true); }} className="px-3 py-2 bg-brand-600 text-white rounded-lg text-xs font-semibold cursor-pointer">Review & edit</button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'listings' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Ownership</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Confirmed</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-500">No listings created yet.</td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{p.name}</p>
                      <p className="font-mono text-xs text-slate-500">{p.productCode} · {p.condition} · {(p.viewCount ?? 0).toLocaleString('en-IN')} views</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{p.stockOwnership}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(p.price)}</td>
                    <td className="py-3 px-4">
                      <select
                        value={p.status}
                        onChange={async (e) => {
                          try {
                            await updateAdminDoc('products', p.id, { status: e.target.value, lastConfirmedAt: todayIST() }, `Listing ${p.productCode} → ${e.target.value}`);
                            showToast('Status updated & confirmed date refreshed', 'success');
                            await onRefresh();
                          } catch (err) {
                            showToast(getReadableErrorMessage(err), 'error');
                          }
                        }}
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="ENQUIRY RECEIVED">ENQUIRY RECEIVED</option>
                        <option value="RESERVED">RESERVED</option>
                        <option value="SOLD">SOLD</option>
                        <option value="UNAVAILABLE">UNAVAILABLE</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">{p.lastConfirmedAt}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isSuperAdmin && p.status === 'UNAVAILABLE' && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('Move this unavailable public listing into the private review queue? Its public detail link will stop working until it is republished.')) return;
                            try {
                              await moveInactiveListingToDraft(p.id);
                              showToast('Moved into private Review Drafts.', 'success');
                              await onRefresh();
                            } catch (err) {
                              showToast(getReadableErrorMessage(err), 'error');
                            }
                          }}
                          className="text-xs text-brand-700 font-medium cursor-pointer mr-2"
                        >
                          Move to draft
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingId(p.id);
                          setForm({ ...EMPTY_PRODUCT, ...p, quantity: p.quantity });
                          setShowForm(true);
                        }}
                        className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                        aria-label="Edit listing"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {isSuperAdmin && (
                        <button
                          onClick={async () => {
                            try {
                              await deleteDocumentByPath('products', p.id, p.name);
                              showToast('Listing removed', 'info');
                              await onRefresh();
                            } catch (err) {
                              showToast(getReadableErrorMessage(err), 'error');
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Delete listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'private' && (
        <div className="space-y-5">
          <form onSubmit={handleAddInventory} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Record Private Stock (Serial &amp; Acquisition Cost)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={invSku} onChange={(e) => setInvSku(e.target.value)} placeholder="SKU (optional)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input required value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="Product Name *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <select value={invCat} onChange={(e) => setInvCat(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                {HARDWARE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input value={invSerial} onChange={(e) => setInvSerial(e.target.value)} placeholder="Serial Number (Private)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input type="number" required value={invCost} onChange={(e) => setInvCost(e.target.value)} placeholder="Acquisition Cost ₹ *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input value={invDealer} onChange={(e) => setInvDealer(e.target.value)} placeholder="Supplier / Dealer" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <select value={invStatus} onChange={(e) => setInvStatus(e.target.value as InventoryStatus)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option value="IN STOCK">IN STOCK</option>
                <option value="SOURCED">SOURCED</option>
                <option value="RESERVED">RESERVED</option>
                <option value="SOLD">SOLD</option>
                <option value="DEFECTIVE">DEFECTIVE</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input value={invNotes} onChange={(e) => setInvNotes(e.target.value)} placeholder="Internal notes..." className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-4 py-2 bg-[#0D0D12] text-white text-xs font-semibold rounded-lg cursor-pointer">
                Add Record
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4">SKU / Item</th>
                  <th className="py-3 px-4">Serial (Private)</th>
                  <th className="py-3 px-4 text-right">Acq. Cost</th>
                  <th className="py-3 px-4">Dealer</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventory.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">No private inventory entries yet.</td></tr>
                ) : (
                  inventory.map((rec) => (
                    <tr key={rec.id}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{rec.productName}</p>
                        <p className="font-mono text-xs text-slate-500">{rec.sku}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">{rec.serialNumber || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(rec.acquisitionCost)}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{rec.dealerName || '—'}</td>
                      <td className="py-3 px-4 text-xs">{rec.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
