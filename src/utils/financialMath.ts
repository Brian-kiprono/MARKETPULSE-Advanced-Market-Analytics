import type { OHLCVBar, Timeframe } from '../types/market';

/**
 * Round a floating-point number cleanly using fixed-decimal scaling
 * to avoid IEEE-754 drift in monetary and price displays.
 */
export function roundToPrecision(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, Math.max(0, Math.min(10, decimals)));
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatPrice(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatSignedChange(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${formatPrice(Math.abs(value), decimals)}`;
}

export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(decimals)}%`;
}

export function formatCompactNumber(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
  return value.toFixed(0);
}

export function formatCurrency(value: number, currency = 'USD', decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function calculatePercentChange(current: number, previous: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return 0;
  }
  return roundToPrecision(((current - previous) / Math.abs(previous)) * 100, 4);
}

export function timeframeToSeconds(tf: Timeframe): number {
  switch (tf) {
    case '1m':
      return 60;
    case '3m':
      return 180;
    case '5m':
      return 300;
    case '15m':
      return 900;
    case '30m':
      return 1800;
    case '1h':
      return 3600;
    case '2h':
      return 7200;
    case '4h':
      return 14400;
    case '1D':
      return 86400;
    case '1W':
      return 604800;
    case '1M':
      return 2592000;
  }
}

export function formatTimestamp(
  unixMsOrSec: number,
  mode: 'local' | 'utc' = 'local',
  includeTime = true
): string {
  const ms = unixMsOrSec < 1e11 ? unixMsOrSec * 1000 : unixMsOrSec;
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return '—';

  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    timeZone: mode === 'utc' ? 'UTC' : undefined,
  };

  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
    options.hour12 = false;
  }

  const formatted = new Intl.DateTimeFormat('en-US', options).format(date);
  return mode === 'utc' ? `${formatted} UTC` : formatted;
}

/**
 * Validates, repairs/filters invalid OHLCV bars, sorts strictly ascending by time,
 * and deduplicates bars sharing the same timestamp (latest bar wins).
 */
export function validateAndNormalizeBars(rawBars: OHLCVBar[]): {
  bars: OHLCVBar[];
  rejectedCount: number;
  deduplicatedCount: number;
} {
  let rejectedCount = 0;
  const byTime = new Map<number, OHLCVBar>();
  let deduplicatedCount = 0;

  for (const bar of rawBars) {
    if (
      !bar ||
      !Number.isFinite(bar.time) ||
      bar.time <= 0 ||
      !Number.isFinite(bar.open) ||
      !Number.isFinite(bar.high) ||
      !Number.isFinite(bar.low) ||
      !Number.isFinite(bar.close) ||
      bar.open <= 0 ||
      bar.high <= 0 ||
      bar.low <= 0 ||
      bar.close <= 0
    ) {
      rejectedCount++;
      continue;
    }

    // Ensure high >= max(open, close) and low <= min(open, close)
    const normalizedHigh = Math.max(bar.high, bar.open, bar.close);
    const normalizedLow = Math.min(bar.low, bar.open, bar.close);
    const normalizedVolume = Number.isFinite(bar.volume) && bar.volume >= 0 ? bar.volume : 0;

    const cleanBar: OHLCVBar = {
      time: Math.floor(bar.time),
      open: bar.open,
      high: normalizedHigh,
      low: normalizedLow,
      close: bar.close,
      volume: normalizedVolume,
    };

    if (byTime.has(cleanBar.time)) {
      deduplicatedCount++;
    }
    byTime.set(cleanBar.time, cleanBar);
  }

  const bars = Array.from(byTime.values()).sort((a, b) => a.time - b.time);
  return { bars, rejectedCount, deduplicatedCount };
}

/**
 * Merges a streaming candle tick into an existing chronologically ordered OHLCV array
 * without duplicating timestamps or mutating prior bars unexpectedly.
 */
export function mergeStreamingBar(bars: OHLCVBar[], incoming: OHLCVBar): OHLCVBar[] {
  const { bars: validIncoming } = validateAndNormalizeBars([incoming]);
  if (validIncoming.length === 0) return bars;
  const bar = validIncoming[0];

  if (bars.length === 0) return [bar];

  const last = bars[bars.length - 1];
  if (bar.time === last.time) {
    const next = bars.slice();
    next[next.length - 1] = {
      time: bar.time,
      open: last.open,
      high: Math.max(last.high, bar.high),
      low: Math.min(last.low, bar.low),
      close: bar.close,
      volume: Math.max(last.volume, bar.volume),
    };
    return next;
  }

  if (bar.time > last.time) {
    return [...bars, bar];
  }

  // Out-of-order historical bar: insert/replace via map
  return validateAndNormalizeBars([...bars, bar]).bars;
}

/**
 * Computes standard Heikin-Ashi candles from validated OHLCV bars.
 */
