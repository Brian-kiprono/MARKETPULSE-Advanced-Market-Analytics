import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  CandlestickChart,
  Filter,
  Grid,
  LayoutDashboard,
  Menu,
  Moon,
  Newspaper,
  PanelRight,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import type { WorkspaceSection } from '../../types/market';
import { NotificationDrawer } from './NotificationDrawer';
import { SearchModal } from './SearchModal';
import { WatchlistPanel } from './WatchlistPanel';

interface NavItem {
  id: WorkspaceSection;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'charts', label: 'Charts', icon: CandlestickChart },
  { id: 'screener', label: 'Screener', icon: Filter },
  { id: 'heatmaps', label: 'Heatmaps', icon: Grid },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'intelligence', label: 'News & Macro', icon: Newspaper },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const {
    section,
    theme,
    preferredProvider,
    rightPanelOpen,
    mobileNavOpen,
    notifications,
    setSection,
    setTheme,
    setRightPanelOpen,
    setMobileNavOpen,
    setSearchModalOpen,
  } = useWorkspaceStore();

  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleThemeQuick = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100">
      {/* Top Navigation Bar */}
      <header className="h-14 shrink-0 border-b border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] px-3 lg:px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded border border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSection('overview')}
            className="font-display font-bold tracking-tight text-base text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Activity className="w-4 h-4 text-blue-500" />
            MARKETPULSE
          </button>
        </div>

        {/* Global Search Trigger */}
        <button
          type="button"
          onClick={() => setSearchModalOpen(true)}
          className="flex-1 max-w-md h-8 px-3 rounded border border-slate-200 dark:border-[#222B3A] bg-slate-50 dark:bg-[#0B0E14] text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 hover:border-blue-500/60 transition-colors"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Search symbols, FX, crypto, indices...</span>
          </span>
          <span className="hidden sm:inline font-mono text-[10px] text-slate-400">
            Ctrl+K
          </span>
        </button>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSection('settings')}
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 text-[11px] font-mono rounded border border-slate-200 dark:border-[#222B3A] hover:bg-slate-50 dark:hover:bg-[#171E2B] whitespace-nowrap"
          >
            <span
              className={
                preferredProvider === 'demonstration'
                  ? 'text-amber-600 dark:text-amber-400 font-semibold'
                  : 'text-emerald-600 dark:text-emerald-400 font-semibold'
              }
            >
              {preferredProvider === 'demonstration' ? 'DEMO MODE' : preferredProvider.toUpperCase()}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleThemeQuick}
            aria-label="Toggle color theme"
            title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            className="h-8 w-8 inline-flex items-center justify-center rounded border border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#171E2B]"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label="Open notifications"
            className="relative h-8 w-8 inline-flex items-center justify-center rounded border border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#171E2B]"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-mono flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            aria-label="Toggle watchlist panel"
            title="Toggle Watchlist & Stats Panel"
            className={`hidden md:inline-flex h-8 w-8 items-center justify-center rounded border transition-colors ${
              rightPanelOpen
                ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                : 'border-slate-200 dark:border-[#222B3A] text-slate-600 dark:text-slate-300'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Desktop Left Navigation Rail */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden lg:flex w-48 shrink-0 flex-col justify-between border-r border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] p-2.5"
        >
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#171E2B] hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-[#222B3A] px-2 text-[10px] text-slate-500 dark:text-slate-400 space-y-1 leading-relaxed">
            <div>Analytical info only. Not financial advice.</div>
            <div>Charts via Lightweight Charts (Apache-2.0).</div>
          </div>
        </nav>

        {/* Mobile Drawer Navigation */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-40 lg:hidden bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          >
            <nav
              onClick={(e) => e.stopPropagation()}
              className="w-64 h-full bg-white dark:bg-[#111620] border-r border-slate-200 dark:border-[#222B3A] p-3 space-y-1"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171E2B]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Scrollable Content Viewport */}
        <main className="flex-1 min-w-0 overflow-y-auto pb-14 lg:pb-0">
          {children}
        </main>

        {/* Right Collapsible Watchlist & Stats Panel (desktop/tablet) */}
        <div className="hidden md:flex h-full">
          <WatchlistPanel />
        </div>
      </div>

      {/* Compact Mobile Bottom Navigation (4 key views) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 h-12 z-30 border-t border-slate-200 dark:border-[#222B3A] bg-white dark:bg-[#111620] grid grid-cols-5"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] ${
                active
                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[60px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <SearchModal />
      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}
