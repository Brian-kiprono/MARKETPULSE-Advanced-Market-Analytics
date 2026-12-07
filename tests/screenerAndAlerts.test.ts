import { describe, expect, it } from 'vitest';
import { getInstrument } from '../src/config/instruments';
import type { MarketQuote, PriceAlert, ScreenerFilterState } from '../src/types/market';
import {
  evaluateAlertCondition,
  filterScreenerRows,
  sortScreenerRows,
  type ScreenerRow,
} from '../src/utils/screenerEngine';

function makeRow(symbol: string, patch: Partial<MarketQuote>): ScreenerRow {
  const instrument = getInstrument(symbol)!;
  const quote: MarketQuote = {
    symbol,
    price: 100,
    previousClose: 98,
    change: 2,
    changePercent: 2.04,
    open: 99,
    high: 102,
    low: 98,
    volume: 1_000_000,
    rsi14: 55,
    sma50: 95,
    sma200: 90,
    timestamp: Date.now(),
    dataQuality: 'demonstration',
    source: 'Test',
    currency: 'USD',
    ...patch,
  };
  return { instrument, quote };
}

describe('Screener Engine & Alert Evaluator', () => {
  const rows: ScreenerRow[] = [
    makeRow('AAPL', { price: 230, changePercent: 2.5, rsi14: 68, sma50: 220, sma200: 200 }),
    makeRow('BTC/USD', { price: 96000, changePercent: -1.8, rsi14: 42, sma50: 98000, sma200: 85000 }),
    makeRow('EUR/USD', { price: 1.05, changePercent: 0.2, rsi14: 48, sma50: 1.06, sma200: 1.08 }),
  ];

  const baseFilters: ScreenerFilterState = {
    search: '',
    assetClass: 'all',
    sector: 'all',
    exchange: 'all',
    maRelation: 'all',
  };

  it('filters by asset class, RSI range, and golden cross', () => {
    const cryptoOnly = filterScreenerRows(rows, { ...baseFilters, assetClass: 'crypto' });
    expect(cryptoOnly.map((r) => r.instrument.symbol)).toEqual(['BTC/USD']);

    const highRsi = filterScreenerRows(rows, { ...baseFilters, minRsi: 60 });
    expect(highRsi.map((r) => r.instrument.symbol)).toEqual(['AAPL']);

    const belowSma50 = filterScreenerRows(rows, { ...baseFilters, maRelation: 'below_sma50' });
    expect(belowSma50.map((r) => r.instrument.symbol)).toEqual(['BTC/USD', 'EUR/USD']);
  });

  it('sorts rows cleanly by price and changePercent', () => {
    const byPriceDesc = sortScreenerRows(rows, 'price', 'desc');
    expect(byPriceDesc[0].instrument.symbol).toBe('BTC/USD');

    const byChangeAsc = sortScreenerRows(rows, 'changePercent', 'asc');
    expect(byChangeAsc[0].instrument.symbol).toBe('BTC/USD');
  });

  it('evaluates alert conditions accurately', () => {
    const quote = rows[0].quote;
    const aboveAlert: PriceAlert = {
      id: 'a1',
      symbol: 'AAPL',
      condition: 'price_above',
      threshold: 225,
      enabled: true,
      triggered: false,
      createdAt: Date.now(),
    };
    expect(evaluateAlertCondition(aboveAlert, quote)).toBe(true);

    const pausedAlert: PriceAlert = { ...aboveAlert, enabled: false };
    expect(evaluateAlertCondition(pausedAlert, quote)).toBe(false);

    const rsiAlert: PriceAlert = {
      id: 'a2',
      symbol: 'AAPL',
      condition: 'rsi_above',
      threshold: 65,
      enabled: true,
      triggered: false,
      createdAt: Date.now(),
    };
    expect(evaluateAlertCondition(rsiAlert, quote)).toBe(true);
  });
});
