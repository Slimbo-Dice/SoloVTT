import { PALETTE } from '../state/store';

/** The one color picker used everywhere — same options for every use. */
export default function Swatches({
  value,
  onPick,
}: {
  value: string;
  onPick: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {PALETTE.map((c) => (
        <button
          key={c}
          onClick={() => onPick(c)}
          className={`h-7 w-7 rounded-full border-2 ${
            value === c ? 'border-white' : 'border-slate-600'
          }`}
          style={{ backgroundColor: c }}
          aria-label={`color ${c}`}
        />
      ))}
    </div>
  );
}
