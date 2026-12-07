import { useMemo, useState } from 'react';
import { INSTRUMENTS } from '../../config/instruments';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { AssetClass } from '../../types/market';
import { formatCompactNumber, formatPercent, formatPrice } from '../../utils/financialMath';
import { DataQualityLabel } from '../../components/charts/DataQualityTag';

type HeatmapScope = 'stock' | 'crypto' | 'etf' | 'all';

function getTileColorStyle(changePct: number): { bg: string; text: string } {
  if (changePct >= 3) return { bg: 'bg-emerald-600', text: 'text-white' };
  if (changePct >= 1.2) return { bg: 'bg-emerald-500/85', text: 'text-white' };
  if (changePct > 0.15) return { bg: 'bg-emerald-500/35 dark:bg-emerald-600/40', text: 'text-slate-900 dark:text-emerald-100' };
  if (changePct <= -3) return { bg: 'bg-red-600', text: 'text-white' };
  if (changePct <= -1.2) return { bg: 'bg-red-500/85', text: 'text-white' };
  if (changePct < -0.15) return { bg: 'bg-red-500/35 dark:bg-red-600/40', text: 'text-slate-900 dark:text-red-100' };
  return { bg: 'bg-slate-200 dark:bg-slate-800', text: 'text-slate-800 dark:text-slate-200' };
}

export function HeatmapsView() {
  const { quotes, openAssetChart } = useWorkspaceStore();
  const [scope, setScope] = useState<HeatmapScope>('all');
  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [hoveredSymbol, setHoveredSymbol] = useState<string | null>(null);

  const scopedInstruments = useMemo(() => {
    return INSTRUMENTS.filter((inst) => {
      if (scope !== 'all' && inst.assetClass !== (scope as AssetClass)) return false;
      if (selectedSector !== 'all' && (inst.sector ?? 'Other') !== selectedSector) return false;
      return Boolean(quotes[inst.symbol]);
    });
  }, [scope, selectedSector, quotes]);

  const sectors = useMemo(() => {
    const s = new Set<string>();
    INSTRUMENTS.forEach((i) => {
      if (scope === 'all' || i.assetClass === scope) {
        s.add(i.sector ?? 'Other');
      }
    });
    return ['all', ...Array.from(s).sort()];
  }, [scope]);

  const groupedBySector = useMemo(() => {
    const groups = new Map<string, typeof scopedInstruments>();
    for (const inst of scopedInstruments) {
      const key = inst.sector ?? inst.assetClass.toUpperCase();
      const list = groups.get(key) ?? [];
      list.push(inst);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [scopedInstruments]);

  const hoveredInst = hoveredSymbol
    ? INSTRUMENTS.find((i) => i.symbol === hoveredSymbol)
    : undefined;
  const hoveredQuote = hoveredSymbol ? quotes[hoveredSymbol] : undefined;

  return (
    <div className="p-4 lg:p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Market Heatmaps
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Sector and market-cap weighted performance distribution. Click any tile to launch its chart.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#111620] border border-slate-200 dark:border-[#222B3A]">
            {(
              [
                { id: 'all', label: 'All Markets' },
                { id: 'stock', label: 'Equities' },
                { id: 'crypto', label: 'Crypto' },
                { id: 'etf', label: 'ETFs' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setScope(tab.id);
                  setSelectedSector('all');
                }}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  scope === tab.id
                    ? 'bg-white dark:bg-[#171E2B] text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter heatmap by sector"
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="h-8 px-2.5 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
          >
            {sectors.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? 'All Sectors' : s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Color Scale Legend & Hover Detail Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 dark:text-slate-400">Move Scale:</span>
          <span className="px-2 py-0.5 rounded bg-red-600 text-white font-mono text-[11px]">-3%+</span>
          <span className="px-2 py-0.5 rounded bg-red-500/40 font-mono text-[11px]">-1%</span>
          <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[11px]">0%</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/40 font-mono text-[11px]">+1%</span>
          <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[11px]">+3%+</span>
        </div>

        {hoveredInst && hoveredQuote ? (
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {hoveredInst.symbol} ({hoveredInst.name})
            </span>
            <span>{formatPrice(hoveredQuote.price, hoveredInst.pricePrecision)}</span>
            <span
              className={
                hoveredQuote.changePercent >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }
            >
              {formatPercent(hoveredQuote.changePercent)}
            </span>
            {hoveredInst.marketCap && (
              <span className="text-slate-500">
                Cap: {formatCompactNumber(hoveredInst.marketCap)}
              </span>
            )}
            <DataQualityLabel quality={hoveredQuote.dataQuality} compact />
          </div>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            Hover over a block to inspect price, change, and market capitalization.
          </span>
        )}
      </div>

      {/* Sector Grouped Heatmap Blocks */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {groupedBySector.map(([sectorName, items]) => (
          <div
            key={sectorName}
            className="p-3 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {sectorName}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {items.length} assets
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {items.map((inst) => {
                const q = quotes[inst.symbol];
                if (!q) return null;
                const style = getTileColorStyle(q.changePercent);
                const isLarge = (inst.marketCap ?? 0) >= 1.5e12;

                return (
                  <button
                    key={inst.symbol}
                    type="button"
                    onMouseEnter={() => setHoveredSymbol(inst.symbol)}
                    onClick={() => openAssetChart(inst.symbol)}
                    className={`${isLarge ? 'sm:col-span-2' : ''} min-w-0 overflow-hidden p-3 rounded text-left transition-transform hover:scale-[1.01] ${style.bg} ${style.text}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5 min-w-0">
                      <span className="font-mono font-bold text-xs truncate">{inst.symbol}</span>
                      <span className="font-mono text-[11px] opacity-90 whitespace-nowrap shrink-0">
                        {formatPercent(q.changePercent)}
                      </span>
                    </div>
                    <div className="text-[11px] opacity-85 truncate mt-0.5">{inst.name}</div>
                    <div className="font-mono text-[11px] opacity-90 mt-1 truncate">
                      {formatPrice(q.price, inst.pricePrecision)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
