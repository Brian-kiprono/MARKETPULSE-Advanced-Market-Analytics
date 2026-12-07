import { Suspense, lazy, useEffect } from 'react';
import { WorkspaceShell } from './components/layout/WorkspaceShell';
import { useWorkspaceStore } from './stores/useWorkspaceStore';

const OverviewView = lazy(() =>
  import('./features/overview/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const ChartWorkspaceView = lazy(() =>
  import('./features/charts/ChartWorkspaceView').then((m) => ({
    default: m.ChartWorkspaceView,
  }))
);
const ScreenerView = lazy(() =>
  import('./features/screener/ScreenerView').then((m) => ({ default: m.ScreenerView }))
);
const HeatmapsView = lazy(() =>
  import('./features/heatmaps/HeatmapsView').then((m) => ({ default: m.HeatmapsView }))
);
const AnalyticsView = lazy(() =>
  import('./features/analytics/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const AssetDetailsView = lazy(() =>
  import('./features/analytics/AssetDetailsView').then((m) => ({
    default: m.AssetDetailsView,
  }))
);
const PortfolioView = lazy(() =>
  import('./features/portfolio/PortfolioView').then((m) => ({ default: m.PortfolioView }))
);
const AlertsView = lazy(() =>
  import('./features/alerts/AlertsView').then((m) => ({ default: m.AlertsView }))
);
const IntelligenceView = lazy(() =>
  import('./features/news/IntelligenceView').then((m) => ({
    default: m.IntelligenceView,
  }))
);
const SettingsView = lazy(() =>
  import('./features/settings/SettingsView').then((m) => ({ default: m.SettingsView }))
);

function ViewFallback() {
  return (
    <div className="p-8 text-xs font-mono text-slate-500 dark:text-slate-400">
      Loading workspace module...
    </div>
  );
}

export default function App() {
  const { section, init, setSearchModalOpen } = useWorkspaceStore();

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSearchModalOpen]);

  return (
    <WorkspaceShell>
      <Suspense fallback={<ViewFallback />}>
        {section === 'overview' && <OverviewView />}
        {section === 'charts' && <ChartWorkspaceView />}
        {section === 'screener' && <ScreenerView />}
        {section === 'heatmaps' && <HeatmapsView />}
        {section === 'analytics' && <AnalyticsView />}
        {section === 'asset' && <AssetDetailsView />}
        {section === 'portfolio' && <PortfolioView />}
        {section === 'alerts' && <AlertsView />}
        {section === 'intelligence' && <IntelligenceView />}
        {section === 'settings' && <SettingsView />}
      </Suspense>
    </WorkspaceShell>
  );
}
