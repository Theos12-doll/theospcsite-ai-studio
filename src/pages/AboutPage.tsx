import { ExternalLink, MessageCircle, Users } from 'lucide-react';
import { BUSINESS_INFO, BUSINESS_MILESTONES, FOUNDER_NOTE } from '../data/defaults';
import { useSite } from '../context/SiteContext';
import { buildWhatsAppUrl, sanitizeExternalUrl } from '../utils/format';
import { FeaturedTournament } from '../components/FeaturedTournament';

export function AboutPage() {
  const { settings, events } = useSite();
  const waCommunity = sanitizeExternalUrl(settings.whatsappCommunityUrl);
  const reddit = sanitizeExternalUrl(settings.redditUrl);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Founder Story */}
      <section data-scroll-reveal className="space-y-4">
        <p className="text-xs font-medium text-brand-700">About {BUSINESS_INFO.legalName}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          Built one honest transaction at a time.
        </h1>
        <p className="text-base text-slate-700 leading-relaxed max-w-3xl">
          Started on <strong>{BUSINESS_INFO.foundedDate}</strong> in {BUSINESS_INFO.location}, THEOS PC was founded by <strong>{BUSINESS_INFO.founder}</strong>, a lifelong computer enthusiast who wanted to make technology and PC hardware more affordable and accessible across India.
        </p>
        <p className="text-base text-slate-700 leading-relaxed max-w-3xl">
          What began as a deep interest in computers grew into an independent business focused on sourcing, troubleshooting, repairing, and selling hardware transparently.
        </p>
        <div className="pt-3 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{BUSINESS_MILESTONES.activeMembers}</p>
            <p className="text-xs text-slate-600 mt-1">Active community members</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{BUSINESS_MILESTONES.pcBuilds}</p>
            <p className="text-xs text-slate-600 mt-1">PC builds delivered</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{BUSINESS_MILESTONES.componentsSold}</p>
            <p className="text-xs text-slate-600 mt-1">PC components sold</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{BUSINESS_MILESTONES.servicesCompleted}</p>
            <p className="text-xs text-slate-600 mt-1">PC &amp; console services completed</p>
          </div>
        </div>
      </section>

      {/* Personal Founder Message */}
      <section data-scroll-reveal className="bg-white border border-slate-200 border-l-4 border-l-brand-600 rounded-xl p-6 sm:p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 mb-3">
          A Note from {BUSINESS_INFO.founder}
        </p>
        <blockquote className="text-lg sm:text-xl text-slate-900 leading-relaxed font-medium">
          “{FOUNDER_NOTE}”
        </blockquote>
        <p className="mt-4 text-sm font-medium text-slate-600">
          — {BUSINESS_INFO.founder}, <span className="text-slate-500">Founder · {BUSINESS_INFO.legalName}</span>
        </p>
      </section>

      {/* People Behind THEOS PC */}
      <section data-scroll-reveal className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs text-slate-500">Founder</p>
          <h2 className="text-xl font-bold text-slate-900 mt-1">{BUSINESS_INFO.founder}</h2>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            Handles business operations, sourcing, dealer relationships, sales, customer communication, marketplace development, and business administration.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs text-slate-500">{BUSINESS_INFO.coFounderNote}</p>
          <h2 className="text-xl font-bold text-slate-900 mt-1">{BUSINESS_INFO.coFounder}</h2>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            Contributes technical expertise, hardware repairs, product recovery, and sourcing of recovered hardware components.
          </p>
        </div>
      </section>

      {/* Independence Disclosure */}
      <section data-scroll-reveal className="bg-slate-100 border border-slate-200 rounded-xl p-5 text-sm text-slate-700 leading-relaxed">
        <strong>Independence Notice:</strong> Alongside running THEOS PC, Sujith Kumar works at an NGO to contribute back to society while building this venture independently to chase his dream. THEOS PC Enterprises is completely separate and is not affiliated with, endorsed by, or operated by any external employer or NGO. THEOS PC holds MSME/Udyam registration and is not currently GST registered.
      </section>

      {/* Community, Reddit & Tournaments */}
      <section data-scroll-reveal className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Community &amp; Dealer Network</h2>
          <p className="text-sm text-slate-600 mt-1">
            Connect with buyers, builders, and hardware dealers in our growing community ({settings.whatsappCommunityCount}).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <Users className="w-5 h-5 text-brand-700 mb-2" />
            <h3 className="font-semibold text-slate-900">WhatsApp Community</h3>
            <p className="text-sm text-slate-600 mt-1 flex-1">
              Hardware alerts, peer discussions, and verified deal inquiries ({settings.whatsappCommunityCount}).
            </p>
            {waCommunity && (
              <a
                href={waCommunity}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors self-start whitespace-nowrap"
              >
                Join WhatsApp Community <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <MessageCircle className="w-5 h-5 text-brand-700 mb-2" />
            <h3 className="font-semibold text-slate-900">Reddit Discussions</h3>
            <p className="text-sm text-slate-600 mt-1 flex-1">
              PC build advice, hardware troubleshooting threads, and community feedback.
            </p>
            {reddit && (
              <a
                href={reddit}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors self-start whitespace-nowrap"
              >
                Visit r/Theos_PC <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <h3 className="font-semibold text-slate-900">Dealer Network Enquiries</h3>
            <p className="text-sm text-slate-600 mt-1 flex-1">
              Wholesale suppliers or technicians across India interested in transparent sourcing partnerships.
            </p>
            <a
              href={buildWhatsAppUrl(
                settings.whatsappPrimary,
                'Hi THEOS PC, I would like to connect regarding your dealer sourcing network.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
            >
              Connect on WhatsApp
            </a>
          </div>
        </div>

        {/* Gaming Tournaments & Community Announcements */}
        <div className="pt-4 space-y-5">
          <h3 className="text-lg font-semibold text-slate-900">Gaming Tournaments &amp; Announcements</h3>
          <FeaturedTournament />
          {events.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((ev) => {
                const safeLink = sanitizeExternalUrl(ev.externalUrl);
                return (
                  <div key={ev.id} className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">
                      {ev.type} · {ev.status}
                      {ev.eventDate ? ` · ${ev.eventDate}` : ''}
                      {ev.platform ? ` · ${ev.platform}` : ''}
                    </p>
                    <h4 className="text-base font-semibold text-slate-900 mt-1">{ev.title}</h4>
                    <p className="text-sm text-slate-600 mt-2">{ev.summary}</p>
                    {safeLink && (
                      <a href={safeLink} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                        View details <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
