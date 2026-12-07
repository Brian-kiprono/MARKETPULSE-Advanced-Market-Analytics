interface SparklineProps {
  values: number[];
  positive: boolean;
  width?: number;
  height?: number;
}

export function Sparkline({ values, positive, width = 72, height = 22 }: SparklineProps) {
  if (!values || values.length < 2) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;

  const points = values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * (width - 2) + 1;
      const y = height - 2 - ((v - min) / span) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const stroke = positive ? 'var(--mp-up)' : 'var(--mp-down)';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
