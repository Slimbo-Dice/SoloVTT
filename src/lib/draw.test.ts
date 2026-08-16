import { describe, it, expect } from 'vitest';
import { shapeBox, toolKind, hexToRgba } from './draw';

describe('shapeBox', () => {
  it('lets rect grow freely', () => {
    expect(shapeBox({ x: 0, y: 0 }, { x: 120, y: 80 }, 'rect')).toEqual({ x: 0, y: 0, w: 120, h: 80 });
  });

  it('constrains square to equal sides', () => {
    const b = shapeBox({ x: 0, y: 0 }, { x: 100, y: 60 }, 'square');
    expect(b.w).toBe(b.h);
    expect(b.w).toBe(100);
  });

  it('normalizes a drag toward the top-left', () => {
    expect(shapeBox({ x: 100, y: 100 }, { x: 40, y: 40 }, 'rect')).toEqual({ x: 40, y: 40, w: 60, h: 60 });
  });
});

describe('toolKind', () => {
  it('maps round tools to ellipse and boxy tools to rect', () => {
    expect(toolKind('circle')).toBe('ellipse');
    expect(toolKind('oval')).toBe('ellipse');
    expect(toolKind('square')).toBe('rect');
    expect(toolKind('rect')).toBe('rect');
  });
});

describe('hexToRgba', () => {
  it('converts #rrggbb with alpha', () => {
    expect(hexToRgba('#ff0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)');
  });

  it('accepts hex without the leading hash', () => {
    expect(hexToRgba('00ff00', 1)).toBe('rgba(0, 255, 0, 1)');
  });

  it('passes non-hex input through unchanged', () => {
    expect(hexToRgba('red', 0.5)).toBe('red');
  });
});
