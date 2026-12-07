import { create } from 'zustand';
import { INSTRUMENTS } from '../config/instruments';
import {
  defaultStorageAdapter,
  SCHEMA_VERSION,
  type PersistedWorkspaceData,
} from '../services/storage/storageAdapter';
import {
  marketDataService,
  type ServerHealthStatus,
} from '../services/market-data/serverProxyProvider';
import type {
  AppNotification,
  ChartDrawing,
  ChartLayoutMode,
  ChartPanelConfig,
  ChartType,
  DrawingToolType,
  IndicatorId,
  IndicatorInstance,
  MarketQuote,
  Portfolio,
  PortfolioPosition,
  PortfolioTransaction,
  PriceAlert,
  ProviderId,
  SavedScreenerConfig,
  ThemePreference,
  Timeframe,
  Watchlist,
  WorkspaceSection,
} from '../types/market';
import { getIndicatorDefinition, validateIndicatorParams } from '../utils/indicators';
import { evaluateAlertCondition } from '../utils/screenerEngine';

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const DEFAULT_PANELS: ChartPanelConfig[] = [
  {
    panelId: 'panel-1',
    symbol: 'AAPL',
    timeframe: '1D',
    chartType: 'candlestick',
    indicators: [
      {
        instanceId: 'ind-sma-20',
        id: 'SMA',
        params: { period: 20 },
        color: '#3B82F6',
        visible: true,
      },
      {
        instanceId: 'ind-vol',
        id: 'VOLUME',
        params: { maPeriod: 20 },
        color: '#64748B',
        visible: true,
      },
      {
        instanceId: 'ind-rsi-14',
        id: 'RSI',
        params: { period: 14 },
        color: '#A855F7',
        visible: true,
      },
    ],
  },
  {
    panelId: 'panel-2',
    symbol: 'BTC/USD',
    timeframe: '1D',
    chartType: 'candlestick',
    indicators: [
      {
        instanceId: 'ind-ema-20',
        id: 'EMA',
        params: { period: 20 },
        color: '#F59E0B',
        visible: true,
      },
    ],
  },
  {
    panelId: 'panel-3',
    symbol: 'EUR/USD',
    timeframe: '4h',
    chartType: 'candlestick',
    indicators: [],
  },
  {
    panelId: 'panel-4',
    symbol: 'SPY',
    timeframe: '1D',
    chartType: 'area',
    indicators: [],
  },
];

