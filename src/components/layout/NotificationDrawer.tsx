import { Bell, CheckCheck, Trash2, X } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { formatTimestamp } from '../../utils/financialMath';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function NotificationDrawer({ open, onClose }: NotificationDrawerProps) {
  const {
    notifications,
    timezoneMode,
    markAllNotificationsRead,
    clearNotifications,
    openAssetChart,
  } = useWorkspaceStore();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-white dark:bg-[#111620] border-l border-slate-200 dark:border-[#222B3A] flex flex-col shadow-xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#222B3A]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Bell className="w-4 h-4 text-blue-500" />
            Notification Center
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-[#222B3A] text-xs">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
          <button
            type="button"
            onClick={clearNotifications}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-red-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1A2230]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No active notifications.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 space-y-1 text-xs ${
                  n.read ? 'opacity-70' : 'bg-blue-500/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {formatTimestamp(n.createdAt, timezoneMode)}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {n.message}
                </p>
                {n.symbol && (
                  <button
                    type="button"
                    onClick={() => {
                      openAssetChart(n.symbol!);
                      onClose();
                    }}
                    className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                  >
                    Inspect {n.symbol} chart
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
