import { useAppStore, type TokenShape } from '../state/store';
import Swatches from './Swatches';
import { pickImageDataUrl } from '../lib/image';

const SHAPES: { key: TokenShape; glyph: string }[] = [
  { key: 'circle', glyph: '●' },
  { key: 'square', glyph: '■' },
  { key: 'pawn', glyph: '♟' },
];

function ShapeSize({
  shape,
  size,
  onShape,
  onSize,
}: {
  shape: TokenShape;
  size: number;
  onShape: (s: TokenShape) => void;
  onSize: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex gap-1 rounded-lg bg-slate-900/60 p-1">
        {SHAPES.map((s) => (
          <button
            key={s.key}
            onClick={() => onShape(s.key)}
            className={`h-8 w-8 rounded-md text-base leading-none ${
              shape === s.key ? 'bg-sky-600 text-white' : 'text-slate-300'
            }`}
            aria-label={s.key}
          >
            {s.glyph}
          </button>
        ))}
      </div>
      <div className="flex gap-1 rounded-lg bg-slate-900/60 p-1">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            onClick={() => onSize(n)}
            className={`h-8 w-8 rounded-md text-sm font-medium ${
              size === n ? 'bg-sky-600 text-white' : 'text-slate-300'
            }`}
          >
            {n}×
          </button>
        ))}
      </div>
    </div>
  );
}

export default function TokenPanel({ onAdd }: { onAdd: () => void }) {
  const tokens = useAppStore((s) => s.tokens);
  const selectedId = useAppStore((s) => s.selectedId);
  const brush = useAppStore((s) => s.brush);
  const { setBrush, selectToken, updateToken, removeToken, duplicateToken, resnapToken } =
    useAppStore();
  const addImage = useAppStore((s) => s.addImage);

  const pickArt = async () => {
    if (!selected) return;
    const url = await pickImageDataUrl();
    if (url) {
      const id = await addImage(url);
      updateToken(selected.id, { imageId: id });
    }
  };

  const selected = tokens.find((t) => t.id === selectedId) ?? null;

  const shell =
    'pointer-events-auto w-full max-w-md rounded-2xl bg-slate-800/95 p-3 text-slate-200 shadow-2xl backdrop-blur';

  if (!selected) {
    return (
      <div className={shell} style={{ touchAction: 'pan-y' }}>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-slate-400">New token</span>
          <Swatches value={brush.color} onPick={(c) => setBrush({ color: c })} />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <ShapeSize
              shape={brush.shape}
              size={brush.size}
              onShape={(s) => setBrush({ shape: s })}
              onSize={(n) => setBrush({ size: n })}
            />
          </div>
          <button
            onClick={onAdd}
            className="h-11 shrink-0 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white active:bg-sky-500"
          >
            ＋ Add
          </button>
        </div>
      </div>
    );
  }

  const setField = (i: number, patch: { key?: string; value?: string }) => {
    const fields = selected.fields.map((f, idx) => (idx === i ? { ...f, ...patch } : f));
    updateToken(selected.id, { fields });
  };
  const addField = () =>
    updateToken(selected.id, { fields: [...selected.fields, { key: '', value: '' }] });
  const removeField = (i: number) =>
    updateToken(selected.id, { fields: selected.fields.filter((_, idx) => idx !== i) });

  const input =
    'w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 outline-none focus:border-sky-500';

  return (
    <div
      className={`${shell} max-h-[62vh] space-y-3 overflow-y-auto`}
      style={{ touchAction: 'pan-y' }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-slate-400">Edit token</span>
        <button
          onClick={() => selectToken(null)}
          className="rounded-md bg-slate-700/70 px-3 py-1 text-xs active:bg-slate-600"
        >
          Done
        </button>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-[11px] text-slate-400">Label</label>
          <input
            className={input}
            value={selected.label}
            placeholder="e.g. Goblin 2"
            onChange={(e) => updateToken(selected.id, { label: e.target.value })}
          />
        </div>
        <div className="w-16">
          <label className="mb-1 block text-[11px] text-slate-400">Face</label>
          <input
            className={`${input} text-center`}
            value={selected.face}
            maxLength={2}
            placeholder="🗡"
            onChange={(e) => updateToken(selected.id, { face: e.target.value })}
          />
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="text-[11px] text-slate-400">Fields (you set these)</label>
          <button
            onClick={addField}
            className="rounded bg-slate-700/70 px-2 py-0.5 text-xs active:bg-slate-600"
          >
            ＋ Field
          </button>
        </div>
        <div className="space-y-1.5">
          {selected.fields.length === 0 && (
            <p className="text-xs text-slate-500">None yet — e.g. HP · 12, or status · bleeding.</p>
          )}
          {selected.fields.map((f, i) => (
            <div key={i} className="flex gap-1.5">
              <input
                className={`${input} w-24`}
                value={f.key}
                placeholder="key"
                onChange={(e) => setField(i, { key: e.target.value })}
              />
              <input
                className={input}
                value={f.value}
                placeholder="value"
                onChange={(e) => setField(i, { value: e.target.value })}
              />
              <button
                onClick={() => removeField(i)}
                className="shrink-0 rounded-md bg-slate-700/70 px-2 text-slate-300 active:bg-slate-600"
                aria-label="remove field"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      <Swatches value={selected.color} onPick={(c) => updateToken(selected.id, { color: c })} />
      <ShapeSize
        shape={selected.shape}
        size={selected.size}
        onShape={(s) => updateToken(selected.id, { shape: s })}
        onSize={(n) => {
          updateToken(selected.id, { size: n });
          resnapToken(selected.id);
        }}
      />

      <div className="flex gap-2">
        <button
          onClick={pickArt}
          className="flex-1 rounded-lg bg-slate-700/70 py-2 text-sm active:bg-slate-600"
        >
          {selected.imageId ? 'Change image' : 'Add image'}
        </button>
        {selected.imageId && (
          <button
            onClick={() => updateToken(selected.id, { imageId: undefined })}
            className="rounded-lg bg-slate-700/70 px-3 py-2 text-sm active:bg-slate-600"
          >
            Remove
          </button>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button
          onClick={() => duplicateToken(selected.id)}
          className="flex-1 rounded-lg bg-slate-700/70 py-2 text-sm active:bg-slate-600"
        >
          Duplicate
        </button>
        <button
          onClick={() => removeToken(selected.id)}
          className="flex-1 rounded-lg bg-red-600/90 py-2 text-sm font-medium text-white active:bg-red-500"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
