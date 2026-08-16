import { describe, it, expect } from 'vitest';
import { squareSnap, hexSnap, snapPoint, cellDistance } from './grid';

describe('squareSnap', () => {
  it('centers an odd-size token on a cell', () => {
    expect(squareSnap(10, 10, 64, 1)).toEqual({ x: 32, y: 32 });
  });

  it('centers an even-size token on an intersection', () => {
    expect(squareSnap(100, 100, 64, 2)).toEqual({ x: 128, y: 128 });
  });

  it('is idempotent', () => {
    for (let i = 0; i < 500; i++) {
      const x = (Math.random() - 0.5) * 4000;
      const y = (Math.random() - 0.5) * 4000;
      const a = squareSnap(x, y, 64, 1);
      expect(squareSnap(a.x, a.y, 64, 1)).toEqual(a);
    }
  });
});

describe('hexSnap', () => {
  it('is idempotent', () => {
    for (let i = 0; i < 500; i++) {
      const x = (Math.random() - 0.5) * 4000;
      const y = (Math.random() - 0.5) * 4000;
      const a = hexSnap(x, y, 64);
      const b = hexSnap(a.x, a.y, 64);
      expect(b.x).toBeCloseTo(a.x, 6);
      expect(b.y).toBeCloseTo(a.y, 6);
    }
  });
});

describe('snapPoint', () => {
  it('passes the point through when snapping is disabled', () => {
    expect(snapPoint(13, 17, 'square', 64, false)).toEqual({ x: 13, y: 17 });
  });
});

describe('cellDistance', () => {
  it('uses Chebyshev distance on a square grid', () => {
    expect(cellDistance({ x: 0, y: 0 }, { x: 256, y: 0 }, 'square', 64)).toBe(4);
    expect(cellDistance({ x: 0, y: 0 }, { x: 192, y: 192 }, 'square', 64)).toBe(3);
  });

  it('counts one step to an adjacent hex', () => {
    const size = 64;
    expect(cellDistance({ x: 0, y: 0 }, { x: size, y: 0 }, 'hex', size)).toBe(1);
  });
});
