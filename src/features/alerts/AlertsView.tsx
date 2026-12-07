import { useState } from 'react';
import { Bell, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { INSTRUMENTS, getInstrument } from '../../config/instruments';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { AlertConditionType } from '../../types/market';
import { formatPrice, formatTimestamp } from '../../utils/financialMath';

const CONDITION_LABELS: Record<AlertConditionType, string> = {
  price_above: 'Price crosses above',
  price_below: 'Price crosses below',
  percent_change_up: 'Session gain >= %',
  percent_change_down: 'Session drop >= %',
  volume_above: 'Volume above',
  rsi_above: 'RSI(14) above',
  rsi_below: 'RSI(14) below',
};

export function AlertsView() {
  const {
    alerts,
    quotes,
    timezoneMode,
    createAlert,
    toggleAlert,
    deleteAlert,
    resetAlert,
    openAssetChart,
  } = useWorkspaceStore();

  const [symbol, setSymbol] = useState('AAPL');
  const [condition, setCondition] = useState<AlertConditionType>('price_above');
  const [threshold, setThreshold] = useState('240');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(threshold);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Threshold must be a valid positive number.');
      return;
    }
    setError(null);
    createAlert({
      symbol,
      condition,
      threshold: num,
      enabled: true,
      note: note.trim() || undefined,
    });
    setNote('');
  };

  return (
    <div className="p-4 lg:p-6 max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Price &amp; Indicator Alerts
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Local alerts evaluate actively whenever MARKETPULSE is open and quotes update. Server-side background monitoring (email/webhook) requires deploying a backend worker.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Alert Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-3 h-fit"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Configure Alert Rule
          </h2>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Instrument</label>
            <select
              value={symbol}
              onChange={(e) => {
                const sym = e.target.value;
                setSymbol(sym);
                const q = quotes[sym];
                if (q && (condition === 'price_above' || condition === 'price_below')) {
                  setThreshold(String(q.price));
                }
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
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as AlertConditionType)}
              className="w-full h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            >
              {Object.entries(CONDITION_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">
              Threshold {quotes[symbol] ? `(Last: ${formatPrice(quotes[symbol].price, getInstrument(symbol)?.pricePrecision ?? 2)})` : ''}
            </label>
            <input
              type="number"
              step="any"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Breakout confirmation..."
              className="w-full h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14]"
            />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            className="w-full h-8 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Alert
          </button>
        </form>

        {/* Active & Triggered Alerts List */}
        <div className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Configured Alerts ({alerts.length})
            </h2>
            <span className="text-[11px] text-slate-500">In-session browser evaluation</span>
          </div>

          {alerts.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <Bell className="w-6 h-6 mx-auto opacity-40" />
              <p>No price or indicator alerts configured yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#1A2230]">
              {alerts.map((al) => (
                <div
                  key={al.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAssetChart(al.symbol)}
                        className="font-mono font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-500"
                      >
                        {al.symbol}
                      </button>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {CONDITION_LABELS[al.condition]}{' '}
                        <span className="font-mono font-semibold">{al.threshold}</span>
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Created {formatTimestamp(al.createdAt, timezoneMode)}
                      {al.note ? ` · ${al.note}` : ''}
                    </div>
                    {al.triggered && al.triggeredAt && (
                      <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                        Triggered at {al.triggeredPrice} ({formatTimestamp(al.triggeredAt, timezoneMode)})
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-mono font-semibold ${
                        al.triggered
                          ? 'text-amber-600 dark:text-amber-400'
                          : al.enabled
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {al.triggered ? 'TRIGGERED' : al.enabled ? 'ACTIVE' : 'PAUSED'}
                    </span>

                    {al.triggered ? (
                      <button
                        type="button"
                        onClick={() => resetAlert(al.id)}
                        title="Re-arm alert"
                        className="p-1.5 rounded border border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171E2B]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleAlert(al.id)}
                        className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-[#222B3A] hover:bg-slate-100 dark:hover:bg-[#171E2B]"
                      >
                        {al.enabled ? 'Pause' : 'Enable'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteAlert(al.id)}
                      aria-label="Delete alert"
                      className="p-1.5 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
