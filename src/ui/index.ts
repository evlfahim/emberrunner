/** UI controller: wires core game loop to canvas + input. */
import { createGame, update, type GameState, type GameInput } from '../core/game';
import { todaysSeed } from '../core/seed';
import { render } from './renderer';

export interface UiOptions {
  canvas: HTMLCanvasElement;
  seed?: number;
  onGameOver?: (state: GameState) => void;
}

export interface UiHandle {
  state: () => GameState;
  restart: () => void;
  destroy: () => void;
}

export function startUi(opts: UiOptions): UiHandle {
  const canvas = opts.canvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  let state = createGame(opts.seed ?? todaysSeed());
  let raf = 0;
  let last = performance.now();
  let destroyed = false;

  const playerX = Math.floor(canvas.width * 0.25);
  const centerY = Math.floor(canvas.height * 0.5);

  function frame(now: number) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Input is applied via queue below (set by key/touch handlers)
    const input = pendingInput;
    pendingInput = {};
    state = update(state, dt, input);
    render(ctx!, state, { width: canvas.width, height: canvas.height, playerX, centerY });
    if (state.status === 'over' && !overNotified) {
      overNotified = true;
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
      // Tap left half = main, right half = branch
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
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
