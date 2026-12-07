import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { INSTRUMENTS, getInstrument } from '../../config/instruments';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import {
  formatCompactNumber,
  formatPercent,
  formatPrice,
  formatSignedChange,
} from '../../utils/financialMath';
import { DataQualityLabel } from '../charts/DataQualityTag';
import { Sparkline } from '../charts/Sparkline';

export function WatchlistPanel() {
  const {
    rightPanelOpen,
    rightPanelTab,
    setRightPanelOpen,
    setRightPanelTab,
    watchlists,
    activeWatchlistId,
    activeSymbol,
    quotes,
    setActiveWatchlistId,
    createWatchlist,
    renameWatchlist,
    deleteWatchlist,
    addSymbolToWatchlist,
    removeSymbolFromWatchlist,
    reorderWatchlistSymbol,
    openAssetChart,
    openAssetDetails,
  } = useWorkspaceStore();

  const [creating, setCreating] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [addingSymbol, setAddingSymbol] = useState('');

  if (!rightPanelOpen) return null;

  const activeList =
    watchlists.find((w) => w.id === activeWatchlistId) ?? watchlists[0];
  const selectedInst = getInstrument(activeSymbol) ?? INSTRUMENTS[0];
  const selectedQuote = quotes[selectedInst.symbol];

  const handleCreate = () => {
    if (newListName.trim()) {
      createWatchlist(newListName);
      setNewListName('');
      setCreating(false);
    }
  };

  const handleRename = () => {
    if (renameText.trim()) {
      renameWatchlist(activeList.id, renameText);
      setRenaming(false);
    }
  };

  const availableToAdd = INSTRUMENTS.filter(
    (i) => !activeList.symbols.includes(i.symbol)
  );

  return (
    <aside className="w-72 xl:w-80 shrink-0 border-l border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] flex flex-col h-full overflow-hidden">
      {/* Tab Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-[#222B3A]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRightPanelTab('watchlist')}
            className={`px-2.5 py-1 text-xs font-medium rounded ${
              rightPanelTab === 'watchlist'
                ? 'bg-slate-100 dark:bg-[#171E2B] text-slate-900 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Watchlist
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('details')}
            className={`px-2.5 py-1 text-xs font-medium rounded ${
              rightPanelTab === 'details'
                ? 'bg-slate-100 dark:bg-[#171E2B] text-slate-900 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Asset Stats
          </button>
        </div>

        <button
          type="button"
          onClick={() => setRightPanelOpen(false)}
          aria-label="Collapse right panel"
          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {rightPanelTab === 'watchlist' ? (
        <div className="flex flex-col flex-1 min-h-0">
          {/* Watchlist Selector & CRUD */}
          <div className="p-2.5 border-b border-slate-200 dark:border-[#222B3A] space-y-2">
            <div className="flex items-center gap-1.5">
              {renaming ? (
                <div className="flex items-center gap-1 flex-1">
                  <input
                    type="text"
                    value={renameText}
                    onChange={(e) => setRenameText(e.target.value)}
                    className="flex-1 h-7 px-2 text-xs rounded border border-slate-300 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
                  />
                  <button
                    type="button"
                    onClick={handleRename}
                    className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenaming(false)}
                    className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#171E2B] rounded"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <select
                    aria-label="Active watchlist"
                    value={activeList.id}
                    onChange={(e) => setActiveWatchlistId(e.target.value)}
                    className="flex-1 h-7 px-2 text-xs font-medium rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
                  >
                    {watchlists.map((wl) => (
                      <option key={wl.id} value={wl.id}>
                        {wl.name} ({wl.symbols.length})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setCreating(!creating)}
                    title="New Watchlist"
                    aria-label="New Watchlist"
                    className="p-1.5 rounded border border-slate-200 dark:border-[#222B3A] text-slate-500 hover:text-blue-500"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenameText(activeList.name);
                      setRenaming(true);
                    }}
                    title="Rename Watchlist"
                    aria-label="Rename Watchlist"
                    className="p-1.5 rounded border border-slate-200 dark:border-[#222B3A] text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {watchlists.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteWatchlist(activeList.id)}
                      title="Delete Watchlist"
                      aria-label="Delete Watchlist"
                      className="p-1.5 rounded border border-slate-200 dark:border-[#222B3A] text-slate-500 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>

            {creating && (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="Watchlist name..."
                  className="flex-1 h-7 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
                />
                <button
                  type="button"
                  onClick={handleCreate}
                  className="h-7 px-2.5 text-xs font-medium rounded bg-blue-600 text-white"
                >
                  Save
                </button>
              </div>
            )}

            {/* Add Symbol */}
            <div className="flex items-center gap-1">
              <select
                aria-label="Add instrument to watchlist"
                value={addingSymbol}
                onChange={(e) => {
                  const sym = e.target.value;
                  if (sym) {
                    addSymbolToWatchlist(activeList.id, sym);
                    setAddingSymbol('');
                  }
                }}
                className="flex-1 h-7 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14] text-slate-600 dark:text-slate-300"
              >
                <option value="">+ Add instrument to watchlist...</option>
                {availableToAdd.map((inst) => (
                  <option key={inst.symbol} value={inst.symbol}>
                    {inst.symbol} · {inst.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Watchlist Items */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1A2230]">
            {activeList.symbols.map((sym, idx) => {
              const inst = getInstrument(sym);
              const q = quotes[sym];
              if (!inst) return null;
              const isSelected = sym === activeSymbol;
              const pos = (q?.changePercent ?? 0) >= 0;

              return (
                <div
                  key={sym}
                  onClick={() => openAssetChart(sym)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-blue-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-[#171E2B]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-xs text-slate-900 dark:text-slate-100">
                        {sym}
                      </span>
                      <span className="text-[10px] text-slate-400">{inst.exchange}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {inst.name}
                    </div>
                  </div>

                  {q && (
                    <Sparkline
                      values={q.sparkline ?? []}
                      positive={pos}
                      width={46}
                      height={18}
                    />
                  )}

                  <div className="text-right font-mono tabular-nums text-xs shrink-0">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {q ? formatPrice(q.price, inst.pricePrecision) : '—'}
                    </div>
                    <div
                      className={`text-[11px] ${
                        pos
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {q ? formatPercent(q.changePercent) : '—'}
                    </div>
                  </div>

                  <div
                    className="hidden group-hover:flex flex-col items-center gap-0.5 ml-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => reorderWatchlistSymbol(activeList.id, idx, idx - 1)}
                      aria-label={`Move ${sym} up`}
                      className="text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeList.symbols.length - 1}
                      onClick={() => reorderWatchlistSymbol(activeList.id, idx, idx + 1)}
                      aria-label={`Move ${sym} down`}
                      className="text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSymbolFromWatchlist(activeList.id, sym)}
                      aria-label={`Remove ${sym}`}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                {selectedInst.symbol}
              </span>
              {selectedQuote && (
                <DataQualityLabel quality={selectedQuote.dataQuality} compact />
              )}
            </div>
            <div className="text-slate-500 dark:text-slate-400 mt-0.5">
              {selectedInst.name} · {selectedInst.exchange}
            </div>
          </div>

          {selectedQuote && (
            <div className="space-y-2 border-t border-slate-200 dark:border-[#222B3A] pt-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Last Price</span>
                <span className="font-mono font-semibold">
                  {formatPrice(selectedQuote.price, selectedInst.pricePrecision)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Session Change</span>
                <span
                  className={`font-mono ${
                    selectedQuote.changePercent >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {formatSignedChange(selectedQuote.change, selectedInst.pricePrecision)} (
                  {formatPercent(selectedQuote.changePercent)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Session High</span>
                <span className="font-mono">
                  {formatPrice(selectedQuote.high, selectedInst.pricePrecision)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Session Low</span>
                <span className="font-mono">
                  {formatPrice(selectedQuote.low, selectedInst.pricePrecision)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Volume</span>
                <span className="font-mono">{formatCompactNumber(selectedQuote.volume)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">RSI(14)</span>
                <span className="font-mono">
                  {selectedQuote.rsi14 !== undefined ? selectedQuote.rsi14.toFixed(1) : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SMA(50)</span>
                <span className="font-mono">
                  {selectedQuote.sma50 !== undefined
                    ? formatPrice(selectedQuote.sma50, selectedInst.pricePrecision)
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SMA(200)</span>
                <span className="font-mono">
                  {selectedQuote.sma200 !== undefined
                    ? formatPrice(selectedQuote.sma200, selectedInst.pricePrecision)
                    : '—'}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => openAssetDetails(selectedInst.symbol)}
            className="w-full h-8 text-xs font-medium rounded border border-slate-200 dark:border-[#222B3A] hover:bg-slate-50 dark:hover:bg-[#171E2B]"
          >
            Open Full Asset Profile
          </button>
        </div>
      )}
    </aside>
  );
}
