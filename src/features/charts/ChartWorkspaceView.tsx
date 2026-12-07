import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Columns2,
  Eye,
  EyeOff,
  Grid2x2,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer,
  PenTool,
  Plus,
  Ruler,
  SlidersHorizontal,
  Square,
  SquareActivity,
  Trash2,
  TrendingUp,
  Type,
  Unlock,
  X,
} from 'lucide-react';
import { INSTRUMENTS, getInstrument } from '../../config/instruments';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type {
  ChartLayoutMode,
  ChartType,
  DrawingToolType,
  IndicatorCategory,
  Timeframe,
} from '../../types/market';
import { INDICATOR_CATALOG, getIndicatorDefinition } from '../../utils/indicators';
import { ChartCanvas } from '../../components/charts/ChartCanvas';

const CHART_TYPES: { id: ChartType; label: string }[] = [
  { id: 'candlestick', label: 'Candlestick' },
  { id: 'hollow', label: 'Hollow Candle' },
  { id: 'bar', label: 'OHLC Bars' },
  { id: 'heikin-ashi', label: 'Heikin-Ashi' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'baseline', label: 'Baseline' },
  { id: 'histogram', label: 'Histogram' },
];

const DRAWING_TOOLS: {
  id: DrawingToolType;
  label: string;
  icon: typeof MousePointer;
}[] = [
  { id: 'cursor', label: 'Pointer / Select', icon: MousePointer },
  { id: 'horizontal', label: 'Horizontal Line', icon: Minus },
  { id: 'vertical', label: 'Vertical Line', icon: Columns2 },
  { id: 'trendline', label: 'Trend Line', icon: TrendingUp },
  { id: 'ray', label: 'Ray', icon: PenTool },
  { id: 'rectangle', label: 'Rectangle Zone', icon: Square },
  { id: 'channel', label: 'Parallel Channel', icon: Activity },
  { id: 'fib-retracement', label: 'Fib Retracement', icon: SlidersHorizontal },
  { id: 'fib-extension', label: 'Fib Extension', icon: SquareActivity },
  { id: 'text', label: 'Text Annotation', icon: Type },
  { id: 'measure', label: 'Price / % Measure', icon: Ruler },
];

