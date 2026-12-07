import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { INSTRUMENTS, PROVIDER_CAPABILITY_MATRIX, getInstrument } from './src/config/instruments';
import type {
  CandleSeriesResponse,
  MarketNewsItem,
  MarketQuote,
  OHLCVBar,
  ProviderCapability,
  ProviderId,
  Timeframe,
} from './src/types/market';
import {
  calculatePercentChange,
  roundToPrecision,
  validateAndNormalizeBars,
} from './src/utils/financialMath';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Server-side in-memory TTL cache to protect provider rate limits
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}
const serverCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = serverCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    serverCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number) {
  serverCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// Simple per-IP sliding window rate limiter for /api/* routes
const rateHits = new Map<string, { count: number; resetAt: number }>();
function apiRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = req.ip || 'local';
  const now = Date.now();
  const bucket = rateHits.get(ip);
  if (!bucket || bucket.resetAt < now) {
    rateHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (bucket.count >= 120) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please retry shortly.' });
  }
  bucket.count += 1;
  return next();
}

function getProviderCapabilities(): ProviderCapability[] {
  const hasTwelveData = Boolean(process.env.TWELVE_DATA_API_KEY?.trim());
  const hasFinnhub = Boolean(process.env.FINNHUB_API_KEY?.trim());
  const hasAlphaVantage = Boolean(process.env.ALPHA_VANTAGE_API_KEY?.trim());
  const hasCoinGecko =
    Boolean(process.env.COINGECKO_API_KEY?.trim()) ||
    process.env.ENABLE_PUBLIC_COINGECKO === 'true';

  return PROVIDER_CAPABILITY_MATRIX.map((cap) => {
    let configured = false;
    if (cap.id === 'demonstration') configured = true;
    else if (cap.id === 'twelvedata') configured = hasTwelveData;
    else if (cap.id === 'finnhub') configured = hasFinnhub;
    else if (cap.id === 'alphavantage') configured = hasAlphaVantage;
    else if (cap.id === 'coingecko') configured = hasCoinGecko;
    return { ...cap, configured };
  });
}

const COINGECKO_IDS: Record<string, string> = {
  'BTC/USD': 'bitcoin',
  'ETH/USD': 'ethereum',
  'SOL/USD': 'solana',
  'BNB/USD': 'binancecoin',
  'XRP/USD': 'ripple',
};

function mapTimeframeToTwelveData(tf: Timeframe): string {
  const map: Record<Timeframe, string> = {
    '1m': '1min',
    '3m': '5min',
    '5m': '5min',
    '15m': '15min',
    '30m': '30min',
    '1h': '1h',
    '2h': '2h',
    '4h': '4h',
    '1D': '1day',
    '1W': '1week',
    '1M': '1month',
  };
  return map[tf];
}

function mapSymbolToTwelveData(symbol: string): string {
  // Twelve Data uses standard stock tickers and pairs like BTC/USD, EUR/USD
  return symbol;
}

async function fetchCoinGeckoQuotes(symbols: string[]): Promise<Record<string, MarketQuote>> {
  const ids = symbols
    .map((s) => COINGECKO_IDS[s])
    .filter((id): id is string => Boolean(id));
  if (ids.length === 0) return {};

  const cacheKey = `cg:quotes:${ids.sort().join(',')}`;
  const cached = getCached<Record<string, MarketQuote>>(cacheKey);
  if (cached) return cached;

  const headers: Record<string, string> = { Accept: 'application/json' };
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  if (apiKey) headers['x-cg-demo-api-key'] = apiKey;

  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(
    ids.join(',')
  )}&vs_currencies=usd&include_24hr_vol=true&include_24hr_change=true&include_market_cap=true&include_last_updated_at=true`;

  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok) {
    throw new Error(`CoinGecko HTTP ${response.status}`);
  }
  const raw = (await response.json()) as Record<
    string,
    {
      usd?: number;
      usd_24h_change?: number;
      usd_24h_vol?: number;
      usd_market_cap?: number;
      last_updated_at?: number;
    }
  >;

  const quotes: Record<string, MarketQuote> = {};
  for (const sym of symbols) {
    const cgId = COINGECKO_IDS[sym];
    const item = cgId ? raw[cgId] : undefined;
    const inst = getInstrument(sym);
    if (!item || typeof item.usd !== 'number' || !inst) continue;

    const price = roundToPrecision(item.usd, inst.pricePrecision);
    const pct = roundToPrecision(item.usd_24h_change ?? 0, 2);
    const prevClose = pct !== -100 ? roundToPrecision(price / (1 + pct / 100), inst.pricePrecision) : price;
    const change = roundToPrecision(price - prevClose, inst.pricePrecision);

    quotes[sym] = {
      symbol: sym,
      price,
      previousClose: prevClose,
      change,
      changePercent: pct,
      open: prevClose,
      high: price,
      low: price,
      volume: Math.round(item.usd_24h_vol ?? 0),
      marketCap: item.usd_market_cap,
      timestamp: (item.last_updated_at ?? Math.floor(Date.now() / 1000)) * 1000,
      dataQuality: 'live',
      source: 'CoinGecko',
      currency: 'USD',
    };
  }

  setCached(cacheKey, quotes, 30_000);
  return quotes;
}

async function fetchCoinGeckoCandles(symbol: string, timeframe: Timeframe): Promise<CandleSeriesResponse | null> {
  const cgId = COINGECKO_IDS[symbol];
  if (!cgId) return null;

  const days = timeframe === '1D' || timeframe === '1W' || timeframe === '1M' ? '90' : '7';
  const cacheKey = `cg:ohlc:${cgId}:${days}`;
  const cached = getCached<CandleSeriesResponse>(cacheKey);
  if (cached) return cached;

  const headers: Record<string, string> = { Accept: 'application/json' };
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  if (apiKey) headers['x-cg-demo-api-key'] = apiKey;

  const url = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(
    cgId
  )}/ohlc?vs_currency=usd&days=${days}`;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok) return null;

  const rows = (await response.json()) as number[][];
  const rawBars: OHLCVBar[] = rows
    .filter((r) => Array.isArray(r) && r.length >= 5)
    .map((r) => ({
      time: Math.floor(r[0] / 1000),
      open: r[1],
      high: r[2],
      low: r[3],
      close: r[4],
      volume: 0,
    }));

  const { bars } = validateAndNormalizeBars(rawBars);
  if (bars.length === 0) return null;

  const payload: CandleSeriesResponse = {
    symbol,
    timeframe,
    bars,
    dataQuality: 'live',
    source: 'CoinGecko OHLC',
    fetchedAt: Date.now(),
    note: 'Powered by CoinGecko. CoinGecko OHLC buckets are coarse-grained by range.',
  };
  setCached(cacheKey, payload, 60_000);
  return payload;
}

