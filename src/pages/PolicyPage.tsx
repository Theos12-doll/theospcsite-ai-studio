import { AlertTriangle } from 'lucide-react';
import { POLICY_DOCUMENTS } from '../data/defaults';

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

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3 text-sm text-amber-900">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Legal Review Recommended</p>
              <p className="text-xs mt-1 leading-relaxed">{doc.legalReviewFlag}</p>
            </div>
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
                {section.reviewNote && (
                  <p className="text-xs font-medium text-amber-800 bg-amber-50/70 border border-amber-200/80 rounded px-3 py-1.5 inline-block mt-1">
                    Counsel check: {section.reviewNote}
                  </p>
                )}
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
