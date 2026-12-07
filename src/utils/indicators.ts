import type { IndicatorDefinition, IndicatorId, OHLCVBar } from '../types/market';

export interface IndicatorPoint {
  time: number;
  value: number;
}

export interface IndicatorHistogramPoint extends IndicatorPoint {
  color?: string;
}

export interface ComputedIndicatorOutput {
  id: IndicatorId;
  placement: 'overlay' | 'pane';
  lines: {
    key: string;
    label: string;
    data: IndicatorPoint[];
    lineWidth?: number;
    lineStyle?: 'solid' | 'dashed';
    defaultColor?: string;
  }[];
  histograms?: {
    key: string;
    label: string;
    data: IndicatorHistogramPoint[];
  }[];
  referenceLines?: number[];
}

export const INDICATOR_CATALOG: IndicatorDefinition[] = [
  // TREND
  {
    id: 'SMA',
    name: 'Simple Moving Average',
    shortName: 'SMA',
    category: 'trend',
    placement: 'overlay',
    description: 'Arithmetic mean of closing prices over the selected lookback period.',
    defaultParams: { period: 20 },
    paramLabels: { period: 'Period' },
    defaultColor: '#3B82F6',
  },
  {
    id: 'EMA',
    name: 'Exponential Moving Average',
    shortName: 'EMA',
    category: 'trend',
    placement: 'overlay',
    description: 'Weighted moving average giving greater weight to recent closing prices.',
    defaultParams: { period: 20 },
    paramLabels: { period: 'Period' },
    defaultColor: '#F59E0B',
  },
  {
    id: 'WMA',
    name: 'Weighted Moving Average',
    shortName: 'WMA',
    category: 'trend',
    placement: 'overlay',
    description: 'Linearly weighted moving average assigning higher weights to newer bars.',
    defaultParams: { period: 20 },
    paramLabels: { period: 'Period' },
    defaultColor: '#8B5CF6',
  },
  {
    id: 'MACD',
    name: 'Moving Average Convergence Divergence',
    shortName: 'MACD',
    category: 'trend',
    placement: 'pane',
    description: 'Difference between fast and slow EMAs with signal line and histogram.',
    defaultParams: { fast: 12, slow: 26, signal: 9 },
    paramLabels: { fast: 'Fast Period', slow: 'Slow Period', signal: 'Signal Period' },
    defaultColor: '#3B82F6',
  },
  {
    id: 'PSAR',
    name: 'Parabolic SAR',
    shortName: 'PSAR',
    category: 'trend',
    placement: 'overlay',
    description: 'Stop-and-reverse trailing indicator tracking trend acceleration.',
    defaultParams: { step: 0.02, max: 0.2 },
    paramLabels: { step: 'Step', max: 'Max Step' },
    defaultColor: '#06B6D4',
  },
  {
    id: 'ADX',
    name: 'Average Directional Index',
    shortName: 'ADX',
    category: 'trend',
    placement: 'pane',
    description: 'Measures trend strength (ADX) alongside +DI and -DI directional lines.',
    defaultParams: { period: 14 },
    paramLabels: { period: 'Period' },
    defaultColor: '#F59E0B',
  },

  // MOMENTUM
  {
    id: 'RSI',
    name: 'Relative Strength Index',
    shortName: 'RSI',
    category: 'momentum',
    placement: 'pane',
    description: 'Wilder-smoothed momentum oscillator scaled 0–100 measuring gain/loss velocity.',
    defaultParams: { period: 14 },
    paramLabels: { period: 'Period' },
    defaultColor: '#A855F7',
  },
  {
    id: 'STOCH',
    name: 'Stochastic Oscillator',
    shortName: 'Stoch',
    category: 'momentum',
    placement: 'pane',
    description: 'Compares closing price to its high-low range over %K and %D smoothing windows.',
    defaultParams: { kPeriod: 14, dPeriod: 3, smooth: 3 },
    paramLabels: { kPeriod: '%K Length', dPeriod: '%D Smoothing', smooth: 'K Smooth' },
    defaultColor: '#3B82F6',
  },
  {
    id: 'STOCH_RSI',
    name: 'Stochastic RSI',
    shortName: 'StochRSI',
    category: 'momentum',
    placement: 'pane',
    description: 'Applies the Stochastic formula to RSI values for heightened sensitivity.',
    defaultParams: { rsiPeriod: 14, stochPeriod: 14, kPeriod: 3, dPeriod: 3 },
    paramLabels: { rsiPeriod: 'RSI Period', stochPeriod: 'Stoch Period', kPeriod: '%K', dPeriod: '%D' },
    defaultColor: '#14B8A6',
  },
  {
    id: 'CCI',
    name: 'Commodity Channel Index',
    shortName: 'CCI',
    category: 'momentum',
    placement: 'pane',
    description: 'Measures deviation of typical price from its statistical mean.',
    defaultParams: { period: 20 },
    paramLabels: { period: 'Period' },
    defaultColor: '#EC4899',
  },
  {
    id: 'ROC',
    name: 'Rate of Change',
    shortName: 'ROC',
    category: 'momentum',
    placement: 'pane',
    description: 'Percentage change in closing price compared to N periods ago.',
    defaultParams: { period: 12 },
    paramLabels: { period: 'Period' },
    defaultColor: '#22C55E',
  },
  {
    id: 'WILLIAMS_R',
    name: 'Williams %R',
    shortName: '%R',
    category: 'momentum',
    placement: 'pane',
    description: 'Momentum oscillator measuring close position relative to highest high (-100 to 0).',
    defaultParams: { period: 14 },
    paramLabels: { period: 'Period' },
    defaultColor: '#EAB308',
  },

  // VOLATILITY
  {
    id: 'BB',
    name: 'Bollinger Bands',
    shortName: 'BB',
    category: 'volatility',
    placement: 'overlay',
    description: 'SMA middle band flanked by upper and lower standard deviation envelopes.',
    defaultParams: { period: 20, stdDev: 2 },
    paramLabels: { period: 'Period', stdDev: 'Std Dev' },
    defaultColor: '#6366F1',
  },
  {
    id: 'ATR',
    name: 'Average True Range',
    shortName: 'ATR',
    category: 'volatility',
    placement: 'pane',
    description: 'Wilder-smoothed average of True Range measuring absolute price volatility.',
    defaultParams: { period: 14 },
    paramLabels: { period: 'Period' },
    defaultColor: '#F97316',
  },
  {
    id: 'KC',
    name: 'Keltner Channels',
    shortName: 'KC',
    category: 'volatility',
    placement: 'overlay',
    description: 'EMA centerline with upper and lower bands set by ATR multiples.',
    defaultParams: { period: 20, multiplier: 2 },
    paramLabels: { period: 'EMA / ATR Period', multiplier: 'ATR Multiplier' },
    defaultColor: '#0EA5E9',
  },
  {
    id: 'DC',
    name: 'Donchian Channels',
    shortName: 'DC',
    category: 'volatility',
    placement: 'overlay',
    description: 'Tracks highest high, lowest low, and midpoint over the lookback window.',
    defaultParams: { period: 20 },
    paramLabels: { period: 'Period' },
    defaultColor: '#10B981',
  },

  // VOLUME
  {
    id: 'VOLUME',
    name: 'Volume',
    shortName: 'Vol',
    category: 'volume',
    placement: 'pane',
    description: 'Trading volume histogram colored by bar close relative to bar open.',
    defaultParams: { maPeriod: 20 },
    paramLabels: { maPeriod: 'Volume SMA' },
    defaultColor: '#64748B',
  },
  {
    id: 'OBV',
    name: 'On-Balance Volume',
    shortName: 'OBV',
    category: 'volume',
    placement: 'pane',
    description: 'Cumulative volume flow adding volume on up closes and subtracting on down closes.',
    defaultParams: {},
    paramLabels: {},
    defaultColor: '#38BDF8',
  },
  {
    id: 'VWAP',
    name: 'Volume Weighted Average Price',
    shortName: 'VWAP',
    category: 'volume',
    placement: 'overlay',
    description: 'Cumulative typical-price-times-volume divided by cumulative volume.',
    defaultParams: {},
    paramLabels: {},
    defaultColor: '#F43F5E',
  },
  {
    id: 'ADL',
    name: 'Accumulation / Distribution',
    shortName: 'A/D',
    category: 'volume',
    placement: 'pane',
    description: 'Measures cumulative money flow volume based on close location within high-low range.',
    defaultParams: {},
    paramLabels: {},
    defaultColor: '#84CC16',
  },
  {
    id: 'MFI',
    name: 'Money Flow Index',
    shortName: 'MFI',
    category: 'volume',
    placement: 'pane',
    description: 'Volume-weighted RSI bounded 0–100 measuring buying and selling pressure.',
    defaultParams: { period: 14 },
    paramLabels: { period: 'Period' },
    defaultColor: '#FB923C',
  },
];

