import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type Time,
} from 'lightweight-charts';
import { getInstrument } from '../../config/instruments';
import { marketDataService } from '../../services/market-data/serverProxyProvider';
import type {
  ChartDrawing,
  ChartPanelConfig,
  DataQuality,
  DrawingToolType,
  OHLCVBar,
} from '../../types/market';
import {
  computeHeikinAshi,
  formatCompactNumber,
  formatPrice,
  formatTimestamp,
} from '../../utils/financialMath';
import { computeIndicator } from '../../utils/indicators';
import { DataQualityLabel } from './DataQualityTag';
import { DrawingOverlay } from './DrawingOverlay';

interface ChartCanvasProps {
  panel: ChartPanelConfig;
  isDark: boolean;
  timezoneMode: 'local' | 'utc';
  activeDrawingTool: DrawingToolType;
  drawings: ChartDrawing[];
  selectedDrawingId: string | null;
  onSelectDrawing: (id: string | null) => void;
  onAddDrawing: (drawing: Omit<ChartDrawing, 'id' | 'createdAt'>) => void;
  onUpdateDrawing: (id: string, patch: Partial<ChartDrawing>) => void;
  syncCrosshairTime?: number | null;
  onCrosshairTimeChange?: (time: number | null) => void;
  onRegisterScreenshot?: (fn: () => string | null) => void;
}

