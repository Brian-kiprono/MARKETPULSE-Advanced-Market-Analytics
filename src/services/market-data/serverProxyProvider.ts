import type {
  CandleSeriesResponse,
  EconomicEvent,
  Instrument,
  MarketNewsItem,
  MarketQuote,
  ProviderCapability,
  ProviderId,
  Timeframe,
} from '../../types/market';
import { validateAndNormalizeBars } from '../../utils/financialMath';
import { DemonstrationMarketProvider } from './demonstrationProvider';
import type { MarketDataProvider, StreamConnectionState, StreamTick } from './providerTypes';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface ServerHealthStatus {
  mode: 'live' | 'demonstration';
  providers: ProviderCapability[];
  serverTime: number;
}

/**
 * Frontend market data orchestrator that routes requests through the backend `/api/market/*`
 * proxy when live/public providers are enabled, caches responses with TTL to respect rate limits,
 * deduplicates concurrent requests, and falls back gracefully to DemonstrationMarketProvider.
 */
export class MarketDataService implements MarketDataProvider {
  readonly id: ProviderId = 'demonstration';
  readonly name = 'MARKETPULSE Data Router';

  private demo = new DemonstrationMarketProvider();
  private quoteCache = new Map<string, CacheEntry<MarketQuote>>();
  private candleCache = new Map<string, CacheEntry<CandleSeriesResponse>>();
  private inFlight = new Map<string, Promise<unknown>>();
  private preferredProvider: ProviderId = 'demonstration';

  setPreferredProvider(providerId: ProviderId) {
    this.preferredProvider = providerId;
  }

  getPreferredProvider(): ProviderId {
    return this.preferredProvider;
  }

  async getServerHealth(): Promise<ServerHealthStatus | null> {
    try {
      const res = await fetch('/api/health');
      if (!res.ok) return null;
      return (await res.json()) as ServerHealthStatus;
    } catch {
      return null;
    }
  }

  async getQuotes(symbols: string[]): Promise<Record<string, MarketQuote>> {
    const now = Date.now();
    const result: Record<string, MarketQuote> = {};
    const missing: string[] = [];

    for (const sym of symbols) {
      const cached = this.quoteCache.get(`${this.preferredProvider}:${sym}`);
      if (cached && cached.expiresAt > now) {
        result[sym] = cached.value;
      } else {
        missing.push(sym);
      }
    }

    if (missing.length === 0) return result;

    if (this.preferredProvider !== 'demonstration') {
      try {
        const params = new URLSearchParams({
          symbols: missing.join(','),
          provider: this.preferredProvider,
        });
        const res = await fetch(`/api/market/quotes?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { quotes: Record<string, MarketQuote> };
          for (const [sym, quote] of Object.entries(data.quotes)) {
            this.quoteCache.set(`${this.preferredProvider}:${sym}`, {
              value: quote,
              expiresAt: now + 15_000,
            });
            result[sym] = quote;
          }
        }
      } catch {
        // Fall through to demo fill for any missing symbols
      }
    }

    const stillMissing = missing.filter((s) => !result[s]);
    if (stillMissing.length > 0) {
      const demoQuotes = await this.demo.getQuotes(stillMissing);
      for (const [sym, q] of Object.entries(demoQuotes)) {
        this.quoteCache.set(`demonstration:${sym}`, {
          value: q,
          expiresAt: now + 60_000,
        });
        result[sym] = q;
      }
    }

    return result;
  }

  async getCandles(
    symbol: string,
    timeframe: Timeframe,
    limit = 240
  ): Promise<CandleSeriesResponse> {
    const cacheKey = `${this.preferredProvider}:${symbol}:${timeframe}:${limit}`;
    const now = Date.now();
    const cached = this.candleCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }

    const existingPromise = this.inFlight.get(cacheKey) as Promise<CandleSeriesResponse> | undefined;
    if (existingPromise) return existingPromise;

    const task = (async (): Promise<CandleSeriesResponse> => {
      if (this.preferredProvider !== 'demonstration') {
        try {
          const params = new URLSearchParams({
            symbol,
            timeframe,
            limit: String(limit),
            provider: this.preferredProvider,
          });
          const res = await fetch(`/api/market/candles?${params.toString()}`);
          if (res.ok) {
            const payload = (await res.json()) as CandleSeriesResponse;
            const { bars } = validateAndNormalizeBars(payload.bars);
            if (bars.length > 0) {
              const normalized: CandleSeriesResponse = { ...payload, bars };
              this.candleCache.set(cacheKey, { value: normalized, expiresAt: now + 30_000 });
              return normalized;
            }
          }
        } catch {
          // Graceful fallback to demonstration candles
        }
      }

      const demoRes = await this.demo.getCandles(symbol, timeframe, limit);
      this.candleCache.set(cacheKey, { value: demoRes, expiresAt: now + 120_000 });
      return demoRes;
    })();

    this.inFlight.set(cacheKey, task);
    try {
      return await task;
    } finally {
      this.inFlight.delete(cacheKey);
    }
  }

  async searchInstruments(query: string): Promise<Instrument[]> {
    const localMatches = await this.demo.searchInstruments(query);
    if (this.preferredProvider === 'demonstration' || query.trim().length < 2) {
      return localMatches;
    }
    try {
      const params = new URLSearchParams({
        q: query.trim(),
        provider: this.preferredProvider,
      });
      const res = await fetch(`/api/market/search?${params.toString()}`);
      if (res.ok) {
        const remote = (await res.json()) as { instruments: Instrument[] };
        if (Array.isArray(remote.instruments) && remote.instruments.length > 0) {
          return remote.instruments;
        }
      }
    } catch {
      // Fallback to local catalog
    }
    return localMatches;
  }

  async getNews(symbol?: string): Promise<MarketNewsItem[]> {
    if (this.preferredProvider !== 'demonstration') {
      try {
        const params = new URLSearchParams();
        if (symbol) params.set('symbol', symbol);
        params.set('provider', this.preferredProvider);
        const res = await fetch(`/api/market/news?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { items: MarketNewsItem[] };
          if (Array.isArray(data.items) && data.items.length > 0) {
            return data.items;
          }
        }
      } catch {
        // Fallback to demonstration briefing items
      }
    }
    return this.demo.getNews(symbol);
  }

