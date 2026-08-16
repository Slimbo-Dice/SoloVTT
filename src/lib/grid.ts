/**
 * Grid geometry for the Table — square and pointy-top hex.
 *
 * `size` is the horizontal center-to-center spacing (a square's side, or a
 * pointy-top hex's width). Square and hex snapping share this one control so
 * "cell size" means the same thing in both modes.
 */

export type GridType = 'square' | 'hex';

export interface Viewport {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Point {
  x: number;
  y: number;
}

// ---------- square ----------

/**
 * Snap to the square grid. `tokenSize` (in cells) decides the anchor:
 * odd sizes center on a cell; even sizes center on a grid intersection, so an
 * N×N footprint lands squarely on N×N cells (a 2× token fills 4 squares).
 */
export function squareSnap(x: number, y: number, size: number, tokenSize = 1): Point {
  const off = tokenSize % 2 === 0 ? 0 : size / 2;
  return {
    x: Math.round((x - off) / size) * size + off,
    y: Math.round((y - off) / size) * size + off,
  };
}

// ---------- pointy-top hex ----------

/** circumradius from horizontal spacing (width = sqrt(3) * R) */
const circumradius = (size: number) => size / Math.sqrt(3);

/** Nearest hex center to a world point (pixel → axial → round → pixel). */
export function hexSnap(x: number, y: number, size: number): Point {
  const r = circumradius(size);
  const q = ((Math.sqrt(3) / 3) * x - (1 / 3) * y) / r;
  const rr = ((2 / 3) * y) / r;
  const [aq, ar] = axialRound(q, rr);
  return {
    x: r * Math.sqrt(3) * (aq + ar / 2),
    y: r * (3 / 2) * ar,
  };
}

function axialRound(q: number, r: number): readonly [number, number] {
  // cube coords
  const x = q;
  const z = r;
  const y = -x - z;
  let rx = Math.round(x);
  let ry = Math.round(y);
  let rz = Math.round(z);
  const dx = Math.abs(rx - x);
  const dy = Math.abs(ry - y);
  const dz = Math.abs(rz - z);
  if (dx > dy && dx > dz) rx = -ry - rz;
  else if (dy > dz) ry = -rx - rz;
  else rz = -rx - ry;
  return [rx, rz];
}

/** The 6 vertices [x0,y0, x1,y1, …] of a pointy-top hex, for Konva. */
export function hexVertices(cx: number, cy: number, size: number): number[] {
  const r = circumradius(size);
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 90); // -90° ⇒ a vertex at the top
    pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  return pts;
}

/** Centers of every hex touching the viewport (offset "odd-r" iteration). */
export function hexCentersInView(v: Viewport, size: number): Point[] {
  const r = circumradius(size);
  const w = Math.sqrt(3) * r; // = size
  const rowH = 1.5 * r;
  const centers: Point[] = [];
  const rowStart = Math.floor(v.top / rowH) - 1;
  const rowEnd = Math.ceil(v.bottom / rowH) + 1;
  for (let row = rowStart; row <= rowEnd; row++) {
    const y = rowH * row;
    const xOffset = row & 1 ? w / 2 : 0;
    const colStart = Math.floor((v.left - xOffset) / w) - 1;
    const colEnd = Math.ceil((v.right - xOffset) / w) + 1;
    for (let col = colStart; col <= colEnd; col++) {
      centers.push({ x: w * col + xOffset, y });
    }
  }
  return centers;
}

/** Snap a world point to the active grid, or pass it through if snapping is off. */
export function snapPoint(
  x: number,
  y: number,
  type: GridType,
  size: number,
  enabled: boolean,
  tokenSize = 1,
): Point {
  if (!enabled) return { x, y };
  return type === 'hex' ? hexSnap(x, y, size) : squareSnap(x, y, size, tokenSize);
}

// ---------- distance (for the manual ruler, L4) ----------

/** A grid center → axial hex coords. */
function centerToAxial(p: Point, size: number): readonly [number, number] {
  const r = circumradius(size);
  const ar = Math.round(p.y / (1.5 * r));
  const aq = Math.round(p.x / (Math.sqrt(3) * r) - ar / 2);
  return [aq, ar];
}

/**
 * Distance between two points in whole cells. Square uses Chebyshev
 * (diagonals count as one — the common tabletop measure); hex uses hex distance.
 */
export function cellDistance(a: Point, b: Point, type: GridType, size: number): number {
  if (type === 'hex') {
    const [q1, r1] = centerToAxial(a, size);
    const [q2, r2] = centerToAxial(b, size);
    return (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2;
  }
  return Math.round(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / size);
}
