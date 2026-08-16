import { useState } from 'react';
import { useAppStore } from '../state/store';

const QUICK = [4, 6, 8, 10, 12, 20, 100];

export default function DicePanel() {
  const open = useAppStore((s) => s.diceOpen);
  const setOpen = useAppStore((s) => s.setDiceOpen);
  const history = useAppStore((s) => s.rollHistory);
  const saved = useAppStore((s) => s.savedRolls);
  const roll = useAppStore((s) => s.rollDice);
  const clearRolls = useAppStore((s) => s.clearRolls);
  const saveRoll = useAppStore((s) => s.saveRoll);
  const removeSavedRoll = useAppStore((s) => s.removeSavedRoll);
  const [expr, setExpr] = useState('');

  if (!open) return null;

  const latest = history[0];
  const rollInput = () => {
    if (expr.trim()) roll(expr);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end landscape:flex-row landscape:items-stretch">
      <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <div
        className="relative mx-auto flex max-h-[78vh] w-full max-w-md flex-col gap-3 rounded-t-2xl bg-slate-800 p-4 text-slate-200 shadow-2xl landscape:mx-0 landscape:max-h-none landscape:w-[min(400px,60vw)] landscape:rounded-l-2xl landscape:rounded-tr-none"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))', touchAction: 'pan-y' }}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-wider text-slate-400">Dice</span>
          <button
            onClick={() => setOpen(false)}
            className="h-8 w-8 rounded-lg bg-slate-700/70 text-lg leading-none active:bg-slate-600"
            aria-label="Close dice"
          >
            ×
          </button>
        </div>

        {/* Quick dice */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK.map((d) => (
            <button
              key={d}
              onClick={() => roll(`1d${d}`)}
              className="h-10 flex-1 rounded-lg bg-slate-700/70 text-sm font-medium active:bg-sky-600"
            >
              d{d}
            </button>
          ))}
        </div>

        {/* Custom expression */}
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-sky-500"
            value={expr}
            placeholder="2d6+1, 4d6kh3, 1d8!"
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && rollInput()}
            inputMode="text"
            autoCapitalize="none"
            spellCheck={false}
          />
          <button
            onClick={rollInput}
            className="rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white active:bg-sky-500"
          >
            Roll
          </button>
          <button
            onClick={() => saveRoll(expr)}
            disabled={!expr.trim()}
            className="rounded-lg bg-slate-700/70 px-3 text-sm active:bg-slate-600 disabled:opacity-40"
          >
            Save
          </button>
        </div>

        {/* Latest result */}
        {latest && (
          <div
            className={`rounded-xl border p-3 ${
              latest.ok ? 'border-slate-700 bg-slate-900/60' : 'border-red-800 bg-red-950/40'
            }`}
          >
            {latest.ok ? (
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-3xl font-bold tabular-nums text-white">{latest.total}</span>
                <span className="min-w-0 truncate text-right text-xs text-slate-400">
                  {latest.expr} = {latest.breakdown}
                </span>
              </div>
            ) : (
              <span className="text-sm text-red-300">
                {latest.expr}: {latest.error}
              </span>
            )}
          </div>
        )}

        {/* Saved rolls */}
        {saved.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {saved.map((r) => (
              <span
                key={r.id}
                className="flex items-center gap-1 rounded-full bg-slate-700/70 pl-3 text-sm"
              >
                <button onClick={() => roll(r.expr)} className="py-1 font-medium active:text-sky-300">
                  {r.expr}
                </button>
                <button
                  onClick={() => removeSavedRoll(r.id)}
                  className="px-2 text-slate-400 active:text-red-400"
                  aria-label={`remove ${r.expr}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {/* History */}
        {history.length > 1 && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-slate-500">History</span>
              <button onClick={clearRolls} className="text-xs text-slate-400 active:text-slate-200">
                Clear
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
              {history.slice(1).map((r, i) => (
                <div key={i} className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-slate-300">{r.expr}</span>
                  <span className="min-w-0 truncate text-right text-slate-500">{r.breakdown}</span>
                  <span className="font-semibold tabular-nums text-slate-100">
                    {r.ok ? r.total : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
