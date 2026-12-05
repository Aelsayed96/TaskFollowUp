import React from 'react';
import { FlaskConical, Plus } from 'lucide-react';
import type { VerificationItem, VerificationStatus } from '../types';
import { useAppStore } from '../store/useAppStore';
import { formatShortDate } from '../utils/dateUtils';

interface Props {
  onNewVf: () => void;
  onEditVf: (v: VerificationItem) => void;
}

const VF_BADGE: Record<VerificationStatus, string> = {
  Planned: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Ongoing: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  Done: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  Blocked: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  Cancelled: 'bg-slate-200 text-slate-500 line-through',
};

export const VerificationView: React.FC<Props> = ({ onNewVf, onEditVf }) => {
  const { vfItems, globalSearch } = useAppStore();
  const q = globalSearch.trim().toLowerCase();
  const filtered = vfItems.filter(
    (v) => !q || `${v.title} ${v.project} ${v.assignee || ''} ${v.lab || ''}`.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">Verification &amp; Lab Tests ({filtered.length})</h2>
          <p className="text-xs text-slate-500">Track test plans, endurance runs, bench bookings, and pass/fail results.</p>
        </div>
        <button
          onClick={onNewVf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
        >
          <Plus className="w-4 h-4" /> Add Test
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-14 text-center text-slate-500">
          <FlaskConical className="w-10 h-10 mx-auto mb-2 text-slate-400" />
          <div className="font-medium">No verification items yet</div>
          <div className="text-xs mt-1">Click &quot;Add Test&quot; to schedule a lab or qualification check.</div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Test</th>
                  <th className="px-4 py-2.5">Project</th>
                  <th className="px-4 py-2.5">Assignee</th>
                  <th className="px-4 py-2.5">Lab</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Window</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => onEditVf(v)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-4 py-2.5 font-medium">{v.title}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">{v.project}</td>
                    <td className="px-4 py-2.5 text-xs">{v.assignee || '—'}</td>
                    <td className="px-4 py-2.5 text-xs">{v.lab || '—'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${VF_BADGE[v.status]}`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {formatShortDate(v.startDate)} → {formatShortDate(v.endDate)}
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
};
