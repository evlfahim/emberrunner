import { describe, it, expect } from 'vitest';
import { mulberry32, hashString } from './prng';

describe('mulberry32', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42); const b = mulberry32(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  it('produces uint32 values in range', () => {
    const r = mulberry32(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(2 ** 32);
    }
  });
  it('differs across seeds', () => {
    const a = mulberry32(1); const b = mulberry32(2);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });
  it('matches known mulberry32 sequence for seed 0', () => {
    const r = mulberry32(0);
    expect(r()).toBe(0x4434b462); // reference value
  });
});

describe('hashString', () => {
  it('is deterministic', () => {
    expect(hashString('emberrunner:2026-12-02')).toBe(hashString('emberrunner:2026-12-02'));
  });
  it('differs for different strings', () => {
    expect(hashString('a')).not.toBe(hashString('b'));
  });
});
