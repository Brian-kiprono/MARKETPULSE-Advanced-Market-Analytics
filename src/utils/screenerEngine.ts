import type {
  Instrument,
  MarketQuote,
  PriceAlert,
  ScreenerFilterState,
} from '../types/market';

export interface ScreenerRow {
  instrument: Instrument;
  quote: MarketQuote;
}

export type ScreenerSortField =
  | 'symbol'
  | 'price'
  | 'changePercent'
  | 'volume'
  | 'marketCap'
  | 'volatility24h'
  | 'rsi14';

export function filterScreenerRows(
  rows: ScreenerRow[],
  filters: ScreenerFilterState
): ScreenerRow[] {
  const searchLower = filters.search.trim().toLowerCase();

  return rows.filter(({ instrument, quote }) => {
    if (searchLower) {
      const hit =
        instrument.symbol.toLowerCase().includes(searchLower) ||
        instrument.name.toLowerCase().includes(searchLower) ||
        instrument.exchange.toLowerCase().includes(searchLower) ||
        (instrument.sector && instrument.sector.toLowerCase().includes(searchLower));
      if (!hit) return false;
    }

    if (filters.assetClass !== 'all' && instrument.assetClass !== filters.assetClass) {
      return false;
    }
    if (filters.sector !== 'all' && (instrument.sector ?? '') !== filters.sector) {
      return false;
    }
    if (filters.exchange !== 'all' && instrument.exchange !== filters.exchange) {
      return false;
    }

    if (filters.minPrice !== undefined && quote.price < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && quote.price > filters.maxPrice) return false;

    if (filters.minChangePct !== undefined && quote.changePercent < filters.minChangePct) {
      return false;
    }
    if (filters.maxChangePct !== undefined && quote.changePercent > filters.maxChangePct) {
      return false;
    }

    if (filters.minVolume !== undefined && quote.volume < filters.minVolume) return false;

    if (filters.minRsi !== undefined && (quote.rsi14 === undefined || quote.rsi14 < filters.minRsi)) {
      return false;
    }
    if (filters.maxRsi !== undefined && (quote.rsi14 === undefined || quote.rsi14 > filters.maxRsi)) {
      return false;
    }

    if (filters.maRelation !== 'all') {
      if (filters.maRelation === 'above_sma50') {
        if (quote.sma50 === undefined || quote.price <= quote.sma50) return false;
      } else if (filters.maRelation === 'below_sma50') {
        if (quote.sma50 === undefined || quote.price >= quote.sma50) return false;
      } else if (filters.maRelation === 'above_sma200') {
        if (quote.sma200 === undefined || quote.price <= quote.sma200) return false;
      } else if (filters.maRelation === 'golden_cross') {
        if (
          quote.sma50 === undefined ||
          quote.sma200 === undefined ||
          quote.sma50 <= quote.sma200
        ) {
          return false;
        }
      }
    }

    return true;
  });
}

export function sortScreenerRows(
  rows: ScreenerRow[],
  field: ScreenerSortField,
  direction: 'asc' | 'desc'
): ScreenerRow[] {
  const mult = direction === 'asc' ? 1 : -1;
  return rows.slice().sort((a, b) => {
    if (field === 'symbol') {
      return a.instrument.symbol.localeCompare(b.instrument.symbol) * mult;
    }
    const getVal = (row: ScreenerRow): number => {
      switch (field) {
        case 'price':
          return row.quote.price;
        case 'changePercent':
          return row.quote.changePercent;
        case 'volume':
          return row.quote.volume;
        case 'marketCap':
          return row.quote.marketCap ?? row.instrument.marketCap ?? -1;
        case 'volatility24h':
          return row.quote.volatility24h ?? -1;
        case 'rsi14':
          return row.quote.rsi14 ?? -1;
      }
    };
    return (getVal(a) - getVal(b)) * mult;
  });
}

/**
 * Pure alert condition evaluator used by active in-app alert engine
 * and compatible with future server-side alert workers.
 */
export function evaluateAlertCondition(alert: PriceAlert, quote: MarketQuote): boolean {
  if (!alert.enabled || alert.triggered) return false;
  if (alert.expiresAt && Date.now() > alert.expiresAt) return false;

  switch (alert.condition) {
    case 'price_above':
      return quote.price >= alert.threshold;
    case 'price_below':
      return quote.price <= alert.threshold;
    case 'percent_change_up':
      return quote.changePercent >= alert.threshold;
    case 'percent_change_down':
      return quote.changePercent <= -Math.abs(alert.threshold);
    case 'volume_above':
      return quote.volume >= alert.threshold;
    case 'rsi_above':
      return quote.rsi14 !== undefined && quote.rsi14 >= alert.threshold;
    case 'rsi_below':
      return quote.rsi14 !== undefined && quote.rsi14 <= alert.threshold;
  }
}
