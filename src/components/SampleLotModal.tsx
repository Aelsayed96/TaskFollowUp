import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { SampleLotItem } from '../types';
import { useAppStore } from '../store/useAppStore';

interface Props {
  open: boolean;
  initial?: SampleLotItem | null;
  onClose: () => void;
}

const EMPTY: Omit<SampleLotItem, 'id'> = {
  project: '',
  phase: 'ES',
  lotNumber: '1',
  pic: '',
  qty: '10',
  dateProd: '',
  dateDelivery: '',
  price: '',
  costBearer: '',
  purpose: 'Validation',
  notes: '',
  teams: [{ name: 'Motor Lab', received: false, receiveDate: '', qtyDelivered: 0 }],
};

export const SampleLotModal: React.FC<Props> = ({ open, initial, onClose }) => {
  const { projects, upsertSampleLot, deleteSampleLot } = useAppStore();
  const [form, setForm] = useState<Omit<SampleLotItem, 'id'> & { id?: number }>(EMPTY);

  useEffect(() => {
    if (open) setForm(initial ? { ...EMPTY, ...initial, teams: [...(initial.teams || [])] } : { ...EMPTY, teams: [...EMPTY.teams] });
  }, [open, initial]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.project.trim()) return;
    upsertSampleLot(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold">{form.id ? `Edit Sample Lot #${form.lotNumber}` : 'New Sample Lot'}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 text-sm max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-3 gap-3">
            <label className="block col-span-2">
              <span className="text-xs font-medium text-slate-500">Project *</span>
              <input
                required
                list="dl-sample-proj"
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <datalist id="dl-sample-proj">
                {projects.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Lot #</span>
              <input
                value={form.lotNumber}
                onChange={(e) => setForm({ ...form, lotNumber: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Phase</span>
              <input
                value={form.phase || ''}
                onChange={(e) => setForm({ ...form, phase: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">PIC</span>
              <input
                value={form.pic || ''}
                onChange={(e) => setForm({ ...form, pic: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Qty</span>
              <input
                value={form.qty ?? ''}
                onChange={(e) => setForm({ ...form, qty: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Prod Date</span>
              <input
                type="date"
                value={form.dateProd || ''}
                onChange={(e) => setForm({ ...form, dateProd: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Delivery Date</span>
              <input
                type="date"
                value={form.dateDelivery || ''}
                onChange={(e) => setForm({ ...form, dateDelivery: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Price</span>
              <input
                value={form.price ?? ''}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Cost Bearer</span>
              <input
                value={form.costBearer || ''}
                onChange={(e) => setForm({ ...form, costBearer: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </label>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500">Receiving Teams</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    teams: [...form.teams, { name: '', received: false, receiveDate: '', qtyDelivered: 0 }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Team
              </button>
            </div>
            <div className="space-y-2">
              {form.teams.map((tm, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    placeholder="Team name"
                    value={tm.name}
                    onChange={(e) => {
                      const next = [...form.teams];
                      next[idx] = { ...tm, name: e.target.value };
                      setForm({ ...form, teams: next });
                    }}
                    className="col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Qty"
                    value={tm.qtyDelivered ?? 0}
                    onChange={(e) => {
                      const next = [...form.teams];
                      next[idx] = { ...tm, qtyDelivered: Number(e.target.value) };
                      setForm({ ...form, teams: next });
                    }}
                    className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  <input
                    type="date"
                    value={tm.receiveDate || ''}
                    onChange={(e) => {
                      const next = [...form.teams];
                      next[idx] = { ...tm, receiveDate: e.target.value };
                      setForm({ ...form, teams: next });
                    }}
                    className="col-span-3 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  <label className="col-span-2 flex items-center gap-1 text-xs">
                    <input
                      type="checkbox"
                      checked={tm.received}
                      onChange={(e) => {
                        const next = [...form.teams];
                        next[idx] = { ...tm, received: e.target.checked };
                        setForm({ ...form, teams: next });
                      }}
                    />
                    Recvd
                  </label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, teams: form.teams.filter((_, i) => i !== idx) })}
                    className="col-span-1 text-slate-400 hover:text-red-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          {form.id && (
            <button
              type="button"
              onClick={() => {
                deleteSampleLot(form.id!);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium">
              Save Lot
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
