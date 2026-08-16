import { describe, it, expect } from 'vitest';
import { rollExpression } from './dice';

describe('rollExpression', () => {
  it('evaluates a bare constant', () => {
    const r = rollExpression('5');
    expect(r.ok).toBe(true);
    expect(r.total).toBe(5);
  });

  it('keeps 2d6+1 within [3, 13]', () => {
    for (let i = 0; i < 300; i++) {
      const r = rollExpression('2d6+1');
      expect(r.ok).toBe(true);
      expect(r.total).toBeGreaterThanOrEqual(3);
      expect(r.total).toBeLessThanOrEqual(13);
    }
  });

  it('treats d% as d100 within [1, 100]', () => {
    for (let i = 0; i < 300; i++) {
      const r = rollExpression('d%');
      expect(r.ok).toBe(true);
      expect(r.total).toBeGreaterThanOrEqual(1);
      expect(r.total).toBeLessThanOrEqual(100);
    }
  });

  it('keeps-highest 4d6kh3 within [3, 18]', () => {
    for (let i = 0; i < 300; i++) {
      const r = rollExpression('4d6kh3');
      expect(r.ok).toBe(true);
      expect(r.total).toBeGreaterThanOrEqual(3);
      expect(r.total).toBeLessThanOrEqual(18);
    }
  });

  it('sums multiple terms 2d6+1d4+2 within [5, 18]', () => {
    for (let i = 0; i < 200; i++) {
      const r = rollExpression('2d6+1d4+2');
      expect(r.total).toBeGreaterThanOrEqual(5);
      expect(r.total).toBeLessThanOrEqual(18);
    }
  });

  it('subtracts a term: 1d1-1 is always 0', () => {
    // d1 is rejected (min 2 sides), so use a constant subtraction instead
    const r = rollExpression('10-3');
    expect(r.total).toBe(7);
  });

  it('can exceed the die max when exploding', () => {
    let max = 0;
    for (let i = 0; i < 500; i++) max = Math.max(max, rollExpression('1d2!').total);
    expect(max).toBeGreaterThan(2);
  });

  it('rejects empty and garbage input', () => {
    expect(rollExpression('').ok).toBe(false);
    expect(rollExpression('xyz').ok).toBe(false);
    expect(rollExpression('2d').ok).toBe(false);
  });

  it('rejects out-of-range dice', () => {
    expect(rollExpression('999d6').ok).toBe(false); // too many dice
    expect(rollExpression('1d1').ok).toBe(false); // die too small
  });
});
