import React, { useState } from 'react';
import { BellRing, CheckCircle2, Circle, Plus, StickyNote, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { daysUntil, formatShortDate } from '../utils/dateUtils';

export const NotesView: React.FC = () => {
  const { notesList, remindersList, addNote, deleteNote, addReminder, toggleReminder, deleteReminder } =
    useAppStore();
  const [noteText, setNoteText] = useState('');
  const [remText, setRemText] = useState('');
  const [remDate, setRemDate] = useState('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Notes */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold">
          <StickyNote className="w-4 h-4 text-amber-500" />
          <span>Quick Notes ({notesList.length})</span>
        </div>

        <div className="flex gap-2">
          <input
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                addNote(noteText);
                setNoteText('');
              }
            }}
            placeholder="Write a quick note ..."
            className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <button
            onClick={() => {
              addNote(noteText);
              setNoteText('');
            }}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
          {notesList.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">No notes yet.</div>
          ) : (
            notesList.map((n) => (
              <div
                key={n.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-amber-50/40 dark:bg-amber-950/15 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm whitespace-pre-wrap">{n.text}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-1">
                    {new Date(n.ts).toLocaleString()}
                  </div>
                </div>
                <button onClick={() => deleteNote(n.id)} className="p-1 text-slate-400 hover:text-red-500">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Reminders */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold">
          <BellRing className="w-4 h-4 text-blue-600" />
          <span>Reminders ({remindersList.filter((r) => !r.done).length} active)</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            value={remText}
            onChange={(e) => setRemText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                addReminder(remText, remDate);
                setRemText('');
                setRemDate('');
              }
            }}
            placeholder="Reminder title ..."
            className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <input
            type="date"
            value={remDate}
            onChange={(e) => setRemDate(e.target.value)}
            className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <button
            onClick={() => {
              addReminder(remText, remDate);
              setRemText('');
              setRemDate('');
            }}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          {remindersList.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">No reminders yet.</div>
          ) : (
            remindersList.map((r) => {
              const d = daysUntil(r.date);
              const overdue = !r.done && d !== null && d < 0;
              return (
                <div
                  key={r.id}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                    overdue
                      ? 'border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <button onClick={() => toggleReminder(r.id)} className="shrink-0">
                    {r.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm ${r.done ? 'line-through text-slate-400' : 'font-medium'}`}>{r.text}</div>
                    {r.date && (
                      <div className={`text-[11px] font-mono ${overdue ? 'text-red-600 font-semibold' : 'text-slate-400'}`}>
                        {overdue ? 'Overdue · ' : 'Due '}
                        {formatShortDate(r.date)}
                      </div>
                    )}
                  </div>
                  <button onClick={() => deleteReminder(r.id)} className="p-1 text-slate-400 hover:text-red-500">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
