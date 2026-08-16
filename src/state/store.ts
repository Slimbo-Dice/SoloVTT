import { create } from 'zustand';
import { snapPoint, type GridType, type Point } from '../lib/grid';
import { rollExpression, type RollResult } from '../lib/dice';
import { saveImage } from '../data/db';
import {
  clearLegacyBoard,
  deleteDoc,
  loadCurrentId,
  loadDoc,
  loadIndex,
  loadLegacyBoard,
  saveCurrentId,
  saveDoc,
  saveIndex,
  type BoardMeta,
} from '../data/boards';
import { downloadJson } from '../lib/download';

const MIN_CELL = 24;
const MAX_CELL = 160;

export type TokenShape = 'circle' | 'square' | 'pawn';

export interface TokenField {
  key: string;
  value: string;
}

export interface Token {
  id: string;
  shape: TokenShape;
  color: string;
  size: number; // in cells: 1, 2, or 3
  x: number; // world center
  y: number;
  label: string;
  face: string; // optional single glyph/emoji shown on the token
  imageId?: string; // optional token art (cropped to the shape)
  fields: TokenField[]; // hand-set; the app never mutates these
  z: number;
}

// A single palette used by EVERY color picker (tokens, ink, labels, grid
// background, grid lines). Spans dark neutrals (for backgrounds) through white
// and the vibrant hues (for marks) so one set works everywhere.
export const PALETTE = [
  '#e2e8f0', // light
  '#94a3b8', // gray
  '#64748b', // slate
  '#334155', // dark slate
  '#0b0d10', // near-black
  '#ef4444', // red
  '#f59e0b', // amber
  '#eab308', // yellow
  '#22c55e', // green
  '#14b8a6', // teal
  '#38bdf8', // sky
  '#a78bfa', // violet
  '#f472b6', // pink
];

export const INK_WIDTHS = [3, 6, 12];
export const LABEL_SIZES = [16, 24, 36];

export type InteractionMode = 'move' | 'draw' | 'erase' | 'measure' | 'text' | 'aoe';

export type AoeKind = 'circle' | 'cone' | 'line';

export interface AoeTemplate {
  id: string;
  kind: AoeKind;
  x: number; // origin: circle=center, cone=apex, line=start
  y: number;
  angle: number; // radians aim direction (circle ignores)
  length: number; // world units: circle=radius, cone/line=length
  color: string;
}

export type DrawTool = 'pen' | 'circle' | 'oval' | 'square' | 'rect';

export interface Stroke {
  id: string;
  color: string;
  width: number;
  points: number[]; // flattened world coords [x0,y0,x1,y1,...]
}

export interface Shape {
  id: string;
  kind: 'ellipse' | 'rect';
  x: number; // top-left, world units
  y: number;
  w: number;
  h: number;
  color: string;
  width: number;
  filled: boolean;
}

export interface TextLabel {
  id: string;
  x: number; // world position (top-left of text)
  y: number;
  text: string;
  color: string;
  fontSize: number;
  z: number;
}

interface Brush {
  shape: TokenShape;
  color: string;
  size: number;
}

interface AppState {
  dbReady: boolean;
  setDbReady: (v: boolean) => void;

  // --- Grid (L1) ---
  gridType: GridType;
  cellSize: number;
  showGrid: boolean;
  snapEnabled: boolean;
  setGridType: (t: GridType) => void;
  setCellSize: (n: number) => void;
  nudgeCellSize: (delta: number) => void;
  setShowGrid: (v: boolean) => void;
  setSnapEnabled: (v: boolean) => void;
  gridBgColor: string;
  gridLineColor: string;
  setGridBgColor: (c: string) => void;
  setGridLineColor: (c: string) => void;

  // --- Tokens (L2) ---
  tokens: Token[];
  selectedId: string | null;
  brush: Brush; // defaults for the next created token ("token tray")
  zTop: number;

  addToken: (x: number, y: number) => string;
  updateToken: (id: string, patch: Partial<Token>) => void;
  removeToken: (id: string) => void;
  duplicateToken: (id: string) => void;
  selectToken: (id: string | null) => void;
  bringToFront: (id: string) => void;
  resnapToken: (id: string) => void;
  setBrush: (patch: Partial<Brush>) => void;

