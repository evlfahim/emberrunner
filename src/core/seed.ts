import { hashString } from './prng';

/** Convert a YYYY-MM-DD date string to a uint32 seed. Throws on invalid format. */
export function dailySeed(date: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error(`Invalid date format (expected YYYY-MM-DD): ${date}`);
  const [, y, mo, d] = m;
  const dt = new Date(Date.UTC(+y, +mo - 1, +d));
  if (dt.getUTCFullYear() !== +y || dt.getUTCMonth() !== +mo - 1 || dt.getUTCDate() !== +d) {
    throw new Error(`Invalid calendar date: ${date}`);
  }
  return hashString(`emberrunner:${date}`);
}

/** Today's date in local time as YYYY-MM-DD. */
export function todayString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

/** Seed for today's run. */
export function todaysSeed(now: Date = new Date()): number {
  return dailySeed(todayString(now));
}
