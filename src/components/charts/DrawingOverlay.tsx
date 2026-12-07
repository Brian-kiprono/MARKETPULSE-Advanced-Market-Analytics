import { useCallback, useEffect, useRef, useState } from 'react';
import type { IChartApi, ISeriesApi, SeriesType, Time } from 'lightweight-charts';
import type { ChartDrawing, DrawingPoint, DrawingToolType, OHLCVBar } from '../../types/market';
import { formatPrice } from '../../utils/financialMath';

interface DrawingOverlayProps {
  chart: IChartApi | null;
  mainSeries: ISeriesApi<SeriesType> | null;
  bars: OHLCVBar[];
  symbol: string;
  precision: number;
  activeTool: DrawingToolType;
  drawings: ChartDrawing[];
  selectedDrawingId: string | null;
  onSelectDrawing: (id: string | null) => void;
  onAddDrawing: (drawing: Omit<ChartDrawing, 'id' | 'createdAt'>) => void;
  onUpdateDrawing: (id: string, patch: Partial<ChartDrawing>) => void;
}

interface ScreenPoint {
  x: number;
  y: number;
}

const FIB_RETRACEMENT_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const FIB_EXTENSION_LEVELS = [0, 0.618, 1, 1.618, 2.618];

export function DrawingOverlay({
  chart,
  mainSeries,
  bars,
  symbol,
  precision,
  activeTool,
  drawings,
  selectedDrawingId,
  onSelectDrawing,
  onAddDrawing,
  onUpdateDrawing,
}: DrawingOverlayProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [, setRenderTick] = useState(0);
  const [draftPoint, setDraftPoint] = useState<DrawingPoint | null>(null);
  const [hoverPoint, setHoverPoint] = useState<DrawingPoint | null>(null);
  const [draggingHandle, setDraggingHandle] = useState<{
    drawingId: string;
    pointIndex: number;
  } | null>(null);

  const forceReposition = useCallback(() => {
    setRenderTick((t) => (t + 1) % 1_000_000);
  }, []);

  useEffect(() => {
    if (!chart) return;
    const ts = chart.timeScale();
    ts.subscribeVisibleLogicalRangeChange(forceReposition);
    ts.subscribeSizeChange(forceReposition);
    return () => {
      ts.unsubscribeVisibleLogicalRangeChange(forceReposition);
      ts.unsubscribeSizeChange(forceReposition);
    };
  }, [chart, forceReposition]);

  const toScreen = useCallback(
    (pt: DrawingPoint): ScreenPoint | null => {
      if (!chart || !mainSeries) return null;
      let x: number | null = chart.timeScale().timeToCoordinate(pt.time as Time);
      if (x === null && bars.length >= 2) {
        // Extrapolate smoothly when time falls beyond loaded bars
        const firstX = chart.timeScale().timeToCoordinate(bars[0].time as Time);
        const lastX = chart.timeScale().timeToCoordinate(bars[bars.length - 1].time as Time);
        const timeSpan = bars[bars.length - 1].time - bars[0].time;
        if (firstX !== null && lastX !== null && timeSpan > 0) {
          const pxPerSec = (lastX - firstX) / timeSpan;
          x = firstX + (pt.time - bars[0].time) * pxPerSec;
        }
      }
      const y = mainSeries.priceToCoordinate(pt.price);
      if (x === null || y === null) return null;
      return { x, y };
    },
    [chart, mainSeries, bars]
  );

  const toDomain = useCallback(
    (clientX: number, clientY: number): DrawingPoint | null => {
      if (!chart || !mainSeries || !svgRef.current) return null;
      const rect = svgRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      let timeVal = chart.timeScale().coordinateToTime(x) as number | null;
      if (timeVal === null && bars.length >= 2) {
        const firstX = chart.timeScale().timeToCoordinate(bars[0].time as Time);
        const lastX = chart.timeScale().timeToCoordinate(bars[bars.length - 1].time as Time);
        const timeSpan = bars[bars.length - 1].time - bars[0].time;
        if (firstX !== null && lastX !== null && lastX !== firstX && timeSpan > 0) {
          const ratio = (x - firstX) / (lastX - firstX);
          timeVal = Math.round(bars[0].time + ratio * timeSpan);
        } else {
          timeVal = bars[bars.length - 1].time;
        }
      }

      const priceVal = mainSeries.coordinateToPrice(y);
      if (timeVal === null || priceVal === null) return null;
      return { time: Number(timeVal), price: Number(priceVal) };
    },
    [chart, mainSeries, bars]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool === 'cursor') {
      if (e.target === svgRef.current) {
        onSelectDrawing(null);
      }
      return;
    }

    const pt = toDomain(e.clientX, e.clientY);
    if (!pt) return;

    // Single-click tools
    if (
      activeTool === 'horizontal' ||
      activeTool === 'vertical' ||
      activeTool === 'text' ||
      activeTool === 'price-label'
    ) {
      let text: string | undefined;
      if (activeTool === 'text') {
        text = 'Note';
      } else if (activeTool === 'price-label') {
        text = formatPrice(pt.price, precision);
      }
      onAddDrawing({
        symbol,
        tool: activeTool,
        points: [pt],
        color: '#3B82F6',
        lineWidth: 1.5,
        text,
        visible: true,
        locked: false,
      });
      setDraftPoint(null);
      return;
    }

    // Two-click tools
    if (!draftPoint) {
      setDraftPoint(pt);
      setHoverPoint(pt);
    } else {
      onAddDrawing({
        symbol,
        tool: activeTool,
        points: [draftPoint, pt],
        color: activeTool === 'measure' ? '#F59E0B' : '#3B82F6',
        lineWidth: 1.5,
        visible: true,
        locked: false,
      });
      setDraftPoint(null);
      setHoverPoint(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingHandle) {
      const pt = toDomain(e.clientX, e.clientY);
      if (!pt) return;
      const target = drawings.find((d) => d.id === draggingHandle.drawingId);
      if (!target || target.locked) return;
      const nextPoints = target.points.map((p, idx) =>
        idx === draggingHandle.pointIndex ? pt : p
      );
      onUpdateDrawing(target.id, { points: nextPoints });
      return;
    }

    if (activeTool !== 'cursor' && draftPoint) {
      const pt = toDomain(e.clientX, e.clientY);
      if (pt) setHoverPoint(pt);
    }
  };

  const handlePointerUp = () => {
    if (draggingHandle) {
      setDraggingHandle(null);
    }
  };

  const symbolDrawings = drawings.filter((d) => d.symbol === symbol && d.visible);
  const svgWidth = svgRef.current?.clientWidth || 1200;
  const svgHeight = svgRef.current?.clientHeight || 500;

  const renderShape = (
    tool: Exclude<DrawingToolType, 'cursor'>,
    points: DrawingPoint[],
    color: string,
    lineWidth: number,
    isSelected: boolean,
    drawingId?: string,
    text?: string
  ) => {
    const p1 = points[0] ? toScreen(points[0]) : null;
    const p2 = points[1] ? toScreen(points[1]) : null;
    if (!p1) return null;

    const strokeDash = isSelected ? '4 2' : undefined;

    if (tool === 'horizontal') {
      return (
        <g key={drawingId ?? 'draft'}>
          <line
            x1={0}
            y1={p1.y}
            x2={svgWidth}
            y2={p1.y}
            stroke={color}
            strokeWidth={lineWidth}
            strokeDasharray={strokeDash}
          />
          <rect x={6} y={p1.y - 11} width={68} height={18} rx={3} fill={color} />
          <text x={11} y={p1.y + 2} fill="#FFFFFF" fontSize="10" fontFamily="JetBrains Mono">
            {formatPrice(points[0].price, precision)}
          </text>
        </g>
      );
    }

    if (tool === 'vertical') {
      return (
        <line
          key={drawingId ?? 'draft'}
          x1={p1.x}
          y1={0}
          x2={p1.x}
          y2={svgHeight}
          stroke={color}
          strokeWidth={lineWidth}
          strokeDasharray="4 3"
        />
      );
    }

    if (tool === 'text' || tool === 'price-label') {
      const label = text || formatPrice(points[0].price, precision);
      return (
        <g key={drawingId ?? 'draft'}>
          <rect
            x={p1.x}
            y={p1.y - 22}
            width={Math.max(58, label.length * 7 + 14)}
            height={22}
            rx={4}
            fill={color}
          />
          <text
            x={p1.x + 7}
            y={p1.y - 8}
            fill="#FFFFFF"
            fontSize="11"
            fontFamily="JetBrains Mono"
          >
            {label}
          </text>
        </g>
      );
    }

    if (!p2) return null;

    if (tool === 'trendline') {
      return (
        <line
          key={drawingId ?? 'draft'}
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke={color}
          strokeWidth={lineWidth}
        />
      );
    }

    if (tool === 'ray') {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const ext = 2500;
      return (
        <line
          key={drawingId ?? 'draft'}
          x1={p1.x}
          y1={p1.y}
          x2={p1.x + (dx / len) * ext}
          y2={p1.y + (dy / len) * ext}
          stroke={color}
          strokeWidth={lineWidth}
        />
      );
    }

    if (tool === 'rectangle') {
      const x = Math.min(p1.x, p2.x);
      const y = Math.min(p1.y, p2.y);
      const w = Math.abs(p2.x - p1.x);
      const h = Math.abs(p2.y - p1.y);
      return (
        <rect
          key={drawingId ?? 'draft'}
          x={x}
          y={y}
          width={w}
          height={h}
          fill={color}
          fillOpacity={0.14}
          stroke={color}
          strokeWidth={lineWidth}
        />
      );
    }

    if (tool === 'channel') {
      const offset = 36;
      return (
        <g key={drawingId ?? 'draft'}>
          <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={color} strokeWidth={lineWidth} />
          <line
            x1={p1.x}
            y1={p1.y - offset}
            x2={p2.x}
            y2={p2.y - offset}
            stroke={color}
            strokeWidth={lineWidth}
            strokeDasharray="4 3"
          />
          <polygon
            points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p2.x},${p2.y - offset} ${p1.x},${p1.y - offset}`}
            fill={color}
            fillOpacity={0.09}
          />
        </g>
      );
    }

    if (tool === 'fib-retracement' || tool === 'fib-extension') {
      const levels = tool === 'fib-retracement' ? FIB_RETRACEMENT_LEVELS : FIB_EXTENSION_LEVELS;
      const xStart = Math.min(p1.x, p2.x);
      const xEnd = Math.max(p1.x, p2.x, xStart + 120);
      const priceDiff = points[1].price - points[0].price;

      return (
        <g key={drawingId ?? 'draft'}>
          <line
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={color}
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          {levels.map((lvl) => {
            const lvlPrice =
              tool === 'fib-retracement'
                ? points[1].price - priceDiff * lvl
                : points[0].price + priceDiff * lvl;
            const y = mainSeries?.priceToCoordinate(lvlPrice);
            if (y === null || y === undefined) return null;
            return (
              <g key={lvl}>
                <line
                  x1={xStart}
                  y1={y}
                  x2={xEnd}
                  y2={y}
                  stroke={color}
                  strokeOpacity={0.75}
                  strokeWidth={1}
                />
                <text
                  x={xStart + 4}
                  y={y - 3}
                  fill={color}
                  fontSize="10"
                  fontFamily="JetBrains Mono"
                >
                  {(lvl * 100).toFixed(1)}% ({formatPrice(lvlPrice, precision)})
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    if (tool === 'measure') {
      const x = Math.min(p1.x, p2.x);
      const y = Math.min(p1.y, p2.y);
      const w = Math.abs(p2.x - p1.x);
      const h = Math.abs(p2.y - p1.y);
      const diff = points[1].price - points[0].price;
      const pct = points[0].price !== 0 ? (diff / points[0].price) * 100 : 0;
      const label = `${diff >= 0 ? '+' : ''}${formatPrice(diff, precision)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;

      return (
        <g key={drawingId ?? 'draft'}>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill={diff >= 0 ? '#10B981' : '#EF4444'}
            fillOpacity={0.14}
            stroke={diff >= 0 ? '#10B981' : '#EF4444'}
            strokeWidth={1.2}
          />
          <rect
            x={x + w / 2 - 76}
            y={y + h / 2 - 11}
            width={152}
            height={22}
            rx={4}
            fill="#0F172A"
            fillOpacity={0.9}
          />
          <text
            x={x + w / 2}
            y={y + h / 2 + 4}
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="11"
            fontFamily="JetBrains Mono"
          >
            {label}
          </text>
        </g>
      );
    }

    return null;
  };

  const interactivePointerEvents = activeTool !== 'cursor' || draggingHandle !== null;

  return (
    <svg
      ref={svgRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`absolute inset-0 z-10 w-full h-full ${
        interactivePointerEvents ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
      }`}
    >
      {symbolDrawings.map((d) => {
        const isSelected = d.id === selectedDrawingId;
        return (
          <g
            key={d.id}
            className="pointer-events-auto cursor-pointer"
            onClick={(ev) => {
              ev.stopPropagation();
              onSelectDrawing(d.id);
            }}
          >
            {renderShape(d.tool, d.points, d.color, d.lineWidth, isSelected, d.id, d.text)}
            {isSelected &&
              !d.locked &&
              d.points.map((pt, idx) => {
                const sp = toScreen(pt);
                if (!sp) return null;
                return (
                  <circle
                    key={idx}
                    cx={sp.x}
                    cy={sp.y}
                    r={5}
                    fill="#FFFFFF"
                    stroke={d.color}
                    strokeWidth={2}
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(ev) => {
                      ev.stopPropagation();
                      setDraggingHandle({ drawingId: d.id, pointIndex: idx });
                    }}
                  />
                );
              })}
          </g>
        );
      })}

      {activeTool !== 'cursor' &&
        draftPoint &&
        hoverPoint &&
        renderShape(activeTool, [draftPoint, hoverPoint], '#3B82F6', 1.5, true)}
    </svg>
  );
}
