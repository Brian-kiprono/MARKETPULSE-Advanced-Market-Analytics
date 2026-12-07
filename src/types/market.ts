export type AssetClass = 'stock' | 'crypto' | 'forex' | 'index' | 'commodity' | 'etf';

export type DataQuality =
  | 'live'
  | 'delayed'
  | 'historical'
  | 'cached'
  | 'demonstration';

export type ProviderId =
  | 'demonstration'
  | 'coingecko'
  | 'twelvedata'
  | 'finnhub'
  | 'alphavantage';

export type Timeframe =
  | '1m'
  | '3m'
  | '5m'
  | '15m'
  | '30m'
  | '1h'
  | '2h'
  | '4h'
  | '1D'
  | '1W'
  | '1M';

export type ChartType =
  | 'candlestick'
  | 'hollow'
  | 'bar'
  | 'line'
  | 'area'
  | 'baseline'
  | 'heikin-ashi'
  | 'histogram';

export interface Instrument {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  exchange: string;
  currency: string;
  sector?: string;
  pricePrecision: number;
  basePrice: number;
  marketCap?: number;
  description?: string;
  supportedTimeframes: Timeframe[];
  providerIds: ProviderId[];
}

export interface OHLCVBar {
  /** Unix timestamp in seconds (UTC) */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketQuote {
  symbol: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  marketCap?: number;
  volatility24h?: number;
  rsi14?: number;
  sma50?: number;
  sma200?: number;
  sparkline?: number[];
  timestamp: number; // Unix ms UTC
  dataQuality: DataQuality;
  source: string;
  currency: string;
}

export interface CandleSeriesResponse {
  symbol: string;
  timeframe: Timeframe;
  bars: OHLCVBar[];
  dataQuality: DataQuality;
  source: string;
  fetchedAt: number;
  note?: string;
}

export type IndicatorId =
  | 'SMA'
  | 'EMA'
  | 'WMA'
  | 'MACD'
  | 'PSAR'
  | 'ADX'
  | 'RSI'
  | 'STOCH'
  | 'STOCH_RSI'
  | 'CCI'
  | 'ROC'
  | 'WILLIAMS_R'
  | 'BB'
  | 'ATR'
  | 'KC'
  | 'DC'
  | 'VOLUME'
  | 'OBV'
  | 'VWAP'
  | 'ADL'
  | 'MFI';

export type IndicatorCategory = 'trend' | 'momentum' | 'volatility' | 'volume';

export interface IndicatorDefinition {
  id: IndicatorId;
  name: string;
  shortName: string;
  category: IndicatorCategory;
  placement: 'overlay' | 'pane';
  description: string;
  defaultParams: Record<string, number>;
  paramLabels: Record<string, string>;
  defaultColor: string;
}

export interface IndicatorInstance {
  instanceId: string;
  id: IndicatorId;
  params: Record<string, number>;
  color: string;
  secondaryColor?: string;
  visible: boolean;
}

export type DrawingToolType =
  | 'cursor'
  | 'horizontal'
  | 'vertical'
  | 'trendline'
  | 'ray'
  | 'rectangle'
  | 'channel'
  | 'fib-retracement'
  | 'fib-extension'
  | 'text'
  | 'price-label'
  | 'measure';

export interface DrawingPoint {
  time: number;
  price: number;
}

export interface ChartDrawing {
  id: string;
  symbol: string;
  tool: Exclude<DrawingToolType, 'cursor'>;
  points: DrawingPoint[];
  color: string;
  lineWidth: number;
  text?: string;
  visible: boolean;
  locked: boolean;
  createdAt: number;
}

export interface Watchlist {
  id: string;
  name: string;
  symbols: string[];
  createdAt: number;
  updatedAt: number;
}

export type AlertConditionType =
  | 'price_above'
  | 'price_below'
  | 'percent_change_up'
  | 'percent_change_down'
  | 'volume_above'
  | 'rsi_above'
  | 'rsi_below';

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: AlertConditionType;
  threshold: number;
  enabled: boolean;
  triggered: boolean;
  triggeredAt?: number;
  triggeredPrice?: number;
  createdAt: number;
  expiresAt?: number;
  note?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  symbol?: string;
  severity: 'info' | 'warning' | 'alert';
  createdAt: number;
  read: boolean;
}

export interface PortfolioTransaction {
  id: string;
  symbol: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  date: string; // ISO YYYY-MM-DD
  fees: number;
  entrySource: 'manual' | 'imported';
  note?: string;
}

export interface PortfolioPosition {
  id: string;
  symbol: string;
  quantity: number;
  averageCost: number;
  purchaseDate: string;
  entrySource: 'manual' | 'imported';
  note?: string;
}

export interface Portfolio {
  id: string;
  name: string;
  currency: string;
  positions: PortfolioPosition[];
  transactions: PortfolioTransaction[];
  createdAt: number;
}

export interface MarketNewsItem {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: number; // Unix ms
  symbols: string[];
  assetClass: AssetClass | 'macro';
  category: string;
  dataQuality: DataQuality;
}

export interface EconomicEvent {
  id: string;
  title: string;
  country: string;
  currency: string;
  scheduledAt: number; // Unix ms
  importance: 'high' | 'medium' | 'low';
  category: string;
  previous?: string;
  forecast?: string;
  actual?: string;
  dataQuality: DataQuality;
}

export interface ScreenerFilterState {
  search: string;
  assetClass: AssetClass | 'all';
  sector: string;
  exchange: string;
  minPrice?: number;
  maxPrice?: number;
  minChangePct?: number;
  maxChangePct?: number;
  minVolume?: number;
  minRsi?: number;
  maxRsi?: number;
  maRelation: 'all' | 'above_sma50' | 'below_sma50' | 'above_sma200' | 'golden_cross';
}

export interface SavedScreenerConfig {
  id: string;
  name: string;
  filters: ScreenerFilterState;
  createdAt: number;
}

export type WorkspaceSection =
  | 'overview'
  | 'charts'
  | 'screener'
  | 'heatmaps'
  | 'analytics'
  | 'portfolio'
  | 'alerts'
  | 'intelligence'
  | 'asset'
  | 'settings';

export type ChartLayoutMode = '1x1' | '2x1' | '2x2';

export interface ChartPanelConfig {
  panelId: string;
  symbol: string;
  timeframe: Timeframe;
  chartType: ChartType;
  indicators: IndicatorInstance[];
}

export type ThemePreference = 'dark' | 'light' | 'system';

export interface ProviderCapability {
  id: ProviderId;
  name: string;
  configured: boolean;
  requiresKey: boolean;
  supportedMarkets: AssetClass[];
  hasHistorical: boolean;
  hasWebSocket: boolean;
  hasNews: boolean;
  freeTierSummary: string;
  rateLimitNote: string;
  licenseNote: string;
}
