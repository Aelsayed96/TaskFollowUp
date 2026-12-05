import React from 'react';
import { CheckCircle2, Clock, Plus } from 'lucide-react';
import type { SampleLotItem } from '../types';
import { useAppStore } from '../store/useAppStore';
import { formatShortDate } from '../utils/dateUtils';

interface Props {
  onNewLot: () => void;
  onEditLot: (s: SampleLotItem) => void;
}

export const SamplesView: React.FC<Props> = ({ onNewLot, onEditLot }) => {
  const { sampleLots, globalSearch } = useAppStore();
  const q = globalSearch.trim().toLowerCase();

  const filtered = sampleLots.filter(
    (s) => !q || `${s.project} ${s.lotNumber} ${s.pic || ''} ${s.purpose || ''}`.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">Sample Lots ({filtered.length})</h2>
          <p className="text-xs text-slate-500">Prototype / PP / ES sample production, delivery, cost, and team receipts.</p>
        </div>
        <button
          onClick={onNewLot}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
        >
          <Plus className="w-4 h-4" /> New Sample Lot
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((s) => (
          <div
            key={s.id}
            onClick={() => onEditLot(s)}
            className="cursor-pointer rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                  Lot #{s.lotNumber} · {s.phase || 'N/A'}
                </div>
                <h3 className="font-semibold text-base">{s.project}</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-100 dark:bg-slate-800">
                Qty: {s.qty || '—'}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <div className="text-slate-400">PIC</div>
                <div className="font-medium">{s.pic || '—'}</div>
              </div>
              <div>
                <div className="text-slate-400">Production</div>
                <div className="font-mono">{formatShortDate(s.dateProd)}</div>
              </div>
              <div>
                <div className="text-slate-400">Delivery</div>
                <div className="font-mono">{formatShortDate(s.dateDelivery)}</div>
              </div>
              <div>
                <div className="text-slate-400">Price / Bearer</div>
                <div className="font-mono">{s.price || '—'} {s.costBearer ? `(${s.costBearer})` : ''}</div>
              </div>
            </div>

            {(s.teams || []).length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                {s.teams.map((tm, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      tm.received
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    }`}
                  >
                    {tm.received ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                    {tm.name || 'Team'} {tm.qtyDelivered ? `(${tm.qtyDelivered})` : ''}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
