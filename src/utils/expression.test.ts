import { describe, expect, it } from 'vitest';

import { evaluateSimpleExpression } from './expression';

describe('evaluateSimpleExpression', () => {
  it('evaluates basic arithmetic expressions', () => {
    expect(evaluateSimpleExpression('2500+1500')).toBe(4000);
    expect(evaluateSimpleExpression('3 * 1000 + 500')).toBe(3500);
    expect(evaluateSimpleExpression('10000 / 4')).toBe(2500);
    expect(evaluateSimpleExpression('(2000 + 500) * 2')).toBe(5000);
    expect(evaluateSimpleExpression('12,5 + 2,5')).toBe(15);
  });

  it('rejects invalid or unsafe inputs', () => {
    expect(evaluateSimpleExpression('')).toBeNull();
    expect(evaluateSimpleExpression('10 / 0')).toBeNull();
    expect(evaluateSimpleExpression('alert(1)')).toBeNull();
    expect(evaluateSimpleExpression('2 +')).toBeNull();
  });
});
