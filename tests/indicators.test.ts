import { describe, expect, it } from 'vitest';
import type { OHLCVBar } from '../src/types/market';
import {
  INDICATOR_CATALOG,
  calculateATRValues,
  calculateBollingerBands,
  calculateEMAValues,
  calculateMACDValues,
  calculateRSIValues,
  calculateSMAValues,
  calculateWMAValues,
  computeIndicator,
  validateIndicatorParams,
} from '../src/utils/indicators';

function makeBars(closes: number[]): OHLCVBar[] {
  return closes.map((c, idx) => ({
    time: 1_700_000_000 + idx * 86400,
    open: c - 0.5,
    high: c + 1,
    low: c - 1,
    close: c,
    volume: 1000 + idx * 100,
  }));
}

describe('Technical Indicators Mathematics', () => {
  it('computes SMA accurately', () => {
    const sma = calculateSMAValues([10, 20, 30, 40, 50], 3);
    expect(sma).toEqual([null, null, 20, 30, 40]);
  });

  it('computes EMA accurately with SMA seed', () => {
    const ema = calculateEMAValues([10, 20, 30, 40], 3);
    expect(ema[0]).toBeNull();
    expect(ema[1]).toBeNull();
    expect(ema[2]).toBe(20); // seed (10+20+30)/3
    // k = 2/(3+1) = 0.5 -> 40*0.5 + 20*0.5 = 30
    expect(ema[3]).toBe(30);
  });

  it('computes WMA accurately', () => {
    const wma = calculateWMAValues([10, 20, 30], 3);
    // (10*1 + 20*2 + 30*3) / 6 = 140/6 = 23.3333...
    expect(wma[2]).toBeCloseTo(23.3333, 3);
  });

  it('computes RSI bounded between 0 and 100', () => {
    const rising = Array.from({ length: 30 }, (_, i) => 100 + i);
    const rsiRising = calculateRSIValues(rising, 14);
    expect(rsiRising[14]).toBe(100);

    const mixed = [
      44, 44.34, 44.09, 43.61, 44.33, 44.83, 45.1, 45.42, 45.84, 46.08, 45.89,
      46.03, 45.61, 46.28, 46.28, 46, 46.03, 46.41, 46.22, 45.64,
    ];
    const rsiMixed = calculateRSIValues(mixed, 14);
    expect(rsiMixed[14]).toBeGreaterThan(65);
    expect(rsiMixed[14]).toBeLessThan(75);
  });

  it('computes Bollinger Bands symmetry around SMA', () => {
    const bb = calculateBollingerBands([10, 12, 14, 16, 18], 3, 2);
    expect(bb.middle[2]).toBe(12);
    expect(bb.upper[2]! - bb.middle[2]!).toBeCloseTo(bb.middle[2]! - bb.lower[2]!, 6);
  });

  it('computes MACD, ATR, and all 21 catalog indicators without NaN', () => {
    const closes = Array.from({ length: 80 }, (_, i) => 100 + Math.sin(i / 4) * 8 + i * 0.2);
    const bars = makeBars(closes);

    const macd = calculateMACDValues(closes, 12, 26, 9);
    expect(macd.macd[25]).not.toBeNull();
    expect(macd.signal[33]).not.toBeNull();

    const atr = calculateATRValues(bars, 14);
    expect(atr[13]).toBeGreaterThan(0);

    for (const def of INDICATOR_CATALOG) {
      const output = computeIndicator(def.id, bars, def.defaultParams, def.defaultColor);
      expect(output.lines.length).toBeGreaterThan(0);
      for (const line of output.lines) {
        expect(line.data.length).toBeGreaterThan(0);
        for (const pt of line.data) {
          expect(Number.isFinite(pt.value)).toBe(true);
        }
      }
    }
  });

  it('validates MACD slow > fast invariant', () => {
    const validated = validateIndicatorParams('MACD', { fast: 20, slow: 10, signal: 9 });
    expect(validated.slow).toBeGreaterThan(validated.fast);
  });
});
