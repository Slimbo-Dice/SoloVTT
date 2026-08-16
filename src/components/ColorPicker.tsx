import { useState } from 'react';
import { PALETTE } from '../state/store';

/**
 * Compact color control: a single current-color swatch that opens the full
 * palette in a popover — keeps always-on toolbars small so the board stays roomy.
 */
export default function ColorPicker({
  value,
  onPick,
}: {
  value: string;
  onPick: (c: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="h-8 w-8 rounded-full border-2 border-slate-500"
        style={{ backgroundColor: value }}
        aria-label="pick color"
      />
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full left-0 z-20 mb-2 flex w-44 flex-wrap gap-1.5 rounded-xl bg-slate-900/95 p-2 shadow-xl">
            {PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => {
                  onPick(c);
                  setOpen(false);
                }}
                className={`h-7 w-7 rounded-full border-2 ${
                  value === c ? 'border-white' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`color ${c}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