  // --- Marker / ink + interaction mode (L3) ---
  mode: InteractionMode;
  setMode: (m: InteractionMode) => void;
  inkColor: string;
  inkWidth: number;
  setInkColor: (c: string) => void;
  setInkWidth: (w: number) => void;
  strokes: Stroke[];
  addStroke: (color: string, width: number, points: number[]) => void;
  removeStroke: (id: string) => void;

  // --- Shapes (draw-marks, L5) ---
  drawTool: DrawTool;
  fillOn: boolean;
  setDrawTool: (t: DrawTool) => void;
  setFillOn: (v: boolean) => void;
  shapes: Shape[];
  addShape: (shape: Omit<Shape, 'id'>) => void;
  removeShape: (id: string) => void;
  /** Erase either a stroke or a shape by node id. */
  removeMark: (id: string) => void;
  /** Clear both strokes and shapes. */
  clearMarks: () => void;

  // --- AoE templates (Area mode) ---
  aoes: AoeTemplate[];
  aoeKind: AoeKind;
  aoeColor: string;
  setAoeKind: (k: AoeKind) => void;
  setAoeColor: (c: string) => void;
  addAoe: (t: Omit<AoeTemplate, 'id'>) => void;
  removeAoe: (id: string) => void;
  clearAoes: () => void;

  // --- Text labels (L5) ---
  labels: TextLabel[];
  selectedLabelId: string | null;
  labelBrush: { color: string; fontSize: number };
  addLabel: (x: number, y: number) => string;
  updateLabel: (id: string, patch: Partial<TextLabel>) => void;
  removeLabel: (id: string) => void;
  selectLabel: (id: string | null) => void;
  setLabelBrush: (patch: Partial<{ color: string; fontSize: number }>) => void;

  // --- Measure ruler (L4) ---
  measure: { a: Point; b: Point } | null;
  setMeasure: (m: { a: Point; b: Point } | null) => void;

  // --- Dice (L6) ---
  diceOpen: boolean;
  setDiceOpen: (v: boolean) => void;
  rollHistory: RollResult[];
  savedRolls: SavedRoll[];
  rollDice: (expr: string) => RollResult;
  clearRolls: () => void;
  saveRoll: (expr: string) => void;
  removeSavedRoll: (id: string) => void;

  // --- Images: background + token art (L8) ---
  images: Record<string, string>; // id -> data URL (in-memory; stored in Dexie)
  setImages: (map: Record<string, string>) => void;
  addImage: (dataUrl: string) => Promise<string>;
  bgImageId: string | null;
  bgX: number;
  bgY: number;
  bgScale: number;
  bgEditing: boolean;
  setBackgroundImage: (id: string | null) => void;
  setBgTransform: (patch: Partial<{ bgX: number; bgY: number; bgScale: number }>) => void;
  setBgEditing: (v: boolean) => void;
  removeBackground: () => void;

  // --- Turn order (L7) ---
  turnOpen: boolean;
  setTurnOpen: (v: boolean) => void;
  turnEntries: TurnEntry[];
  turnCurrentId: string | null;
  addTurnEntry: (name: string) => void;
  removeTurnEntry: (id: string) => void;
  moveTurnEntry: (id: string, dir: -1 | 1) => void;
  nextTurn: () => void;
  prevTurn: () => void;
  clearTurns: () => void;

  // --- Multi-board (L9) ---
  boardList: BoardMeta[];
  currentBoardId: string;
  boardPickerOpen: boolean;
  setBoardPickerOpen: (v: boolean) => void;
  bootBoards: () => Promise<void>;
  newBoard: () => void;
  switchBoard: (id: string) => Promise<void>;
  renameBoard: (id: string, name: string) => void;
  duplicateBoard: (id: string) => Promise<void>;
  deleteBoard: (id: string) => Promise<void>;
  exportBoard: (id: string) => Promise<void>;
  importBoard: (json: unknown) => Promise<void>;
  exportBackup: () => Promise<void>;
  importBackup: (json: unknown) => Promise<void>;

