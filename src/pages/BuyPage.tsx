import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../data/defaults';
import { useSite } from '../context/SiteContext';
import { fetchPublicProducts } from '../services/db';
import type { Product } from '../types/models';
import { formatINR } from '../utils/format';
import { HardwareVisual } from '../components/HardwareVisual';
import { Eye, ArrowUpRight } from 'lucide-react';

interface BuyPageProps {
  onNavigate: (path: string) => void;
}

export function BuyPage({ onNavigate }: BuyPageProps) {
  const { settings } = useSite();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchText, setSearchText] = useState('');
  const [category, setCategory] = useState('ALL');
  const [condition, setCondition] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'price-asc' | 'price-desc' | 'popular'>('latest');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicProducts(100)
      .then((list) => {
        if (active) {
          setProducts(list);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError('Could not load marketplace listings right now. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    const cap = Number(maxPrice) || 0;

    const list = products.filter((p) => {
      if (category !== 'ALL' && p.category !== category) return false;
      if (condition !== 'ALL' && p.condition !== condition) return false;
      if (loc && !p.location.toLowerCase().includes(loc)) return false;
      if (cap > 0 && p.price > cap) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.model} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'popular') return [...list].sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0));
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, searchText, category, condition, locationFilter, maxPrice, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Buy PC Hardware</h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse approved hardware listings. Inspection and warranty status are shown separately on each product.
          </p>
        </div>
        <button
          onClick={() => onNavigate('/wtb')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D0D12] hover:bg-slate-800 text-white text-sm font-medium cursor-pointer self-start md:self-auto whitespace-nowrap"
        >
          Request a Product (WTB)
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Mandatory Availability Disclaimer */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-900 mb-6">
        {settings.availabilityDisclaimer} Prices shown do not include GST (not GST registered).
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-50 border border-brand-200 rounded-xl px-4 py-3 mb-6">
        <p className="text-sm text-slate-700"><strong>Free to list.</strong> Choose standard marketplace support or request THEOS PC inspection, shipping and warranty options.</p>
        <button onClick={() => onNavigate('/marketplace-guide')} className="text-sm font-semibold text-brand-700 cursor-pointer">How buying & selling works <ArrowRight className="inline w-4 h-4" /></button>
      </div>
      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search RTX, Ryzen, PS5, RAM..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <option value="ALL">All Categories</option>
            {HARDWARE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            aria-label="Filter by condition"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <option value="ALL">Any Condition</option>
            <option value="New">New</option>
            <option value="Used">Used</option>
            <option value="Refurbished">Refurbished</option>
            <option value="Recovered">Recovered</option>
          </select>

          <input
            type="text"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Location (e.g. Chennai)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
          />

          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max price (₹)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-brand-600"
          />
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {filtered.length} listing{filtered.length === 1 ? '' : 's'} shown
          </span>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'latest' | 'price-asc' | 'price-desc' | 'popular')}
                className="px-2 py-1 border border-slate-300 rounded bg-white text-slate-800 text-xs"
              >
                <option value="latest">Latest Updated</option>
                <option value="popular">Most Viewed</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </label>
            <button
              onClick={() => {
                setSearchText('');
                setCategory('ALL');
                setCondition('ALL');
                setLocationFilter('');
                setMaxPrice('');
                setSortBy('latest');
              }}
              className="text-brand-700 font-medium hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4 text-sm mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-28 bg-slate-200 rounded" />
                <div className="h-5 w-4/5 bg-slate-200 rounded" />
                <div className="h-4 w-24 bg-slate-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No matching listings found</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Try clearing your filters, or tell us exactly what hardware you need through our Want to Buy form and we will check our dealer network.
          </p>
          <button
            onClick={() => onNavigate('/wtb')}
            className="mt-5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            Submit Want to Buy Request
          </button>
        </div>
      ) : (
        <div data-scroll-reveal className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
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
                  {item.category} · {item.condition}{item.conditionGrade ? ` — ${item.conditionGrade}` : ''}
                </p>
                <h2 className="text-base font-semibold text-slate-900 mt-1.5 group-hover:text-brand-700 transition-colors line-clamp-2">
                  {item.name}
                </h2>
                <p className="text-xs text-slate-500 mt-2">
                  {item.status} · {item.stockOwnership}{item.quantity !== undefined ? ` · ${item.quantity} units` : ''}
                  {item.tspcStatus !== 'Not Inspected' ? ` · TSPC: ${item.tspcStatus}` : ''}
                </p>
                <div className="mt-auto pt-4 flex items-baseline justify-between gap-3 border-t border-slate-100">
                  <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatINR(item.price)}
                    {item.negotiable && (
                      <span className="text-xs font-sans font-normal text-slate-500 ml-1">Negotiable</span>
                    )}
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
    </div>
  );
}
