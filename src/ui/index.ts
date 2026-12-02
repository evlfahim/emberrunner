/** UI controller: wires core game loop to canvas + input. */
import { createGame, update, type GameState, type GameInput } from '../core/game';
import { todaysSeed } from '../core/seed';
import { parseSeedParam, formatSeedParam, parseBestScore, formatBestScore, BEST_SCORE_KEY } from '../core/persistence';
import { render } from './renderer';

export interface UiOptions {
  canvas: HTMLCanvasElement;
  seed?: number;
  /** Storage-like object for best score (defaults to localStorage) */
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** URL to read/write seed from (defaults to window.location) */
  location?: Pick<Location, 'search' | 'pathname' | 'hash'> & { replace?: (url: string) => void };
  onGameOver?: (state: GameState) => void;
}

export interface UiHandle {
  state: () => GameState;
  restart: () => void;
  destroy: () => void;
  bestScore: () => number;
}

function readBest(storage: Pick<Storage, 'getItem'> | null | undefined): number {
  if (!storage) return 0;
  try { return parseBestScore(storage.getItem(BEST_SCORE_KEY)); } catch { return 0; }
}

function writeBest(storage: Pick<Storage, 'setItem'> | null | undefined, score: number): void {
  if (!storage) return;
  try { storage.setItem(BEST_SCORE_KEY, formatBestScore(score)); } catch { /* ignore */ }
}

export function startUi(opts: UiOptions): UiHandle {
  const canvas = opts.canvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const storage = opts.storage === undefined
    ? (typeof localStorage !== 'undefined' ? localStorage : null)
    : opts.storage;
  const loc = opts.location === undefined
    ? (typeof window !== 'undefined' ? window.location : undefined)
    : opts.location;

  // Resolve seed: explicit option > URL ?seed= > today's seed
  const urlSeed = loc ? parseSeedParam(loc.search ?? '') : null;
  const seed = opts.seed ?? urlSeed ?? todaysSeed();

  // Write seed back to URL (shareable)
  if (loc && typeof loc.replace === 'function') {
    try {
      const base = `${loc.pathname ?? ''}`;
      const hash = loc.hash ?? '';
      loc.replace(`${base}?${formatSeedParam(seed)}${hash}`);
    } catch { /* ignore */ }
  }

  let best = readBest(storage);
  let state = createGame(seed);
  let raf = 0;
  let last = performance.now();
  let destroyed = false;

  const playerX = Math.floor(canvas.width * 0.25);
  const centerY = Math.floor(canvas.height * 0.5);

  function frame(now: number) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = pendingInput;
    pendingInput = {};
    state = update(state, dt, input);
    render(ctx!, state, { width: canvas.width, height: canvas.height, playerX, centerY, bestScore: best, seedLabel: `#${seed}` });
    if (state.status === 'over' && !overNotified) {
      overNotified = true;
      const sc = Math.floor(state.score);
      if (sc > best) { best = sc; writeBest(storage, best); }
      opts.onGameOver?.(state);
    }
    raf = requestAnimationFrame(frame);
  }

  let pendingInput: GameInput = {};
  let overNotified = false;

  function restart() {
    state = createGame(state.seed);
    pendingInput = {};
    overNotified = false;
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      if (state.status === 'over') { restart(); return; }
      pendingInput.ignite = true;
      e.preventDefault();
      return;
    }
    if (state.status === 'over') return;
    if (e.key === ' ' || e.key === 'ArrowUp') {
      pendingInput.ignite = true;
    } else if (e.key === 'ArrowLeft') {
      pendingInput.reroute = 'main';
    } else if (e.key === 'ArrowRight') {
      pendingInput.reroute = 'branch';
    }
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) e.preventDefault();
  }

  function onPointerDown(e: PointerEvent) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    if (state.status === 'over') {
      restart();
      return;
    }
    if (state.heat.reroute) {
      pendingInput.reroute = x < canvas.width / 2 ? 'main' : 'branch';
    } else {
      pendingInput.ignite = true;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);

  raf = requestAnimationFrame(frame);

  return {
    state: () => state,
    restart,
    bestScore: () => best,
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
