import type { Point } from './grid';

/** Cone spread in degrees (fixed for now). */
export const CONE_ANGLE = 60;

export const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Aim direction from origin to the pointer, in radians. */
export function aoeAngle(origin: Point, cur: Point): number {
  return Math.atan2(cur.y - origin.y, cur.x - origin.x);
}

/** Origin→pointer distance snapped to whole cells (min 1), in world units. */
export function aoeLength(origin: Point, cur: Point, cellSize: number): number {
  const d = Math.hypot(cur.x - origin.x, cur.y - origin.y);
  return Math.max(1, Math.round(d / cellSize)) * cellSize;
}
