import { describe, expect, it } from 'vitest';
import { DemonstrationMarketProvider } from '../src/services/market-data/demonstrationProvider';
import { migrateWorkspaceData, SCHEMA_VERSION } from '../src/services/storage/storageAdapter';

describe('Market Data Provider & Storage Adapter', () => {
  it('returns strictly ordered OHLCV bars labelled as demonstration data', async () => {
    const provider = new DemonstrationMarketProvider();
    const res = await provider.getCandles('AAPL', '1D', 120);

    expect(res.dataQuality).toBe('demonstration');
    expect(res.bars.length).toBe(120);

    for (let i = 0; i < res.bars.length; i++) {
      const b = res.bars[i];
      expect(b.high).toBeGreaterThanOrEqual(Math.max(b.open, b.close));
      expect(b.low).toBeLessThanOrEqual(Math.min(b.open, b.close));
      if (i > 0) {
        expect(b.time).toBeGreaterThan(res.bars[i - 1].time);
      }
    }
  });

  it('fetches quotes, search results, news, and calendar events cleanly', async () => {
    const provider = new DemonstrationMarketProvider();
    const quotes = await provider.getQuotes(['AAPL', 'BTC/USD', 'EUR/USD']);
    expect(Object.keys(quotes)).toEqual(['AAPL', 'BTC/USD', 'EUR/USD']);
    expect(quotes['BTC/USD'].dataQuality).toBe('demonstration');

    const matches = await provider.searchInstruments('bitcoin');
    expect(matches.some((m) => m.symbol === 'BTC/USD')).toBe(true);

    const news = await provider.getNews();
    expect(news.length).toBeGreaterThan(0);

    const events = await provider.getEconomicCalendar();
    expect(events.length).toBeGreaterThan(0);
  });

  it('migrates persisted storage envelope cleanly', () => {
    const migrated = migrateWorkspaceData({ version: SCHEMA_VERSION, theme: 'light' });
    expect(migrated.theme).toBe('light');
  });
});
