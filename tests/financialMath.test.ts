import { describe, expect, it } from 'vitest';
import type { OHLCVBar } from '../src/types/market';
import {
  calculatePercentChange,
  computeHeikinAshi,
  computePearsonCorrelation,
  computeReturnStats,
  mergeStreamingBar,
  normalizeBarsToPercentReturn,
  roundToPrecision,
  validateAndNormalizeBars,
} from '../src/utils/financialMath';

describe('financialMath utilities', () => {
  it('rounds prices cleanly without IEEE-754 float drift', () => {
    expect(roundToPrecision(0.1 + 0.2, 2)).toBe(0.3);
    expect(roundToPrecision(1.005, 2)).toBe(1.01);
  });

  it('computes percentage change safely', () => {
    expect(calculatePercentChange(110, 100)).toBe(10);
    expect(calculatePercentChange(90, 100)).toBe(-10);
    expect(calculatePercentChange(100, 0)).toBe(0);
  });

  it('validates, deduplicates, and sorts OHLCV bars ascending', () => {
    const raw: OHLCVBar[] = [
      { time: 200, open: 10, high: 11, low: 9, close: 10.5, volume: 100 },
      { time: 100, open: 9, high: 10, low: 8, close: 9.5, volume: 50 },
      { time: 200, open: 10, high: 12, low: 9, close: 11, volume: 150 }, // duplicate timestamp
      { time: -5, open: 10, high: 11, low: 9, close: 10, volume: 10 }, // invalid time
      { time: 300, open: 0, high: 11, low: 9, close: 10, volume: 10 }, // invalid price
    ];

    const res = validateAndNormalizeBars(raw);
    expect(res.rejectedCount).toBe(2);
    expect(res.deduplicatedCount).toBe(1);
    expect(res.bars.length).toBe(2);
    expect(res.bars[0].time).toBe(100);
    expect(res.bars[1].time).toBe(200);
    expect(res.bars[1].close).toBe(11);
  });

  it('merges streaming ticks into last bar without creating duplicates', () => {
    const initial: OHLCVBar[] = [
      { time: 100, open: 10, high: 11, low: 9, close: 10.5, volume: 100 },
    ];
    const updated = mergeStreamingBar(initial, {
      time: 100,
      open: 10.5,
      high: 12,
      low: 10,
      close: 11.5,
      volume: 140,
    });
    expect(updated.length).toBe(1);
    expect(updated[0].open).toBe(10);
    expect(updated[0].high).toBe(12);
    expect(updated[0].close).toBe(11.5);

    const appended = mergeStreamingBar(updated, {
      time: 160,
      open: 11.5,
      high: 12,
      low: 11,
      close: 11.8,
      volume: 80,
    });
    expect(appended.length).toBe(2);
  });

  it('computes Heikin-Ashi bars accurately', () => {
    const bars: OHLCVBar[] = [
      { time: 100, open: 10, high: 14, low: 8, close: 12, volume: 100 },
      { time: 200, open: 12, high: 16, low: 11, close: 15, volume: 120 },
    ];
    const ha = computeHeikinAshi(bars);
    expect(ha[0].close).toBe(11); // (10+14+8+12)/4
    expect(ha[0].open).toBe(11); // (10+12)/2
    expect(ha[1].open).toBe(11); // (11+11)/2
    expect(ha[1].close).toBe(13.5); // (12+16+11+15)/4
  });

  it('computes drawdown, return, and Pearson correlation accurately', () => {
    const barsA: OHLCVBar[] = Array.from({ length: 20 }, (_, i) => ({
      time: 1000 + i * 86400,
      open: 100 + i,
      high: 102 + i,
      low: 99 + i,
      close: 100 + i * 2,
      volume: 1000,
    }));
    const barsB: OHLCVBar[] = Array.from({ length: 20 }, (_, i) => ({
      time: 1000 + i * 86400,
      open: 200 + i,
      high: 202 + i,
      low: 199 + i,
      close: 200 + i * 4,
      volume: 1000,
    }));

    const stats = computeReturnStats(barsA);
    expect(stats.totalReturnPct).toBe(38);
    expect(stats.maxDrawdownPct).toBe(0);

    const corr = computePearsonCorrelation(barsA, barsB);
    expect(corr.correlation).toBeGreaterThan(0.99);

    const norm = normalizeBarsToPercentReturn(barsA);
    expect(norm[0].value).toBe(0);
    expect(norm[19].value).toBe(38);
  });
});
