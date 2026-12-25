import { describe, expect, it } from 'vitest';

import { hashPin, isValidPinFormat, verifyPinDigest } from './pin-hash';

describe('PIN security hashing', () => {
  it('validates exactly 4 numeric digits', () => {
    expect(isValidPinFormat('0429')).toBe(true);
    expect(isValidPinFormat('123')).toBe(false);
    expect(isValidPinFormat('12345')).toBe(false);
    expect(isValidPinFormat('12a4')).toBe(false);
  });

  it('produces salted digests and verifies matching PIN only', () => {
    const saltA = 'salt-a-1234';
    const saltB = 'salt-b-5678';
    const digest = hashPin('4821', saltA);

    expect(digest).not.toContain('4821');
    expect(digest.length).toBe(32);
    expect(verifyPinDigest('4821', saltA, digest)).toBe(true);
    expect(verifyPinDigest('4820', saltA, digest)).toBe(false);
    expect(verifyPinDigest('4821', saltB, digest)).toBe(false);
  });
});
