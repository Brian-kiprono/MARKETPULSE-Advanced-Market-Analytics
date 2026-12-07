import { INSTRUMENTS, getInstrument } from '../../config/instruments';
import type {
  CandleSeriesResponse,
  EconomicEvent,
  Instrument,
  MarketNewsItem,
  MarketQuote,
  OHLCVBar,
  Timeframe,
} from '../../types/market';
import {
  calculatePercentChange,
  roundToPrecision,
  timeframeToSeconds,
  validateAndNormalizeBars,
} from '../../utils/financialMath';
import { calculateRSIValues, calculateSMAValues } from '../../utils/indicators';
import type { MarketDataProvider } from './providerTypes';

/**
 * Deterministic hash-based PRNG (Mulberry32) so demonstration data is consistent
 * across reloads for the same symbol/timeframe rather than jumping erratically.
 */
function createSeededRandom(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateDemoBars(symbol: string, timeframe: Timeframe, count = 240): OHLCVBar[] {
  const inst = getInstrument(symbol);
  const basePrice = inst?.basePrice ?? 100;
  const precision = inst?.pricePrecision ?? 2;
  const stepSec = timeframeToSeconds(timeframe);

  // Align anchor to a deterministic recent UTC boundary so bars remain stable
  const anchorSec = Math.floor(Date.UTC(2026, 11, 7, 12, 0, 0) / 1000);
  const startSec = anchorSec - count * stepSec;

  const rand = createSeededRandom(`${symbol}:${timeframe}`);
  const volProfile =
    inst?.assetClass === 'crypto'
      ? 0.018
      : inst?.assetClass === 'forex'
      ? 0.0032
      : inst?.assetClass === 'index'
      ? 0.0065
      : 0.011;

  // Scale volatility modestly by square-root of timeframe relative to 1D
  const tfScale = Math.sqrt(Math.max(stepSec, 60) / 86400);
  const barSigma = Math.max(0.0012, volProfile * tfScale);

  const rawBars: OHLCVBar[] = [];
  // Start slightly offset so price drifts toward basePrice
  let price = basePrice * (0.88 + rand() * 0.14);
  let regimeDrift = (rand() - 0.45) * 0.0015;

  for (let i = 0; i < count; i++) {
    if (i % 28 === 0) {
      regimeDrift = (rand() - 0.46) * 0.0022;
    }
    const meanReversion = ((basePrice - price) / basePrice) * 0.03;
    const shock = (rand() + rand() + rand() - 1.5) * 0.9 * barSigma;
    const ret = regimeDrift + meanReversion + shock;

    const open = price;
    const close = Math.max(basePrice * 0.25, open * (1 + ret));
    const wickUp = Math.abs((rand() * 0.9 + 0.1) * barSigma * open);
    const wickDown = Math.abs((rand() * 0.9 + 0.1) * barSigma * open);
    const high = Math.max(open, close) + wickUp;
    const low = Math.max(basePrice * 0.1, Math.min(open, close) - wickDown);

    const baseVol =
      inst?.assetClass === 'crypto'
        ? 45000
        : inst?.assetClass === 'forex'
        ? 120000
        : 2400000;
    const volBurst = 0.6 + rand() * 1.4 + Math.abs(ret / barSigma) * 0.7;
    const volume = Math.round(baseVol * volBurst * Math.max(0.25, tfScale));

    rawBars.push({
      time: startSec + i * stepSec,
      open: roundToPrecision(open, precision),
      high: roundToPrecision(high, precision),
      low: roundToPrecision(low, precision),
      close: roundToPrecision(close, precision),
      volume,
    });

    price = close;
  }

  return validateAndNormalizeBars(rawBars).bars;
}

const DEMO_REFERENCE_NEWS: MarketNewsItem[] = [
  {
    id: 'demo-news-1',
    headline: 'Sample Briefing: Semiconductor Capital Expenditure Outlook Ahead of Q1 Earnings',
    summary:
      'Demonstration article illustrating how MARKETPULSE displays multi-asset news items, symbol associations, and source attribution when a live news provider such as Finnhub is connected.',
    source: 'MARKETPULSE Sample Feed',
    url: 'https://example.org/marketpulse-demo-news-1',
    publishedAt: Date.UTC(2026, 11, 7, 10, 30, 0),
    symbols: ['NVDA', 'MSFT', 'QQQ'],
    assetClass: 'stock',
    category: 'Equities & Tech',
    dataQuality: 'demonstration',
  },
  {
    id: 'demo-news-2',
    headline: 'Sample Briefing: Treasury Yield Curve Dynamics and Dollar Liquidity Conditions',
    summary:
      'Simulated macroeconomic commentary demonstrating fixed-income and FX cross-asset tagging in Demonstration Mode.',
    source: 'MARKETPULSE Sample Feed',
    url: 'https://example.org/marketpulse-demo-news-2',
    publishedAt: Date.UTC(2026, 11, 7, 9, 15, 0),
    symbols: ['TLT', 'EUR/USD', 'USD/JPY', 'SPX'],
    assetClass: 'forex',
    category: 'Macro & Rates',
    dataQuality: 'demonstration',
  },
  {
    id: 'demo-news-3',
    headline: 'Sample Briefing: Digital Asset Spot Market Depth & Layer-1 Settlement Activity',
    summary:
      'Demonstration digest showing how cryptocurrency market updates appear alongside CoinGecko or Finnhub integrations.',
    source: 'MARKETPULSE Sample Feed',
    url: 'https://example.org/marketpulse-demo-news-3',
    publishedAt: Date.UTC(2026, 11, 7, 8, 0, 0),
    symbols: ['BTC/USD', 'ETH/USD', 'SOL/USD'],
    assetClass: 'crypto',
    category: 'Digital Assets',
    dataQuality: 'demonstration',
  },
  {
    id: 'demo-news-4',
    headline: 'Sample Briefing: Precious Metals & Crude Energy Inventory Watch',
    summary:
      'Demonstration commodity briefing highlighting Gold, Silver, and WTI crude price sensitivities.',
    source: 'MARKETPULSE Sample Feed',
    url: 'https://example.org/marketpulse-demo-news-4',
    publishedAt: Date.UTC(2026, 11, 6, 18, 45, 0),
    symbols: ['XAU/USD', 'XAG/USD', 'WTI', 'GLD', 'XOM'],
    assetClass: 'commodity',
    category: 'Commodities',
    dataQuality: 'demonstration',
  },
];

const DEMO_ECONOMIC_EVENTS: EconomicEvent[] = [
  {
    id: 'demo-econ-1',
    title: 'Sample Release: US Consumer Price Index (CPI YoY)',
    country: 'United States',
    currency: 'USD',
    scheduledAt: Date.UTC(2026, 11, 10, 13, 30, 0),
    importance: 'high',
    category: 'Inflation',
    previous: '2.6%',
    forecast: '2.7%',
    dataQuality: 'demonstration',
  },
  {
    id: 'demo-econ-2',
    title: 'Sample Release: European Central Bank Policy Rate Decision',
    country: 'Euro Area',
    currency: 'EUR',
    scheduledAt: Date.UTC(2026, 11, 12, 13, 15, 0),
    importance: 'high',
    category: 'Central Bank',
    previous: '3.25%',
    forecast: '3.00%',
    dataQuality: 'demonstration',
  },
  {
    id: 'demo-econ-3',
    title: 'Sample Release: US Initial Jobless Claims',
    country: 'United States',
    currency: 'USD',
    scheduledAt: Date.UTC(2026, 11, 12, 13, 30, 0),
    importance: 'medium',
    category: 'Labor Market',
    previous: '224K',
    forecast: '220K',
    dataQuality: 'demonstration',
  },
  {
    id: 'demo-econ-4',
    title: 'Sample Release: UK Monthly GDP (MoM)',
    country: 'United Kingdom',
    currency: 'GBP',
    scheduledAt: Date.UTC(2026, 11, 13, 7, 0, 0),
    importance: 'medium',
    category: 'Growth',
    previous: '0.1%',
    forecast: '0.2%',
    dataQuality: 'demonstration',
  },
  {
    id: 'demo-econ-5',
    title: 'Sample Release: Japan Tankan Large Manufacturers Index',
    country: 'Japan',
    currency: 'JPY',
    scheduledAt: Date.UTC(2026, 11, 15, 23, 50, 0),
    importance: 'low',
    category: 'Sentiment',
    previous: '13',
    forecast: '14',
    dataQuality: 'demonstration',
  },
];

export class DemonstrationMarketProvider implements MarketDataProvider {
  readonly id = 'demonstration' as const;
  readonly name = 'Demonstration Engine (Simulated)';

  private candleCache = new Map<string, OHLCVBar[]>();

  private getOrBuildDailyBars(symbol: string): OHLCVBar[] {
    const key = `${symbol}:1D`;
    let bars = this.candleCache.get(key);
    if (!bars) {
      bars = generateDemoBars(symbol, '1D', 240);
      this.candleCache.set(key, bars);
    }
    return bars;
  }

  async getQuotes(symbols: string[]): Promise<Record<string, MarketQuote>> {
    const result: Record<string, MarketQuote> = {};
    for (const sym of symbols) {
      const inst = getInstrument(sym);
      if (!inst) continue;

      const bars = this.getOrBuildDailyBars(sym);
      const last = bars[bars.length - 1];
      const prev = bars[bars.length - 2] ?? last;
      const precision = inst.pricePrecision;
      const change = roundToPrecision(last.close - prev.close, precision);
      const changePercent = calculatePercentChange(last.close, prev.close);

      const closes = bars.map((b) => b.close);
      const rsiArr = calculateRSIValues(closes, 14);
      const sma50Arr = calculateSMAValues(closes, 50);
      const sma200Arr = calculateSMAValues(closes, 200);

      // Compute 14-day realized volatility annualized %
      const recentReturns: number[] = [];
      for (let i = Math.max(1, closes.length - 20); i < closes.length; i++) {
        recentReturns.push(Math.log(closes[i] / closes[i - 1]));
      }
      const mean = recentReturns.reduce((a, b) => a + b, 0) / Math.max(1, recentReturns.length);
      const variance =
        recentReturns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) /
        Math.max(1, recentReturns.length - 1);
      const volatility24h = roundToPrecision(Math.sqrt(variance) * Math.sqrt(252) * 100, 2);

      result[sym] = {
        symbol: inst.symbol,
        price: last.close,
        previousClose: prev.close,
        change,
        changePercent,
        open: last.open,
        high: last.high,
        low: last.low,
        volume: last.volume,
        marketCap: inst.marketCap,
        volatility24h,
        rsi14:
          rsiArr[rsiArr.length - 1] !== null
            ? roundToPrecision(rsiArr[rsiArr.length - 1]!, 1)
            : undefined,
        sma50:
          sma50Arr[sma50Arr.length - 1] !== null
            ? roundToPrecision(sma50Arr[sma50Arr.length - 1]!, precision)
            : undefined,
        sma200:
          sma200Arr[sma200Arr.length - 1] !== null
            ? roundToPrecision(sma200Arr[sma200Arr.length - 1]!, precision)
            : undefined,
        sparkline: closes.slice(-24),
        timestamp: last.time * 1000,
        dataQuality: 'demonstration',
        source: 'Demonstration Engine',
        currency: inst.currency,
      };
    }
    return result;
  }

  async getCandles(
    symbol: string,
    timeframe: Timeframe,
    limit = 240
  ): Promise<CandleSeriesResponse> {
    const key = `${symbol}:${timeframe}:${limit}`;
    let bars = this.candleCache.get(key);
    if (!bars) {
      bars = generateDemoBars(symbol, timeframe, limit);
      this.candleCache.set(key, bars);
    }

    return {
      symbol,
      timeframe,
      bars,
      dataQuality: 'demonstration',
      source: 'Demonstration Engine (Simulated Historical)',
      fetchedAt: Date.now(),
      note: 'Simulated OHLCV series for demonstration and analytical testing. Configure a market data provider API key on the server for live exchange data.',
    };
  }

  async searchInstruments(query: string): Promise<Instrument[]> {
    const q = query.trim().toLowerCase();
    if (!q) return INSTRUMENTS;
    return INSTRUMENTS.filter(
      (i) =>
        i.symbol.toLowerCase().includes(q) ||
        i.name.toLowerCase().includes(q) ||
        i.exchange.toLowerCase().includes(q) ||
        i.assetClass.toLowerCase().includes(q) ||
        (i.sector && i.sector.toLowerCase().includes(q))
    );
  }

  async getNews(symbol?: string): Promise<MarketNewsItem[]> {
    if (!symbol) return DEMO_REFERENCE_NEWS;
    const upper = symbol.toUpperCase();
    const filtered = DEMO_REFERENCE_NEWS.filter((n) => n.symbols.includes(upper));
    return filtered.length > 0 ? filtered : DEMO_REFERENCE_NEWS;
  }

  async getEconomicCalendar(): Promise<EconomicEvent[]> {
    return DEMO_ECONOMIC_EVENTS;
  }
}
