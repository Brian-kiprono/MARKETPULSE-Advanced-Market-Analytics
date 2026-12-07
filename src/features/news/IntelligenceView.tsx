import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, Newspaper } from 'lucide-react';
import { marketDataService } from '../../services/market-data/serverProxyProvider';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { EconomicEvent, MarketNewsItem } from '../../types/market';
import { formatTimestamp } from '../../utils/financialMath';
import { DataQualityLabel } from '../../components/charts/DataQualityTag';

export function IntelligenceView() {
  const { preferredProvider, timezoneMode, openAssetChart } = useWorkspaceStore();
  const [activeTab, setActiveTab] = useState<'news' | 'calendar'>('news');
  const [news, setNews] = useState<MarketNewsItem[]>([]);
  const [events, setEvents] = useState<EconomicEvent[]>([]);
  const [newsCategory, setNewsCategory] = useState<string>('all');
  const [importanceFilter, setImportanceFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');

  useEffect(() => {
    let active = true;
    Promise.all([
      marketDataService.getNews(),
      marketDataService.getEconomicCalendar(),
    ]).then(([n, e]) => {
      if (!active) return;
      setNews(n);
      setEvents(e);
    });
    return () => {
      active = false;
    };
  }, [preferredProvider]);

  const newsCategories = useMemo(() => {
    const s = new Set<string>();
    news.forEach((n) => s.add(n.category));
    return ['all', ...Array.from(s)];
  }, [news]);

  const filteredNews = useMemo(() => {
    return newsCategory === 'all' ? news : news.filter((n) => n.category === newsCategory);
  }, [news, newsCategory]);

  const countries = useMemo(() => {
    const s = new Set<string>();
    events.forEach((e) => s.add(e.country));
    return ['all', ...Array.from(s)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (importanceFilter !== 'all' && e.importance !== importanceFilter) return false;
      if (countryFilter !== 'all' && e.country !== countryFilter) return false;
      return true;
    });
  }, [events, importanceFilter, countryFilter]);

  return (
    <div className="p-4 lg:p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Market News & Economic Calendar
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Curated financial headlines and scheduled macroeconomic releases with explicit data-source labelling.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#111620] border border-slate-200 dark:border-[#222B3A]">
          <button
            type="button"
            onClick={() => setActiveTab('news')}
            className={`px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium rounded whitespace-nowrap ${
              activeTab === 'news'
                ? 'bg-white dark:bg-[#171E2B] text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            Market News ({filteredNews.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium rounded whitespace-nowrap ${
              activeTab === 'calendar'
                ? 'bg-white dark:bg-[#171E2B] text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Economic Calendar ({filteredEvents.length})
          </button>
        </div>
      </div>

      {activeTab === 'news' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {newsCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setNewsCategory(cat)}
                className={`px-3 py-1 text-xs font-medium rounded border transition-colors ${
                  newsCategory === cat
                    ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] text-slate-600 dark:text-slate-400'
                }`}
              >
                {cat === 'all' ? 'All Categories' : cat}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#222B3A] rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]">
            {filteredNews.map((item) => (
              <article key={item.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {item.source}
                    </span>
                    <span>·</span>
                    <span>{item.category}</span>
                    <span>·</span>
                    <span className="font-mono">
                      {formatTimestamp(item.publishedAt, timezoneMode)}
                    </span>
                  </div>
                  <DataQualityLabel quality={item.dataQuality} />
                </div>

                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.headline}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.summary}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.symbols.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => openAssetChart(sym)}
                        className="text-[11px] font-mono font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                  {/^https?:\/\//i.test(item.url) && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Read Source <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by importance"
              value={importanceFilter}
              onChange={(e) =>
                setImportanceFilter(e.target.value as 'all' | 'high' | 'medium' | 'low')
              }
              className="h-8 px-2.5 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
            >
              <option value="all">All Importance Levels</option>
              <option value="high">High Impact</option>
              <option value="medium">Medium Impact</option>
              <option value="low">Low Impact</option>
            </select>

            <select
              aria-label="Filter by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="h-8 px-2.5 text-xs rounded border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620]"
            >
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Countries / Regions' : c}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#222B3A] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Scheduled Time</th>
                  <th className="py-2.5 px-4">Region · Currency</th>
                  <th className="py-2.5 px-4">Event</th>
                  <th className="py-2.5 px-4">Impact</th>
                  <th className="py-2.5 px-4 text-right">Previous</th>
                  <th className="py-2.5 px-4 text-right">Forecast</th>
                  <th className="py-2.5 px-4 text-right">Actual</th>
                  <th className="py-2.5 px-4 text-right">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1A2230] text-xs">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-[#171E2B]">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {formatTimestamp(ev.scheduledAt, timezoneMode)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-200">
                      {ev.country} · <span className="font-mono">{ev.currency}</span>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {ev.title}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`text-[11px] font-mono font-semibold uppercase ${
                          ev.importance === 'high'
                            ? 'text-red-600 dark:text-red-400'
                            : ev.importance === 'medium'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {ev.importance}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {ev.previous ?? '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {ev.forecast ?? '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {ev.actual ?? 'Pending'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <DataQualityLabel quality={ev.dataQuality} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
