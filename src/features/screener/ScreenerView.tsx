import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, BookmarkPlus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { INSTRUMENTS } from '../../config/instruments';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { AssetClass, ScreenerFilterState } from '../../types/market';
import {
  formatCompactNumber,
  formatPercent,
  formatPrice,
} from '../../utils/financialMath';
import {
  filterScreenerRows,
  sortScreenerRows,
  type ScreenerRow,
  type ScreenerSortField,
} from '../../utils/screenerEngine';
import { DataQualityLabel } from '../../components/charts/DataQualityTag';

const INITIAL_FILTERS: ScreenerFilterState = {
  search: '',
  assetClass: 'all',
  sector: 'all',
  exchange: 'all',
  maRelation: 'all',
};

export function ScreenerView() {
  const {
    quotes,
    savedScreeners,
    saveScreenerPreset,
    deleteScreenerPreset,
    openAssetChart,
    openAssetDetails,
  } = useWorkspaceStore();

  const [filters, setFilters] = useState<ScreenerFilterState>(INITIAL_FILTERS);
  const [sortField, setSortField] = useState<ScreenerSortField>('marketCap');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [presetName, setPresetName] = useState('');

  const sectors = useMemo(() => {
    const set = new Set<string>();
    INSTRUMENTS.forEach((i) => {
      if (i.sector) set.add(i.sector);
    });
    return ['all', ...Array.from(set).sort()];
  }, []);

  const exchanges = useMemo(() => {
    const set = new Set<string>();
    INSTRUMENTS.forEach((i) => set.add(i.exchange));
    return ['all', ...Array.from(set).sort()];
  }, []);

  const allRows: ScreenerRow[] = useMemo(() => {
    return INSTRUMENTS.flatMap((instrument) => {
      const quote = quotes[instrument.symbol];
      return quote ? [{ instrument, quote }] : [];
    });
  }, [quotes]);

  const filtered = useMemo(() => {
    const matches = filterScreenerRows(allRows, filters);
    return sortScreenerRows(matches, sortField, sortDir);
  }, [allRows, filters, sortField, sortDir]);

  const toggleSort = (field: ScreenerSortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const handleSavePreset = () => {
    if (!presetName.trim()) return;
    saveScreenerPreset({ name: presetName.trim(), filters });
    setPresetName('');
  };

  const renderSortIcon = (field: ScreenerSortField) => {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 inline ml-1" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-1" />
    );
  };

  return (
    <div className="p-4 lg:p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Market Screener
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Filter multi-asset instruments by price action, RSI(14), moving average trend, volatility, and volume.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Preset name..."
            className="h-8 px-2.5 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handleSavePreset}
            disabled={!presetName.trim()}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save Screen
          </button>
          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#171E2B] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Saved Presets */}
      {savedScreeners.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">Saved Screens:</span>
          {savedScreeners.map((preset) => (
            <div
              key={preset.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
            >
              <button
                type="button"
                onClick={() => setFilters(preset.filters)}
                className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                {preset.name}
              </button>
              <button
                type="button"
                onClick={() => deleteScreenerPreset(preset.id)}
                aria-label={`Delete ${preset.name}`}
                className="text-slate-400 hover:text-red-500"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Filter Controls Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3 p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Search Symbol / Name
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="e.g. NVDA, BTC"
              className="w-full h-8 pl-8 pr-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Asset Class
          </label>
          <select
            value={filters.assetClass}
            onChange={(e) =>
              setFilters({ ...filters, assetClass: e.target.value as AssetClass | 'all' })
            }
            className="w-full h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
          >
            <option value="all">All Classes</option>
            <option value="stock">Stocks</option>
            <option value="crypto">Cryptocurrency</option>
            <option value="forex">Forex</option>
            <option value="index">Indices</option>
            <option value="commodity">Commodities</option>
            <option value="etf">ETFs</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Sector / Category
          </label>
          <select
            value={filters.sector}
            onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
            className="w-full h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
          >
            {sectors.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? 'All Sectors' : s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Exchange
          </label>
          <select
            value={filters.exchange}
            onChange={(e) => setFilters({ ...filters, exchange: e.target.value })}
            className="w-full h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
          >
            {exchanges.map((ex) => (
              <option key={ex} value={ex}>
                {ex === 'all' ? 'All Exchanges' : ex}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Moving Average Trend
          </label>
          <select
            value={filters.maRelation}
            onChange={(e) =>
              setFilters({
                ...filters,
                maRelation: e.target.value as ScreenerFilterState['maRelation'],
              })
            }
            className="w-full h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
          >
            <option value="all">Any Trend</option>
            <option value="above_sma50">Price above SMA(50)</option>
            <option value="below_sma50">Price below SMA(50)</option>
            <option value="above_sma200">Price above SMA(200)</option>
            <option value="golden_cross">SMA(50) &gt; SMA(200)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Min RSI(14)
            </label>
            <input
              type="number"
              value={filters.minRsi ?? ''}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  minRsi: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
              placeholder="0"
              className="w-full h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Max RSI(14)
            </label>
            <input
              type="number"
              value={filters.maxRsi ?? ''}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  maxRsi: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
              placeholder="100"
              className="w-full h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            />
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-[#222B3A] text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Showing {filtered.length} of {allRows.length} instruments
          </span>
          <span className="text-[11px] text-slate-500">Click any symbol to open chart</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No instruments match your current filter criteria
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust your RSI bounds, asset class, or moving average filter to widen the screen.
            </p>
            <button
              type="button"
              onClick={() => setFilters(INITIAL_FILTERS)}
              className="mt-2 px-3 py-1.5 text-xs font-medium rounded bg-blue-600 text-white hover:bg-blue-700"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#222B3A] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th
                    onClick={() => toggleSort('symbol')}
                    className="py-2.5 px-4 cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Instrument {renderSortIcon('symbol')}
                  </th>
                  <th className="py-2.5 px-4">Class · Sector</th>
                  <th
                    onClick={() => toggleSort('price')}
                    className="py-2.5 px-4 text-right cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Price {renderSortIcon('price')}
                  </th>
                  <th
                    onClick={() => toggleSort('changePercent')}
                    className="py-2.5 px-4 text-right cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Change % {renderSortIcon('changePercent')}
                  </th>
                  <th
                    onClick={() => toggleSort('volume')}
                    className="py-2.5 px-4 text-right cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Volume {renderSortIcon('volume')}
                  </th>
                  <th
                    onClick={() => toggleSort('marketCap')}
                    className="py-2.5 px-4 text-right cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Market Cap {renderSortIcon('marketCap')}
                  </th>
                  <th
                    onClick={() => toggleSort('rsi14')}
                    className="py-2.5 px-4 text-right cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    RSI(14) {renderSortIcon('rsi14')}
                  </th>
                  <th
                    onClick={() => toggleSort('volatility24h')}
                    className="py-2.5 px-4 text-right cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Ann. Vol {renderSortIcon('volatility24h')}
                  </th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1A2230] text-xs">
                {filtered.map(({ instrument, quote }) => {
                  const pos = quote.changePercent >= 0;
                  return (
                    <tr
                      key={instrument.symbol}
                      className="hover:bg-slate-50 dark:hover:bg-[#171E2B]"
                    >
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => openAssetChart(instrument.symbol)}
                          className="text-left group"
                        >
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-500">
                            {instrument.symbol}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                            {instrument.name}
                          </div>
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 capitalize">
                        <div>{instrument.assetClass}</div>
                        <div className="text-[11px] text-slate-500">{instrument.sector ?? instrument.exchange}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium">
                        {formatPrice(quote.price, instrument.pricePrecision)}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                          pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {formatPercent(quote.changePercent)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatCompactNumber(quote.volume)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {formatCompactNumber(quote.marketCap ?? instrument.marketCap)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {quote.rsi14 !== undefined ? quote.rsi14.toFixed(1) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {quote.volatility24h !== undefined ? `${quote.volatility24h.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <DataQualityLabel quality={quote.dataQuality} compact />
                        <button
                          type="button"
                          onClick={() => openAssetDetails(instrument.symbol)}
                          className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                        >
                          Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
