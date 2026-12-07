import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { INSTRUMENTS } from '../../config/instruments';
import { marketDataService } from '../../services/market-data/serverProxyProvider';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { Instrument } from '../../types/market';
import { formatPercent, formatPrice } from '../../utils/financialMath';

export function SearchModal() {
  const {
    searchModalOpen,
    setSearchModalOpen,
    recentSearches,
    quotes,
    openAssetChart,
  } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Instrument[]>(INSTRUMENTS);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchModalOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [searchModalOpen]);

  // Debounced instrument discovery
  useEffect(() => {
    if (!searchModalOpen) return;
    const timer = setTimeout(() => {
      setLoading(true);
      marketDataService
        .searchInstruments(query)
        .then((items) => {
          setResults(items);
          setActiveIndex(0);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, 180);

    return () => clearTimeout(timer);
  }, [query, searchModalOpen]);

  const recentInstruments = useMemo(() => {
    return recentSearches
      .map((sym) => INSTRUMENTS.find((i) => i.symbol === sym))
      .filter((i): i is Instrument => Boolean(i));
  }, [recentSearches]);

  if (!searchModalOpen) return null;

  const displayedList = query.trim() === '' ? recentInstruments.concat(results.filter((r) => !recentSearches.includes(r.symbol))).slice(0, 12) : results;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchModalOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(displayedList.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && displayedList[activeIndex]) {
      e.preventDefault();
      openAssetChart(displayedList[activeIndex].symbol);
      setSearchModalOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-black/60 p-4"
      onClick={() => setSearchModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-slate-200 dark:border-[#222B3A]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol, company, crypto, FX pair, exchange..."
            className="flex-1 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchModalOpen(false)}
            aria-label="Close search"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1A2230]">
          {loading ? (
            <div className="p-6 text-center text-xs font-mono text-slate-500">
              Searching instruments...
            </div>
          ) : displayedList.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching instruments found for "{query}".
            </div>
          ) : (
            displayedList.map((inst, idx) => {
              const q = quotes[inst.symbol];
              const pos = (q?.changePercent ?? 0) >= 0;
              return (
                <button
                  key={inst.symbol}
                  type="button"
                  onClick={() => {
                    openAssetChart(inst.symbol);
                    setSearchModalOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition-colors ${
                    idx === activeIndex
                      ? 'bg-blue-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-[#171E2B]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {inst.symbol}
                      </span>
                      <span className="text-[11px] text-slate-400 uppercase">
                        {inst.assetClass} · {inst.exchange}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{inst.name}</div>
                  </div>
                  {q && (
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-slate-900 dark:text-slate-100">
                        {formatPrice(q.price, inst.pricePrecision)}
                      </div>
                      <div
                        className={`text-[11px] ${
                          pos
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {formatPercent(q.changePercent)}
                      </div>
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14] flex items-center justify-between text-[11px] text-slate-500">
          <span>Use Up/Down arrows and Enter to open chart</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
