import { useState } from 'react';
import { useAppStore } from '../state/store';
import { pickJsonFile } from '../lib/download';

export default function BoardPanel() {
  const open = useAppStore((s) => s.boardPickerOpen);
  const setOpen = useAppStore((s) => s.setBoardPickerOpen);
  const boards = useAppStore((s) => s.boardList);
  const currentId = useAppStore((s) => s.currentBoardId);
  const newBoard = useAppStore((s) => s.newBoard);
  const switchBoard = useAppStore((s) => s.switchBoard);
  const renameBoard = useAppStore((s) => s.renameBoard);
  const duplicateBoard = useAppStore((s) => s.duplicateBoard);
  const deleteBoard = useAppStore((s) => s.deleteBoard);
  const exportBoard = useAppStore((s) => s.exportBoard);
  const importBoard = useAppStore((s) => s.importBoard);
  const exportBackup = useAppStore((s) => s.exportBackup);
  const importBackup = useAppStore((s) => s.importBackup);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (!open) return null;

  const startRename = (id: string, name: string) => {
    setEditingId(id);
    setEditName(name);
    setConfirmId(null);
  };
  const commitRename = () => {
    if (editingId) renameBoard(editingId, editName);
    setEditingId(null);
  };
  const doImportBoard = async () => {
    const j = await pickJsonFile();
    if (j) await importBoard(j);
  };
  const doRestore = async () => {
    const j = await pickJsonFile();
    if (j) await importBackup(j);
  };

  const iconBtn = 'h-7 w-7 rounded-md bg-slate-700/70 text-xs active:bg-slate-600';

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end landscape:flex-row landscape:items-stretch">
      <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <div
        className="relative mx-auto flex max-h-[80vh] w-full max-w-md flex-col gap-3 rounded-t-2xl bg-slate-800 p-4 text-slate-200 shadow-2xl landscape:mx-0 landscape:max-h-none landscape:w-[min(400px,60vw)] landscape:rounded-l-2xl landscape:rounded-tr-none"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))', touchAction: 'pan-y' }}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-wider text-slate-400">Boards</span>
          <button
            onClick={() => setOpen(false)}
            className="h-8 w-8 rounded-lg bg-slate-700/70 text-lg leading-none active:bg-slate-600"
            aria-label="Close boards"
          >
            ×
          </button>
        </div>

        <button
          onClick={newBoard}
          className="rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white active:bg-sky-500"
        >
          ＋ New board
        </button>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {boards.map((b) => {
            const active = b.id === currentId;
            if (editingId === b.id) {
              return (
                <div key={b.id} className="flex gap-1.5">
                  <input
                    autoFocus
                    className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm outline-none focus:border-sky-500"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && commitRename()}
                  />
                  <button
                    onClick={commitRename}
                    className="rounded-md bg-sky-600 px-3 text-sm font-medium text-white active:bg-sky-500"
                  >
                    Save
                  </button>
                </div>
              );
            }
            if (confirmId === b.id) {
              return (
                <div
                  key={b.id}
                  className="flex items-center gap-2 rounded-lg bg-red-950/40 px-2 py-1.5 ring-1 ring-red-800"
                >
                  <span className="flex-1 truncate text-sm">Delete “{b.name}”?</span>
                  <button
                    onClick={() => {
                      deleteBoard(b.id);
                      setConfirmId(null);
                    }}
                    className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white active:bg-red-500"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => setConfirmId(null)}
                    className="rounded-md bg-slate-700/70 px-3 py-1 text-xs active:bg-slate-600"
                  >
                    No
                  </button>
                </div>
              );
            }
            return (
              <div
                key={b.id}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 ${
                  active ? 'bg-sky-600/25 ring-1 ring-sky-500' : 'bg-slate-900/50'
                }`}
              >
                <button
                  onClick={() => switchBoard(b.id)}
                  className={`flex-1 truncate text-left text-sm ${active ? 'font-semibold text-white' : ''}`}
                >
                  {b.name}
                  {active && ' ✓'}
                </button>
                <button className={iconBtn} onClick={() => startRename(b.id, b.name)} aria-label="rename">
                  ✎
                </button>
                <button className={iconBtn} onClick={() => duplicateBoard(b.id)} aria-label="duplicate">
                  ⧉
                </button>
                <button className={iconBtn} onClick={() => exportBoard(b.id)} aria-label="export">
                  ⬇
                </button>
                <button className={iconBtn} onClick={() => setConfirmId(b.id)} aria-label="delete">
                  🗑
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2 border-t border-slate-700 pt-3">
          <button
            onClick={doImportBoard}
            className="flex-1 rounded-lg bg-slate-700/70 py-2 text-xs active:bg-slate-600"
          >
            Import board
          </button>
          <button
            onClick={exportBackup}
            className="flex-1 rounded-lg bg-slate-700/70 py-2 text-xs active:bg-slate-600"
          >
            Backup all
          </button>
          <button
            onClick={doRestore}
            className="flex-1 rounded-lg bg-slate-700/70 py-2 text-xs active:bg-slate-600"
          >
            Restore
          </button>
        </div>
      </div>
    </div>
  );
}
