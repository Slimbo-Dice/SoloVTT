import type { Point } from './grid';
import type { DrawTool } from '../state/store';

export interface Box {
  x: number; // top-left
  y: number;
  w: number;
  h: number;
}

/**
 * Bounding box for a shape dragged from `start` to `cur`.
 * `oval`/`rect` are free; `circle`/`square` are constrained to a square,
 * growing in the drag direction.
 */
export function shapeBox(start: Point, cur: Point, tool: DrawTool): Box {
  let dx = cur.x - start.x;
  let dy = cur.y - start.y;
  if (tool === 'circle' || tool === 'square') {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * side;
    dy = Math.sign(dy || 1) * side;
  }
  return {
    x: Math.min(start.x, start.x + dx),
    y: Math.min(start.y, start.y + dy),
    w: Math.abs(dx),
    h: Math.abs(dy),
  };
}

/** Kind of Konva node a draw tool produces. */
export function toolKind(tool: DrawTool): 'ellipse' | 'rect' {
  return tool === 'circle' || tool === 'oval' ? 'ellipse' : 'rect';
}

/** '#rrggbb' → 'rgba(r,g,b,a)'. Falls back to the input for non-hex. */
export function hexToRgba(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
