import { LABEL_SIZES, useAppStore } from '../state/store';
import Swatches from './Swatches';

const SIZE_LABELS: Record<number, string> = { 16: 'S', 24: 'M', 36: 'L' };

export default function TextPanel() {
  const labels = useAppStore((s) => s.labels);
  const selectedLabelId = useAppStore((s) => s.selectedLabelId);
  const updateLabel = useAppStore((s) => s.updateLabel);
  const removeLabel = useAppStore((s) => s.removeLabel);
  const selectLabel = useAppStore((s) => s.selectLabel);
  const labelBrush = useAppStore((s) => s.labelBrush);
  const setLabelBrush = useAppStore((s) => s.setLabelBrush);

  const selected = labels.find((l) => l.id === selectedLabelId) ?? null;

  const shell =
    'pointer-events-auto w-full max-w-md rounded-2xl bg-slate-800/95 p-3 text-slate-200 shadow-2xl backdrop-blur';

  if (!selected) {
    return (
      <div className="pointer-events-auto rounded-full bg-slate-800/90 px-4 py-2 text-xs text-slate-400 shadow-lg">
        Tap the board to add a label
      </div>
    );
  }

  return (
    <div className={`${shell} space-y-3`} style={{ touchAction: 'pan-y' }}>
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-slate-400">Edit label</span>
        <button
          onClick={() => selectLabel(null)}
          className="rounded-md bg-slate-700/70 px-3 py-1 text-xs active:bg-slate-600"
        >
          Done
        </button>
      </div>

      <input
        autoFocus
        className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 outline-none focus:border-sky-500"
        value={selected.text}
        placeholder="e.g. Guard Post"
        onChange={(e) => updateLabel(selected.id, { text: e.target.value })}
      />

      <Swatches
        value={selected.color}
        onPick={(c) => {
          updateLabel(selected.id, { color: c });
          setLabelBrush({ color: c });
        }}
      />
      <div className="flex gap-1 rounded-lg bg-slate-900/60 p-1">
        {LABEL_SIZES.map((sz) => (
          <button
            key={sz}
            onClick={() => {
              updateLabel(selected.id, { fontSize: sz });
              setLabelBrush({ fontSize: sz });
            }}
            className={`h-8 w-8 rounded-md text-sm font-medium ${
              selected.fontSize === sz ? 'bg-sky-600 text-white' : 'text-slate-300'
            }`}
          >
            {SIZE_LABELS[sz] ?? sz}
          </button>
        ))}
      </div>

      <button
        onClick={() => removeLabel(selected.id)}
        className="w-full rounded-lg bg-red-600/90 py-2 text-sm font-medium text-white active:bg-red-500"
      >
        Delete
      </button>
    </div>
  );
}
