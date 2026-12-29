import { ArrowRight, ClipboardList, PackageCheck, ShieldCheck, Store } from 'lucide-react';

export function MarketplaceGuidePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Buy and sell with THEOS PC</h1>
        <p className="mt-3 text-slate-600 leading-relaxed">Find pre-owned hardware with clear condition disclosures, or submit your own listing for review. Choose the level of support that suits the deal.</p>
      </header>
      <section className="grid sm:grid-cols-2 gap-5" data-scroll-reveal>
        <article className="bg-white border border-slate-200 rounded-2xl p-6">
          <Store className="w-7 h-7 text-brand-700 mb-3" />
          <h2 className="text-xl font-semibold">Standard marketplace</h2>
          <p className="mt-2 text-sm text-slate-600">Free listing submission. THEOS PC helps coordinate enquiries and agreed deals; the item's condition may be seller-reported.</p>
          <ul className="space-y-2 text-sm mt-4 list-disc pl-5 text-slate-700">
            <li>No upfront listing charge.</li>
            <li>Any success fee is agreed in the final quote, payable on completion.</li>
            <li>Physical testing and THEOS PC warranty are not automatically included.</li>
          </ul>
        </article>
        <article className="bg-brand-50 border border-brand-200 rounded-2xl p-6">
          <ShieldCheck className="w-7 h-7 text-brand-700 mb-3" />
          <h2 className="text-xl font-semibold">Request physical assurance</h2>
          <p className="mt-2 text-sm text-slate-600">For eligible hardware, request an individual quotation for THEOS PC to receive it, test it, document the result and dispatch it.</p>
          <ul className="space-y-2 text-sm mt-4 list-disc pl-5 text-slate-700">
            <li>Testing and shipping charges agreed in advance.</li>
            <li>Warranty only if explicitly confirmed, with duration and coverage in writing.</li>
            <li>Failed checks or unsuitable items require a revised agreement before proceeding.</li>
          </ul>
        </article>
      </section>
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8" data-scroll-reveal>
        <h2 className="text-xl font-semibold flex gap-2 items-center"><ClipboardList className="w-5 h-5 text-brand-700" /> From listing to delivery</h2>
        <ol className="grid gap-4 mt-5 list-decimal pl-5 text-sm text-slate-700">
          <li><strong>Submit and review.</strong> Sellers provide photos, model, asking price, condition and defects. Only reviewed public details are published.</li>
          <li><strong>Enquire and agree.</strong> Ask questions, verify availability, receive a written quote covering the item, fees, delivery and any warranty.</li>
          <li><strong>Document and dispatch.</strong> The person shipping should record the working condition, accessories and intact packing in one continuous video. Keep tracking and dispatch proof.</li>
          <li><strong>Receive and check.</strong> Inspect the sealed parcel and record a continuous unboxing video, then test the item promptly. Do not post invoices, serials or private videos publicly.</li>
          <li><strong>Report a concern.</strong> Contact THEOS PC with the transaction reference, a description of the issue and available evidence. We will review the facts with both parties and explain the next step.</li>
        </ol>
      </section>
      <section className="border border-slate-200 bg-slate-50 rounded-2xl p-6 space-y-3" data-scroll-reveal>
        <h2 className="text-lg font-semibold flex gap-2 items-center"><PackageCheck className="w-5 h-5 text-brand-700" /> Payment and dispute support</h2>
        <p className="text-sm text-slate-700 leading-relaxed">This website currently accepts enquiries only. No online checkout, escrow or automated refunds are active. Do not send money through an unverified link. Confirm the agreed terms, payment instructions, warranty and return process directly with THEOS PC before proceeding.</p>
        <p className="text-sm text-slate-700">Packing and unboxing records assist a review; missing footage is not an automatic rejection of a legitimate claim. Existing warranty, return and shipping policies continue to apply.</p>
        <div className="flex flex-wrap gap-4 text-sm font-medium text-brand-700">
          <button onClick={() => onNavigate('/warranty')} className="cursor-pointer">Warranty policy</button>
          <button onClick={() => onNavigate('/returns')} className="cursor-pointer">Returns & refunds</button>
          <button onClick={() => onNavigate('/contact')} className="cursor-pointer">Contact support</button>
        </div>
      </section>
      <div className="flex flex-wrap gap-3">
        <button onClick={() => onNavigate('/buy')} className="bg-brand-600 text-white font-semibold text-sm px-5 py-3 rounded-lg cursor-pointer inline-flex items-center gap-2">Browse hardware <ArrowRight className="w-4 h-4" /></button>
        <button onClick={() => onNavigate('/sell')} className="border border-slate-300 bg-white font-semibold text-sm px-5 py-3 rounded-lg cursor-pointer">List your hardware</button>
      </div>
    </div>
  );
}
