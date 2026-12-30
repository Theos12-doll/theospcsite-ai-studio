import { ShieldCheck } from 'lucide-react';
import { BUSINESS_INFO, POLICY_DOCUMENTS } from '../data/defaults';

interface PolicyPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

const POLICY_LINKS = [
  { slug: 'terms', label: 'Terms & Conditions' },
  { slug: 'warranty', label: 'Warranty Policy' },
  { slug: 'returns', label: 'Returns & Refunds' },
  { slug: 'shipping', label: 'Shipping Policy' },
  { slug: 'repair-agreement', label: 'Repair Agreement' },
  { slug: 'privacy', label: 'Privacy Policy' },
];

export function PolicyPage({ slug, onNavigate }: PolicyPageProps) {
  const doc = POLICY_DOCUMENTS[slug] || POLICY_DOCUMENTS.terms;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3">
          <p className="text-xs font-semibold text-slate-500 mb-3">Legal &amp; Policies</p>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {POLICY_LINKS.map((link) => (
              <button
                key={link.slug}
                onClick={() => onNavigate(`/${link.slug}`)}
                className={`text-left px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  doc.slug === link.slug
                    ? 'bg-[#0D0D12] text-white'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>
        </aside>

        <article className="lg:col-span-9 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">{doc.title}</h1>
            <p className="text-xs text-slate-500 mt-1">{doc.lastUpdated}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-start gap-3 text-sm text-slate-700">
            <ShieldCheck className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{doc.summary}</p>
          </div>

          <div className="space-y-6">
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">{section.heading}</h2>
                {section.paragraphs.map((p, i) => (
                  <p key={i} className="text-sm text-slate-700 leading-relaxed">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>

          <div className="pt-6 border-t border-slate-200 text-xs text-slate-600 leading-relaxed space-y-1">
            <p className="font-semibold text-slate-900">Grievance Officer &amp; Customer Support</p>
            <p>
              {BUSINESS_INFO.founder} · {BUSINESS_INFO.legalName} · {BUSINESS_INFO.location}
            </p>
            <p>
              Email:{' '}
              <a href={`mailto:${BUSINESS_INFO.email}`} className="text-brand-700 hover:underline">
                {BUSINESS_INFO.email}
              </a>{' '}
              · WhatsApp / Phone: <span className="font-mono">{BUSINESS_INFO.whatsappPrimary}</span>
            </p>
            <p className="text-slate-500">
              Complaints and data requests are acknowledged within 48 hours and resolved within 30 days in line with the Consumer Protection (E-Commerce) Rules, 2020 and DPDP Act, 2023.
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}
