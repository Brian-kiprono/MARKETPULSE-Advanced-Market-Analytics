import { RefreshCw, ShieldCheck } from 'lucide-react';
import { PROVIDER_CAPABILITY_MATRIX } from '../../config/instruments';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { ProviderId, ThemePreference } from '../../types/market';

export function SettingsView() {
  const {
    theme,
    timezoneMode,
    preferredProvider,
    serverHealth,
    setTheme,
    setTimezoneMode,
    setPreferredProvider,
    refreshServerHealth,
  } = useWorkspaceStore();

  const capabilities =
    serverHealth?.providers ??
    PROVIDER_CAPABILITY_MATRIX.map((p) => ({
      ...p,
      configured: p.id === 'demonstration',
    }));

  return (
    <div className="p-4 lg:p-6 max-w-[1200px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Workspace Settings &amp; Data Providers
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure appearance, timestamp display, and inspect server-side market data provider integrations.
        </p>
      </div>

      {/* Appearance & Timezone */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Interface Theme
          </h2>
          <div className="flex items-center gap-1 p-1 rounded bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-[#222B3A] w-fit">
            {(['dark', 'light', 'system'] as ThemePreference[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setTheme(opt)}
                className={`px-3 py-1.5 text-xs font-medium rounded capitalize ${
                  theme === opt
                    ? 'bg-white dark:bg-[#171E2B] text-slate-900 dark:text-slate-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Timestamp Display Zone
          </h2>
          <div className="flex items-center gap-1 p-1 rounded bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-[#222B3A] w-fit">
            {(
              [
                { id: 'local', label: 'Browser Local Time' },
                { id: 'utc', label: 'UTC Exchange Standard' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimezoneMode(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded ${
                  timezoneMode === opt.id
                    ? 'bg-white dark:bg-[#171E2B] text-slate-900 dark:text-slate-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Security & Key Boundary Notice */}
      <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            Server-Side API Key Security Model
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            MARKETPULSE never stores or asks for private market data API keys in browser <span className="font-mono">localStorage</span> or <span className="font-mono">VITE_*</span> frontend bundles. Provider keys (<span className="font-mono">TWELVE_DATA_API_KEY</span>, <span className="font-mono">FINNHUB_API_KEY</span>, <span className="font-mono">ALPHA_VANTAGE_API_KEY</span>, <span className="font-mono">COINGECKO_API_KEY</span>) are configured in server environment variables and proxied through <span className="font-mono">/api/market/*</span> with caching and rate limiting.
          </p>
        </div>
      </div>

      {/* Data Provider Selection & Comparison Matrix */}
      <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Market Data Provider Router
            </h2>
            <p className="text-[11px] text-slate-500">
              Active selection: <span className="font-mono font-semibold">{preferredProvider}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshServerHealth()}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded border border-slate-200 dark:border-[#222B3A] hover:bg-slate-50 dark:hover:bg-[#171E2B]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Check Server Config
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#222B3A] text-[11px] text-slate-500">
                <th className="py-2.5 px-4">Provider</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Markets</th>
                <th className="py-2.5 px-4">WebSocket</th>
                <th className="py-2.5 px-4">Free Tier &amp; Limits</th>
                <th className="py-2.5 px-4">Licensing</th>
                <th className="py-2.5 px-4 text-right">Select</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1A2230]">
              {capabilities.map((cap) => {
                const isSelected = preferredProvider === cap.id;
                return (
                  <tr key={cap.id} className="hover:bg-slate-50 dark:hover:bg-[#171E2B]">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {cap.name}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {cap.configured ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          Ready
                        </span>
                      ) : (
                        <span className="text-slate-500">Key Not Set</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 capitalize">
                      {cap.supportedMarkets.join(', ')}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {cap.hasWebSocket ? 'Supported' : 'REST Only'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-[240px]">
                      <div>{cap.freeTierSummary}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{cap.rateLimitNote}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-[200px]">
                      {cap.licenseNote}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={!cap.configured}
                        onClick={() => void setPreferredProvider(cap.id as ProviderId)}
                        className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : cap.configured
                            ? 'border border-slate-200 dark:border-[#222B3A] hover:bg-slate-100 dark:hover:bg-[#171E2B]'
                            : 'border border-slate-200 dark:border-[#222B3A] text-slate-400 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        {isSelected ? 'Active' : cap.configured ? 'Activate' : 'Unconfigured'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Backend & Auth Readiness Summary */}
      <div className="p-4 rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] space-y-2 text-xs">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Backend, Authentication &amp; Storage Readiness
        </h2>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          Your watchlists, chart layouts, drawing annotations, alert rules, and sample portfolios persist locally through a versioned <span className="font-mono">StorageAdapter</span> interface (schema v1). Authentication (<span className="font-mono">AuthAdapter</span>) and remote synchronization (<span className="font-mono">RemoteSyncAdapter</span>) are abstracted so Supabase + PostgreSQL Row-Level Security can be enabled without altering feature modules.
        </p>
      </div>
    </div>
  );
}
