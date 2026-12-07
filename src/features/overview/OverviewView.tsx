import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, RefreshCw, X } from 'lucide-react';
import { INSTRUMENTS } from '../../config/instruments';
import { marketDataService } from '../../services/market-data/serverProxyProvider';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { AssetClass, MarketNewsItem } from '../../types/market';
import {
  formatCompactNumber,
  formatPercent,
  formatPrice,
  formatSignedChange,
  formatTimestamp,
} from '../../utils/financialMath';
import { DataQualityLabel } from '../../components/charts/DataQualityTag';
import { Sparkline } from '../../components/charts/Sparkline';

const ASSET_TABS: { id: AssetClass | 'all'; label: string }[] = [
  { id: 'all', label: 'All Markets' },
  { id: 'stock', label: 'Stocks' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'forex', label: 'Forex' },
  { id: 'index', label: 'Indices' },
  { id: 'commodity', label: 'Commodities' },
  { id: 'etf', label: 'ETFs' },
];

export function OverviewView() {
  const {
    quotes,
    quotesLoading,
    timezoneMode,
    preferredProvider,
    onboardingDismissed,
    dismissOnboarding,
    refreshQuotes,
    openAssetChart,
    openAssetDetails,
    setSection,
  } = useWorkspaceStore();

  const [assetFilter, setAssetFilter] = useState<AssetClass | 'all'>('all');
  const [news, setNews] = useState<MarketNewsItem[]>([]);

  useEffect(() => {
    let active = true;
    marketDataService.getNews().then((items) => {
      if (active) setNews(items.slice(0, 4));
    });
    return () => {
      active = false;
    };
  }, [preferredProvider]);

  const benchmarkSymbols = ['SPX', 'NDX', 'DJI', 'BTC/USD', 'EUR/USD', 'XAU/USD'];

  const filteredInstruments = useMemo(() => {
    const list =
      assetFilter === 'all'
        ? INSTRUMENTS
        : INSTRUMENTS.filter((i) => i.assetClass === assetFilter);
    return list.filter((i) => quotes[i.symbol]);
  }, [assetFilter, quotes]);

  const gainers = useMemo(() => {
    return filteredInstruments
      .slice()
      .sort((a, b) => (quotes[b.symbol]?.changePercent ?? 0) - (quotes[a.symbol]?.changePercent ?? 0))
      .slice(0, 6);
  }, [filteredInstruments, quotes]);

  const losers = useMemo(() => {
    return filteredInstruments
      .slice()
      .sort((a, b) => (quotes[a.symbol]?.changePercent ?? 0) - (quotes[b.symbol]?.changePercent ?? 0))
      .slice(0, 6);
  }, [filteredInstruments, quotes]);

  const volumeLeaders = useMemo(() => {
    return filteredInstruments
      .slice()
      .sort((a, b) => (quotes[b.symbol]?.volume ?? 0) - (quotes[a.symbol]?.volume ?? 0))
      .slice(0, 8);
  }, [filteredInstruments, quotes]);

  return (
    <div className="p-4 lg:p-6 max-w-[1440px] mx-auto space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Market Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Multi-asset snapshot across equities, digital assets, foreign exchange, indices, and commodities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void refreshQuotes()}
            disabled={quotesLoading}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#171E2B] disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${quotesLoading ? 'animate-spin' : ''}`} />
            Refresh Quotes
          </button>
          <button
            type="button"
            onClick={() => setSection('charts')}
            className="h-8 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
          >
            Open Chart Workstation
          </button>
        </div>
      </div>

      {/* Onboarding / Data Provenance Notice */}
      {!onboardingDismissed && (
        <div className="flex items-start justify-between gap-4 p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
          <div className="space-y-1 text-xs">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Demonstration Environment & Provider Architecture
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed max-w-4xl">
              MARKETPULSE starts in clearly labelled <span className="font-mono text-amber-600 dark:text-amber-400 font-semibold">DEMO</span> mode using deterministic simulated historical bars so every charting, indicator, screening, and portfolio workflow runs locally without paid API keys. To stream live quotes, configure server-side credentials in Settings. Analytical outputs are informational only and do not constitute investment advice.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissOnboarding}
            aria-label="Dismiss notice"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Major Benchmarks Strip */}
      <section aria-label="Major market benchmarks">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(175px,1fr))] gap-3">
          {benchmarkSymbols.map((sym) => {
            const inst = INSTRUMENTS.find((i) => i.symbol === sym);
            const q = quotes[sym];
            if (!inst || !q) return null;
            const pos = q.changePercent >= 0;
            return (
              <button
                key={sym}
                type="button"
                onClick={() => openAssetChart(sym)}
                className="min-w-0 overflow-hidden text-left p-3 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] hover:border-blue-500/60 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs font-semibold font-mono text-slate-900 dark:text-slate-100 truncate">
                    {sym}
                  </span>
                  <DataQualityLabel quality={q.dataQuality} compact />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {inst.name}
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 mt-2">
                  <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {formatPrice(q.price, inst.pricePrecision)}
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums font-medium whitespace-nowrap shrink-0 ${
                      pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatPercent(q.changePercent)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Asset Class Filter Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#111620] border border-slate-200 dark:border-[#222B3A] overflow-x-auto w-fit max-w-full">
        {ASSET_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAssetFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              assetFilter === tab.id
                ? 'bg-white dark:bg-[#171E2B] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Gainers & Losers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Gainers */}
        <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Leading Advancers
            </h2>
            <span className="text-[11px] font-mono text-slate-500">24h / Session %</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#1A2230]">
            {gainers.map((inst) => {
              const q = quotes[inst.symbol];
              if (!q) return null;
              return (
                <div
                  key={inst.symbol}
                  onClick={() => openAssetChart(inst.symbol)}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-[#171E2B] cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {inst.symbol}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">
                        {inst.name}
                      </span>
                    </div>
                  </div>
                  <Sparkline values={q.sparkline ?? []} positive={q.changePercent >= 0} />
                  <div className="text-right font-mono tabular-nums text-xs min-w-[7rem] shrink-0 whitespace-nowrap">
                    <div className="text-slate-900 dark:text-slate-100 font-medium">
                      {formatPrice(q.price, inst.pricePrecision)}
                    </div>
                    <div
                      className={
                        q.changePercent >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }
                    >
                      {formatSignedChange(q.change, inst.pricePrecision)} ({formatPercent(q.changePercent)})
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Decliners */}
        <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Leading Decliners
            </h2>
            <span className="text-[11px] font-mono text-slate-500">24h / Session %</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#1A2230]">
            {losers.map((inst) => {
              const q = quotes[inst.symbol];
              if (!q) return null;
              return (
                <div
                  key={inst.symbol}
                  onClick={() => openAssetChart(inst.symbol)}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-[#171E2B] cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {inst.symbol}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">
                        {inst.name}
                      </span>
                    </div>
                  </div>
                  <Sparkline values={q.sparkline ?? []} positive={q.changePercent >= 0} />
                  <div className="text-right font-mono tabular-nums text-xs min-w-[7rem] shrink-0 whitespace-nowrap">
                    <div className="text-slate-900 dark:text-slate-100 font-medium">
                      {formatPrice(q.price, inst.pricePrecision)}
                    </div>
                    <div
                      className={
                        q.changePercent >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }
                    >
                      {formatSignedChange(q.change, inst.pricePrecision)} ({formatPercent(q.changePercent)})
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Volume Leaders & Active Market Matrix */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Volume & Liquidity Leaders
          </h2>
          <button
            type="button"
            onClick={() => setSection('screener')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Open Full Screener
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#222B3A] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Symbol</th>
                <th className="py-2.5 px-4">Class / Exchange</th>
                <th className="py-2.5 px-4 text-right">Last Price</th>
                <th className="py-2.5 px-4 text-right">Change %</th>
                <th className="py-2.5 px-4 text-right">Volume</th>
                <th className="py-2.5 px-4 text-right">Ann. Vol</th>
                <th className="py-2.5 px-4 text-right">RSI(14)</th>
                <th className="py-2.5 px-4 text-right">Updated</th>
                <th className="py-2.5 px-4 text-right">Feed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1A2230] text-xs">
              {volumeLeaders.map((inst) => {
                const q = quotes[inst.symbol];
                if (!q) return null;
                const pos = q.changePercent >= 0;
                return (
                  <tr
                    key={inst.symbol}
                    className="hover:bg-slate-50 dark:hover:bg-[#171E2B] transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => openAssetDetails(inst.symbol)}
                        className="text-left group"
                      >
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-500">
                          {inst.symbol}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {inst.name}
                        </div>
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 capitalize">
                      {inst.assetClass} · {inst.exchange}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatPrice(q.price, inst.pricePrecision)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                        pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatPercent(q.changePercent)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCompactNumber(q.volume)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {q.volatility24h !== undefined ? `${q.volatility24h.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {q.rsi14 !== undefined ? q.rsi14.toFixed(1) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[11px] text-slate-500">
                      {formatTimestamp(q.timestamp, timezoneMode)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <DataQualityLabel quality={q.dataQuality} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Market News Briefing Strip */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Market Intelligence Briefings
          </h2>
          <button
            type="button"
            onClick={() => setSection('intelligence')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            News & Economic Calendar
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-[#1A2230]">
          {news.map((item) => (
            <div key={item.id} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {item.source} · {item.category}
                </span>
                <DataQualityLabel quality={item.dataQuality} compact />
              </div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {item.headline}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                {item.summary}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-mono text-slate-500">
                  {item.symbols.join(' · ')}
                </span>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Source <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