const DEFAULT_WATCHLISTS: Watchlist[] = [
  {
    id: 'wl-core',
    name: 'Core Markets',
    symbols: ['AAPL', 'MSFT', 'NVDA', 'BTC/USD', 'ETH/USD', 'EUR/USD', 'SPX', 'XAU/USD', 'SPY'],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'wl-tech',
    name: 'US Mega-Cap Tech',
    symbols: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'QQQ'],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'wl-macro',
    name: 'FX, Commodities & Crypto',
    symbols: ['EUR/USD', 'GBP/USD', 'USD/JPY', 'XAU/USD', 'WTI', 'BTC/USD', 'SOL/USD'],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

const DEFAULT_PORTFOLIOS: Portfolio[] = [
  {
    id: 'pf-sample',
    name: 'Sample Core Allocation',
    currency: 'USD',
    createdAt: Date.now(),
    positions: [
      {
        id: 'pos-1',
        symbol: 'SPY',
        quantity: 25,
        averageCost: 562.4,
        purchaseDate: '2026-04-15',
        entrySource: 'manual',
        note: 'Core broad equity benchmark holding',
      },
      {
        id: 'pos-2',
        symbol: 'MSFT',
        quantity: 18,
        averageCost: 405.0,
        purchaseDate: '2026-05-20',
        entrySource: 'manual',
      },
      {
        id: 'pos-3',
        symbol: 'NVDA',
        quantity: 60,
        averageCost: 118.5,
        purchaseDate: '2026-06-10',
        entrySource: 'manual',
      },
      {
        id: 'pos-4',
        symbol: 'BTC/USD',
        quantity: 0.15,
        averageCost: 82500.0,
        purchaseDate: '2026-08-01',
        entrySource: 'manual',
      },
      {
        id: 'pos-5',
        symbol: 'GLD',
        quantity: 30,
        averageCost: 229.8,
        purchaseDate: '2026-07-04',
        entrySource: 'manual',
      },
    ],
    transactions: [
      {
        id: 'tx-1',
        symbol: 'SPY',
        type: 'buy',
        quantity: 25,
        price: 562.4,
        date: '2026-04-15',
        fees: 0,
        entrySource: 'manual',
      },
      {
        id: 'tx-2',
        symbol: 'MSFT',
        type: 'buy',
        quantity: 18,
        price: 405.0,
        date: '2026-05-20',
        fees: 0,
        entrySource: 'manual',
      },
    ],
  },
];

const DEFAULT_ALERTS: PriceAlert[] = [
  {
    id: 'al-1',
    symbol: 'AAPL',
    condition: 'price_above',
    threshold: 245,
    enabled: true,
    triggered: false,
    createdAt: Date.now(),
    note: 'Upper resistance watch',
  },
  {
    id: 'al-2',
    symbol: 'BTC/USD',
    condition: 'price_below',
    threshold: 90000,
    enabled: true,
    triggered: false,
    createdAt: Date.now(),
    note: 'Key psychological level',
  },
];

interface WorkspaceStore {
  initialized: boolean;
  section: WorkspaceSection;
  rightPanelOpen: boolean;
  rightPanelTab: 'watchlist' | 'details';
  mobileNavOpen: boolean;
  searchModalOpen: boolean;

  theme: ThemePreference;
  timezoneMode: 'local' | 'utc';
  preferredProvider: ProviderId;
  serverHealth: ServerHealthStatus | null;

  activeSymbol: string;
  activePanelId: string;
  layoutMode: ChartLayoutMode;
  syncCrosshair: boolean;
  syncTimeframe: boolean;
  panels: ChartPanelConfig[];

  activeDrawingTool: DrawingToolType;
  selectedDrawingId: string | null;
  drawings: ChartDrawing[];

  quotes: Record<string, MarketQuote>;
  quotesLoading: boolean;
  quotesError: string | null;

  watchlists: Watchlist[];
  activeWatchlistId: string;

  alerts: PriceAlert[];
  notifications: AppNotification[];

  portfolios: Portfolio[];
  activePortfolioId: string;

  savedScreeners: SavedScreenerConfig[];
  recentSearches: string[];
  onboardingDismissed: boolean;

  // Lifecycle & Navigation
  init: () => Promise<void>;
  setSection: (section: WorkspaceSection) => void;
  openAssetChart: (symbol: string) => void;
  openAssetDetails: (symbol: string) => void;
  setRightPanelOpen: (open: boolean) => void;
  setRightPanelTab: (tab: 'watchlist' | 'details') => void;
  setMobileNavOpen: (open: boolean) => void;
  setSearchModalOpen: (open: boolean) => void;
  dismissOnboarding: () => void;

  // Preferences & Data
  setTheme: (theme: ThemePreference) => void;
  setTimezoneMode: (mode: 'local' | 'utc') => void;
  setPreferredProvider: (provider: ProviderId) => Promise<void>;
  refreshQuotes: (symbols?: string[]) => Promise<void>;
  refreshServerHealth: () => Promise<void>;

  // Chart & Layout
  setActivePanelId: (panelId: string) => void;
  setLayoutMode: (mode: ChartLayoutMode) => void;
  setSyncCrosshair: (sync: boolean) => void;
  setSyncTimeframe: (sync: boolean) => void;
  updatePanelSymbol: (panelId: string, symbol: string) => void;
  updatePanelTimeframe: (panelId: string, timeframe: Timeframe) => void;
  updatePanelChartType: (panelId: string, chartType: ChartType) => void;
  addIndicatorToPanel: (panelId: string, id: IndicatorId) => void;
  updateIndicatorInPanel: (
    panelId: string,
    instanceId: string,
    patch: Partial<IndicatorInstance>
  ) => void;
  removeIndicatorFromPanel: (panelId: string, instanceId: string) => void;

  // Drawings
  setActiveDrawingTool: (tool: DrawingToolType) => void;
  setSelectedDrawingId: (id: string | null) => void;
  addDrawing: (drawing: Omit<ChartDrawing, 'id' | 'createdAt'>) => void;
  updateDrawing: (id: string, patch: Partial<ChartDrawing>) => void;
  deleteDrawing: (id: string) => void;
  clearDrawingsForSymbol: (symbol: string) => void;

  // Watchlists
  setActiveWatchlistId: (id: string) => void;
  createWatchlist: (name: string) => void;
  renameWatchlist: (id: string, name: string) => void;
  deleteWatchlist: (id: string) => void;
  addSymbolToWatchlist: (watchlistId: string, symbol: string) => void;
  removeSymbolFromWatchlist: (watchlistId: string, symbol: string) => void;
  reorderWatchlistSymbol: (watchlistId: string, fromIndex: number, toIndex: number) => void;

  // Alerts & Notifications
  createAlert: (alert: Omit<PriceAlert, 'id' | 'createdAt' | 'triggered'>) => void;
  toggleAlert: (id: string) => void;
  deleteAlert: (id: string) => void;
  resetAlert: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  // Portfolios
  setActivePortfolioId: (id: string) => void;
  createPortfolio: (name: string) => void;
  addPosition: (portfolioId: string, position: Omit<PortfolioPosition, 'id'>) => void;
  removePosition: (portfolioId: string, positionId: string) => void;
  addTransaction: (portfolioId: string, tx: Omit<PortfolioTransaction, 'id'>) => void;

  // Screener & Search
  saveScreenerPreset: (preset: Omit<SavedScreenerConfig, 'id' | 'createdAt'>) => void;
  deleteScreenerPreset: (id: string) => void;
  addRecentSearch: (symbol: string) => void;
}

function buildPersistPayload(state: WorkspaceStore): PersistedWorkspaceData {
  return {
    version: SCHEMA_VERSION,
    theme: state.theme,
    timezoneMode: state.timezoneMode,
    preferredProvider: state.preferredProvider,
    activeSymbol: state.activeSymbol,
    layoutMode: state.layoutMode,
    syncCrosshair: state.syncCrosshair,
    syncTimeframe: state.syncTimeframe,
    panels: state.panels,
    watchlists: state.watchlists,
    activeWatchlistId: state.activeWatchlistId,
    drawings: state.drawings,
    alerts: state.alerts,
    portfolios: state.portfolios,
    activePortfolioId: state.activePortfolioId,
    savedScreeners: state.savedScreeners,
    recentSearches: state.recentSearches,
    onboardingDismissed: state.onboardingDismissed,
  };
}

function persistState(state: WorkspaceStore) {
  void defaultStorageAdapter.save(buildPersistPayload(state));
}

export function applyThemeToDocument(theme: ThemePreference) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', isDark);
}