async function fetchTwelveDataCandles(
  symbol: string,
  timeframe: Timeframe,
  limit: number
): Promise<CandleSeriesResponse | null> {
  const apiKey = process.env.TWELVE_DATA_API_KEY?.trim();
  if (!apiKey) return null;

  const interval = mapTimeframeToTwelveData(timeframe);
  const cacheKey = `td:candles:${symbol}:${interval}:${limit}`;
  const cached = getCached<CandleSeriesResponse>(cacheKey);
  if (cached) return cached;

  const tdSymbol = mapSymbolToTwelveData(symbol);
  const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(
    tdSymbol
  )}&interval=${encodeURIComponent(interval)}&outputsize=${Math.min(
    limit,
    500
  )}&apikey=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;

  const json = (await res.json()) as {
    status?: string;
    values?: Array<{
      datetime: string;
      open: string;
      high: string;
      low: string;
      close: string;
      volume?: string;
    }>;
  };
  if (json.status === 'error' || !Array.isArray(json.values)) return null;

  const rawBars: OHLCVBar[] = json.values.map((v) => ({
    time: Math.floor(Date.parse(v.datetime.replace(' ', 'T') + 'Z') / 1000),
    open: Number(v.open),
    high: Number(v.high),
    low: Number(v.low),
    close: Number(v.close),
    volume: v.volume ? Number(v.volume) : 0,
  }));

  const { bars } = validateAndNormalizeBars(rawBars);
  if (bars.length === 0) return null;

  const payload: CandleSeriesResponse = {
    symbol,
    timeframe,
    bars,
    dataQuality: 'live',
    source: 'Twelve Data',
    fetchedAt: Date.now(),
  };
  setCached(cacheKey, payload, 45_000);
  return payload;
}

async function fetchFinnhubQuotes(symbols: string[]): Promise<Record<string, MarketQuote>> {
  const apiKey = process.env.FINNHUB_API_KEY?.trim();
  if (!apiKey) return {};

  const out: Record<string, MarketQuote> = {};
  for (const sym of symbols.slice(0, 10)) {
    const inst = getInstrument(sym);
    if (!inst || inst.assetClass !== 'stock') continue;

    const cacheKey = `fh:quote:${sym}`;
    const cached = getCached<MarketQuote>(cacheKey);
    if (cached) {
      out[sym] = cached;
      continue;
    }

    const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(
      sym
    )}&token=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) continue;

    const q = (await res.json()) as {
      c?: number;
      d?: number;
      dp?: number;
      h?: number;
      l?: number;
      o?: number;
      pc?: number;
      t?: number;
    };
    if (typeof q.c !== 'number' || q.c <= 0) continue;

    const quote: MarketQuote = {
      symbol: sym,
      price: roundToPrecision(q.c, inst.pricePrecision),
      previousClose: roundToPrecision(q.pc ?? q.c, inst.pricePrecision),
      change: roundToPrecision(q.d ?? 0, inst.pricePrecision),
      changePercent: roundToPrecision(
        q.dp ?? calculatePercentChange(q.c, q.pc ?? q.c),
        2
      ),
      open: roundToPrecision(q.o ?? q.c, inst.pricePrecision),
      high: roundToPrecision(q.h ?? q.c, inst.pricePrecision),
      low: roundToPrecision(q.l ?? q.c, inst.pricePrecision),
      volume: 0,
      timestamp: (q.t ?? Math.floor(Date.now() / 1000)) * 1000,
      dataQuality: 'live',
      source: 'Finnhub',
      currency: inst.currency,
    };
    setCached(cacheKey, quote, 20_000);
    out[sym] = quote;
  }
  return out;
}