interface LegendReadout {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function ChartCanvas({
  panel,
  isDark,
  timezoneMode,
  activeDrawingTool,
  drawings,
  selectedDrawingId,
  onSelectDrawing,
  onAddDrawing,
  onUpdateDrawing,
  syncCrosshairTime,
  onCrosshairTimeChange,
  onRegisterScreenshot,
}: ChartCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<SeriesType> | null>(null);

  const [bars, setBars] = useState<OHLCVBar[]>([]);
  const [dataQuality, setDataQuality] = useState<DataQuality>('demonstration');
  const [sourceName, setSourceName] = useState<string>('Demonstration Engine');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [legend, setLegend] = useState<LegendReadout | null>(null);
  const [chartInstance, setChartInstance] = useState<IChartApi | null>(null);
  const [mainSeriesInstance, setMainSeriesInstance] =
    useState<ISeriesApi<SeriesType> | null>(null);

  const instrument = getInstrument(panel.symbol);
  const precision = instrument?.pricePrecision ?? 2;

  // Fetch historical OHLCV bars whenever symbol or timeframe changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    marketDataService
      .getCandles(panel.symbol, panel.timeframe, 240)
      .then((res) => {
        if (cancelled) return;
        setBars(res.bars);
        setDataQuality(res.dataQuality);
        setSourceName(res.source);
        if (res.bars.length > 0) {
          const last = res.bars[res.bars.length - 1];
          setLegend({
            time: last.time,
            open: last.open,
            high: last.high,
            low: last.low,
            close: last.close,
            volume: last.volume,
          });
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load chart data');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [panel.symbol, panel.timeframe]);

  const displayBars = useMemo(() => {
    if (panel.chartType === 'heikin-ashi') {
      return computeHeikinAshi(bars);
    }
    return bars;
  }, [bars, panel.chartType]);

  // Build and configure Lightweight Charts v5 instance
  useEffect(() => {
    const el = containerRef.current;
    if (!el || displayBars.length === 0) return;

    const bgColor = isDark ? '#0B0E14' : '#FFFFFF';
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)';
    const borderColor = isDark ? '#222B3A' : '#E2E8F0';
    const upColor = isDark ? '#10B981' : '#16A34A';
    const downColor = isDark ? '#EF4444' : '#DC2626';

    const chart = createChart(el, {
      width: el.clientWidth,
      height: el.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: bgColor },
        textColor,
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { labelBackgroundColor: isDark ? '#1E293B' : '#0F172A' },
        horzLine: { labelBackgroundColor: isDark ? '#1E293B' : '#0F172A' },
      },
      rightPriceScale: {
        borderColor,
      },
      timeScale: {
        borderColor,
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;
    setChartInstance(chart);

    // Main price series based on selected ChartType
    let mainSeries: ISeriesApi<SeriesType>;
    const priceFormat = {
      type: 'price' as const,
      precision,
      minMove: Math.pow(10, -precision),
    };

    if (panel.chartType === 'candlestick' || panel.chartType === 'heikin-ashi') {
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor,
        downColor,
        borderUpColor: upColor,
        borderDownColor: downColor,
        wickUpColor: upColor,
        wickDownColor: downColor,
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({
          time: b.time as Time,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      );
    } else if (panel.chartType === 'hollow') {
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: 'transparent',
        downColor,
        borderUpColor: upColor,
        borderDownColor: downColor,
        wickUpColor: upColor,
        wickDownColor: downColor,
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({
          time: b.time as Time,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      );
    } else if (panel.chartType === 'bar') {
      mainSeries = chart.addSeries(BarSeries, {
        upColor,
        downColor,
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({
          time: b.time as Time,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      );
    } else if (panel.chartType === 'line') {
      mainSeries = chart.addSeries(LineSeries, {
        color: '#3B82F6',
        lineWidth: 2,
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({ time: b.time as Time, value: b.close }))
      );
    } else if (panel.chartType === 'area') {
      mainSeries = chart.addSeries(AreaSeries, {
        lineColor: '#3B82F6',
        topColor: 'rgba(59, 130, 246, 0.28)',
        bottomColor: 'rgba(59, 130, 246, 0.02)',
        lineWidth: 2,
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({ time: b.time as Time, value: b.close }))
      );
    } else if (panel.chartType === 'baseline') {
      const baseValue = displayBars[0].close;
      mainSeries = chart.addSeries(BaselineSeries, {
        baseValue: { type: 'price', price: baseValue },
        topLineColor: upColor,
        topFillColor1: 'rgba(16, 185, 129, 0.22)',
        topFillColor2: 'rgba(16, 185, 129, 0.02)',
        bottomLineColor: downColor,
        bottomFillColor1: 'rgba(239, 68, 68, 0.02)',
        bottomFillColor2: 'rgba(239, 68, 68, 0.22)',
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({ time: b.time as Time, value: b.close }))
      );
    } else {
      // Histogram
      mainSeries = chart.addSeries(HistogramSeries, {
        color: '#3B82F6',
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({
          time: b.time as Time,
          value: b.close,
          color: b.close >= b.open ? upColor : downColor,
        }))
      );
    }

    mainSeriesRef.current = mainSeries;
    setMainSeriesInstance(mainSeries);

    // Compute and attach indicators (pane 0 for overlays, separate panes >= 1 for oscillators)
    let nextPaneIndex = 1;
    const barByTime = new Map<number, OHLCVBar>(bars.map((b) => [b.time, b]));

    for (const ind of panel.indicators) {
      if (!ind.visible) continue;
      const computed = computeIndicator(ind.id, bars, ind.params, ind.color);
      const paneIdx = computed.placement === 'overlay' ? 0 : nextPaneIndex++;

      if (computed.histograms) {
        for (const h of computed.histograms) {
          const histSeries = chart.addSeries(
            HistogramSeries,
            {
              priceScaleId: 'right',
              priceFormat: { type: 'volume' },
            },
            paneIdx
          );
          histSeries.setData(
            h.data.map((pt) => ({
              time: pt.time as Time,
              value: pt.value,
              color: pt.color,
            }))
          );
        }
      }

      for (const line of computed.lines) {
        const lineSeries = chart.addSeries(
          LineSeries,
          {
            color: line.key === computed.lines[0]?.key ? ind.color : line.defaultColor || ind.color,
            lineWidth: (line.lineWidth as 1 | 2 | 3 | 4) ?? 1,
            lineStyle: line.lineStyle === 'dashed' ? LineStyle.Dashed : LineStyle.Solid,
            priceLineVisible: false,
            lastValueVisible: true,
          },
          paneIdx
        );
        lineSeries.setData(
          line.data.map((pt) => ({ time: pt.time as Time, value: pt.value }))
        );
      }
    }

    // Balance pane heights nicely when multiple panes exist
    const panes = chart.panes();
    if (panes.length > 1) {
      panes[0].setStretchFactor(3);
      for (let i = 1; i < panes.length; i++) {
        panes[i].setStretchFactor(1);
      }
    }

    chart.timeScale().fitContent();

    // Crosshair hover readout & multi-chart sync broadcast
    chart.subscribeCrosshairMove((param) => {
      if (!param.time || typeof param.time !== 'number') {
        onCrosshairTimeChange?.(null);
        return;
      }
      const hovered = barByTime.get(param.time);
      if (hovered) {
        setLegend({
          time: hovered.time,
          open: hovered.open,
          high: hovered.high,
          low: hovered.low,
          close: hovered.close,
          volume: hovered.volume,
        });
      }
      onCrosshairTimeChange?.(param.time);
    });

    if (onRegisterScreenshot) {
      onRegisterScreenshot(() => {
        try {
          const canvas = chart.takeScreenshot(true, false);
          return canvas.toDataURL('image/png');
        } catch {
          return null;
        }
      });
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          chart.applyOptions({ width, height });
        }
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
      mainSeriesRef.current = null;
      setChartInstance(null);
      setMainSeriesInstance(null);
    };
  }, [
    displayBars,
    bars,
    isDark,
    panel.chartType,
    panel.indicators,
    precision,
    onCrosshairTimeChange,
    onRegisterScreenshot,
  ]);

  // Synchronize external crosshair timestamp across panels
  useEffect(() => {
    const chart = chartRef.current;
    const series = mainSeriesRef.current;
    if (!chart || !series || syncCrosshairTime === undefined) return;
    if (syncCrosshairTime === null) {
      chart.clearCrosshairPosition();
      return;
    }
    const bar = bars.find((b) => b.time === syncCrosshairTime);
    if (bar) {
      chart.setCrosshairPosition(bar.close, syncCrosshairTime as Time, series);
    }
  }, [syncCrosshairTime, bars]);

  const activeLegend = legend;
  const isUp = activeLegend ? activeLegend.close >= activeLegend.open : true;

  return (
    <div className="relative flex-1 w-full h-full min-h-[260px] overflow-hidden bg-white dark:bg-[#0B0E14]">
      {/* Top-Left OHLCV & Data Source Legend */}
      <div className="pointer-events-none absolute top-2 left-3 z-20 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] bg-white/85 dark:bg-[#0B0E14]/85 backdrop-blur-sm px-2 py-1 rounded border border-slate-200/70 dark:border-[#222B3A]/80">
        <span className="font-display font-semibold text-slate-900 dark:text-slate-100">
          {panel.symbol}
        </span>
        <span className="text-slate-400 dark:text-slate-500">·</span>
        <span className="font-mono text-slate-600 dark:text-slate-300">{panel.timeframe}</span>
        <span className="text-slate-400 dark:text-slate-500">·</span>
        <DataQualityLabel quality={dataQuality} source={sourceName} />

        {activeLegend && (
          <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">
              O{' '}
              <span className={isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                {formatPrice(activeLegend.open, precision)}
              </span>
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              H{' '}
              <span className={isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                {formatPrice(activeLegend.high, precision)}
              </span>
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              L{' '}
              <span className={isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                {formatPrice(activeLegend.low, precision)}
              </span>
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              C{' '}
              <span className={isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                {formatPrice(activeLegend.close, precision)}
              </span>
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Vol <span className="text-slate-700 dark:text-slate-200">{formatCompactNumber(activeLegend.volume)}</span>
            </span>
            <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
              {formatTimestamp(activeLegend.time, timezoneMode, panel.timeframe !== '1D')}
            </span>
          </div>
        )}
      </div>

      {loading && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/70 dark:bg-[#0B0E14]/70">
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Loading {panel.symbol} ({panel.timeframe}) historical bars...
          </div>
        </div>
      )}

      {error && !loading && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6">
          <div className="max-w-sm text-center border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 rounded-lg p-4">
            <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
          </div>
        </div>
      )}

      <div ref={containerRef} className="w-full h-full" />

      <DrawingOverlay
        chart={chartInstance}
        mainSeries={mainSeriesInstance}
        bars={displayBars}
        symbol={panel.symbol}
        precision={precision}
        activeTool={activeDrawingTool}
        drawings={drawings}
        selectedDrawingId={selectedDrawingId}
        onSelectDrawing={onSelectDrawing}
        onAddDrawing={onAddDrawing}
        onUpdateDrawing={onUpdateDrawing}
      />
    </div>
  );
}
