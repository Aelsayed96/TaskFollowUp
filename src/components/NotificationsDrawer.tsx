import React from 'react';
import { AlertTriangle, Bell, CheckCircle2, Info, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const NotificationsDrawer: React.FC<Props> = ({ open, onClose }) => {
  const { notifications, setActiveTab } = useAppStore();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <Bell className="w-4 h-4 text-blue-600" />
            <span>Notifications &amp; Alerts ({notifications.length})</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
              <div className="font-medium">All caught up!</div>
              <div className="text-xs mt-1">No overdue, blocked, or due-soon items.</div>
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  setActiveTab(n.tab);
                  onClose();
                }}
                className={`w-full text-left p-3 rounded-xl border transition-colors ${
                  n.severity === 'danger'
                    ? 'border-red-200 bg-red-50/70 hover:bg-red-50 dark:border-red-900/60 dark:bg-red-950/30'
                    : n.severity === 'warning'
                    ? 'border-amber-200 bg-amber-50/70 hover:bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30'
                    : 'border-blue-200 bg-blue-50/60 hover:bg-blue-50 dark:border-blue-900/60 dark:bg-blue-950/30'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {n.severity === 'info' ? (
                    <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        n.severity === 'danger' ? 'text-red-500' : 'text-amber-500'
                      }`}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-snug">{n.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.detail}</div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
