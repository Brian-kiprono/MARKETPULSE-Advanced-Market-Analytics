import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { INSTRUMENTS, getInstrument } from '../../config/instruments';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import {
  calculatePercentChange,
  formatCurrency,
  formatPercent,
  formatPrice,
  roundToPrecision,
} from '../../utils/financialMath';
import { DataQualityLabel } from '../../components/charts/DataQualityTag';

export function PortfolioView() {
  const {
    portfolios,
    activePortfolioId,
    quotes,
    setActivePortfolioId,
    createPortfolio,
    addPosition,
    removePosition,
    addTransaction,
    openAssetChart,
  } = useWorkspaceStore();

  const [newPortfolioName, setNewPortfolioName] = useState('');
  const [symbol, setSymbol] = useState('AAPL');
  const [quantity, setQuantity] = useState('10');
  const [averageCost, setAverageCost] = useState('215.00');
  const [purchaseDate, setPurchaseDate] = useState('2026-10-01');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const activePortfolio =
    portfolios.find((p) => p.id === activePortfolioId) ?? portfolios[0];

  const enrichedPositions = useMemo(() => {
    return activePortfolio.positions.map((pos) => {
      const inst = getInstrument(pos.symbol);
      const quote = quotes[pos.symbol];
      const currentPrice = quote?.price ?? pos.averageCost;
      const costBasis = roundToPrecision(pos.quantity * pos.averageCost, 2);
      const marketValue = roundToPrecision(pos.quantity * currentPrice, 2);
      const unrealizedPnl = roundToPrecision(marketValue - costBasis, 2);
      const returnPct = calculatePercentChange(marketValue, costBasis);
      return {
        pos,
        inst,
        quote,
        currentPrice,
        costBasis,
        marketValue,
        unrealizedPnl,
        returnPct,
      };
    });
  }, [activePortfolio.positions, quotes]);

  const totals = useMemo(() => {
    const totalCost = enrichedPositions.reduce((s, r) => s + r.costBasis, 0);
    const totalValue = enrichedPositions.reduce((s, r) => s + r.marketValue, 0);
    const totalPnl = roundToPrecision(totalValue - totalCost, 2);
    const totalReturnPct = calculatePercentChange(totalValue, totalCost);
    return {
      totalCost: roundToPrecision(totalCost, 2),
      totalValue: roundToPrecision(totalValue, 2),
      totalPnl,
      totalReturnPct,
    };
  }, [enrichedPositions]);

  const handleAddPosition = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    const cost = Number(averageCost);
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError('Quantity must be a positive number.');
      return;
    }
    if (!Number.isFinite(cost) || cost <= 0) {
      setFormError('Average purchase price must be greater than zero.');
      return;
    }
    setFormError(null);

    addPosition(activePortfolio.id, {
      symbol,
      quantity: qty,
      averageCost: cost,
      purchaseDate,
      entrySource: 'manual',
      note: note.trim() || undefined,
    });
    addTransaction(activePortfolio.id, {
      symbol,
      type: 'buy',
      quantity: qty,
      price: cost,
      date: purchaseDate,
      fees: 0,
      entrySource: 'manual',
      note: note.trim() || undefined,
    });
    setNote('');
  };

  return (
    <div className="p-4 lg:p-6 max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Portfolio Monitoring
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Analytical holdings tracker and allocation breakdown. Manual entries are stored locally in your browser; no trades are executed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select portfolio"
            value={activePortfolio.id}
            onChange={(e) => setActivePortfolioId(e.target.value)}
            className="h-8 px-2.5 text-xs font-medium rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
          >
            {portfolios.map((pf) => (
              <option key={pf.id} value={pf.id}>
                {pf.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={newPortfolioName}
            onChange={(e) => setNewPortfolioName(e.target.value)}
            placeholder="New portfolio name..."
            className="h-8 px-2.5 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
          />
          <button
            type="button"
            onClick={() => {
              createPortfolio(newPortfolioName);
              setNewPortfolioName('');
            }}
            disabled={!newPortfolioName.trim()}
            className="h-8 px-3 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 whitespace-nowrap"
          >
            Create Portfolio
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Market Value</div>
          <div className="text-lg font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
            {formatCurrency(totals.totalValue, activePortfolio.currency)}
          </div>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Cost Basis</div>
          <div className="text-lg font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-1">
            {formatCurrency(totals.totalCost, activePortfolio.currency)}
          </div>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Unrealized P&amp;L</div>
          <div
            className={`text-lg font-mono tabular-nums font-semibold mt-1 ${
              totals.totalPnl >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {totals.totalPnl >= 0 ? '+' : ''}
            {formatCurrency(totals.totalPnl, activePortfolio.currency)}
          </div>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cumulative Return</div>
          <div
            className={`text-lg font-mono tabular-nums font-semibold mt-1 ${
              totals.totalReturnPct >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatPercent(totals.totalReturnPct)}
          </div>
        </div>
      </div>

      {/* Add Position Form & Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleAddPosition}
          className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-3"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Add Manual Position
          </h2>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Instrument</label>
            <select
              value={symbol}
              onChange={(e) => {
                const sym = e.target.value;
                setSymbol(sym);
                const q = quotes[sym];
                if (q) setAverageCost(String(q.price));
              }}
              className="w-full h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            >
              {INSTRUMENTS.map((i) => (
                <option key={i.symbol} value={i.symbol}>
                  {i.symbol} · {i.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Quantity</label>
              <input
                type="number"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Avg Cost</label>
              <input
                type="number"
                step="any"
                value={averageCost}
                onChange={(e) => setAverageCost(e.target.value)}
                className="w-full h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Purchase Date</label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Note (Optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Thesis or rebalance note"
              className="w-full h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            />
          </div>
          {formError && <p className="text-xs text-red-500">{formError}</p>}
          <button
            type="submit"
            className="w-full h-8 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Record Position
          </button>
        </form>

        {/* Asset Allocation Breakdown */}
        <div className="lg:col-span-2 p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Asset Allocation by Market Value
            </h2>
            <span className="text-[11px] text-slate-500">
              {enrichedPositions.length} holdings
            </span>
          </div>

          {enrichedPositions.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No positions recorded in {activePortfolio.name} yet. Add a manual holding on the left.
            </p>
          ) : (
            <div className="space-y-2.5">
              {enrichedPositions.map((row) => {
                const weight =
                  totals.totalValue > 0 ? (row.marketValue / totals.totalValue) * 100 : 0;
                return (
                  <div key={row.pos.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                        {row.pos.symbol} · {row.inst?.name ?? row.pos.symbol}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {weight.toFixed(1)}% ({formatCurrency(row.marketValue)})
                      </span>
                    </div>
                    <div className="w-full h-2 rounded bg-slate-100 dark:bg-[#171E2B] overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded"
                        style={{ width: `${Math.min(100, weight)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Positions Table */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-x-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Holdings Ledger
          </h2>
          <span className="text-[11px] text-slate-500">
            Manual entries paired with active market price feed
          </span>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-[#222B3A] text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <th className="py-2.5 px-4">Asset</th>
              <th className="py-2.5 px-4">Entry Source</th>
              <th className="py-2.5 px-4 text-right">Quantity</th>
              <th className="py-2.5 px-4 text-right">Avg Cost</th>
              <th className="py-2.5 px-4 text-right">Current Price</th>
              <th className="py-2.5 px-4 text-right">Market Value</th>
              <th className="py-2.5 px-4 text-right">Unrealized P&amp;L</th>
              <th className="py-2.5 px-4 text-right">Return %</th>
              <th className="py-2.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1A2230] text-xs">
            {enrichedPositions.map((row) => {
              const pos = row.unrealizedPnl >= 0;
              return (
                <tr key={row.pos.id} className="hover:bg-slate-50 dark:hover:bg-[#171E2B]">
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => openAssetChart(row.pos.symbol)}
                      className="text-left hover:text-blue-500"
                    >
                      <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {row.pos.symbol}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Bought {row.pos.purchaseDate}
                      </div>
                    </button>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="text-[11px] capitalize text-slate-600 dark:text-slate-400">
                      {row.pos.entrySource} ·{' '}
                      {row.quote ? <DataQualityLabel quality={row.quote.dataQuality} compact /> : 'Static'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {row.pos.quantity}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {formatPrice(row.pos.averageCost, row.inst?.pricePrecision ?? 2)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium">
                    {formatPrice(row.currentPrice, row.inst?.pricePrecision ?? 2)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium">
                    {formatCurrency(row.marketValue)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                      pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {pos ? '+' : ''}
                    {formatCurrency(row.unrealizedPnl)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                      pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatPercent(row.returnPct)}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => removePosition(activePortfolio.id, row.pos.id)}
                      aria-label={`Remove ${row.pos.symbol}`}
                      className="p-1 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
