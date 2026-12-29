import { Calendar, ExternalLink, Gamepad2, MessageCircle, Monitor, Trophy, Users } from 'lucide-react';
import { FEATURED_TOURNAMENT } from '../data/defaults';
import { useSite } from '../context/SiteContext';
import { sanitizeExternalUrl } from '../utils/format';

interface FeaturedTournamentProps {
  id?: string;
}

export function FeaturedTournament({ id }: FeaturedTournamentProps) {
  const { settings } = useSite();
  const registerHref = sanitizeExternalUrl(FEATURED_TOURNAMENT.registerUrl);
  const waCommunity = sanitizeExternalUrl(settings.whatsappCommunityUrl);

  return (
    <section
      id={id}
      data-scroll-reveal
      className="relative overflow-hidden rounded-2xl bg-[#0D0D12] border border-brand-700/40 text-white"
    >
      {/* Subtle purple ambient glow matching brand palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-brand-500/15 blur-3xl"
      />

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-8 lg:p-10 items-center">
        {/* Square poster container so QR code and edges are never cropped */}
        <div className="lg:col-span-5">
          <div className="aspect-square w-full max-w-md mx-auto rounded-xl overflow-hidden border border-slate-700/80 bg-[#0D0D12]">
            <img
              src={FEATURED_TOURNAMENT.posterUrl}
              alt={`${FEATURED_TOURNAMENT.title} — ${FEATURED_TOURNAMENT.subtitle} poster`}
              className="w-full h-full object-contain"
              loading="lazy"
            />
          </div>
        </div>

        {/* Tournament details & CTAs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-300">
              <Gamepad2 className="w-4 h-4 shrink-0" />
              Featured Community Tournament · {FEATURED_TOURNAMENT.tagline}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {FEATURED_TOURNAMENT.title}
            </h2>
            <p className="text-base sm:text-lg text-brand-200 font-medium">
              {FEATURED_TOURNAMENT.subtitle}
            </p>
          </div>

          {/* 4-column structured facts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-xl bg-[#18151F] border border-slate-800 px-3.5 py-3">
              <Users className="w-4 h-4 text-brand-400 mb-1.5" />
              <p className="text-xs text-slate-400">Format</p>
              <p className="text-sm font-semibold text-white">{FEATURED_TOURNAMENT.format}</p>
            </div>
            <div className="rounded-xl bg-[#18151F] border border-slate-800 px-3.5 py-3">
              <Trophy className="w-4 h-4 text-brand-400 mb-1.5" />
              <p className="text-xs text-slate-400">Entry</p>
              <p className="text-sm font-semibold text-emerald-400">{FEATURED_TOURNAMENT.entryFee}</p>
            </div>
            <div className="rounded-xl bg-[#18151F] border border-slate-800 px-3.5 py-3">
              <Users className="w-4 h-4 text-brand-400 mb-1.5" />
              <p className="text-xs text-slate-400">Capacity</p>
              <p className="text-sm font-semibold text-white">{FEATURED_TOURNAMENT.slots}</p>
            </div>
            <div className="rounded-xl bg-[#18151F] border border-slate-800 px-3.5 py-3">
              <Monitor className="w-4 h-4 text-brand-400 mb-1.5" />
              <p className="text-xs text-slate-400">Platform</p>
              <p className="text-sm font-semibold text-white">{FEATURED_TOURNAMENT.platform}</p>
            </div>
          </div>

          {/* Date + flexible schedule disclosure */}
          <div className="rounded-xl bg-[#18151F]/90 border border-amber-500/30 p-4 flex items-start gap-3">
            <Calendar className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-white">
                Target Date: {FEATURED_TOURNAMENT.dateLabel}{' '}
                <span className="font-normal text-amber-300">(Tentative)</span>
              </p>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {FEATURED_TOURNAMENT.dateNote} {FEATURED_TOURNAMENT.detailsNote}
              </p>
            </div>
          </div>

          {/* Prize row */}
          <div className="flex items-center gap-3 text-sm text-slate-200 border-t border-slate-800 pt-4">
            <Trophy className="w-5 h-5 text-brand-400 shrink-0" />
            <p>
              <span className="text-slate-400">Prize Pool: </span>
              <strong className="text-white">{FEATURED_TOURNAMENT.prize}</strong>
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {registerHref && (
              <a
                href={registerHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Register Your Duo on Challonge
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            )}
            {waCommunity && (
              <a
                href={waCommunity}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                Join WhatsApp for Updates
              </a>
            )}
          </div>

          <p className="text-xs text-slate-400">
            Organised by THEOS PC · Final brackets, maps, and confirmed schedule will be shared on Challonge and our WhatsApp community.
          </p>
        </div>
      </div>
    </section>
  );
}
