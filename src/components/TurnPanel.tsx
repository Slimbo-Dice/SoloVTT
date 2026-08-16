import { useState } from 'react';
import { useAppStore } from '../state/store';

export default function TurnPanel() {
  const open = useAppStore((s) => s.turnOpen);
  const setOpen = useAppStore((s) => s.setTurnOpen);
  const entries = useAppStore((s) => s.turnEntries);
  const currentId = useAppStore((s) => s.turnCurrentId);
  const addEntry = useAppStore((s) => s.addTurnEntry);
  const removeEntry = useAppStore((s) => s.removeTurnEntry);
  const moveEntry = useAppStore((s) => s.moveTurnEntry);
  const next = useAppStore((s) => s.nextTurn);
  const prev = useAppStore((s) => s.prevTurn);
  const clear = useAppStore((s) => s.clearTurns);
  const [name, setName] = useState('');

  if (!open) return null;

  const add = () => {
    if (name.trim()) {
      addEntry(name);
      setName('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end landscape:flex-row landscape:items-stretch">
      <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <div
        className="relative mx-auto flex max-h-[78vh] w-full max-w-md flex-col gap-3 rounded-t-2xl bg-slate-800 p-4 text-slate-200 shadow-2xl landscape:mx-0 landscape:max-h-none landscape:w-[min(400px,60vw)] landscape:rounded-l-2xl landscape:rounded-tr-none"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))', touchAction: 'pan-y' }}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Turn Order
          </span>
          <button
            onClick={() => setOpen(false)}
            className="h-8 w-8 rounded-lg bg-slate-700/70 text-lg leading-none active:bg-slate-600"
            aria-label="Close turn order"
          >
            ×
          </button>
        </div>

        <div className="flex gap-2">
          <input
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-sky-500"
            value={name}
            placeholder="Add a combatant…"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <button
            onClick={add}
            className="rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white active:bg-sky-500"
          >
            Add
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {entries.length === 0 && (
            <p className="py-2 text-sm text-slate-500">
              No combatants yet. Add names, reorder them, then step the turn.
            </p>
          )}
          {entries.map((e, i) => {
            const active = e.id === currentId;
            return (
              <div
                key={e.id}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
                  active ? 'bg-sky-600/25 ring-1 ring-sky-500' : 'bg-slate-900/50'
                }`}
              >
                <span className="w-5 text-center text-xs text-slate-500">{i + 1}</span>
                <span className={`flex-1 truncate text-sm ${active ? 'font-semibold text-white' : ''}`}>
                  {e.name}
                </span>
                <button
                  onClick={() => moveEntry(e.id, -1)}
                  disabled={i === 0}
                  className="h-7 w-7 rounded-md bg-slate-700/70 text-xs active:bg-slate-600 disabled:opacity-30"
                  aria-label="move up"
                >
                  ▲
                </button>
                <button
                  onClick={() => moveEntry(e.id, 1)}
                  disabled={i === entries.length - 1}
                  className="h-7 w-7 rounded-md bg-slate-700/70 text-xs active:bg-slate-600 disabled:opacity-30"
                  aria-label="move down"
                >
                  ▼
                </button>
                <button
                  onClick={() => removeEntry(e.id)}
                  className="h-7 w-7 rounded-md bg-slate-700/70 text-slate-400 active:bg-slate-600 active:text-red-400"
                  aria-label={`remove ${e.name}`}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2">
          <button
            onClick={prev}
            disabled={entries.length === 0}
            className="flex-1 rounded-lg bg-slate-700/70 py-2.5 text-sm active:bg-slate-600 disabled:opacity-40"
          >
            ‹ Prev
          </button>
          <button
            onClick={next}
            disabled={entries.length === 0}
            className="flex-[2] rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white active:bg-sky-500 disabled:opacity-40"
          >
            Next turn ›
          </button>
          <button
            onClick={clear}
            disabled={entries.length === 0}
            className="rounded-lg bg-slate-700/70 px-3 py-2.5 text-sm active:bg-slate-600 disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
