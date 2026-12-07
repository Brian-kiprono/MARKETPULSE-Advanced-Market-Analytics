import type { DataQuality } from '../../types/market';

interface DataQualityLabelProps {
  quality: DataQuality;
  source?: string;
  compact?: boolean;
}

const QUALITY_META: Record<DataQuality, { label: string; colorClass: string }> = {
  live: {
    label: 'LIVE',
    colorClass: 'text-emerald-600 dark:text-emerald-400',
  },
  delayed: {
    label: 'DELAYED',
    colorClass: 'text-amber-600 dark:text-amber-400',
  },
  historical: {
    label: 'HISTORICAL',
    colorClass: 'text-blue-600 dark:text-blue-400',
  },
  cached: {
    label: 'CACHED',
    colorClass: 'text-slate-600 dark:text-slate-300',
  },
  demonstration: {
    label: 'DEMO',
    colorClass: 'text-amber-600 dark:text-amber-400',
  },
};

export function DataQualityLabel({ quality, source, compact = false }: DataQualityLabelProps) {
  const meta = QUALITY_META[quality];
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-tight whitespace-nowrap">
      <span className={`font-semibold ${meta.colorClass}`}>{meta.label}</span>
      {!compact && source && (
        <>
          <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
            {source}
          </span>
        </>
      )}
    </span>
  );
}
