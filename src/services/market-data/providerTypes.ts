import type {
  CandleSeriesResponse,
  EconomicEvent,
  Instrument,
  MarketNewsItem,
  MarketQuote,
  ProviderId,
  Timeframe,
} from '../../types/market';

export interface MarketDataProvider {
  readonly id: ProviderId;
  readonly name: string;
  getQuotes(symbols: string[]): Promise<Record<string, MarketQuote>>;
  getCandles(symbol: string, timeframe: Timeframe, limit?: number): Promise<CandleSeriesResponse>;
  searchInstruments(query: string): Promise<Instrument[]>;
  getNews(symbol?: string): Promise<MarketNewsItem[]>;
  getEconomicCalendar(): Promise<EconomicEvent[]>;
}

export type StreamConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface StreamTick {
  symbol: string;
  price: number;
  volume?: number;
  timestamp: number;
}