  // --- Undo/redo + persistence (cross-cutting) ---
  past: BoardContent[];
  future: BoardContent[];
  undo: () => void;
  redo: () => void;
  recordHistory: () => void;
  resetHistory: () => void;
  hydrate: (data: Partial<PersistData>) => void;
}

export interface SavedRoll {
  id: string;
  expr: string;
}

export interface TurnEntry {
  id: string;
  name: string;
}

/** The undoable slice — everything you create/place on the board. */
export interface BoardContent {
  tokens: Token[];
  strokes: Stroke[];
  shapes: Shape[];
  labels: TextLabel[];
  aoes: AoeTemplate[];
  zTop: number;
}

/** Everything persisted to IndexedDB: content + settings/brushes. */
export interface PersistData extends BoardContent {
  gridType: GridType;
  cellSize: number;
  showGrid: boolean;
  snapEnabled: boolean;
  gridBgColor: string;
  gridLineColor: string;
  inkColor: string;
  inkWidth: number;
  drawTool: DrawTool;
  fillOn: boolean;
  aoeKind: AoeKind;
  aoeColor: string;
  brush: Brush;
  labelBrush: { color: string; fontSize: number };
  savedRolls: SavedRoll[];
  turnEntries: TurnEntry[];
  turnCurrentId: string | null;
  bgImageId: string | null;
  bgX: number;
  bgY: number;
  bgScale: number;
}

const HISTORY_LIMIT = 60;
const snapshot = (s: BoardContent): BoardContent => ({
  tokens: s.tokens,
  strokes: s.strokes,
  shapes: s.shapes,
  labels: s.labels,
  aoes: s.aoes,
  zTop: s.zTop,
});
const sameContent = (a: BoardContent, b: BoardContent) =>
  a.tokens === b.tokens &&
  a.strokes === b.strokes &&
  a.shapes === b.shapes &&
  a.labels === b.labels &&
  a.aoes === b.aoes &&
  a.zTop === b.zTop;

// Content arrays are always replaced immutably, so a snapshot is just their
// current references — no deep cloning needed for history.
let historyBaseline: BoardContent | null = null;