async function fetchFinnhubNews(symbol?: string): Promise<MarketNewsItem[]> {
  const apiKey = process.env.FINNHUB_API_KEY?.trim();
  if (!apiKey) return [];

  const cacheKey = `fh:news:${symbol || 'general'}`;
  const cached = getCached<MarketNewsItem[]>(cacheKey);
  if (cached) return cached;

  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10);
  const url = symbol
    ? `https://finnhub.io/api/v1/company-news?symbol=${encodeURIComponent(
        symbol
      )}&from=${weekAgo}&to=${today}&token=${encodeURIComponent(apiKey)}`
    : `https://finnhub.io/api/v1/news?category=general&token=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!res.ok) return [];

  const raw = (await res.json()) as Array<{
    id?: number;
    headline?: string;
    summary?: string;
    source?: string;
    url?: string;
    datetime?: number;
    category?: string;
  }>;

  const items: MarketNewsItem[] = raw
    .filter((r) => r.headline && r.url && /^https?:\/\//i.test(r.url))
    .slice(0, 20)
    .map((r, idx) => ({
      id: `fh-${r.id ?? idx}`,
      headline: r.headline!,
      summary: r.summary || '',
      source: r.source || 'Finnhub',
      url: r.url!,
      publishedAt: (r.datetime ?? Math.floor(Date.now() / 1000)) * 1000,
      symbols: symbol ? [symbol] : [],
      assetClass: 'macro',
      category: r.category || 'Market News',
      dataQuality: 'live',
    }));

  setCached(cacheKey, items, 120_000);
  return items;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use('/api', apiRateLimiter);

  // Health & configured provider capability matrix (no secrets exposed)
  app.get('/api/health', (_req, res) => {
    const providers = getProviderCapabilities();
    const hasLiveProvider = providers.some((p) => p.id !== 'demonstration' && p.configured);
    res.json({
      mode: hasLiveProvider ? 'live' : 'demonstration',
      providers,
      serverTime: Date.now(),
    });
  });

  const quotesQuerySchema = z.object({
    symbols: z.string().min(1).max(400),
    provider: z
      .enum(['demonstration', 'coingecko', 'twelvedata', 'finnhub', 'alphavantage'])
      .optional(),
  });

  app.get('/api/market/quotes', async (req, res) => {
    const parsed = quotesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid query parameters' });
    }
    const symbols = parsed.data.symbols
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 30);

    const provider: ProviderId = parsed.data.provider ?? 'demonstration';
    try {
      let quotes: Record<string, MarketQuote> = {};
      if (provider === 'coingecko') {
        quotes = await fetchCoinGeckoQuotes(symbols);
      } else if (provider === 'finnhub') {
        quotes = await fetchFinnhubQuotes(symbols);
      }
      return res.json({ quotes, provider });
    } catch (err) {
      return res.status(502).json({
        error: 'Upstream provider unavailable',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  const candlesQuerySchema = z.object({
    symbol: z.string().min(1).max(20),
    timeframe: z.enum(['1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '1D', '1W', '1M']),
    limit: z.coerce.number().int().min(10).max(500).default(240),
    provider: z
      .enum(['demonstration', 'coingecko', 'twelvedata', 'finnhub', 'alphavantage'])
      .optional(),
  });

  app.get('/api/market/candles', async (req, res) => {
    const parsed = candlesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid candle query parameters' });
    }
    const { symbol, timeframe, limit, provider } = parsed.data;
    const upperSym = symbol.toUpperCase();

    try {
      let result: CandleSeriesResponse | null = null;
      if (provider === 'twelvedata') {
        result = await fetchTwelveDataCandles(upperSym, timeframe, limit);
      } else if (provider === 'coingecko') {
        result = await fetchCoinGeckoCandles(upperSym, timeframe);
      }
      if (!result) {
        return res.status(404).json({ error: 'No live candle series returned for symbol/provider' });
      }
      return res.json(result);
    } catch (err) {
      return res.status(502).json({
        error: 'Upstream candle request failed',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  const searchQuerySchema = z.object({
    q: z.string().min(1).max(64),
    provider: z.string().optional(),
  });

  app.get('/api/market/search', (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid search query' });
    }
    const q = parsed.data.q.trim().toLowerCase();
    const matches = INSTRUMENTS.filter(
      (i) =>
        i.symbol.toLowerCase().includes(q) ||
        i.name.toLowerCase().includes(q) ||
        i.exchange.toLowerCase().includes(q)
    ).slice(0, 20);
    return res.json({ instruments: matches });
  });

  app.get('/api/market/news', async (req, res) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol.toUpperCase() : undefined;
    try {
      const items = await fetchFinnhubNews(symbol);
      return res.json({ items });
    } catch {
      return res.json({ items: [] });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MARKETPULSE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MARKETPULSE server:', err);
  process.exit(1);
});
