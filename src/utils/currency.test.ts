import { describe, expect, it } from 'vitest';

import { formatMoney, fromMinorUnits, parseUserAmount, toMinorUnits } from './currency';

describe('currency utils', () => {
  it('formats XOF with zero decimals and space separators', () => {
    expect(formatMoney(12500, 'XOF')).toBe('12\u202f500 FCFA');
    expect(formatMoney(0, 'XOF')).toBe('0 FCFA');
    expect(formatMoney(-3500, 'XOF')).toBe('−3\u202f500 FCFA');
    expect(formatMoney(25000, 'XOF', { signed: true })).toBe('+25\u202f000 FCFA');
  });

  it('formats EUR and USD with two decimals', () => {
    expect(formatMoney(1250, 'EUR')).toBe('12,50 €');
    expect(formatMoney(125099, 'EUR')).toBe('1\u202f250,99 €');
    expect(formatMoney(1250, 'USD')).toBe('$12.50');
  });

  it('formats compact large numbers', () => {
    expect(formatMoney(1500000, 'XOF', { compact: true })).toBe('1,5M FCFA');
    expect(formatMoney(25000, 'XOF', { compact: true })).toBe('25k FCFA');
  });

  it('converts major/minor units without float drift', () => {
    expect(toMinorUnits(12500, 'XOF')).toBe(12500);
    expect(toMinorUnits(19.99, 'EUR')).toBe(1999);
    expect(fromMinorUnits(1999, 'EUR')).toBe(19.99);
  });

  it('parses user entered amounts cleanly', () => {
    expect(parseUserAmount('15 000', 'XOF')).toBe(15000);
    expect(parseUserAmount('12.500', 'XOF')).toBe(12500);
    expect(parseUserAmount('12,50', 'EUR')).toBe(12.5);
    expect(parseUserAmount('', 'XOF')).toBeNull();
  });
});