export function ChartWorkspaceView() {
  const {
    theme,
    timezoneMode,
    activePanelId,
    layoutMode,
    syncCrosshair,
    syncTimeframe,
    panels,
    activeDrawingTool,
    selectedDrawingId,
    drawings,
    setActivePanelId,
    setLayoutMode,
    setSyncCrosshair,
    setSyncTimeframe,
    updatePanelSymbol,
    updatePanelTimeframe,
    updatePanelChartType,
    addIndicatorToPanel,
    updateIndicatorInPanel,
    removeIndicatorFromPanel,
    setActiveDrawingTool,
    setSelectedDrawingId,
    addDrawing,
    updateDrawing,
    deleteDrawing,
    clearDrawingsForSymbol,
    openAssetDetails,
  } = useWorkspaceStore();

  const [indicatorModalOpen, setIndicatorModalOpen] = useState(false);
  const [indicatorCat, setIndicatorCat] = useState<IndicatorCategory | 'all'>('all');
  const [editingIndicatorId, setEditingIndicatorId] = useState<string | null>(null);
  const [showDrawingsDrawer, setShowDrawingsDrawer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [syncedTime, setSyncedTime] = useState<number | null>(null);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const screenshotFnsRef = useRef<Record<string, () => string | null>>({});

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const activePanel = panels.find((p) => p.panelId === activePanelId) ?? panels[0];
  const activeInstrument = getInstrument(activePanel.symbol);
  const supportedTimeframes: Timeframe[] = activeInstrument?.supportedTimeframes ?? [
    '15m',
    '1h',
    '4h',
    '1D',
    '1W',
  ];

  const visiblePanels = useMemo(() => {
    if (layoutMode === '1x1') return panels.slice(0, 1);
    if (layoutMode === '2x1') return panels.slice(0, 2);
    return panels.slice(0, 4);
  }, [layoutMode, panels]);

  const handleCrosshairBroadcast = useCallback(
    (sourcePanelId: string, time: number | null) => {
      if (!syncCrosshair) return;
      if (sourcePanelId === activePanelId) {
        setSyncedTime(time);
      }
    },
    [syncCrosshair, activePanelId]
  );

  const handleScreenshot = () => {
    const fn = screenshotFnsRef.current[activePanel.panelId];
    if (!fn) return;
    const dataUrl = fn();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `marketpulse-${activePanel.symbol.replace('/', '-')}-${activePanel.timeframe}.png`;
    link.click();
  };

  const toggleFullscreen = () => {
    if (!workspaceRef.current) return;
    if (!document.fullscreenElement) {
      workspaceRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const symbolDrawings = drawings.filter((d) => d.symbol === activePanel.symbol);
  const filteredCatalog =
    indicatorCat === 'all'
      ? INDICATOR_CATALOG
      : INDICATOR_CATALOG.filter((i) => i.category === indicatorCat);

  return (
    <div
      ref={workspaceRef}
      className="flex flex-col h-[calc(100vh-3.5rem)] min-h-[560px] bg-[#F8FAFC] dark:bg-[#0B0E14]"
    >
      {/* Chart Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
        <div className="flex flex-wrap items-center gap-2">
          {/* Symbol Select */}
          <select
            aria-label="Active chart symbol"
            value={activePanel.symbol}
            onChange={(e) => updatePanelSymbol(activePanel.panelId, e.target.value)}
            className="h-8 px-2.5 text-xs font-mono font-semibold rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#171E2B] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {INSTRUMENTS.map((inst) => (
              <option key={inst.symbol} value={inst.symbol}>
                {inst.symbol} · {inst.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => openAssetDetails(activePanel.symbol)}
            className="h-8 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-[#222B3A] rounded hover:bg-slate-100 dark:hover:bg-[#171E2B] transition-colors whitespace-nowrap"
          >
            Asset Profile
          </button>

          {/* Supported Timeframes */}
          <div className="flex items-center gap-0.5 p-0.5 rounded bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-[#222B3A]">
            {supportedTimeframes.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => updatePanelTimeframe(activePanel.panelId, tf)}
                className={`px-2 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap ${
                  activePanel.timeframe === tf
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Chart Type Selector */}
          <select
            aria-label="Chart series type"
            value={activePanel.chartType}
            onChange={(e) => updatePanelChartType(activePanel.panelId, e.target.value as ChartType)}
            className="h-8 px-2 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#171E2B] text-slate-800 dark:text-slate-200"
          >
            {CHART_TYPES.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.label}
              </option>
            ))}
          </select>

          {/* Indicators Button */}
          <button
            type="button"
            onClick={() => setIndicatorModalOpen(true)}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#171E2B] text-slate-800 dark:text-slate-100 hover:border-blue-500 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-blue-500" />
            Indicators ({activePanel.indicators.length})
          </button>
        </div>

        {/* Layout, Sync & Export Controls */}
        <div className="flex items-center gap-1.5">
          {(['1x1', '2x1', '2x2'] as ChartLayoutMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setLayoutMode(mode)}
              title={`Layout ${mode}`}
              className={`h-8 px-2 inline-flex items-center gap-1 text-xs font-mono rounded border transition-colors ${
                layoutMode === mode
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  : 'border-slate-200 dark:border-[#222B3A] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {mode === '1x1' && <Square className="w-3.5 h-3.5" />}
              {mode === '2x1' && <Columns2 className="w-3.5 h-3.5" />}
              {mode === '2x2' && <Grid2x2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{mode}</span>
            </button>
          ))}

          {layoutMode !== '1x1' && (
            <>
              <button
                type="button"
                onClick={() => setSyncCrosshair(!syncCrosshair)}
                className={`h-8 px-2 text-[11px] rounded border transition-colors whitespace-nowrap ${
                  syncCrosshair
                    ? 'border-blue-500/60 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-slate-200 dark:border-[#222B3A] text-slate-500'
                }`}
              >
                Sync Crosshair
              </button>
              <button
                type="button"
                onClick={() => setSyncTimeframe(!syncTimeframe)}
                className={`h-8 px-2 text-[11px] rounded border transition-colors whitespace-nowrap ${
                  syncTimeframe
                    ? 'border-blue-500/60 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-slate-200 dark:border-[#222B3A] text-slate-500'
                }`}
              >
                Sync TF
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowDrawingsDrawer(!showDrawingsDrawer)}
            className="h-8 px-2.5 text-xs rounded border border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171E2B] whitespace-nowrap"
          >
            Drawings ({symbolDrawings.length})
          </button>

          <button
            type="button"
            onClick={handleScreenshot}
            title="Export PNG Screenshot"
            aria-label="Export PNG Screenshot"
            className="h-8 w-8 inline-flex items-center justify-center rounded border border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171E2B]"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="h-8 w-8 inline-flex items-center justify-center rounded border border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171E2B]"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Active Indicators Strip */}
      {activePanel.indicators.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 border-b border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0E131C] text-[11px]">
          <span className="text-slate-500 dark:text-slate-400">Active Studies:</span>
          {activePanel.indicators.map((ind) => {
            const def = getIndicatorDefinition(ind.id);
            const paramSummary = Object.values(ind.params).join(',');
            return (
              <div
                key={ind.instanceId}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
              >
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: ind.color }}
                />
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {def.shortName}
                  {paramSummary ? `(${paramSummary})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateIndicatorInPanel(activePanel.panelId, ind.instanceId, {
                      visible: !ind.visible,
                    })
                  }
                  aria-label={`Toggle ${def.shortName}`}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {ind.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingIndicatorId(
                      editingIndicatorId === ind.instanceId ? null : ind.instanceId
                    )
                  }
                  aria-label={`Configure ${def.shortName}`}
                  className="text-slate-400 hover:text-blue-500"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => removeIndicatorFromPanel(activePanel.panelId, ind.instanceId)}
                  aria-label={`Remove ${def.shortName}`}
                  className="text-slate-400 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Inline Indicator Parameter Editor */}
      {editingIndicatorId && (() => {
        const target = activePanel.indicators.find((i) => i.instanceId === editingIndicatorId);
        if (!target) return null;
        const def = getIndicatorDefinition(target.id);
        return (
          <div className="flex flex-wrap items-center gap-4 px-4 py-2 border-b border-slate-200 dark:border-[#222B3A] bg-blue-50/40 dark:bg-blue-950/20 text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Configure {def.name}
            </span>
            {Object.entries(target.params).map(([key, val]) => (
              <label key={key} className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span>{def.paramLabels[key] ?? key}:</span>
                <input
                  type="number"
                  step={key === 'step' || key === 'max' || key === 'stdDev' || key === 'multiplier' ? '0.01' : '1'}
                  value={val}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (Number.isFinite(num)) {
                      updateIndicatorInPanel(activePanel.panelId, target.instanceId, {
                        params: { ...target.params, [key]: num },
                      });
                    }
                  }}
                  className="w-16 px-1.5 py-0.5 font-mono rounded border border-slate-300 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
                />
              </label>
            ))}
            <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span>Color:</span>
              <input
                type="color"
                value={target.color}
                onChange={(e) =>
                  updateIndicatorInPanel(activePanel.panelId, target.instanceId, {
                    color: e.target.value,
                  })
                }
                className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
              />
            </label>
            <button
              type="button"
              onClick={() => setEditingIndicatorId(null)}
              className="ml-auto text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              Done
            </button>
          </div>
        );
      })()}

      {/* Main Chart + Drawing Tools Rail */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Drawing Tool Strip */}
        <div className="w-11 shrink-0 flex flex-col items-center py-2 gap-1 border-r border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-y-auto">
          {DRAWING_TOOLS.map((tool) => {
            const Icon = tool.icon;
            const active = activeDrawingTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveDrawingTool(tool.id)}
                title={tool.label}
                aria-label={tool.label}
                className={`w-8 h-8 flex items-center justify-center rounded transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#171E2B] hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          {symbolDrawings.length > 0 && (
            <button
              type="button"
              onClick={() => clearDrawingsForSymbol(activePanel.symbol)}
              title={`Clear all drawings on ${activePanel.symbol}`}
              aria-label="Clear drawings"
              className="mt-auto w-8 h-8 flex items-center justify-center rounded text-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Chart Grid (1x1, 2x1, or 2x2) */}
        <div
          className={`flex-1 grid gap-px bg-slate-200 dark:bg-[#222B3A] min-h-0 ${
            layoutMode === '1x1'
              ? 'grid-cols-1 grid-rows-1'
              : layoutMode === '2x1'
              ? 'grid-cols-1 md:grid-cols-2 grid-rows-2 md:grid-rows-1'
              : 'grid-cols-1 md:grid-cols-2 grid-rows-4 md:grid-rows-2'
          }`}
        >
          {visiblePanels.map((panel) => {
            const isSelected = panel.panelId === activePanelId;
            return (
              <div
                key={panel.panelId}
                onClick={() => setActivePanelId(panel.panelId)}
                className={`relative flex flex-col min-h-0 bg-white dark:bg-[#0B0E14] ${
                  layoutMode !== '1x1' && isSelected
                    ? 'ring-1 ring-inset ring-blue-500'
                    : ''
                }`}
              >
                <ChartCanvas
                  panel={panel}
                  isDark={isDark}
                  timezoneMode={timezoneMode}
                  activeDrawingTool={isSelected ? activeDrawingTool : 'cursor'}
                  drawings={drawings}
                  selectedDrawingId={selectedDrawingId}
                  onSelectDrawing={setSelectedDrawingId}
                  onAddDrawing={addDrawing}
                  onUpdateDrawing={updateDrawing}
                  syncCrosshairTime={
                    syncCrosshair && !isSelected ? syncedTime : undefined
                  }
                  onCrosshairTimeChange={(t) => handleCrosshairBroadcast(panel.panelId, t)}
                  onRegisterScreenshot={(fn) => {
                    screenshotFnsRef.current[panel.panelId] = fn;
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Drawings Manager Drawer */}
        {showDrawingsDrawer && (
          <div className="w-64 shrink-0 border-l border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] flex flex-col">
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200 dark:border-[#222B3A]">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Drawings · {activePanel.symbol}
              </span>
              <button
                type="button"
                onClick={() => setShowDrawingsDrawer(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {symbolDrawings.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 p-2">
                  Select a tool from the left drawing rail and click on the chart to place trendlines, Fibonacci levels, zones, or measurements.
                </p>
              ) : (
                symbolDrawings.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => setSelectedDrawingId(d.id)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border text-xs cursor-pointer ${
                      selectedDrawingId === d.id
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-slate-200 dark:border-[#222B3A] hover:bg-slate-50 dark:hover:bg-[#171E2B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium capitalize text-slate-800 dark:text-slate-200 truncate">
                        {d.tool.replace('-', ' ')}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">
                        {d.points[0]?.price.toFixed(2)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateDrawing(d.id, { visible: !d.visible });
                        }}
                        aria-label="Toggle visibility"
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {d.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateDrawing(d.id, { locked: !d.locked });
                        }}
                        aria-label="Toggle lock"
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {d.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteDrawing(d.id);
                        }}
                        aria-label="Delete drawing"
                        className="p-1 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Technical Indicators Catalog Modal */}
      {indicatorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Technical Indicators Library ({INDICATOR_CATALOG.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Indicators are calculated client-side from validated OHLCV series. Educational interpretations only.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIndicatorModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-200 dark:border-[#222B3A] overflow-x-auto">
              {(['all', 'trend', 'momentum', 'volatility', 'volume'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setIndicatorCat(cat)}
                  className={`px-3 py-1 text-xs font-medium rounded capitalize whitespace-nowrap transition-colors ${
                    indicatorCat === cat
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#171E2B]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1A2230]">
              {filteredCatalog.map((ind) => (
                <div
                  key={ind.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-[#171E2B]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {ind.name}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {ind.placement === 'overlay' ? 'Price Overlay' : 'Lower Pane'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {ind.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addIndicatorToPanel(activePanel.panelId, ind.id);
                      setIndicatorModalOpen(false);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
