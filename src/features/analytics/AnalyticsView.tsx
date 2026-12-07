import { useEffect, useMemo, useRef, useState } from 'react';
import { ColorType, LineSeries, createChart, type Time } from 'lightweight-charts';
import { INSTRUMENTS } from '../../config/instruments';
import { marketDataService } from '../../services/market-data/serverProxyProvider';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { OHLCVBar, Timeframe } from '../../types/market';
import {
  computePearsonCorrelation,
  computeReturnStats,
  formatPercent,
  normalizeBarsToPercentReturn,
} from '../../utils/financialMath';

const LINE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#A855F7', '#EF4444'];

export function AnalyticsView() {
  const { theme, preferredProvider } = useWorkspaceStore();
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>([
    'AAPL',
    'MSFT',
    'SPY',
    'BTC/USD',
  ]);
  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [seriesMap, setSeriesMap] = useState<Record<string, OHLCVBar[]>>({});
  const [loading, setLoading] = useState(false);

  const chartContainerRef = useRef<HTMLDivElement | null>(null);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all(
      selectedSymbols.map(async (sym) => {
        const res = await marketDataService.getCandles(sym, timeframe, 180);
        return [sym, res.bars] as const;
      })
    ).then((entries) => {
      if (!active) return;
      const next: Record<string, OHLCVBar[]> = {};
      for (const [sym, bars] of entries) next[sym] = bars;
      setSeriesMap(next);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [selectedSymbols, timeframe, preferredProvider]);

  // Render normalized multi-asset comparison chart
  useEffect(() => {
    const el = chartContainerRef.current;
    if (!el || Object.keys(seriesMap).length === 0) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: 320,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#111620' : '#FFFFFF' },
        textColor: isDark ? '#94A3B8' : '#475569',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)' },
        horzLines: { color: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)' },
      },
      rightPriceScale: {
        borderColor: isDark ? '#222B3A' : '#E2E8F0',
      },
      timeScale: {
        borderColor: isDark ? '#222B3A' : '#E2E8F0',
      },
    });

    selectedSymbols.forEach((sym, idx) => {
      const bars = seriesMap[sym];
      if (!bars || bars.length === 0) return;
      const normalized = normalizeBarsToPercentReturn(bars);
      const line = chart.addSeries(LineSeries, {
        color: LINE_COLORS[idx % LINE_COLORS.length],
        lineWidth: 2,
        priceFormat: {
          type: 'custom',
          formatter: (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`,
        },
      });
      line.setData(normalized.map((p) => ({ time: p.time as Time, value: p.value })));
    });

    chart.timeScale().fitContent();

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: entry.contentRect.width });
        }
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [seriesMap, selectedSymbols, isDark]);

  const toggleSymbol = (sym: string) => {
    setSelectedSymbols((prev) => {
      if (prev.includes(sym)) {
        return prev.length > 2 ? prev.filter((s) => s !== sym) : prev;
      }
      if (prev.length >= 5) return [...prev.slice(1), sym];
      return [...prev, sym];
    });
  };

  const riskTable = useMemo(() => {
    const periodsPerYear = timeframe === '1D' ? 252 : timeframe === '1W' ? 52 : 252;
    return selectedSymbols.map((sym) => ({
      symbol: sym,
      stats: computeReturnStats(seriesMap[sym] ?? [], periodsPerYear),
    }));
  }, [selectedSymbols, seriesMap, timeframe]);

  const correlationMatrix = useMemo(() => {
    return selectedSymbols.map((rowSym) =>
      selectedSymbols.map((colSym) => {
        if (rowSym === colSym) return { correlation: 1, alignedPoints: seriesMap[rowSym]?.length ?? 0 };
        return computePearsonCorrelation(seriesMap[rowSym] ?? [], seriesMap[colSym] ?? []);
      })
    );
  }, [selectedSymbols, seriesMap]);

  return (
    <div className="p-4 lg:p-6 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Quantitative Analytics &amp; Asset Comparison
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Normalized return comparison, log-return Pearson correlation matrix, realized volatility, and maximum drawdown.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded bg-slate-100 dark:bg-[#111620] border border-slate-200 dark:border-[#222B3A]">
          {(['1h', '4h', '1D', '1W'] as Timeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-2.5 py-1 text-xs font-mono rounded ${
                timeframe === tf
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Instrument Selector Chips */}
      <div className="p-3 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Select 2 to 5 instruments to compare ({selectedSymbols.length}/5 active):
        </div>
        <div className="flex flex-wrap gap-1.5">
          {INSTRUMENTS.slice(0, 18).map((inst) => {
            const idx = selectedSymbols.indexOf(inst.symbol);
            const active = idx !== -1;
            return (
              <button
                key={inst.symbol}
                type="button"
                onClick={() => toggleSymbol(inst.symbol)}
                className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors ${
                  active
                    ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold'
                    : 'border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {inst.symbol}
              </button>
            );
          })}
        </div>
      </div>

      {/* Normalized Performance Chart */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Normalized Cumulative Return (%)
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Method: Each series is indexed to 0.0% at the initial bar ((Close_t - Close_0) / Close_0 * 100).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            {selectedSymbols.map((sym, idx) => (
              <span key={sym} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
                />
                {sym}
              </span>
            ))}
          </div>
        </div>
        <div className="relative p-2">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 dark:bg-[#111620]/60 text-xs font-mono">
              Computing cross-asset series...
            </div>
          )}
          <div ref={chartContainerRef} className="w-full h-[320px]" />
        </div>
      </div>

      {/* Risk & Return Summary + Pearson Correlation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Return, Volatility &amp; Drawdown Metrics
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Assumes 0% risk-free rate for approximate Sharpe ratio and 252 trading periods/year for daily series.
            </p>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#222B3A] text-[11px] text-slate-500">
                <th className="py-2.5 px-4">Asset</th>
                <th className="py-2.5 px-4 text-right">Return</th>
                <th className="py-2.5 px-4 text-right">Ann. Vol</th>
                <th className="py-2.5 px-4 text-right">Max Drawdown</th>
                <th className="py-2.5 px-4 text-right">Sharpe (Rf=0)</th>
                <th className="py-2.5 px-4 text-right">Bars</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1A2230] font-mono tabular-nums">
              {riskTable.map(({ symbol, stats }) => (
                <tr key={symbol}>
                  <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                    {symbol}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right ${
                      stats.totalReturnPct >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatPercent(stats.totalReturnPct)}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {stats.annualizedVolatilityPct.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-4 text-right text-red-600 dark:text-red-400">
                    -{stats.maxDrawdownPct.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-4 text-right">{stats.sharpeApprox.toFixed(2)}</td>
                  <td className="py-2.5 px-4 text-right text-slate-500">
                    {stats.observations}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Log-Return Pearson Correlation Matrix
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Timestamp-aligned logarithmic return correlation (-1.0 inverse to +1.0 co-moving).
            </p>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="w-full text-center border-collapse text-xs font-mono tabular-nums">
              <thead>
                <tr>
                  <th className="p-2 text-left text-slate-500">Symbol</th>
                  {selectedSymbols.map((sym) => (
                    <th key={sym} className="p-2 text-slate-700 dark:text-slate-300">
                      {sym}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedSymbols.map((rowSym, rIdx) => (
                  <tr key={rowSym} className="border-t border-slate-100 dark:border-[#1A2230]">
                    <td className="p-2 text-left font-semibold text-slate-900 dark:text-slate-100">
                      {rowSym}
                    </td>
                    {correlationMatrix[rIdx]?.map((cell, cIdx) => {
                      const val = cell.correlation;
                      const bg =
                        val === null
                          ? ''
                          : rIdx === cIdx
                          ? 'bg-slate-100 dark:bg-slate-800/60'
                          : val >= 0.5
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : val <= -0.3
                          ? 'bg-red-500/20 text-red-700 dark:text-red-300'
                          : '';
                      return (
                        <td key={selectedSymbols[cIdx]} className={`p-2 rounded ${bg}`}>
                          {val !== null ? val.toFixed(2) : 'N/A'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
