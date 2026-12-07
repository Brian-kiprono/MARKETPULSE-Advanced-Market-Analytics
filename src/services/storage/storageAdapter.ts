import { z } from 'zod';
import type {
  ChartDrawing,
  ChartLayoutMode,
  ChartPanelConfig,
  Portfolio,
  PriceAlert,
  ProviderId,
  SavedScreenerConfig,
  ThemePreference,
  Watchlist,
} from '../../types/market';

export const SCHEMA_VERSION = 1;

export interface PersistedWorkspaceData {
  version: number;
  theme: ThemePreference;
  timezoneMode: 'local' | 'utc';
  preferredProvider: ProviderId;
  activeSymbol: string;
  layoutMode: ChartLayoutMode;
  syncCrosshair: boolean;
  syncTimeframe: boolean;
  panels: ChartPanelConfig[];
  watchlists: Watchlist[];
  activeWatchlistId: string;
  drawings: ChartDrawing[];
  alerts: PriceAlert[];
  portfolios: Portfolio[];
  activePortfolioId: string;
  savedScreeners: SavedScreenerConfig[];
  recentSearches: string[];
  onboardingDismissed: boolean;
}

const persistedEnvelopeSchema = z.object({
  version: z.number().int().positive(),
});

export interface StorageAdapter {
  readonly kind: 'local' | 'remote';
  load(): Promise<Partial<PersistedWorkspaceData> | null>;
  save(data: PersistedWorkspaceData): Promise<{ ok: boolean; error?: string }>;
  clear(): Promise<void>;
}

const STORAGE_KEY = 'marketpulse_workspace_v1';

/**
 * Local browser storage adapter for non-sensitive workspace preferences,
 * watchlists, chart layouts, drawings, and local portfolio tracking.
 * NOTE: Never store API secrets or sensitive credentials here.
 */
export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'local' as const;

  async load(): Promise<Partial<PersistedWorkspaceData> | null> {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      const env = persistedEnvelopeSchema.safeParse(parsed);
      if (!env.success) return null;
      return migrateWorkspaceData(parsed as Record<string, unknown>);
    } catch {
      return null;
    }
  }

  async save(data: PersistedWorkspaceData): Promise<{ ok: boolean; error?: string }> {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Browser storage unavailable' };
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to write local workspace',
      };
    }
  }

  async clear(): Promise<void> {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }
}

export function migrateWorkspaceData(
  raw: Record<string, unknown>
): Partial<PersistedWorkspaceData> {
  const version = typeof raw.version === 'number' ? raw.version : 1;
  // Future schema migrations go here (e.g. if (version < 2) { ... })
  if (version <= SCHEMA_VERSION) {
    return raw as Partial<PersistedWorkspaceData>;
  }
  return raw as Partial<PersistedWorkspaceData>;
}

/**
 * Future backend synchronization adapter interface (e.g., Supabase / PostgreSQL).
 * Designed so cloud sync can be dropped in without changing feature components.
 */
export class RemoteSyncAdapter implements StorageAdapter {
  readonly kind = 'remote' as const;
  private endpoint: string;

  constructor(endpoint = '/api/workspace') {
    this.endpoint = endpoint;
  }

  async load(): Promise<Partial<PersistedWorkspaceData> | null> {
    try {
      const res = await fetch(this.endpoint, { credentials: 'include' });
      if (!res.ok) return null;
      return (await res.json()) as Partial<PersistedWorkspaceData>;
    } catch {
      return null;
    }
  }

  async save(data: PersistedWorkspaceData): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(this.endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Remote sync unavailable',
      };
    }
  }

  async clear(): Promise<void> {
    // Handled server-side when authenticated
  }
}

export const defaultStorageAdapter: StorageAdapter = new LocalStorageAdapter();
