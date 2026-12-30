import { GoogleBusinessReviews } from '../components/GoogleBusinessReviews';
import { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle, ShieldCheck, Wrench, Users, Search } from 'lucide-react';
import { BUSINESS_INFO, BUSINESS_MILESTONES } from '../data/defaults';
import { useSite } from '../context/SiteContext';
import { fetchPublicProducts } from '../services/db';
import type { Product } from '../types/models';
import { buildWhatsAppUrl, formatINR, sanitizeExternalUrl } from '../utils/format';
import { HardwareVisual } from '../components/HardwareVisual';
import { FeaturedTournament } from '../components/FeaturedTournament';
import { Eye, ArrowUpRight } from 'lucide-react';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { settings, events } = useSite();
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicProducts(6)
      .then((items) => {
        if (active) setRecentProducts(items);
      })
      .catch(() => {
        if (active) setRecentProducts([]);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const waCommunity = sanitizeExternalUrl(settings.whatsappCommunityUrl);
  const redditCommunity = sanitizeExternalUrl(settings.redditUrl);
  const waDirect = buildWhatsAppUrl(
    settings.whatsappPrimary || BUSINESS_INFO.whatsappPrimaryRaw,
    'Hi THEOS PC Enterprises, I am reaching out from the website.'
  );

  return (
    <div>
      {/* Hero Band */}
      <section className="theos-hero text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-3xl theos-hero-content">
            <p className="text-xs font-medium text-brand-400 tracking-wide mb-4">
              Chennai, Tamil Nadu · Founded 3 August 2025 · MSME Registered
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
              Honest PC hardware, sourcing, and repair built on transparency.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              THEOS PC Enterprises connects buyers, sellers, and dealers across India with tested new, used, and refurbished components, weekend-first PC &amp; console servicing, and documented TSPC inspections.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('/buy')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Buy Hardware
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('/sell')}
                className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#191621] hover:bg-slate-800 border border-slate-700 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Sell Your Hardware
              </button>
              <button
                onClick={() => onNavigate('/services/pc')}
                className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#191621] hover:bg-slate-800 border border-slate-700 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Book a Service
              </button>
              <button
                onClick={() => onNavigate('/wtb')}
                className="inline-flex items-center justify-center px-4 py-3 rounded-lg text-slate-200 hover:text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap underline underline-offset-4 decoration-slate-600 hover:decoration-brand-400"
              >
                Request a Product
              </button>
              <button
                onClick={() => onNavigate('/tspc')}
                className="inline-flex items-center justify-center px-4 py-3 rounded-lg text-slate-200 hover:text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap underline underline-offset-4 decoration-slate-600 hover:decoration-brand-400"
              >
                Get a Certification
              </button>
            </div>
          </div>

          {/* 4-column factual strip */}
          <div className="mt-14 pt-8 border-t border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            <div>
              <p className="font-mono text-lg font-semibold text-white tabular-nums">{settings.whatsappCommunityCount}</p>
              <p className="text-slate-400 mt-1">Active WhatsApp community</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-white tabular-nums">{BUSINESS_MILESTONES.pcBuilds}</p>
              <p className="text-slate-400 mt-1">PC builds delivered</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-white tabular-nums">{BUSINESS_MILESTONES.componentsSold}</p>
              <p className="text-slate-400 mt-1">PC components sold</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-white tabular-nums">{BUSINESS_MILESTONES.servicesCompleted}</p>
              <p className="text-slate-400 mt-1">PC &amp; console services completed</p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Listings */}
      <section data-scroll-reveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Recent Hardware Listings</h2>
            <p className="text-sm text-slate-600 mt-1">
              {settings.availabilityDisclaimer}
            </p>
          </div>
          <button
            onClick={() => onNavigate('/buy')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse marketplace
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : recentProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Search className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900">No published listings yet</h3>
            <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
              Fresh stock is published manually after availability confirmation. Looking for a specific GPU, CPU, or console right now?
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => onNavigate('/wtb')}
                className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Submit a Want to Buy Request
              </button>
              <a
                href={waDirect}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium rounded-lg inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-brand-700" />
                Ask on WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentProducts.map((item) => (
              <a
                key={item.id}
                href={`/product/${encodeURIComponent(item.id)}`}
                onClick={e => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.button === 0) { e.preventDefault(); onNavigate(`/product/${encodeURIComponent(item.id)}`); } }}
                className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col"
              >
                <HardwareVisual
                  src={item.images?.[0]}
                  alt={item.name}
                  category={item.category}
                  productCode={item.productCode}
                />
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500">
                    {item.brand} · {item.condition} · {item.status}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 mt-1.5 group-hover:text-brand-700 transition-colors line-clamp-2">
                    {item.name}
                  </h3>
                  <div className="mt-auto pt-4 flex items-baseline justify-between gap-3 border-t border-slate-100">
                    <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {formatINR(item.price)}
                      {item.negotiable && <span className="text-xs font-sans font-normal text-slate-500 ml-1">Neg.</span>}
                    </span>
                    <span className="text-xs text-slate-500 truncate">{item.location}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-500"><Eye className="w-3.5 h-3.5" /> {(item.viewCount ?? 0).toLocaleString('en-IN')} views</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-700">View details <ArrowUpRight className="w-3.5 h-3.5" /></span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Featured Community Tournament */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <FeaturedTournament id="fragfest" />
      </div>

      {/* Core Pillars: Services, Dealer Network, TSPC */}
      <section data-scroll-reveal className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="flex flex-col">
              <Wrench className="w-6 h-6 text-brand-700 mb-3" />
              <h3 className="text-lg font-semibold text-slate-900">PC &amp; Console Servicing</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Full PC cleaning from ₹750 off-site, ₹499 diagnostic inspections, GPU thermal servicing, BIOS recovery, and PS4/PS5/Xbox repairs. Operated primarily on weekends.
              </p>
              <div className="mt-4 flex gap-4 text-sm font-medium">
                <button onClick={() => onNavigate('/services/pc')} className="text-brand-700 hover:underline cursor-pointer">
                  PC Rates
                </button>
                <button onClick={() => onNavigate('/services/console')} className="text-brand-700 hover:underline cursor-pointer">
                  Console Rates
                </button>
              </div>
            </div>

            <div className="flex flex-col">
              <ShieldCheck className="w-6 h-6 text-brand-700 mb-3" />
              <h3 className="text-lg font-semibold text-slate-900">TSPC Inspection Records</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Independent condition-verification records documenting physical checks, port tests, temperatures, and known faults at inspection date. Verify any Certificate ID publicly online.
              </p>
              <div className="mt-4 text-sm font-medium">
                <button onClick={() => onNavigate('/tspc')} className="text-brand-700 hover:underline cursor-pointer">
                  Verify a Certificate
                </button>
              </div>
            </div>

            <div className="flex flex-col">
              <Users className="w-6 h-6 text-brand-700 mb-3" />
              <h3 className="text-lg font-semibold text-slate-900">Dealer Network &amp; Community</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                We source components honestly through our dealer network across India without misrepresenting external stock as owned inventory. Join our {settings.whatsappCommunityCount} WhatsApp community.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {waCommunity && (
                  <a
                    href={waCommunity}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    Join WhatsApp Community
                  </a>
                )}
                {redditCommunity && (
                  <a
                    href={redditCommunity}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Reddit r/Theos_PC
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}
                <button onClick={() => onNavigate('/about')} className="text-sm font-medium text-brand-700 hover:underline cursor-pointer px-1">
                  Our Story
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <GoogleBusinessReviews />

      {/* Community Updates if present */}
      {events.length > 0 && (
        <section data-scroll-reveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
          <div className="flex items-end justify-between mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">Community &amp; Tournaments</h2>
            <button onClick={() => onNavigate('/about')} className="text-sm font-medium text-brand-700 hover:underline cursor-pointer">
              View all updates
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.slice(0, 3).map((ev) => (
              <div key={ev.id} className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs text-slate-500">
                  {ev.type} · {ev.status}
                  {ev.eventDate ? ` · ${ev.eventDate}` : ''}
                </p>
                <h3 className="text-base font-semibold text-slate-900 mt-1.5">{ev.title}</h3>
                <p className="text-sm text-slate-600 mt-2 line-clamp-3">{ev.summary}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
