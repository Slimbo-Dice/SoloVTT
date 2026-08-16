/**
 * Generic dice notation roller — no game system baked in.
 * Supports: NdX, dX (N=1), d% (=d100), integer constants, +/- between terms,
 * multiple terms (2d6+1d4+2), exploding (!), and keep highest/lowest (khK/klK).
 * Examples: "2d6+1", "d20", "d%", "4d6kh3", "1d8!+2".
 */

export interface RollResult {
  expr: string;
  total: number;
  breakdown: string; // e.g. "2d6[4, 5] + 1"
  ok: boolean;
  error?: string;
  at: number; // timestamp
}

const DICE_RE = /^(\d*)d(\d+|%)(!)?(?:(kh|kl)(\d+))?$/;
const NUM_RE = /^\d+$/;

function rollDie(sides: number, explode: boolean): number {
  let v = 1 + Math.floor(Math.random() * sides);
  if (explode && sides > 1) {
    let last = v;
    let guard = 0;
    while (last === sides && guard++ < 100) {
      last = 1 + Math.floor(Math.random() * sides);
      v += last;
    }
  }
  return v;
}

const fail = (expr: string, error: string): RollResult => ({
  expr,
  total: 0,
  breakdown: '',
  ok: false,
  error,
  at: Date.now(),
});

export function rollExpression(input: string): RollResult {
  const expr = input.trim();
  if (!expr) return fail(expr, 'Enter a roll');

  let s = expr.replace(/\s+/g, '').toLowerCase();
  if (!/^[+-]/.test(s)) s = '+' + s;
  const tokens = s.match(/[+-][^+-]+/g);
  if (!tokens) return fail(expr, 'Invalid');

  let total = 0;
  let display = '';

  for (const tok of tokens) {
    const sign = tok[0] === '-' ? -1 : 1;
    const body = tok.slice(1);
    const op = display === '' ? (sign < 0 ? '−' : '') : sign < 0 ? ' − ' : ' + ';

    const m = DICE_RE.exec(body);
    if (m) {
      const count = m[1] ? parseInt(m[1], 10) : 1;
      const sides = m[2] === '%' ? 100 : parseInt(m[2], 10);
      const explode = !!m[3];
      const keepType = m[4] as 'kh' | 'kl' | undefined;
      const keepN = m[5] ? parseInt(m[5], 10) : undefined;
      if (count < 1 || count > 500) return fail(expr, 'Too many dice');
      if (sides < 2 || sides > 1000) return fail(expr, 'Bad die size');

      const rolls: number[] = [];
      for (let i = 0; i < count; i++) rolls.push(rollDie(sides, explode));

      let kept = rolls;
      if (keepType && keepN != null) {
        const sorted = [...rolls].sort((a, b) => b - a);
        kept = keepType === 'kh' ? sorted.slice(0, keepN) : sorted.slice(-keepN);
      }
      total += kept.reduce((a, b) => a + b, 0) * sign;

      const label = `${count}d${m[2]}${explode ? '!' : ''}${keepType ? keepType + keepN : ''}`;
      const detail =
        keepType && keepN != null
          ? `[${rolls.join(', ')} → keep ${kept.join(', ')}]`
          : `[${rolls.join(', ')}]`;
      display += `${op}${label}${detail}`;
    } else if (NUM_RE.test(body)) {
      total += parseInt(body, 10) * sign;
      display += `${op}${body}`;
    } else {
      return fail(expr, `Bad term: ${body}`);
    }
  }

  return { expr, total, breakdown: display, ok: true, at: Date.now() };
}
