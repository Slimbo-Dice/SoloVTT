import {
  INK_WIDTHS,
  useAppStore,
  type AoeKind,
  type DrawTool,
  type InteractionMode,
} from '../state/store';
import { cellDistance } from '../lib/grid';
import ColorPicker from './ColorPicker';

const MODES: { k: InteractionMode; label: string }[] = [
  { k: 'move', label: 'Move' },
  { k: 'draw', label: 'Draw' },
  { k: 'erase', label: 'Erase' },
  { k: 'measure', label: 'Measure' },
  { k: 'text', label: 'Text' },
  { k: 'aoe', label: 'Area' },
];

const AOE_KINDS: { k: AoeKind; glyph: string; label: string }[] = [
  { k: 'circle', glyph: '●', label: 'circle' },
  { k: 'cone', glyph: '◔', label: 'cone' },
  { k: 'line', glyph: '╱', label: 'line' },
];

const DRAW_TOOLS: { k: DrawTool; glyph: string; label: string }[] = [
  { k: 'pen', glyph: '✎', label: 'pen' },
  { k: 'circle', glyph: '○', label: 'circle' },
  { k: 'oval', glyph: '⬭', label: 'oval' },
  { k: 'square', glyph: '□', label: 'square' },
  { k: 'rect', glyph: '▭', label: 'rectangle' },
];

export function ModeToolbar({ vertical = false }: { vertical?: boolean }) {
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  return (
    <div
      className={`pointer-events-auto flex gap-1 rounded-xl bg-slate-800/90 p-1 shadow-lg backdrop-blur ${
        vertical ? 'flex-col' : ''
      }`}
    >
      {MODES.map((m) => (
        <button
          key={m.k}
          onClick={() => setMode(m.k)}
          className={`rounded-lg px-2 py-2.5 text-xs font-medium ${vertical ? 'w-full' : ''} ${
            mode === m.k ? 'bg-sky-600 text-white' : 'text-slate-300'
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}

const shell =
  'pointer-events-auto w-full max-w-md rounded-2xl bg-slate-800/95 p-3 text-slate-200 shadow-2xl backdrop-blur';

export function MeasureToolbar() {
  const measure = useAppStore((s) => s.measure);
  const setMeasure = useAppStore((s) => s.setMeasure);
  const gridType = useAppStore((s) => s.gridType);
  const cellSize = useAppStore((s) => s.cellSize);
  const dist = measure ? cellDistance(measure.a, measure.b, gridType, cellSize) : null;

  return (
    <div className={shell}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">
          {dist === null ? (
            <span className="text-slate-400">Drag across the grid to measure.</span>
          ) : (
            <>
              <span className="font-semibold text-slate-100">{dist}</span>
              <span className="text-slate-400"> cell{dist === 1 ? '' : 's'}</span>
            </>
          )}
        </span>
        <button
          onClick={() => setMeasure(null)}
          disabled={!measure}
          className="rounded-lg bg-slate-700/70 px-3 py-1.5 text-sm active:bg-slate-600 disabled:opacity-40"
        >
          Clear
        </button>
      </div>
    </div>
  );
}

export function AreaToolbar() {
  const aoeKind = useAppStore((s) => s.aoeKind);
  const setAoeKind = useAppStore((s) => s.setAoeKind);
  const aoeColor = useAppStore((s) => s.aoeColor);
  const setAoeColor = useAppStore((s) => s.setAoeColor);
  const count = useAppStore((s) => s.aoes.length);
  const clearAoes = useAppStore((s) => s.clearAoes);

  return (
    <div className={`${shell} space-y-1.5`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-slate-900/60 p-1">
            {AOE_KINDS.map((t) => (
              <button
                key={t.k}
                onClick={() => setAoeKind(t.k)}
                aria-label={t.label}
                className={`h-8 w-8 rounded-md text-base leading-none ${
                  aoeKind === t.k ? 'bg-sky-600 text-white' : 'text-slate-300'
                }`}
              >
                {t.glyph}
              </button>
            ))}
          </div>
          <ColorPicker value={aoeColor} onPick={setAoeColor} />
        </div>
        <button
          onClick={clearAoes}
          disabled={count === 0}
          className="rounded-lg bg-red-600/90 px-3 py-1.5 text-sm font-medium text-white active:bg-red-500 disabled:opacity-40"
        >
          Clear{count ? ` (${count})` : ''}
        </button>
      </div>
      <span className="block text-xs text-slate-400">Drag to place · tap a template to remove.</span>
    </div>
  );
}

export function InkToolbar() {
  const mode = useAppStore((s) => s.mode);
  const inkColor = useAppStore((s) => s.inkColor);
  const inkWidth = useAppStore((s) => s.inkWidth);
  const setInkColor = useAppStore((s) => s.setInkColor);
  const setInkWidth = useAppStore((s) => s.setInkWidth);
  const drawTool = useAppStore((s) => s.drawTool);
  const setDrawTool = useAppStore((s) => s.setDrawTool);
  const fillOn = useAppStore((s) => s.fillOn);
  const setFillOn = useAppStore((s) => s.setFillOn);
  const markCount = useAppStore((s) => s.strokes.length + s.shapes.length);
  const clearMarks = useAppStore((s) => s.clearMarks);

  if (mode === 'erase') {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">Tap or drag over ink/shapes to erase.</span>
          <button
            onClick={clearMarks}
            disabled={markCount === 0}
            className="rounded-lg bg-red-600/90 px-3 py-1.5 text-sm font-medium text-white active:bg-red-500 disabled:opacity-40"
          >
            Clear all{markCount ? ` (${markCount})` : ''}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`${shell} space-y-2`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg bg-slate-900/60 p-1">
          {DRAW_TOOLS.map((t) => (
            <button
              key={t.k}
              onClick={() => setDrawTool(t.k)}
              aria-label={t.label}
              className={`h-8 w-8 rounded-md text-base leading-none ${
                drawTool === t.k ? 'bg-sky-600 text-white' : 'text-slate-300'
              }`}
            >
              {t.glyph}
            </button>
          ))}
        </div>
        <button
          onClick={() => setFillOn(!fillOn)}
          disabled={drawTool === 'pen'}
          className={`rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${
            fillOn ? 'bg-sky-600 text-white' : 'bg-slate-700/70 text-slate-300'
          }`}
        >
          {fillOn ? 'Filled' : 'Outline'}
        </button>
      </div>
      <div className="flex items-center gap-3">
        <ColorPicker value={inkColor} onPick={setInkColor} />
        <div className="flex items-center gap-1.5">
          {INK_WIDTHS.map((w) => (
            <button
              key={w}
              onClick={() => setInkWidth(w)}
              className={`flex h-8 w-8 items-center justify-center rounded-md ${
                inkWidth === w ? 'bg-sky-600' : 'bg-slate-700/70'
              }`}
              aria-label={`width ${w}`}
            >
              <span className="rounded-full bg-white" style={{ width: w + 2, height: w + 2 }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