export const useWorkspaceStore = create<WorkspaceStore>((set, get) => ({
  initialized: false,
  section: 'overview',
  rightPanelOpen: true,
  rightPanelTab: 'watchlist',
  mobileNavOpen: false,
  searchModalOpen: false,

  theme: 'dark',
  timezoneMode: 'local',
  preferredProvider: 'demonstration',
  serverHealth: null,

  activeSymbol: 'AAPL',
  activePanelId: 'panel-1',
  layoutMode: '1x1',
  syncCrosshair: true,
  syncTimeframe: false,
  panels: DEFAULT_PANELS,

  activeDrawingTool: 'cursor',
  selectedDrawingId: null,
  drawings: [],

  quotes: {},
  quotesLoading: false,
  quotesError: null,

  watchlists: DEFAULT_WATCHLISTS,
  activeWatchlistId: DEFAULT_WATCHLISTS[0].id,

  alerts: DEFAULT_ALERTS,
  notifications: [
    {
      id: 'notif-welcome',
      title: 'Demonstration Mode Active',
      message:
        'MARKETPULSE is running on local simulated market data. Connect an API provider in Settings for live exchange feeds.',
      severity: 'info',
      createdAt: Date.now(),
      read: false,
    },
  ],

  portfolios: DEFAULT_PORTFOLIOS,
  activePortfolioId: DEFAULT_PORTFOLIOS[0].id,

  savedScreeners: [],
  recentSearches: ['AAPL', 'BTC/USD', 'EUR/USD', 'NVDA'],
  onboardingDismissed: false,

  init: async () => {
    if (get().initialized) return;
    const saved = await defaultStorageAdapter.load();
    if (saved) {
      set((prev) => ({
        theme: saved.theme ?? prev.theme,
        timezoneMode: saved.timezoneMode ?? prev.timezoneMode,
        preferredProvider: saved.preferredProvider ?? prev.preferredProvider,
        activeSymbol: saved.activeSymbol ?? prev.activeSymbol,
        layoutMode: saved.layoutMode ?? prev.layoutMode,
        syncCrosshair: saved.syncCrosshair ?? prev.syncCrosshair,
        syncTimeframe: saved.syncTimeframe ?? prev.syncTimeframe,
        panels: saved.panels?.length ? saved.panels : prev.panels,
        watchlists: saved.watchlists?.length ? saved.watchlists : prev.watchlists,
        activeWatchlistId: saved.activeWatchlistId ?? prev.activeWatchlistId,
        drawings: saved.drawings ?? prev.drawings,
        alerts: saved.alerts ?? prev.alerts,
        portfolios: saved.portfolios?.length ? saved.portfolios : prev.portfolios,
        activePortfolioId: saved.activePortfolioId ?? prev.activePortfolioId,
        savedScreeners: saved.savedScreeners ?? prev.savedScreeners,
        recentSearches: saved.recentSearches ?? prev.recentSearches,
        onboardingDismissed: saved.onboardingDismissed ?? prev.onboardingDismissed,
      }));
    }

    const currentTheme = get().theme;
    applyThemeToDocument(currentTheme);
    marketDataService.setPreferredProvider(get().preferredProvider);

    set({ initialized: true });
    await Promise.all([get().refreshServerHealth(), get().refreshQuotes()]);
  },

  setSection: (section) => set({ section, mobileNavOpen: false }),

  openAssetChart: (symbol) => {
    const upper = symbol.toUpperCase();
    const { activePanelId, panels } = get();
    const updated = panels.map((p) =>
      p.panelId === activePanelId ? { ...p, symbol: upper } : p
    );
    set({
      activeSymbol: upper,
      panels: updated,
      section: 'charts',
      mobileNavOpen: false,
    });
    get().addRecentSearch(upper);
    persistState(get());
  },

  openAssetDetails: (symbol) => {
    const upper = symbol.toUpperCase();
    set({ activeSymbol: upper, section: 'asset', mobileNavOpen: false });
    get().addRecentSearch(upper);
  },

  setRightPanelOpen: (rightPanelOpen) => set({ rightPanelOpen }),
  setRightPanelTab: (rightPanelTab) => set({ rightPanelTab }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  setSearchModalOpen: (searchModalOpen) => set({ searchModalOpen }),
  dismissOnboarding: () => {
    set({ onboardingDismissed: true });
    persistState(get());
  },

  setTheme: (theme) => {
    applyThemeToDocument(theme);
    set({ theme });
    persistState(get());
  },

  setTimezoneMode: (timezoneMode) => {
    set({ timezoneMode });
    persistState(get());
  },

  setPreferredProvider: async (preferredProvider) => {
    marketDataService.setPreferredProvider(preferredProvider);
    marketDataService.clearCache();
    set({ preferredProvider });
    persistState(get());
    await get().refreshQuotes();
  },

  refreshServerHealth: async () => {
    const health = await marketDataService.getServerHealth();
    if (health) {
      set({ serverHealth: health });
    }
  },

  refreshQuotes: async (symbols) => {
    set({ quotesLoading: true, quotesError: null });
    try {
      const targetSymbols = symbols ?? INSTRUMENTS.map((i) => i.symbol);
      const fetched = await marketDataService.getQuotes(targetSymbols);
      const mergedQuotes = { ...get().quotes, ...fetched };

      // Evaluate active price alerts against newly fetched quotes
      const currentAlerts = get().alerts;
      const newNotifications: AppNotification[] = [];
      let alertsChanged = false;

      const nextAlerts = currentAlerts.map((alert) => {
        const q = mergedQuotes[alert.symbol];
        if (!q) return alert;
        if (evaluateAlertCondition(alert, q)) {
          alertsChanged = true;
          newNotifications.push({
            id: createId('notif'),
            title: `Alert Triggered: ${alert.symbol}`,
            message: `${alert.symbol} met ${alert.condition.replace(/_/g, ' ')} threshold (${alert.threshold}) at ${q.price}.`,
            symbol: alert.symbol,
            severity: 'alert',
            createdAt: Date.now(),
            read: false,
          });
          return {
            ...alert,
            triggered: true,
            triggeredAt: Date.now(),
            triggeredPrice: q.price,
          };
        }
        return alert;
      });

      set((state) => ({
        quotes: mergedQuotes,
        quotesLoading: false,
        alerts: alertsChanged ? nextAlerts : state.alerts,
        notifications:
          newNotifications.length > 0
            ? [...newNotifications, ...state.notifications].slice(0, 50)
            : state.notifications,
      }));

      if (alertsChanged) {
        persistState(get());
      }
    } catch (err) {
      set({
        quotesLoading: false,
        quotesError: err instanceof Error ? err.message : 'Unable to fetch market quotes',
      });
    }
  },

  setActivePanelId: (activePanelId) => {
    const found = get().panels.find((p) => p.panelId === activePanelId);
    set({
      activePanelId,
      activeSymbol: found ? found.symbol : get().activeSymbol,
    });
  },

  setLayoutMode: (layoutMode) => {
    set({ layoutMode });
    persistState(get());
  },

  setSyncCrosshair: (syncCrosshair) => {
    set({ syncCrosshair });
    persistState(get());
  },

  setSyncTimeframe: (syncTimeframe) => {
    set({ syncTimeframe });
    persistState(get());
  },

  updatePanelSymbol: (panelId, symbol) => {
    const upper = symbol.toUpperCase();
    set((state) => ({
      activeSymbol: panelId === state.activePanelId ? upper : state.activeSymbol,
      panels: state.panels.map((p) => (p.panelId === panelId ? { ...p, symbol: upper } : p)),
    }));
    persistState(get());
  },

  updatePanelTimeframe: (panelId, timeframe) => {
    const sync = get().syncTimeframe;
    set((state) => ({
      panels: state.panels.map((p) =>
        sync || p.panelId === panelId ? { ...p, timeframe } : p
      ),
    }));
    persistState(get());
  },

  updatePanelChartType: (panelId, chartType) => {
    set((state) => ({
      panels: state.panels.map((p) =>
        p.panelId === panelId ? { ...p, chartType } : p
      ),
    }));
    persistState(get());
  },

  addIndicatorToPanel: (panelId, id) => {
    const def = getIndicatorDefinition(id);
    const instance: IndicatorInstance = {
      instanceId: createId('ind'),
      id,
      params: { ...def.defaultParams },
      color: def.defaultColor,
      visible: true,
    };
    set((state) => ({
      panels: state.panels.map((p) =>
        p.panelId === panelId ? { ...p, indicators: [...p.indicators, instance] } : p
      ),
    }));
    persistState(get());
  },

  updateIndicatorInPanel: (panelId, instanceId, patch) => {
    set((state) => ({
      panels: state.panels.map((p) => {
        if (p.panelId !== panelId) return p;
        return {
          ...p,
          indicators: p.indicators.map((ind) => {
            if (ind.instanceId !== instanceId) return ind;
            const nextParams = patch.params
              ? validateIndicatorParams(ind.id, patch.params)
              : ind.params;
            return { ...ind, ...patch, params: nextParams };
          }),
        };
      }),
    }));
    persistState(get());
  },

  removeIndicatorFromPanel: (panelId, instanceId) => {
    set((state) => ({
      panels: state.panels.map((p) =>
        p.panelId === panelId
          ? { ...p, indicators: p.indicators.filter((i) => i.instanceId !== instanceId) }
          : p
      ),
    }));
    persistState(get());
  },

  setActiveDrawingTool: (activeDrawingTool) => set({ activeDrawingTool }),
  setSelectedDrawingId: (selectedDrawingId) => set({ selectedDrawingId }),

  addDrawing: (drawing) => {
    const next: ChartDrawing = {
      ...drawing,
      id: createId('drw'),
      createdAt: Date.now(),
    };
    set((state) => ({
      drawings: [...state.drawings, next],
      selectedDrawingId: next.id,
      activeDrawingTool: 'cursor',
    }));
    persistState(get());
  },

  updateDrawing: (id, patch) => {
    set((state) => ({
      drawings: state.drawings.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
    persistState(get());
  },

  deleteDrawing: (id) => {
    set((state) => ({
      drawings: state.drawings.filter((d) => d.id !== id),
      selectedDrawingId: state.selectedDrawingId === id ? null : state.selectedDrawingId,
    }));
    persistState(get());
  },

  clearDrawingsForSymbol: (symbol) => {
    set((state) => ({
      drawings: state.drawings.filter((d) => d.symbol !== symbol),
      selectedDrawingId: null,
    }));
    persistState(get());
  },

  setActiveWatchlistId: (activeWatchlistId) => {
    set({ activeWatchlistId });
    persistState(get());
  },

  createWatchlist: (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const wl: Watchlist = {
      id: createId('wl'),
      name: trimmed,
      symbols: ['AAPL', 'BTC/USD'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    set((state) => ({
      watchlists: [...state.watchlists, wl],
      activeWatchlistId: wl.id,
    }));
    persistState(get());
  },

  renameWatchlist: (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    set((state) => ({
      watchlists: state.watchlists.map((w) =>
        w.id === id ? { ...w, name: trimmed, updatedAt: Date.now() } : w
      ),
    }));
    persistState(get());
  },

  deleteWatchlist: (id) => {
    set((state) => {
      if (state.watchlists.length <= 1) return state;
      const remaining = state.watchlists.filter((w) => w.id !== id);
      return {
        watchlists: remaining,
        activeWatchlistId:
          state.activeWatchlistId === id ? remaining[0].id : state.activeWatchlistId,
      };
    });
    persistState(get());
  },

  addSymbolToWatchlist: (watchlistId, symbol) => {
    const upper = symbol.toUpperCase();
    set((state) => ({
      watchlists: state.watchlists.map((w) => {
        if (w.id !== watchlistId || w.symbols.includes(upper)) return w;
        return { ...w, symbols: [...w.symbols, upper], updatedAt: Date.now() };
      }),
    }));
    persistState(get());
  },

  removeSymbolFromWatchlist: (watchlistId, symbol) => {
    set((state) => ({
      watchlists: state.watchlists.map((w) => {
        if (w.id !== watchlistId) return w;
        return {
          ...w,
          symbols: w.symbols.filter((s) => s !== symbol),
          updatedAt: Date.now(),
        };
      }),
    }));
    persistState(get());
  },

  reorderWatchlistSymbol: (watchlistId, fromIndex, toIndex) => {
    set((state) => ({
      watchlists: state.watchlists.map((w) => {
        if (w.id !== watchlistId) return w;
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= w.symbols.length ||
          toIndex >= w.symbols.length
        ) {
          return w;
        }
        const next = w.symbols.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return { ...w, symbols: next, updatedAt: Date.now() };
      }),
    }));
    persistState(get());
  },

  createAlert: (alertInput) => {
    const next: PriceAlert = {
      ...alertInput,
      id: createId('al'),
      createdAt: Date.now(),
      triggered: false,
    };
    set((state) => ({ alerts: [next, ...state.alerts] }));
    persistState(get());
  },

  toggleAlert: (id) => {
    set((state) => ({
      alerts: state.alerts.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    }));
    persistState(get());
  },

  deleteAlert: (id) => {
    set((state) => ({ alerts: state.alerts.filter((a) => a.id !== id) }));
    persistState(get());
  },

  resetAlert: (id) => {
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === id
          ? { ...a, triggered: false, triggeredAt: undefined, triggeredPrice: undefined, enabled: true }
          : a
      ),
    }));
    persistState(get());
  },

  markAllNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  clearNotifications: () => set({ notifications: [] }),

  setActivePortfolioId: (activePortfolioId) => {
    set({ activePortfolioId });
    persistState(get());
  },

  createPortfolio: (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const pf: Portfolio = {
      id: createId('pf'),
      name: trimmed,
      currency: 'USD',
      positions: [],
      transactions: [],
      createdAt: Date.now(),
    };
    set((state) => ({
      portfolios: [...state.portfolios, pf],
      activePortfolioId: pf.id,
    }));
    persistState(get());
  },

  addPosition: (portfolioId, posInput) => {
    const pos: PortfolioPosition = { ...posInput, id: createId('pos') };
    set((state) => ({
      portfolios: state.portfolios.map((pf) =>
        pf.id === portfolioId ? { ...pf, positions: [...pf.positions, pos] } : pf
      ),
    }));
    persistState(get());
  },

  removePosition: (portfolioId, positionId) => {
    set((state) => ({
      portfolios: state.portfolios.map((pf) =>
        pf.id === portfolioId
          ? { ...pf, positions: pf.positions.filter((p) => p.id !== positionId) }
          : pf
      ),
    }));
    persistState(get());
  },

  addTransaction: (portfolioId, txInput) => {
    const tx: PortfolioTransaction = { ...txInput, id: createId('tx') };
    set((state) => ({
      portfolios: state.portfolios.map((pf) =>
        pf.id === portfolioId
          ? { ...pf, transactions: [tx, ...pf.transactions] }
          : pf
      ),
    }));
    persistState(get());
  },

  saveScreenerPreset: (preset) => {
    const next: SavedScreenerConfig = {
      ...preset,
      id: createId('scr'),
      createdAt: Date.now(),
    };
    set((state) => ({ savedScreeners: [next, ...state.savedScreeners] }));
    persistState(get());
  },

  deleteScreenerPreset: (id) => {
    set((state) => ({
      savedScreeners: state.savedScreeners.filter((s) => s.id !== id),
    }));
    persistState(get());
  },

  addRecentSearch: (symbol) => {
    const upper = symbol.toUpperCase();
    set((state) => ({
      recentSearches: [upper, ...state.recentSearches.filter((s) => s !== upper)].slice(0, 8),
    }));
    persistState(get());
  },
}));
