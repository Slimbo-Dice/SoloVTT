import Table from './components/Table';
import DicePanel from './components/DicePanel';
import TurnPanel from './components/TurnPanel';
import BoardPanel from './components/BoardPanel';
import { useAppStore } from './state/store';

function BoardNameButton() {
  const boards = useAppStore((s) => s.boardList);
  const currentId = useAppStore((s) => s.currentBoardId);
  const setOpen = useAppStore((s) => s.setBoardPickerOpen);
  const name = boards.find((b) => b.id === currentId)?.name ?? '—';
  return (
    <button
      onClick={() => setOpen(true)}
      className="flex h-9 max-w-[38vw] items-center gap-1 rounded-lg bg-slate-800 px-2.5 text-sm text-slate-200 active:bg-slate-700"
    >
      <span className="truncate">{name}</span>
      <span className="text-slate-500">▾</span>
    </button>
  );
}

function HeaderControls() {
  const canUndo = useAppStore((s) => s.past.length > 0);
  const canRedo = useAppStore((s) => s.future.length > 0);
  const undo = useAppStore((s) => s.undo);
  const redo = useAppStore((s) => s.redo);
  const setDiceOpen = useAppStore((s) => s.setDiceOpen);
  const setTurnOpen = useAppStore((s) => s.setTurnOpen);
  const btn =
    'flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-base text-slate-200 bg-slate-800 active:bg-slate-700 disabled:opacity-35';
  return (
    <div className="flex items-center gap-1.5">
      <button className={btn} onClick={undo} disabled={!canUndo} aria-label="Undo">
        ↶
      </button>
      <button className={btn} onClick={redo} disabled={!canRedo} aria-label="Redo">
        ↷
      </button>
      <button className={btn} onClick={() => setTurnOpen(true)} aria-label="Turn order">
        ⚔
      </button>
      <button className={btn} onClick={() => setDiceOpen(true)} aria-label="Dice">
        🎲
      </button>
    </div>
  );
}

export default function App() {
  return (
    <div className="flex h-full w-full flex-col bg-slate-950 text-slate-100">
      <header
        className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800 px-4 select-none"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-base font-semibold tracking-wide">SoloVTT</span>
          <BoardNameButton />
        </div>
        <HeaderControls />
      </header>

      <main className="relative flex-1 overflow-hidden">
        <Table />
      </main>

      <DicePanel />
      <TurnPanel />
      <BoardPanel />
    </div>
  );
}