const clampCell = (n: number) => Math.max(MIN_CELL, Math.min(MAX_CELL, Math.round(n)));
const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export const useAppStore = create<AppState>((set, get) => ({
  dbReady: false,
  setDbReady: (v) => set({ dbReady: v }),

  gridType: 'square',
  cellSize: 64,
  showGrid: true,
  snapEnabled: true,
  setGridType: (t) => set({ gridType: t }),
  setCellSize: (n) => set({ cellSize: clampCell(n) }),
  nudgeCellSize: (delta) => set((s) => ({ cellSize: clampCell(s.cellSize + delta) })),
  setShowGrid: (v) => set({ showGrid: v }),
  setSnapEnabled: (v) => set({ snapEnabled: v }),
  gridBgColor: '#0b0d10',
  gridLineColor: '#64748b',
  setGridBgColor: (c) => set({ gridBgColor: c }),
  setGridLineColor: (c) => set({ gridLineColor: c }),

  tokens: [],
  selectedId: null,
  brush: { shape: 'circle', color: PALETTE[10], size: 1 },
  zTop: 1,

  addToken: (x, y) => {
    const id = uid();
    const { brush, zTop } = get();
    const z = zTop + 1;
    const token: Token = {
      id,
      shape: brush.shape,
      color: brush.color,
      size: brush.size,
      x,
      y,
      label: '',
      face: '',
      fields: [],
      z,
    };
    set((s) => ({ tokens: [...s.tokens, token], selectedId: id, zTop: z }));
    return id;
  },
  updateToken: (id, patch) =>
    set((s) => ({ tokens: s.tokens.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
  removeToken: (id) =>
    set((s) => ({
      tokens: s.tokens.filter((t) => t.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),
  duplicateToken: (id) => {
    const src = get().tokens.find((t) => t.id === id);
    if (!src) return;
    const { cellSize, zTop } = get();
    const z = zTop + 1;
    const copy: Token = {
      ...src,
      id: uid(),
      x: src.x + cellSize,
      y: src.y + cellSize,
      fields: src.fields.map((f) => ({ ...f })),
      z,
    };
    set((s) => ({ tokens: [...s.tokens, copy], selectedId: copy.id, zTop: z }));
  },
  selectToken: (id) => set({ selectedId: id }),
  resnapToken: (id) =>
    set((s) => {
      if (!s.snapEnabled) return {};
      const t = s.tokens.find((x) => x.id === id);
      if (!t) return {};
      const p = snapPoint(t.x, t.y, s.gridType, s.cellSize, true, t.size);
      return { tokens: s.tokens.map((x) => (x.id === id ? { ...x, x: p.x, y: p.y } : x)) };
    }),
  bringToFront: (id) =>
    set((s) => {
      const z = s.zTop + 1;
      return { tokens: s.tokens.map((t) => (t.id === id ? { ...t, z } : t)), zTop: z };
    }),
  setBrush: (patch) => set((s) => ({ brush: { ...s.brush, ...patch } })),

  mode: 'move',
  setMode: (m) =>
    set((s) => ({
      mode: m,
      measure: m === 'measure' ? s.measure : null,
      selectedLabelId: m === 'text' ? s.selectedLabelId : null,
    })),
  inkColor: PALETTE[0],
  inkWidth: INK_WIDTHS[1],
  setInkColor: (c) => set({ inkColor: c }),
  setInkWidth: (w) => set({ inkWidth: w }),
  strokes: [],
  addStroke: (color, width, points) =>
    set((s) => ({ strokes: [...s.strokes, { id: uid(), color, width, points }] })),
  removeStroke: (id) => set((s) => ({ strokes: s.strokes.filter((st) => st.id !== id) })),

  drawTool: 'pen',
  fillOn: false,
  setDrawTool: (t) => set({ drawTool: t }),
  setFillOn: (v) => set({ fillOn: v }),
  shapes: [],
  addShape: (shape) => set((s) => ({ shapes: [...s.shapes, { ...shape, id: uid() }] })),
  removeShape: (id) => set((s) => ({ shapes: s.shapes.filter((sh) => sh.id !== id) })),
  removeMark: (id) =>
    set((s) => ({
      strokes: s.strokes.filter((st) => st.id !== id),
      shapes: s.shapes.filter((sh) => sh.id !== id),
    })),
  clearMarks: () => set({ strokes: [], shapes: [] }),

  aoes: [],
  aoeKind: 'circle',
  aoeColor: PALETTE[5],
  setAoeKind: (k) => set({ aoeKind: k }),
  setAoeColor: (c) => set({ aoeColor: c }),
  addAoe: (t) => set((s) => ({ aoes: [...s.aoes, { ...t, id: uid() }] })),
  removeAoe: (id) => set((s) => ({ aoes: s.aoes.filter((a) => a.id !== id) })),
  clearAoes: () => set({ aoes: [] }),

  labels: [],
  selectedLabelId: null,
  labelBrush: { color: PALETTE[0], fontSize: LABEL_SIZES[1] },
  addLabel: (x, y) => {
    const id = uid();
    const { labelBrush, zTop } = get();
    const z = zTop + 1;
    const label: TextLabel = { id, x, y, text: '', color: labelBrush.color, fontSize: labelBrush.fontSize, z };
    set((s) => ({ labels: [...s.labels, label], selectedLabelId: id, zTop: z }));
    return id;
  },
  updateLabel: (id, patch) =>
    set((s) => ({ labels: s.labels.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
  removeLabel: (id) =>
    set((s) => ({
      labels: s.labels.filter((l) => l.id !== id),
      selectedLabelId: s.selectedLabelId === id ? null : s.selectedLabelId,
    })),
  selectLabel: (id) => set({ selectedLabelId: id }),
  setLabelBrush: (patch) => set((s) => ({ labelBrush: { ...s.labelBrush, ...patch } })),

  measure: null,
  setMeasure: (m) => set({ measure: m }),

  diceOpen: false,
  setDiceOpen: (v) => set({ diceOpen: v }),
  rollHistory: [],
  savedRolls: [],
  rollDice: (expr) => {
    const result = rollExpression(expr);
    set((s) => ({ rollHistory: [result, ...s.rollHistory].slice(0, 50) }));
    return result;
  },
  clearRolls: () => set({ rollHistory: [] }),
  saveRoll: (expr) =>
    set((s) => {
      const e = expr.trim();
      if (!e || s.savedRolls.some((r) => r.expr === e)) return {};
      return { savedRolls: [...s.savedRolls, { id: uid(), expr: e }] };
    }),
  removeSavedRoll: (id) => set((s) => ({ savedRolls: s.savedRolls.filter((r) => r.id !== id) })),

  images: {},
  setImages: (map) => set({ images: map }),
  addImage: async (dataUrl) => {
    const id = uid();
    await saveImage(id, dataUrl);
    set((s) => ({ images: { ...s.images, [id]: dataUrl } }));
    return id;
  },
  bgImageId: null,
  bgX: 0,
  bgY: 0,
  bgScale: 1,
  bgEditing: false,
  setBackgroundImage: (id) => set({ bgImageId: id, bgX: 0, bgY: 0, bgScale: 1 }),
  setBgTransform: (patch) => set(patch),
  setBgEditing: (v) => set({ bgEditing: v }),
  removeBackground: () => set({ bgImageId: null, bgEditing: false }),

  turnOpen: false,
  setTurnOpen: (v) => set({ turnOpen: v }),
  turnEntries: [],
  turnCurrentId: null,
  addTurnEntry: (name) => {
    const n = name.trim();
    if (!n) return;
    set((s) => ({ turnEntries: [...s.turnEntries, { id: uid(), name: n }] }));
  },
  removeTurnEntry: (id) =>
    set((s) => {
      const idx = s.turnEntries.findIndex((e) => e.id === id);
      const entries = s.turnEntries.filter((e) => e.id !== id);
      let cur = s.turnCurrentId;
      if (cur === id) cur = entries.length ? entries[Math.min(idx, entries.length - 1)].id : null;
      return { turnEntries: entries, turnCurrentId: cur };
    }),
  moveTurnEntry: (id, dir) =>
    set((s) => {
      const i = s.turnEntries.findIndex((e) => e.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.turnEntries.length) return {};
      const arr = [...s.turnEntries];
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { turnEntries: arr };
    }),
  nextTurn: () =>
    set((s) => {
      if (!s.turnEntries.length) return {};
      const i = s.turnEntries.findIndex((e) => e.id === s.turnCurrentId);
      const next = i < 0 ? 0 : (i + 1) % s.turnEntries.length;
      return { turnCurrentId: s.turnEntries[next].id };
    }),
  prevTurn: () =>
    set((s) => {
      if (!s.turnEntries.length) return {};
      const len = s.turnEntries.length;
      const i = s.turnEntries.findIndex((e) => e.id === s.turnCurrentId);
      const prev = i < 0 ? 0 : (i - 1 + len) % len;
      return { turnCurrentId: s.turnEntries[prev].id };
    }),
  clearTurns: () => set({ turnEntries: [], turnCurrentId: null }),

  boardList: [],
  currentBoardId: '',
  boardPickerOpen: false,
  setBoardPickerOpen: (v) => set({ boardPickerOpen: v }),
  bootBoards: async () => {
    let index = await loadIndex();
    let currentId = await loadCurrentId();
    if (index.length === 0) {
      const legacy = await loadLegacyBoard();
      const id = uid();
      const now = Date.now();
      const data = legacy ?? blankBoard();
      await saveDoc(id, data);
      index = [{ id, name: legacy ? 'My Board' : 'Board 1', createdAt: now, updatedAt: now }];
      await saveIndex(index);
      currentId = id;
      await saveCurrentId(id);
      if (legacy) await clearLegacyBoard();
    }
    if (!currentId || !index.some((b) => b.id === currentId)) {
      currentId = index[0].id;
      await saveCurrentId(currentId);
    }
    const data = await loadDoc(currentId);
    set({ boardList: index, currentBoardId: currentId });
    if (data) get().hydrate(data);
    else get().resetHistory();
  },
  newBoard: () => {
    persistCurrentBoard();
    const id = uid();
    const now = Date.now();
    const meta: BoardMeta = {
      id,
      name: `Board ${get().boardList.length + 1}`,
      createdAt: now,
      updatedAt: now,
    };
    const data = blankBoard();
    void saveDoc(id, data);
    void saveCurrentId(id);
    const list = [...get().boardList, meta];
    void saveIndex(list);
    set({
      boardList: list,
      currentBoardId: id,
      boardPickerOpen: false,
      selectedId: null,
      selectedLabelId: null,
      measure: null,
    });
    get().hydrate(data);
  },
  switchBoard: async (id) => {
    if (id === get().currentBoardId) {
      set({ boardPickerOpen: false });
      return;
    }
    persistCurrentBoard();
    const data = (await loadDoc(id)) ?? blankBoard();
    await saveCurrentId(id);
    set({
      currentBoardId: id,
      boardPickerOpen: false,
      selectedId: null,
      selectedLabelId: null,
      measure: null,
    });
    get().hydrate(data);
  },
  renameBoard: (id, name) => {
    const n = name.trim();
    if (!n) return;
    const list = get().boardList.map((b) =>
      b.id === id ? { ...b, name: n, updatedAt: Date.now() } : b,
    );
    void saveIndex(list);
    set({ boardList: list });
  },
  duplicateBoard: async (id) => {
    if (id === get().currentBoardId) persistCurrentBoard();
    const src = (await loadDoc(id)) ?? blankBoard();
    const newId = uid();
    const now = Date.now();
    const srcName = get().boardList.find((b) => b.id === id)?.name ?? 'Board';
    await saveDoc(newId, src);
    const meta: BoardMeta = { id: newId, name: `${srcName} copy`, createdAt: now, updatedAt: now };
    const list = [...get().boardList, meta];
    await saveIndex(list);
    set({ boardList: list });
  },
  deleteBoard: async (id) => {
    const list = get().boardList.filter((b) => b.id !== id);
    await deleteDoc(id);
    await saveIndex(list);
    if (get().currentBoardId === id) {
      set({ boardList: list });
      if (list.length) await get().switchBoard(list[0].id);
      else get().newBoard();
    } else {
      set({ boardList: list });
    }
  },
  exportBoard: async (id) => {
    if (id === get().currentBoardId) persistCurrentBoard();
    const data = (await loadDoc(id)) ?? blankBoard();
    const name = get().boardList.find((b) => b.id === id)?.name ?? 'board';
    downloadJson(`${safeName(name)}.solovtt.json`, {
      type: 'solovtt-board',
      name,
      data,
      images: collectImages(get().images, data),
    });
  },
  importBoard: async (json) => {
    const p = json as { type?: string; name?: string; data?: PersistData; images?: Record<string, string> };
    if (!p || p.type !== 'solovtt-board' || !p.data) return;
    await restoreImages(p.images ?? {});
    set((s) => ({ images: { ...s.images, ...(p.images ?? {}) } }));
    const id = uid();
    const now = Date.now();
    await saveDoc(id, p.data);
    const meta: BoardMeta = { id, name: p.name || 'Imported board', createdAt: now, updatedAt: now };
    const list = [...get().boardList, meta];
    await saveIndex(list);
    set({ boardList: list });
    await get().switchBoard(id);
  },
  exportBackup: async () => {
    persistCurrentBoard();
    const boards: { meta: BoardMeta; data: PersistData }[] = [];
    for (const meta of get().boardList) {
      boards.push({ meta, data: (await loadDoc(meta.id)) ?? blankBoard() });
    }
    downloadJson('solovtt-backup.json', { type: 'solovtt-backup', boards, images: get().images });
  },
  importBackup: async (json) => {
    const p = json as {
      type?: string;
      boards?: { meta: BoardMeta; data: PersistData }[];
      images?: Record<string, string>;
    };
    if (!p || p.type !== 'solovtt-backup' || !p.boards || p.boards.length === 0) return;
    await restoreImages(p.images ?? {});
    set((s) => ({ images: { ...s.images, ...(p.images ?? {}) } }));
    const index: BoardMeta[] = [];
    for (const b of p.boards) {
      await saveDoc(b.meta.id, b.data);
      index.push(b.meta);
    }
    await saveIndex(index);
    const currentId = index[0].id;
    await saveCurrentId(currentId);
    const data = await loadDoc(currentId);
    set({ boardList: index, currentBoardId: currentId, boardPickerOpen: false });
    if (data) get().hydrate(data);
  },

  past: [],
  future: [],
  recordHistory: () => {
    const s = get();
    const cur = snapshot(s);
    if (historyBaseline && sameContent(cur, historyBaseline)) return;
    if (historyBaseline) {
      set({ past: [...s.past, historyBaseline].slice(-HISTORY_LIMIT), future: [] });
    }
    historyBaseline = cur;
  },
  undo: () => {
    get().recordHistory(); // commit any pending edit so it becomes a redo target
    const s = get();
    if (!s.past.length) return;
    const prev = s.past[s.past.length - 1];
    set({ ...prev, past: s.past.slice(0, -1), future: [...s.future, snapshot(s)] });
    historyBaseline = prev;
  },
  redo: () => {
    const s = get();
    if (!s.future.length) return;
    const next = s.future[s.future.length - 1];
    set({ ...next, past: [...s.past, snapshot(s)], future: s.future.slice(0, -1) });
    historyBaseline = next;
  },
  resetHistory: () => {
    historyBaseline = snapshot(get());
    set({ past: [], future: [] });
  },
  hydrate: (d) => {
    set((s) => ({
      tokens: d.tokens ?? s.tokens,
      strokes: d.strokes ?? s.strokes,
      shapes: d.shapes ?? s.shapes,
      labels: d.labels ?? s.labels,
      aoes: d.aoes ?? s.aoes,
      zTop: d.zTop ?? s.zTop,
      gridType: d.gridType ?? s.gridType,
      cellSize: d.cellSize ?? s.cellSize,
      showGrid: d.showGrid ?? s.showGrid,
      snapEnabled: d.snapEnabled ?? s.snapEnabled,
      gridBgColor: d.gridBgColor ?? s.gridBgColor,
      gridLineColor: d.gridLineColor ?? s.gridLineColor,
      inkColor: d.inkColor ?? s.inkColor,
      inkWidth: d.inkWidth ?? s.inkWidth,
      drawTool: d.drawTool ?? s.drawTool,
      fillOn: d.fillOn ?? s.fillOn,
      aoeKind: d.aoeKind ?? s.aoeKind,
      aoeColor: d.aoeColor ?? s.aoeColor,
      brush: d.brush ?? s.brush,
      labelBrush: d.labelBrush ?? s.labelBrush,
      savedRolls: d.savedRolls ?? s.savedRolls,
      turnEntries: d.turnEntries ?? s.turnEntries,
      turnCurrentId: d.turnCurrentId ?? s.turnCurrentId,
      bgImageId: d.bgImageId ?? s.bgImageId,
      bgX: d.bgX ?? s.bgX,
      bgY: d.bgY ?? s.bgY,
      bgScale: d.bgScale ?? s.bgScale,
    }));
    get().resetHistory();
  },
}));

// Seed the baseline with the initial content so the first edit is undoable.
// (If a saved board loads, hydrate() calls resetHistory() and re-seeds it.)
historyBaseline = snapshot(useAppStore.getState());

// ---- Debounced history recording + IndexedDB persistence ----
let recordTimer: ReturnType<typeof setTimeout> | undefined;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function blankBoard(): PersistData {
  return {
    tokens: [],
    strokes: [],
    shapes: [],
    labels: [],
    aoes: [],
    zTop: 1,
    gridType: 'square',
    cellSize: 64,
    showGrid: true,
    snapEnabled: true,
    gridBgColor: '#0b0d10',
    gridLineColor: '#64748b',
    inkColor: PALETTE[0],
    inkWidth: INK_WIDTHS[1],
    drawTool: 'pen',
    fillOn: false,
    aoeKind: 'circle',
    aoeColor: PALETTE[5],
    brush: { shape: 'circle', color: PALETTE[10], size: 1 },
    labelBrush: { color: PALETTE[0], fontSize: LABEL_SIZES[1] },
    savedRolls: [],
    turnEntries: [],
    turnCurrentId: null,
    bgImageId: null,
    bgX: 0,
    bgY: 0,
    bgScale: 1,
  };
}

function collectPersist(s: AppState): PersistData {
  return {
    tokens: s.tokens,
    strokes: s.strokes,
    shapes: s.shapes,
    labels: s.labels,
    aoes: s.aoes,
    zTop: s.zTop,
    gridType: s.gridType,
    cellSize: s.cellSize,
    showGrid: s.showGrid,
    snapEnabled: s.snapEnabled,
    gridBgColor: s.gridBgColor,
    gridLineColor: s.gridLineColor,
    inkColor: s.inkColor,
    inkWidth: s.inkWidth,
    drawTool: s.drawTool,
    fillOn: s.fillOn,
    aoeKind: s.aoeKind,
    aoeColor: s.aoeColor,
    brush: s.brush,
    labelBrush: s.labelBrush,
    savedRolls: s.savedRolls,
    turnEntries: s.turnEntries,
    turnCurrentId: s.turnCurrentId,
    bgImageId: s.bgImageId,
    bgX: s.bgX,
    bgY: s.bgY,
    bgScale: s.bgScale,
  };
}

function collectImages(images: Record<string, string>, data: PersistData): Record<string, string> {
  const ids = new Set<string>();
  if (data.bgImageId) ids.add(data.bgImageId);
  for (const t of data.tokens) if (t.imageId) ids.add(t.imageId);
  const out: Record<string, string> = {};
  ids.forEach((id) => {
    if (images[id]) out[id] = images[id];
  });
  return out;
}

async function restoreImages(map: Record<string, string>): Promise<void> {
  for (const [id, dataUrl] of Object.entries(map)) await saveImage(id, dataUrl);
}

function safeName(name: string): string {
  return name.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 40) || 'board';
}

function persistCurrentBoard() {
  const s = useAppStore.getState();
  const id = s.currentBoardId;
  if (!id) return;
  void saveDoc(id, collectPersist(s)).catch((e) => console.error('SoloVTT: save failed', e));
  const list = s.boardList.map((b) => (b.id === id ? { ...b, updatedAt: Date.now() } : b));
  void saveIndex(list);
  useAppStore.setState({ boardList: list });
}

useAppStore.subscribe((state, prev) => {
  const contentChanged =
    state.tokens !== prev.tokens ||
    state.strokes !== prev.strokes ||
    state.shapes !== prev.shapes ||
    state.labels !== prev.labels ||
    state.aoes !== prev.aoes ||
    state.zTop !== prev.zTop;
  const settingsChanged =
    state.gridType !== prev.gridType ||
    state.cellSize !== prev.cellSize ||
    state.showGrid !== prev.showGrid ||
    state.snapEnabled !== prev.snapEnabled ||
    state.gridBgColor !== prev.gridBgColor ||
    state.gridLineColor !== prev.gridLineColor ||
    state.inkColor !== prev.inkColor ||
    state.inkWidth !== prev.inkWidth ||
    state.drawTool !== prev.drawTool ||
    state.fillOn !== prev.fillOn ||
    state.aoeKind !== prev.aoeKind ||
    state.aoeColor !== prev.aoeColor ||
    state.brush !== prev.brush ||
    state.labelBrush !== prev.labelBrush ||
    state.savedRolls !== prev.savedRolls ||
    state.turnEntries !== prev.turnEntries ||
    state.turnCurrentId !== prev.turnCurrentId ||
    state.bgImageId !== prev.bgImageId ||
    state.bgX !== prev.bgX ||
    state.bgY !== prev.bgY ||
    state.bgScale !== prev.bgScale;

  if (contentChanged) {
    clearTimeout(recordTimer);
    recordTimer = setTimeout(() => useAppStore.getState().recordHistory(), 350);
  }
  if (contentChanged || settingsChanged) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistCurrentBoard, 500);
  }
});

if (import.meta.env.DEV) {
  (window as unknown as { solovttStore?: typeof useAppStore }).solovttStore = useAppStore;
}
