import { useEffect, useState } from 'react';
import { ArrowLeft, LineChart } from 'lucide-react';
import { INSTRUMENTS, getInstrument } from '../../config/instruments';
import { marketDataService } from '../../services/market-data/serverProxyProvider';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { MarketNewsItem } from '../../types/market';
import {
  formatCompactNumber,
  formatPercent,
  formatPrice,
  formatSignedChange,
  formatTimestamp,
} from '../../utils/financialMath';
import { DataQualityLabel } from '../../components/charts/DataQualityTag';
import { Sparkline } from '../../components/charts/Sparkline';

export function AssetDetailsView() {
  const {
    activeSymbol,
    quotes,
    timezoneMode,
    openAssetChart,
    openAssetDetails,
    setSection,
  } = useWorkspaceStore();

  const [news, setNews] = useState<MarketNewsItem[]>([]);
  const instrument = getInstrument(activeSymbol) ?? INSTRUMENTS[0];
  const quote = quotes[instrument.symbol];

  useEffect(() => {
    let active = true;
    marketDataService.getNews(instrument.symbol).then((items) => {
      if (active) setNews(items.slice(0, 4));
    });
    return () => {
      active = false;
    };
  }, [instrument.symbol]);

  const related = INSTRUMENTS.filter(
    (i) => i.symbol !== instrument.symbol && i.assetClass === instrument.assetClass
  ).slice(0, 4);

  const pos = (quote?.changePercent ?? 0) >= 0;

  return (
    <div className="p-4 lg:p-6 max-w-[1200px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setSection('overview')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Overview
        </button>
        <button
          type="button"
          onClick={() => openAssetChart(instrument.symbol)}
          className="h-8 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700 text-white"
        >
          <LineChart className="w-3.5 h-3.5" />
          Launch Interactive Chart
        </button>
      </div>

      {/* Instrument Header */}
      <div className="p-5 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] flex flex-wrap items-start justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="uppercase">{instrument.assetClass}</span>
            <span>·</span>
            <span>{instrument.exchange}</span>
            {instrument.sector && (
              <>
                <span>·</span>
                <span>{instrument.sector}</span>
              </>
            )}
            <span>·</span>
            <span>{instrument.currency}</span>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {instrument.symbol} — {instrument.name}
          </h1>
          {instrument.description && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {instrument.description}
            </p>
          )}
        </div>

        {quote && (
          <div className="text-right space-y-1">
            <div className="flex items-center justify-end gap-2">
              <DataQualityLabel quality={quote.dataQuality} source={quote.source} />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {formatPrice(quote.price, instrument.pricePrecision)}
            </div>
            <div
              className={`text-xs font-mono tabular-nums font-medium ${
                pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {formatSignedChange(quote.change, instrument.pricePrecision)} ({formatPercent(quote.changePercent)})
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              {formatTimestamp(quote.timestamp, timezoneMode)}
            </div>
          </div>
        )}
      </div>

      {/* Supported Key Statistics */}
      {quote && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
            <div className="text-xs text-slate-500">Session Range (L / H)</div>
            <div className="text-sm font-mono tabular-nums font-medium mt-1">
              {formatPrice(quote.low, instrument.pricePrecision)} –{' '}
              {formatPrice(quote.high, instrument.pricePrecision)}
            </div>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
            <div className="text-xs text-slate-500">Volume</div>
            <div className="text-sm font-mono tabular-nums font-medium mt-1">
              {formatCompactNumber(quote.volume)}
            </div>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
            <div className="text-xs text-slate-500">Market Cap</div>
            <div className="text-sm font-mono tabular-nums font-medium mt-1">
              {formatCompactNumber(quote.marketCap ?? instrument.marketCap)}
            </div>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
            <div className="text-xs text-slate-500">RSI(14) / Ann. Vol</div>
            <div className="text-sm font-mono tabular-nums font-medium mt-1">
              {quote.rsi14 !== undefined ? quote.rsi14.toFixed(1) : '—'} ·{' '}
              {quote.volatility24h !== undefined ? `${quote.volatility24h.toFixed(1)}%` : '—'}
            </div>
          </div>
        </div>
      )}

      {/* Related Instruments */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Related {instrument.assetClass.toUpperCase()} Instruments
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-[#1A2230]">
          {related.map((rel) => {
            const q = quotes[rel.symbol];
            return (
              <button
                key={rel.symbol}
                type="button"
                onClick={() => openAssetDetails(rel.symbol)}
                className="min-w-0 overflow-hidden p-4 text-left hover:bg-slate-50 dark:hover:bg-[#171E2B] space-y-2"
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="font-mono font-semibold text-xs truncate">{rel.symbol}</span>
                  {q && <Sparkline values={q.sparkline ?? []} positive={q.changePercent >= 0} width={54} height={18} />}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{rel.name}</div>
                {q && (
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-mono text-xs">
                    <span className="whitespace-nowrap">{formatPrice(q.price, rel.pricePrecision)}</span>
                    <span
                      className={`whitespace-nowrap shrink-0 ${
                        q.changePercent >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatPercent(q.changePercent)}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Associated Briefings */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] divide-y divide-slate-100 dark:divide-[#1A2230]">
        <div className="px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Related Market Briefings
          </h2>
        </div>
        {news.map((n) => (
          <div key={n.id} className="p-4 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>{n.source}</span>
              <DataQualityLabel quality={n.dataQuality} compact />
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {n.headline}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{n.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