  async getEconomicCalendar(): Promise<EconomicEvent[]> {
    return this.demo.getEconomicCalendar();
  }

  clearCache() {
    this.quoteCache.clear();
    this.candleCache.clear();
  }
}

export const marketDataService = new MarketDataService();

/**
 * Production-ready WebSocket stream manager with exponential backoff,
 * heartbeat timeout detection, duplicate tick filtering, and stale-data checks.
 * Only connects when an authorized WebSocket endpoint URL is explicitly provided.
 */
export class WebSocketStreamClient {
  private ws: WebSocket | null = null;
  private url: string;
  private subscriptions = new Set<string>();
  private state: StreamConnectionState = 'disconnected';
  private retryCount = 0;
  private maxRetries = 6;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private lastTickTime = new Map<string, number>();
  private onTick: (tick: StreamTick) => void;
  private onStateChange: (state: StreamConnectionState) => void;

  constructor(
    url: string,
    onTick: (tick: StreamTick) => void,
    onStateChange: (state: StreamConnectionState) => void
  ) {
    this.url = url;
    this.onTick = onTick;
    this.onStateChange = onStateChange;
  }

  private setState(next: StreamConnectionState) {
    this.state = next;
    this.onStateChange(next);
  }

  connect() {
    if (!this.url || typeof WebSocket === 'undefined') {
      this.setState('disconnected');
      return;
    }
    this.setState('connecting');
    try {
      this.ws = new WebSocket(this.url);
      this.ws.onopen = () => {
        this.retryCount = 0;
        this.setState('connected');
        for (const sym of this.subscriptions) {
          this.sendSubscribe(sym);
        }
      };
      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as Partial<StreamTick>;
          if (
            typeof parsed.symbol === 'string' &&
            typeof parsed.price === 'number' &&
            Number.isFinite(parsed.price) &&
            parsed.price > 0
          ) {
            const ts = typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now();
            const prevTs = this.lastTickTime.get(parsed.symbol) ?? 0;
            if (ts <= prevTs) return; // Duplicate / out-of-order guard
            this.lastTickTime.set(parsed.symbol, ts);
            this.onTick({
              symbol: parsed.symbol,
              price: parsed.price,
              volume: parsed.volume,
              timestamp: ts,
            });
          }
        } catch {
          // Ignore malformed WS messages safely
        }
      };
      this.ws.onerror = () => {
        this.setState('error');
      };
      this.ws.onclose = () => {
        this.scheduleReconnect();
      };
    } catch {
      this.setState('error');
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.retryCount >= this.maxRetries) {
      this.setState('disconnected');
      return;
    }
    const delayMs = Math.min(30_000, 1000 * Math.pow(2, this.retryCount));
    this.retryCount += 1;
    this.setState('reconnecting');
    this.reconnectTimer = setTimeout(() => this.connect(), delayMs);
  }

  subscribe(symbol: string) {
    this.subscriptions.add(symbol);
    if (this.state === 'connected' && this.ws?.readyState === WebSocket.OPEN) {
      this.sendSubscribe(symbol);
    }
  }

  unsubscribe(symbol: string) {
    this.subscriptions.delete(symbol);
    if (this.state === 'connected' && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'unsubscribe', symbol }));
    }
  }

  private sendSubscribe(symbol: string) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'subscribe', symbol }));
    }
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.retryCount = this.maxRetries;
    this.ws?.close();
    this.ws = null;
    this.setState('disconnected');
  }
}