export function getIndicatorDefinition(id: IndicatorId): IndicatorDefinition {
  const found = INDICATOR_CATALOG.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Unknown indicator ID: ${id}`);
  }
  return found;
}

export function validateIndicatorParams(
  id: IndicatorId,
  params: Record<string, number>
): Record<string, number> {
  const def = getIndicatorDefinition(id);
  const validated: Record<string, number> = {};
  for (const [key, defaultVal] of Object.entries(def.defaultParams)) {
    const raw = params[key];
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
      validated[key] = defaultVal;
    } else if (key === 'step' || key === 'max' || key === 'stdDev' || key === 'multiplier') {
      validated[key] = Math.min(10, Math.max(0.001, raw));
    } else {
      validated[key] = Math.min(500, Math.max(1, Math.round(raw)));
    }
  }
  if (id === 'MACD' && validated.fast >= validated.slow) {
    validated.slow = validated.fast + 1;
  }
  return validated;
}

// ============================================================================
// Pure Mathematical Indicator Implementations
// ============================================================================

export function calculateSMAValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(1, Math.round(period));
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < p) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= p) sum -= values[i - p];
    if (i >= p - 1) out[i] = sum / p;
  }
  return out;
}

export function calculateEMAValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(1, Math.round(period));
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < p) return out;
  const k = 2 / (p + 1);
  let seed = 0;
  for (let i = 0; i < p; i++) seed += values[i];
  let ema = seed / p;
  out[p - 1] = ema;
  for (let i = p; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function calculateWMAValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(1, Math.round(period));
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < p) return out;
  const denom = (p * (p + 1)) / 2;
  for (let i = p - 1; i < values.length; i++) {
    let weightedSum = 0;
    for (let j = 0; j < p; j++) {
      weightedSum += values[i - p + 1 + j] * (j + 1);
    }
    out[i] = weightedSum / denom;
  }
  return out;
}

export function calculateRSIValues(closes: number[], period = 14): (number | null)[] {
  const p = Math.max(1, Math.round(period));
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= p) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= p; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum += Math.abs(diff);
  }

  let avgGain = gainSum / p;
  let avgLoss = lossSum / p;
  out[p] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = p + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (p - 1) + gain) / p;
    avgLoss = (avgLoss * (p - 1) + loss) / p;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function calculateMACDValues(
  closes: number[],
  fast = 12,
  slow = 26,
  signalPeriod = 9
): {
  macd: (number | null)[];
  signal: (number | null)[];
  histogram: (number | null)[];
} {
  const fastEma = calculateEMAValues(closes, fast);
  const slowEma = calculateEMAValues(closes, slow);
  const macd: (number | null)[] = closes.map((_, i) =>
    fastEma[i] !== null && slowEma[i] !== null ? fastEma[i]! - slowEma[i]! : null
  );

  const validStart = macd.findIndex((v) => v !== null);
  const signal: (number | null)[] = new Array(closes.length).fill(null);
  const histogram: (number | null)[] = new Array(closes.length).fill(null);

  if (validStart !== -1) {
    const macdSlice = macd.slice(validStart).map((v) => v ?? 0);
    const sigSlice = calculateEMAValues(macdSlice, signalPeriod);
    for (let i = 0; i < sigSlice.length; i++) {
      const idx = validStart + i;
      signal[idx] = sigSlice[i];
      if (macd[idx] !== null && sigSlice[i] !== null) {
        histogram[idx] = macd[idx]! - sigSlice[i]!;
      }
    }
  }

  return { macd, signal, histogram };
}

export function calculateBollingerBands(
  closes: number[],
  period = 20,
  stdDevMult = 2
): {
  middle: (number | null)[];
  upper: (number | null)[];
  lower: (number | null)[];
} {
  const middle = calculateSMAValues(closes, period);
  const upper: (number | null)[] = new Array(closes.length).fill(null);
  const lower: (number | null)[] = new Array(closes.length).fill(null);
  const p = Math.max(1, Math.round(period));

  for (let i = p - 1; i < closes.length; i++) {
    const mean = middle[i];
    if (mean === null) continue;
    let sqDiff = 0;
    for (let j = i - p + 1; j <= i; j++) {
      sqDiff += Math.pow(closes[j] - mean, 2);
    }
    const std = Math.sqrt(sqDiff / p);
    upper[i] = mean + stdDevMult * std;
    lower[i] = mean - stdDevMult * std;
  }

  return { middle, upper, lower };
}

export function calculateATRValues(bars: OHLCVBar[], period = 14): (number | null)[] {
  const p = Math.max(1, Math.round(period));
  const out: (number | null)[] = new Array(bars.length).fill(null);
  if (bars.length < p) return out;

  const tr: number[] = bars.map((b, i) => {
    if (i === 0) return b.high - b.low;
    const prevClose = bars[i - 1].close;
    return Math.max(b.high - b.low, Math.abs(b.high - prevClose), Math.abs(b.low - prevClose));
  });

  let sum = 0;
  for (let i = 0; i < p; i++) sum += tr[i];
  let atr = sum / p;
  out[p - 1] = atr;

  for (let i = p; i < bars.length; i++) {
    atr = (atr * (p - 1) + tr[i]) / p;
    out[i] = atr;
  }
  return out;
}

function toSeriesPoints(bars: OHLCVBar[], values: (number | null)[]): IndicatorPoint[] {
  const pts: IndicatorPoint[] = [];
  for (let i = 0; i < bars.length; i++) {
    const v = values[i];
    if (v !== null && Number.isFinite(v)) {
      pts.push({ time: bars[i].time, value: v });
    }
  }
  return pts;
}

export function computeIndicator(
  id: IndicatorId,
  bars: OHLCVBar[],
  rawParams: Record<string, number>,
  primaryColor: string
): ComputedIndicatorOutput {
  const params = validateIndicatorParams(id, rawParams);
  const closes = bars.map((b) => b.close);

  switch (id) {
    case 'SMA': {
      const vals = calculateSMAValues(closes, params.period);
      return {
        id,
        placement: 'overlay',
        lines: [{ key: 'sma', label: `SMA(${params.period})`, data: toSeriesPoints(bars, vals), defaultColor: primaryColor }],
      };
    }

    case 'EMA': {
      const vals = calculateEMAValues(closes, params.period);
      return {
        id,
        placement: 'overlay',
        lines: [{ key: 'ema', label: `EMA(${params.period})`, data: toSeriesPoints(bars, vals), defaultColor: primaryColor }],
      };
    }

    case 'WMA': {
      const vals = calculateWMAValues(closes, params.period);
      return {
        id,
        placement: 'overlay',
        lines: [{ key: 'wma', label: `WMA(${params.period})`, data: toSeriesPoints(bars, vals), defaultColor: primaryColor }],
      };
    }

    case 'MACD': {
      const { macd, signal, histogram } = calculateMACDValues(closes, params.fast, params.slow, params.signal);
      const histPts: IndicatorHistogramPoint[] = [];
      for (let i = 0; i < bars.length; i++) {
        const h = histogram[i];
        if (h !== null && Number.isFinite(h)) {
          histPts.push({
            time: bars[i].time,
            value: h,
            color: h >= 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(239, 68, 68, 0.55)',
          });
        }
      }
      return {
        id,
        placement: 'pane',
        lines: [
          { key: 'macd', label: `MACD(${params.fast},${params.slow})`, data: toSeriesPoints(bars, macd), defaultColor: primaryColor },
          { key: 'signal', label: `Signal(${params.signal})`, data: toSeriesPoints(bars, signal), defaultColor: '#F59E0B' },
        ],
        histograms: [{ key: 'hist', label: 'Hist', data: histPts }],
        referenceLines: [0],
      };
    }

    case 'PSAR': {
      const step = params.step;
      const maxAf = params.max;
      const psar: (number | null)[] = new Array(bars.length).fill(null);
      if (bars.length >= 2) {
        let isLong = bars[1].close >= bars[0].close;
        let af = step;
        let ep = isLong ? bars[0].high : bars[0].low;
        let sar = isLong ? bars[0].low : bars[0].high;
        psar[0] = sar;

        for (let i = 1; i < bars.length; i++) {
          sar = sar + af * (ep - sar);
          if (isLong) {
            if (i >= 2) sar = Math.min(sar, bars[i - 1].low, bars[i - 2].low);
            if (bars[i].low < sar) {
              isLong = false;
              sar = ep;
              ep = bars[i].low;
              af = step;
            } else if (bars[i].high > ep) {
              ep = bars[i].high;
              af = Math.min(maxAf, af + step);
            }
          } else {
            if (i >= 2) sar = Math.max(sar, bars[i - 1].high, bars[i - 2].high);
            if (bars[i].high > sar) {
              isLong = true;
              sar = ep;
              ep = bars[i].high;
              af = step;
            } else if (bars[i].low < ep) {
              ep = bars[i].low;
              af = Math.min(maxAf, af + step);
            }
          }
          psar[i] = sar;
        }
      }
      return {
        id,
        placement: 'overlay',
        lines: [{ key: 'psar', label: `PSAR(${step},${maxAf})`, data: toSeriesPoints(bars, psar), lineStyle: 'dashed', defaultColor: primaryColor }],
      };
    }

    case 'ADX': {
      const p = params.period;
      const adx: (number | null)[] = new Array(bars.length).fill(null);
      const plusDI: (number | null)[] = new Array(bars.length).fill(null);
      const minusDI: (number | null)[] = new Array(bars.length).fill(null);

      if (bars.length > p * 2) {
        const tr: number[] = [0];
        const plusDM: number[] = [0];
        const minusDM: number[] = [0];
        for (let i = 1; i < bars.length; i++) {
          const upMove = bars[i].high - bars[i - 1].high;
          const downMove = bars[i - 1].low - bars[i].low;
          plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
          minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
          tr.push(
            Math.max(
              bars[i].high - bars[i].low,
              Math.abs(bars[i].high - bars[i - 1].close),
              Math.abs(bars[i].low - bars[i - 1].close)
            )
          );
        }

        let smTR = 0;
        let smPlus = 0;
        let smMinus = 0;
        for (let i = 1; i <= p; i++) {
          smTR += tr[i];
          smPlus += plusDM[i];
          smMinus += minusDM[i];
        }

        const dxList: number[] = [];
        for (let i = p; i < bars.length; i++) {
          if (i > p) {
            smTR = smTR - smTR / p + tr[i];
            smPlus = smPlus - smPlus / p + plusDM[i];
            smMinus = smMinus - smMinus / p + minusDM[i];
          }
          const pdi = smTR === 0 ? 0 : (smPlus / smTR) * 100;
          const mdi = smTR === 0 ? 0 : (smMinus / smTR) * 100;
          plusDI[i] = pdi;
          minusDI[i] = mdi;
          const dx = pdi + mdi === 0 ? 0 : (Math.abs(pdi - mdi) / (pdi + mdi)) * 100;
          dxList.push(dx);

          if (dxList.length === p) {
            adx[i] = dxList.reduce((a, b) => a + b, 0) / p;
          } else if (dxList.length > p && adx[i - 1] !== null) {
            adx[i] = (adx[i - 1]! * (p - 1) + dx) / p;
          }
        }
      }

      return {
        id,
        placement: 'pane',
        lines: [
          { key: 'adx', label: `ADX(${p})`, data: toSeriesPoints(bars, adx), defaultColor: primaryColor },
          { key: 'pdi', label: '+DI', data: toSeriesPoints(bars, plusDI), defaultColor: '#10B981', lineWidth: 1 },
          { key: 'mdi', label: '-DI', data: toSeriesPoints(bars, minusDI), defaultColor: '#EF4444', lineWidth: 1 },
        ],
        referenceLines: [25],
      };
    }

    case 'RSI': {
      const vals = calculateRSIValues(closes, params.period);
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'rsi', label: `RSI(${params.period})`, data: toSeriesPoints(bars, vals), defaultColor: primaryColor }],
        referenceLines: [30, 70],
      };
    }

    case 'STOCH': {
      const kLen = params.kPeriod;
      const smooth = params.smooth;
      const dLen = params.dPeriod;
      const rawK: (number | null)[] = new Array(bars.length).fill(null);

      for (let i = kLen - 1; i < bars.length; i++) {
        let hh = -Infinity;
        let ll = Infinity;
        for (let j = i - kLen + 1; j <= i; j++) {
          if (bars[j].high > hh) hh = bars[j].high;
          if (bars[j].low < ll) ll = bars[j].low;
        }
        rawK[i] = hh === ll ? 50 : ((bars[i].close - ll) / (hh - ll)) * 100;
      }

      const validStart = rawK.findIndex((v) => v !== null);
      const kSmoothed: (number | null)[] = new Array(bars.length).fill(null);
      const dLine: (number | null)[] = new Array(bars.length).fill(null);
      if (validStart !== -1) {
        const kSlice = rawK.slice(validStart).map((v) => v ?? 50);
        const smSlice = calculateSMAValues(kSlice, smooth);
        for (let i = 0; i < smSlice.length; i++) {
          kSmoothed[validStart + i] = smSlice[i];
        }
        const dStart = kSmoothed.findIndex((v) => v !== null);
        if (dStart !== -1) {
          const dInput = kSmoothed.slice(dStart).map((v) => v ?? 50);
          const dSlice = calculateSMAValues(dInput, dLen);
          for (let i = 0; i < dSlice.length; i++) {
            dLine[dStart + i] = dSlice[i];
          }
        }
      }

      return {
        id,
        placement: 'pane',
        lines: [
          { key: 'k', label: `%K(${kLen})`, data: toSeriesPoints(bars, kSmoothed), defaultColor: primaryColor },
          { key: 'd', label: `%D(${dLen})`, data: toSeriesPoints(bars, dLine), defaultColor: '#F59E0B' },
        ],
        referenceLines: [20, 80],
      };
    }

    case 'STOCH_RSI': {
      const rsiVals = calculateRSIValues(closes, params.rsiPeriod);
      const sp = params.stochPeriod;
      const rawStochRsi: (number | null)[] = new Array(bars.length).fill(null);

      for (let i = 0; i < bars.length; i++) {
        if (i < sp - 1) continue;
        let minRsi = Infinity;
        let maxRsi = -Infinity;
        let valid = true;
        for (let j = i - sp + 1; j <= i; j++) {
          const rv = rsiVals[j];
          if (rv === null) {
            valid = false;
            break;
          }
          if (rv < minRsi) minRsi = rv;
          if (rv > maxRsi) maxRsi = rv;
        }
        if (valid && rsiVals[i] !== null) {
          rawStochRsi[i] =
            maxRsi === minRsi ? 50 : ((rsiVals[i]! - minRsi) / (maxRsi - minRsi)) * 100;
        }
      }

      const start = rawStochRsi.findIndex((v) => v !== null);
      const kLine: (number | null)[] = new Array(bars.length).fill(null);
      const dLine: (number | null)[] = new Array(bars.length).fill(null);
      if (start !== -1) {
        const kOut = calculateSMAValues(
          rawStochRsi.slice(start).map((v) => v ?? 50),
          params.kPeriod
        );
        for (let i = 0; i < kOut.length; i++) kLine[start + i] = kOut[i];
        const dStart = kLine.findIndex((v) => v !== null);
        if (dStart !== -1) {
          const dOut = calculateSMAValues(
            kLine.slice(dStart).map((v) => v ?? 50),
            params.dPeriod
          );
          for (let i = 0; i < dOut.length; i++) dLine[dStart + i] = dOut[i];
        }
      }

      return {
        id,
        placement: 'pane',
        lines: [
          { key: 'k', label: 'StochRSI %K', data: toSeriesPoints(bars, kLine), defaultColor: primaryColor },
          { key: 'd', label: 'StochRSI %D', data: toSeriesPoints(bars, dLine), defaultColor: '#F59E0B' },
        ],
        referenceLines: [20, 80],
      };
    }

    case 'CCI': {
      const p = params.period;
      const tp = bars.map((b) => (b.high + b.low + b.close) / 3);
      const tpSma = calculateSMAValues(tp, p);
      const cci: (number | null)[] = new Array(bars.length).fill(null);
      for (let i = p - 1; i < bars.length; i++) {
        const mean = tpSma[i];
        if (mean === null) continue;
        let meanDev = 0;
        for (let j = i - p + 1; j <= i; j++) meanDev += Math.abs(tp[j] - mean);
        meanDev /= p;
        cci[i] = meanDev === 0 ? 0 : (tp[i] - mean) / (0.015 * meanDev);
      }
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'cci', label: `CCI(${p})`, data: toSeriesPoints(bars, cci), defaultColor: primaryColor }],
        referenceLines: [-100, 100],
      };
    }

    case 'ROC': {
      const p = params.period;
      const roc: (number | null)[] = new Array(bars.length).fill(null);
      for (let i = p; i < bars.length; i++) {
        const prev = bars[i - p].close;
        roc[i] = prev === 0 ? 0 : ((bars[i].close - prev) / prev) * 100;
      }
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'roc', label: `ROC(${p})`, data: toSeriesPoints(bars, roc), defaultColor: primaryColor }],
        referenceLines: [0],
      };
    }

    case 'WILLIAMS_R': {
      const p = params.period;
      const wr: (number | null)[] = new Array(bars.length).fill(null);
      for (let i = p - 1; i < bars.length; i++) {
        let hh = -Infinity;
        let ll = Infinity;
        for (let j = i - p + 1; j <= i; j++) {
          if (bars[j].high > hh) hh = bars[j].high;
          if (bars[j].low < ll) ll = bars[j].low;
        }
        wr[i] = hh === ll ? -50 : ((hh - bars[i].close) / (hh - ll)) * -100;
      }
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'wr', label: `Williams %R(${p})`, data: toSeriesPoints(bars, wr), defaultColor: primaryColor }],
        referenceLines: [-80, -20],
      };
    }

    case 'BB': {
      const { middle, upper, lower } = calculateBollingerBands(closes, params.period, params.stdDev);
      return {
        id,
        placement: 'overlay',
        lines: [
          { key: 'upper', label: `BB Upper(${params.period},${params.stdDev})`, data: toSeriesPoints(bars, upper), defaultColor: primaryColor, lineWidth: 1 },
          { key: 'middle', label: 'BB Basis', data: toSeriesPoints(bars, middle), defaultColor: '#94A3B8', lineStyle: 'dashed', lineWidth: 1 },
          { key: 'lower', label: 'BB Lower', data: toSeriesPoints(bars, lower), defaultColor: primaryColor, lineWidth: 1 },
        ],
      };
    }

    case 'ATR': {
      const vals = calculateATRValues(bars, params.period);
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'atr', label: `ATR(${params.period})`, data: toSeriesPoints(bars, vals), defaultColor: primaryColor }],
      };
    }

    case 'KC': {
      const ema = calculateEMAValues(closes, params.period);
      const atr = calculateATRValues(bars, params.period);
      const upper = bars.map((_, i) =>
        ema[i] !== null && atr[i] !== null ? ema[i]! + params.multiplier * atr[i]! : null
      );
      const lower = bars.map((_, i) =>
        ema[i] !== null && atr[i] !== null ? ema[i]! - params.multiplier * atr[i]! : null
      );
      return {
        id,
        placement: 'overlay',
        lines: [
          { key: 'upper', label: `KC Upper(${params.period},${params.multiplier})`, data: toSeriesPoints(bars, upper), defaultColor: primaryColor, lineWidth: 1 },
          { key: 'basis', label: 'KC Basis', data: toSeriesPoints(bars, ema), defaultColor: '#94A3B8', lineStyle: 'dashed', lineWidth: 1 },
          { key: 'lower', label: 'KC Lower', data: toSeriesPoints(bars, lower), defaultColor: primaryColor, lineWidth: 1 },
        ],
      };
    }

    case 'DC': {
      const p = params.period;
      const upper: (number | null)[] = new Array(bars.length).fill(null);
      const lower: (number | null)[] = new Array(bars.length).fill(null);
      const mid: (number | null)[] = new Array(bars.length).fill(null);
      for (let i = p - 1; i < bars.length; i++) {
        let hh = -Infinity;
        let ll = Infinity;
        for (let j = i - p + 1; j <= i; j++) {
          if (bars[j].high > hh) hh = bars[j].high;
          if (bars[j].low < ll) ll = bars[j].low;
        }
        upper[i] = hh;
        lower[i] = ll;
        mid[i] = (hh + ll) / 2;
      }
      return {
        id,
        placement: 'overlay',
        lines: [
          { key: 'upper', label: `DC Upper(${p})`, data: toSeriesPoints(bars, upper), defaultColor: primaryColor, lineWidth: 1 },
          { key: 'mid', label: 'DC Mid', data: toSeriesPoints(bars, mid), defaultColor: '#94A3B8', lineStyle: 'dashed', lineWidth: 1 },
          { key: 'lower', label: 'DC Lower', data: toSeriesPoints(bars, lower), defaultColor: primaryColor, lineWidth: 1 },
        ],
      };
    }

    case 'VOLUME': {
      const vols = bars.map((b) => b.volume);
      const volSma = calculateSMAValues(vols, params.maPeriod);
      const hist: IndicatorHistogramPoint[] = bars.map((b) => ({
        time: b.time,
        value: b.volume,
        color: b.close >= b.open ? 'rgba(16, 185, 129, 0.45)' : 'rgba(239, 68, 68, 0.45)',
      }));
      return {
        id,
        placement: 'pane',
        lines: [
          { key: 'volSma', label: `Vol SMA(${params.maPeriod})`, data: toSeriesPoints(bars, volSma), defaultColor: '#F59E0B', lineWidth: 1 },
        ],
        histograms: [{ key: 'volume', label: 'Volume', data: hist }],
      };
    }

    case 'OBV': {
      const obv: number[] = [];
      let cumulative = 0;
      for (let i = 0; i < bars.length; i++) {
        if (i > 0) {
          if (bars[i].close > bars[i - 1].close) cumulative += bars[i].volume;
          else if (bars[i].close < bars[i - 1].close) cumulative -= bars[i].volume;
        }
        obv.push(cumulative);
      }
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'obv', label: 'OBV', data: toSeriesPoints(bars, obv), defaultColor: primaryColor }],
      };
    }

    case 'VWAP': {
      const vwap: (number | null)[] = [];
      let cumPV = 0;
      let cumVol = 0;
      for (let i = 0; i < bars.length; i++) {
        const tp = (bars[i].high + bars[i].low + bars[i].close) / 3;
        cumPV += tp * bars[i].volume;
        cumVol += bars[i].volume;
        vwap.push(cumVol > 0 ? cumPV / cumVol : null);
      }
      return {
        id,
        placement: 'overlay',
        lines: [{ key: 'vwap', label: 'VWAP', data: toSeriesPoints(bars, vwap), defaultColor: primaryColor }],
      };
    }

    case 'ADL': {
      const adl: number[] = [];
      let acc = 0;
      for (const b of bars) {
        const range = b.high - b.low;
        const mfm = range === 0 ? 0 : ((b.close - b.low) - (b.high - b.close)) / range;
        acc += mfm * b.volume;
        adl.push(acc);
      }
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'adl', label: 'A/D Line', data: toSeriesPoints(bars, adl), defaultColor: primaryColor }],
      };
    }

    case 'MFI': {
      const p = params.period;
      const mfi: (number | null)[] = new Array(bars.length).fill(null);
      if (bars.length > p) {
        const tp = bars.map((b) => (b.high + b.low + b.close) / 3);
        const rmf = tp.map((t, i) => t * bars[i].volume);
        for (let i = p; i < bars.length; i++) {
          let posFlow = 0;
          let negFlow = 0;
          for (let j = i - p + 1; j <= i; j++) {
            if (tp[j] > tp[j - 1]) posFlow += rmf[j];
            else if (tp[j] < tp[j - 1]) negFlow += rmf[j];
          }
          if (negFlow === 0) mfi[i] = 100;
          else {
            const ratio = posFlow / negFlow;
            mfi[i] = 100 - 100 / (1 + ratio);
          }
        }
      }
      return {
        id,
        placement: 'pane',
        lines: [{ key: 'mfi', label: `MFI(${p})`, data: toSeriesPoints(bars, mfi), defaultColor: primaryColor }],
        referenceLines: [20, 80],
      };
    }
  }
}
