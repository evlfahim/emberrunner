/** URL seed sharing + best-score persistence helpers. Pure TS, no DOM. */

/** Parse a ?seed= query param from a URL search string. Returns uint32 or null. */
export function parseSeedParam(search: string): number | null {
  const m = /[?&]seed=([^&#]+)/.exec(search);
  if (!m) return null;
  const raw = decodeURIComponent(m[1]).trim();
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 0xffffffff) return null;
  return n;
}

/** Format a seed as a ?seed= query string (no leading '?'). */
export function formatSeedParam(seed: number): string {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error(`Seed must be uint32: ${seed}`);
  }
  return `seed=${seed}`;
}

/** Parse a stored best-score string. Returns 0 for missing/invalid. */
export function parseBestScore(raw: string | null | undefined): number {
  if (raw == null) return 0;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

/** Format a best score for storage. */
export function formatBestScore(score: number): string {
  if (!Number.isFinite(score) || score < 0) throw new Error(`Score must be >= 0: ${score}`);
  return String(Math.floor(score));
}

/** localStorage key for the best score. */
export const BEST_SCORE_KEY = 'emberrunner:best';