export function computeHeikinAshi(bars: OHLCVBar[]): OHLCVBar[] {
  if (bars.length === 0) return [];
  const result: OHLCVBar[] = [];

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const haClose = (b.open + b.high + b.low + b.close) / 4;
    const haOpen =
      i === 0 ? (b.open + b.close) / 2 : (result[i - 1].open + result[i - 1].close) / 2;
    const haHigh = Math.max(b.high, haOpen, haClose);
    const haLow = Math.min(b.low, haOpen, haClose);

    result.push({
      time: b.time,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
      volume: b.volume,
    });
  }

  return result;
}

/**
 * Portfolio & Risk Analytics Calculations
 */
export interface ReturnStats {
  totalReturnPct: number;
  annualizedVolatilityPct: number;
  maxDrawdownPct: number;
  sharpeApprox: number;
  observations: number;
  sufficientSample: boolean;
}

export function computeLogReturns(closes: number[]): number[] {
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0 && closes[i] > 0) {
      returns.push(Math.log(closes[i] / closes[i - 1]));
    }
  }
  return returns;
}

export function computeReturnStats(bars: OHLCVBar[], periodsPerYear = 252): ReturnStats {
  if (bars.length < 2) {
    return {
      totalReturnPct: 0,
      annualizedVolatilityPct: 0,
      maxDrawdownPct: 0,
      sharpeApprox: 0,
      observations: bars.length,
      sufficientSample: false,
    };
  }

  const closes = bars.map((b) => b.close);
  const totalReturnPct = calculatePercentChange(closes[closes.length - 1], closes[0]);

  const simpleReturns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0) {
      simpleReturns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
    }
  }

  const mean =
    simpleReturns.reduce((acc, r) => acc + r, 0) / Math.max(1, simpleReturns.length);
  const variance =
    simpleReturns.reduce((acc, r) => acc + Math.pow(r - mean, 2), 0) /
    Math.max(1, simpleReturns.length - 1);
  const stdDev = Math.sqrt(variance);
  const annualizedVolatilityPct = roundToPrecision(stdDev * Math.sqrt(periodsPerYear) * 100, 2);

  // Max Drawdown
  let peak = closes[0];
  let maxDrawdown = 0;
  for (const c of closes) {
    if (c > peak) peak = c;
    const dd = peak > 0 ? (peak - c) / peak : 0;
    if (dd > maxDrawdown) maxDrawdown = dd;
  }

  // Approximate annualized Sharpe assuming 0% risk-free rate (explicitly documented in UI)
  const annualizedReturn = mean * periodsPerYear;
  const annualizedVol = stdDev * Math.sqrt(periodsPerYear);
  const sharpeApprox = annualizedVol > 0 ? roundToPrecision(annualizedReturn / annualizedVol, 2) : 0;

  return {
    totalReturnPct: roundToPrecision(totalReturnPct, 2),
    annualizedVolatilityPct,
    maxDrawdownPct: roundToPrecision(maxDrawdown * 100, 2),
    sharpeApprox,
    observations: bars.length,
    sufficientSample: bars.length >= 30,
  };
}

/**
 * Pearson correlation coefficient between two equal-length or timestamp-aligned close series.
 */
export function computePearsonCorrelation(barsA: OHLCVBar[], barsB: OHLCVBar[]): {
  correlation: number | null;
  alignedPoints: number;
} {
  const mapB = new Map<number, number>();
  for (const b of barsB) mapB.set(b.time, b.close);

  const alignedA: number[] = [];
  const alignedB: number[] = [];

  for (const a of barsA) {
    const bClose = mapB.get(a.time);
    if (bClose !== undefined) {
      alignedA.push(a.close);
      alignedB.push(bClose);
    }
  }

  const retA = computeLogReturns(alignedA);
  const retB = computeLogReturns(alignedB);

  const n = Math.min(retA.length, retB.length);
  if (n < 10) {
    return { correlation: null, alignedPoints: n };
  }

  const meanA = retA.reduce((s, x) => s + x, 0) / n;
  const meanB = retB.reduce((s, x) => s + x, 0) / n;

  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < n; i++) {
    const da = retA[i] - meanA;
    const db = retB[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }

  const denom = Math.sqrt(varA * varB);
  if (denom === 0) return { correlation: null, alignedPoints: n };

  return {
    correlation: roundToPrecision(cov / denom, 3),
    alignedPoints: n,
  };
}

/**
 * Normalizes bars to index = 100 (or 0% return) at the first point for multi-asset comparison.
 */
export function normalizeBarsToPercentReturn(bars: OHLCVBar[]): { time: number; value: number }[] {
  if (bars.length === 0) return [];
  const base = bars[0].close;
  if (base <= 0) return [];
  return bars.map((b) => ({
    time: b.time,
    value: roundToPrecision(((b.close - base) / base) * 100, 3),
  }));
}
