import { useState, type FormEvent } from 'react';
import { Download } from 'lucide-react';
import { useToast } from '../Toast';
import { createAdminDoc, updateAdminDoc } from '../../services/db';
import type {
  ClaimStatus,
  Dealer,
  DealerPaymentStatus,
  TransactionPaymentStatus,
  TransactionRecord,
  WarrantyClaim,
  WarrantyRecord,
  WarrantyStatus,
} from '../../types/models';
import { formatINR, generateRefId, todayIST } from '../../utils/format';
import { exportToCsv } from '../../utils/csv';
import { getReadableErrorMessage } from '../../firebase/errors';

interface AdminOperationsProps {
  dealers: Dealer[];
  transactions: TransactionRecord[];
  warranties: WarrantyRecord[];
  claims: WarrantyClaim[];
  onRefresh: () => Promise<void>;
}

export function AdminOperations({ dealers, transactions, warranties, claims, onRefresh }: AdminOperationsProps) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<'transactions' | 'dealers' | 'warranties'>('transactions');

  // Dealer form
  const [dName, setDName] = useState('');
  const [dLoc, setDLoc] = useState('');
  const [dContact, setDContact] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dProducts, setDProducts] = useState('');
  const [dPay, setDPay] = useState<DealerPaymentStatus>('SETTLED');
  const [dNotes, setDNotes] = useState('');

  // Transaction form
  const [tProduct, setTProduct] = useState('');
  const [tInvoice, setTInvoice] = useState('');
  const [tBuy, setTBuy] = useState('');
  const [tSell, setTSell] = useState('');
  const [tExp, setTExp] = useState('0');
  const [tRoyalty, setTRoyalty] = useState('0');
  const [tPartner, setTPartner] = useState('0');
  const [tStatus, setTStatus] = useState<TransactionPaymentStatus>('PAID');
  const [tBuyer, setTBuyer] = useState('');
  const [tSeller, setTSeller] = useState('');

  // Warranty form
  const [wProduct, setWProduct] = useState('');
  const [wInv, setWInv] = useState('');
  const [wSerial, setWSerial] = useState('');
  const [wBuyer, setWBuyer] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wStart, setWStart] = useState(todayIST());
  const [wEnd, setWEnd] = useState('');
  const [wType, setWType] = useState<'Standard THEOS PC' | 'Extended Warranty'>('Standard THEOS PC');
  const [wFeePct, setWFeePct] = useState('');

  // Claim form
  const [cWarrantyId, setCWarrantyId] = useState('');
  const [cProduct, setCProduct] = useState('');
  const [cDesc, setCDesc] = useState('');

  const addDealer = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createAdminDoc(
        'dealers',
        null,
        {
          name: dName.trim(),
          location: dLoc.trim(),
          contactName: dContact.trim(),
          phone: dPhone.trim(),
          productsSourced: dProducts.trim(),
          paymentStatus: dPay,
          reliabilityNotes: dNotes.trim(),
        },
        `Added dealer ${dName}`
      );
      showToast('Dealer added', 'success');
      setDName('');
      setDLoc('');
      setDContact('');
      setDPhone('');
      setDProducts('');
      setDNotes('');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  const addTransaction = async (e: FormEvent) => {
    e.preventDefault();
    const buy = Number(tBuy) || 0;
    const sell = Number(tSell) || 0;
    const exp = Number(tExp) || 0;
    const royalty = Number(tRoyalty) || 0;
    const partner = Number(tPartner) || 0;
    const grossMargin = sell - buy;
    const netDistributableProfit = grossMargin - exp - royalty;
    const refId = generateRefId('TXN');
    try {
      await createAdminDoc(
        'transactions',
        refId,
        {
          refId,
          productName: tProduct.trim(),
          invoiceRef: tInvoice.trim(),
          purchasePrice: buy,
          sellingPrice: sell,
          directExpenses: exp,
          grossMargin,
          netDistributableProfit,
          royaltyAmount: royalty,
          partnerAllocation: partner,
          paymentStatus: tStatus,
          buyerRef: tBuyer.trim(),
          sellerRef: tSeller.trim(),
          transactionDate: todayIST(),
        },
        `Recorded transaction ${refId} (${formatINR(sell)})`
      );
      showToast(`Transaction ${refId} saved`, 'success');
      setTProduct('');
      setTInvoice('');
      setTBuy('');
      setTSell('');
      setTExp('0');
      setTRoyalty('0');
      setTPartner('0');
      setTBuyer('');
      setTSeller('');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  const addWarranty = async (e: FormEvent) => {
    e.preventDefault();
    const refId = generateRefId('WRN');
    try {
      await createAdminDoc(
        'warranties',
        refId,
        {
          refId,
          productName: wProduct.trim(),
          invoiceRef: wInv.trim(),
          serialNumber: wSerial.trim(),
          buyerName: wBuyer.trim(),
          buyerPhone: wPhone.trim(),
          startDate: wStart,
          endDate: wEnd,
          type: wType,
          extendedFeePercent: Number(wFeePct) || 0,
          status: 'ACTIVE' as WarrantyStatus,
        },
        `Issued warranty ${refId} for ${wProduct}`
      );
      showToast(`Warranty ${refId} saved`, 'success');
      setWProduct('');
      setWInv('');
      setWSerial('');
      setWBuyer('');
      setWPhone('');
      setWEnd('');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  const addClaim = async (e: FormEvent) => {
    e.preventDefault();
    const refId = generateRefId('CLM');
    try {
      await createAdminDoc(
        'warrantyClaims',
        refId,
        {
          refId,
          warrantyId: cWarrantyId.trim(),
          productName: cProduct.trim(),
          claimDate: todayIST(),
          claimDescription: cDesc.trim(),
          status: 'PENDING' as ClaimStatus,
        },
        `Logged warranty claim ${refId}`
      );
      showToast(`Claim ${refId} logged`, 'success');
      setCWarrantyId('');
      setCProduct('');
      setCDesc('');
      await onRefresh();
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg">
          <button onClick={() => setSubTab('transactions')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'transactions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Transactions ({transactions.length})
          </button>
          <button onClick={() => setSubTab('dealers')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'dealers' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Dealers ({dealers.length})
          </button>
          <button onClick={() => setSubTab('warranties')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${subTab === 'warranties' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Warranties &amp; Claims ({warranties.length}/{claims.length})
          </button>
        </div>

        <button
          onClick={() => {
            if (subTab === 'transactions') {
              exportToCsv('theospc-transactions.csv', [
                { key: 'refId', label: 'Ref' },
                { key: 'productName', label: 'Product' },
                { key: 'purchasePrice', label: 'Buy' },
                { key: 'sellingPrice', label: 'Sell' },
                { key: 'directExpenses', label: 'Expenses' },
                { key: 'grossMargin', label: 'Gross Margin' },
                { key: 'royaltyAmount', label: 'Royalty' },
                { key: 'netDistributableProfit', label: 'Net Profit' },
                { key: 'partnerAllocation', label: 'Partner Share' },
                { key: 'paymentStatus', label: 'Status' },
                { key: 'transactionDate', label: 'Date' },
              ], transactions as unknown as Record<string, unknown>[]);
            } else if (subTab === 'dealers') {
              exportToCsv('theospc-dealers.csv', [
                { key: 'name', label: 'Dealer' },
                { key: 'location', label: 'Location' },
                { key: 'contactName', label: 'Contact' },
                { key: 'phone', label: 'Phone' },
                { key: 'productsSourced', label: 'Products' },
                { key: 'paymentStatus', label: 'Payment Status' },
                { key: 'reliabilityNotes', label: 'Reliability' },
              ], dealers as unknown as Record<string, unknown>[]);
            } else {
              exportToCsv('theospc-warranties.csv', [
                { key: 'refId', label: 'Ref' },
                { key: 'productName', label: 'Product' },
                { key: 'invoiceRef', label: 'Invoice' },
                { key: 'buyerName', label: 'Buyer' },
                { key: 'startDate', label: 'Start' },
                { key: 'endDate', label: 'End' },
                { key: 'type', label: 'Type' },
                { key: 'status', label: 'Status' },
              ], warranties as unknown as Record<string, unknown>[]);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> CSV
        </button>
      </div>

      {/* Transactions */}
      {subTab === 'transactions' && (
        <div className="space-y-4">
          <form onSubmit={addTransaction} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Record Transaction (No GST Auto-Added)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input required value={tProduct} onChange={(e) => setTProduct(e.target.value)} placeholder="Product / Service *" className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input value={tInvoice} onChange={(e) => setTInvoice(e.target.value)} placeholder="Invoice Ref" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <select value={tStatus} onChange={(e) => setTStatus(e.target.value as TransactionPaymentStatus)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
                <option value="PARTIAL">PARTIAL</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <input type="number" required value={tBuy} onChange={(e) => setTBuy(e.target.value)} placeholder="Purchase ₹ *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input type="number" required value={tSell} onChange={(e) => setTSell(e.target.value)} placeholder="Selling ₹ *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input type="number" value={tExp} onChange={(e) => setTExp(e.target.value)} placeholder="Expenses ₹" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input type="number" value={tRoyalty} onChange={(e) => setTRoyalty(e.target.value)} placeholder="Royalty ₹" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input type="number" value={tPartner} onChange={(e) => setTPartner(e.target.value)} placeholder="Partner ₹" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
            </div>
            <div className="flex flex-wrap gap-2">
              <input value={tBuyer} onChange={(e) => setTBuyer(e.target.value)} placeholder="Buyer reference" className="flex-1 min-w-[160px] px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input value={tSeller} onChange={(e) => setTSeller(e.target.value)} placeholder="Seller / Dealer ref" className="flex-1 min-w-[160px] px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-4 py-2 bg-[#0D0D12] text-white text-xs font-semibold rounded-lg cursor-pointer">Save Entry</button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4">Ref / Product</th>
                  <th className="py-3 px-4 text-right">Buy</th>
                  <th className="py-3 px-4 text-right">Sell</th>
                  <th className="py-3 px-4 text-right">Exp</th>
                  <th className="py-3 px-4 text-right">Gross Margin</th>
                  <th className="py-3 px-4 text-right">Net Profit</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.length === 0 ? (
                  <tr><td colSpan={7} className="py-8 text-center text-slate-500">No transactions recorded.</td></tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{t.productName}</p>
                        <p className="font-mono text-slate-500">{t.refId} · {t.transactionDate}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(t.purchasePrice)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(t.sellingPrice)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(t.directExpenses)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatINR(t.grossMargin)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">{formatINR(t.netDistributableProfit)}</td>
                      <td className="py-3 px-4">{t.paymentStatus}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dealers */}
      {subTab === 'dealers' && (
        <div className="space-y-4">
          <form onSubmit={addDealer} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Add Private Dealer Contact</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input required value={dName} onChange={(e) => setDName(e.target.value)} placeholder="Dealer / Shop Name *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input required value={dLoc} onChange={(e) => setDLoc(e.target.value)} placeholder="City / Location *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input value={dContact} onChange={(e) => setDContact(e.target.value)} placeholder="Contact Person" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input required value={dPhone} onChange={(e) => setDPhone(e.target.value)} placeholder="Phone (Private) *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input value={dProducts} onChange={(e) => setDProducts(e.target.value)} placeholder="Products sourced" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <select value={dPay} onChange={(e) => setDPay(e.target.value as DealerPaymentStatus)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option value="SETTLED">SETTLED</option>
                <option value="PENDING">PENDING</option>
                <option value="PARTIAL">PARTIAL</option>
                <option value="CREDIT">CREDIT</option>
              </select>
              <input value={dNotes} onChange={(e) => setDNotes(e.target.value)} placeholder="Reliability notes" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-4 py-2 bg-[#0D0D12] text-white text-xs font-semibold rounded-lg cursor-pointer">Save Dealer</button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {dealers.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No dealers recorded yet.</p>
            ) : (
              dealers.map((d) => (
                <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{d.name} · {d.location}</p>
                    <p className="text-xs text-slate-600">{d.contactName ? `${d.contactName} · ` : ''}<span className="font-mono">{d.phone}</span> · {d.productsSourced || 'General hardware'}</p>
                    {d.reliabilityNotes && <p className="text-xs text-slate-500 mt-0.5">{d.reliabilityNotes}</p>}
                  </div>
                  <span className="text-xs font-medium text-slate-700">{d.paymentStatus}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Warranties & Claims */}
      {subTab === 'warranties' && (
        <div className="space-y-5">
          <form onSubmit={addWarranty} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Issue Warranty Record</h2>
            <p className="text-xs text-slate-500">Proposed extended warranty reference: 5% standard · 9.2% above ₹99,999 · negotiable below ₹20,000.</p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input required value={wProduct} onChange={(e) => setWProduct(e.target.value)} placeholder="Product Name *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input required value={wInv} onChange={(e) => setWInv(e.target.value)} placeholder="Invoice Ref *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input value={wSerial} onChange={(e) => setWSerial(e.target.value)} placeholder="Serial Number" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input required value={wBuyer} onChange={(e) => setWBuyer(e.target.value)} placeholder="Buyer Name *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <input value={wPhone} onChange={(e) => setWPhone(e.target.value)} placeholder="Buyer Phone" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input type="date" required value={wStart} onChange={(e) => setWStart(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input type="date" required value={wEnd} onChange={(e) => setWEnd(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <select value={wType} onChange={(e) => setWType(e.target.value as 'Standard THEOS PC' | 'Extended Warranty')} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option value="Standard THEOS PC">Standard THEOS PC</option>
                <option value="Extended Warranty">Extended Warranty</option>
              </select>
              <input type="number" step="0.1" value={wFeePct} onChange={(e) => setWFeePct(e.target.value)} placeholder="Ext. Fee %" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
            </div>
            <button type="submit" className="px-4 py-2 bg-[#0D0D12] text-white text-xs font-semibold rounded-lg cursor-pointer">Save Warranty</button>
          </form>

          <form onSubmit={addClaim} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Log Warranty Claim</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required value={cWarrantyId} onChange={(e) => setCWarrantyId(e.target.value)} placeholder="Warranty Ref ID *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
              <input required value={cProduct} onChange={(e) => setCProduct(e.target.value)} placeholder="Product Name *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input required value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Claim issue description *" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <button type="submit" className="px-4 py-2 bg-brand-600 text-white text-xs font-semibold rounded-lg cursor-pointer">Log Claim</button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              <div className="px-4 py-3 bg-slate-50 text-xs font-semibold text-slate-700">Issued Warranties</div>
              {warranties.length === 0 ? <p className="p-4 text-xs text-slate-500">None yet.</p> : warranties.map((w) => (
                <div key={w.id} className="p-4 text-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{w.productName}</p>
                    <p className="font-mono text-slate-500">{w.refId} · Inv {w.invoiceRef} · {w.startDate} → {w.endDate}</p>
                    <p className="text-slate-600">{w.buyerName} · {w.type}</p>
                  </div>
                  <span className="font-medium text-slate-700">{w.status}</span>
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              <div className="px-4 py-3 bg-slate-50 text-xs font-semibold text-slate-700">Warranty Claims</div>
              {claims.length === 0 ? <p className="p-4 text-xs text-slate-500">None yet.</p> : claims.map((c) => (
                <div key={c.id} className="p-4 text-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{c.productName} ({c.refId})</p>
                    <p className="text-slate-600">{c.claimDescription}</p>
                  </div>
                  <select
                    value={c.status}
                    onChange={async (e) => {
                      try {
                        await updateAdminDoc('warrantyClaims', c.id, { status: e.target.value }, `Claim ${c.refId} → ${e.target.value}`);
                        showToast('Claim status updated', 'success');
                        await onRefresh();
                      } catch (err) {
                        showToast(getReadableErrorMessage(err), 'error');
                      }
                    }}
                    className="px-2 py-1 border border-slate-300 rounded bg-white"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="INSPECTING">INSPECTING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
