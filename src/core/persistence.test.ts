import { describe, it, expect } from 'vitest';
import { parseSeedParam, formatSeedParam, parseBestScore, formatBestScore, BEST_SCORE_KEY } from './persistence';

describe('parseSeedParam', () => {
  it('parses a valid seed', () => {
    expect(parseSeedParam('?seed=12345')).toBe(12345);
    expect(parseSeedParam('?foo=bar&seed=42&baz=1')).toBe(42);
    expect(parseSeedParam('?seed=0')).toBe(0);
    expect(parseSeedParam('?seed=4294967295')).toBe(4294967295);
  });
  it('returns null for missing/invalid', () => {
    expect(parseSeedParam('')).toBeNull();
    expect(parseSeedParam('?foo=bar')).toBeNull();
    expect(parseSeedParam('?seed=')).toBeNull();
    expect(parseSeedParam('?seed=abc')).toBeNull();
    expect(parseSeedParam('?seed=-1')).toBeNull();
    expect(parseSeedParam('?seed=4294967296')).toBeNull();
    expect(parseSeedParam('?seed=1.5')).toBeNull();
  });
});

describe('formatSeedParam', () => {
  it('formats and round-trips', () => {
    expect(formatSeedParam(42)).toBe('seed=42');
    expect(parseSeedParam('?' + formatSeedParam(123456))).toBe(123456);
  });
  it('throws on invalid', () => {
    expect(() => formatSeedParam(-1)).toThrow();
    expect(() => formatSeedParam(4294967296)).toThrow();
    expect(() => formatSeedParam(1.5)).toThrow();
  });
});

describe('best score', () => {
  it('parses valid values', () => {
    expect(parseBestScore('123')).toBe(123);
    expect(parseBestScore('0')).toBe(0);
    expect(parseBestScore('12.9')).toBe(12);
  });
  it('returns 0 for missing/invalid', () => {
    expect(parseBestScore(null)).toBe(0);
    expect(parseBestScore(undefined)).toBe(0);
    expect(parseBestScore('')).toBe(0);
    expect(parseBestScore('abc')).toBe(0);
    expect(parseBestScore('-5')).toBe(0);
  });
  it('formats and round-trips', () => {
    expect(formatBestScore(99.7)).toBe('99');
    expect(parseBestScore(formatBestScore(77))).toBe(77);
  });
  it('throws on invalid format', () => {
    expect(() => formatBestScore(-1)).toThrow();
    expect(() => formatBestScore(NaN)).toThrow();
  });
  it('exposes a stable storage key', () => {
    expect(BEST_SCORE_KEY).toBe('emberrunner:best');
  });
});
