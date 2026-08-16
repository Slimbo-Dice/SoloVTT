import { describe, it, expect } from 'vitest';
import { aoeAngle, aoeLength } from './aoe';

describe('aoeAngle', () => {
  it('points right along +x', () => {
    expect(aoeAngle({ x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(0);
  });

  it('points down along +y', () => {
    expect(aoeAngle({ x: 0, y: 0 }, { x: 0, y: 10 })).toBeCloseTo(Math.PI / 2);
  });
});

describe('aoeLength', () => {
  it('snaps to the nearest whole cell', () => {
    expect(aoeLength({ x: 0, y: 0 }, { x: 200, y: 0 }, 64)).toBe(192); // round(200/64)=3
  });

  it('never returns less than one cell', () => {
    expect(aoeLength({ x: 0, y: 0 }, { x: 5, y: 0 }, 64)).toBe(64);
  });
});
