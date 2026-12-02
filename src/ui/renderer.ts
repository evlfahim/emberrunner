/** Canvas renderer for EmberRunner. Consumes core state; no core imports beyond types. */
import type { GameState } from '../core/game';
import { SEGMENT_SPACING, currentSegmentIndex } from '../core/game';
import { MAX_HEAT } from '../core/heat';
import { todayString } from '../core/seed';

export interface RenderOptions {
  width: number;
  height: number;
  /** Player x position (px) */
  playerX: number;
  /** Vertical center of the path */
  centerY: number;
  /** Best score to display (optional) */
  bestScore?: number;
  /** Seed label to display (optional; defaults to today's date) */
  seedLabel?: string;
}

const PLAYER_R = 12;

function segmentScreenX(segIndex: number, distance: number, playerX: number): number {
  return playerX + (segIndex * SEGMENT_SPACING - distance);
}

export function render(ctx: CanvasRenderingContext2D, state: GameState, opts: RenderOptions): void {
  const { width, height, playerX, centerY, bestScore, seedLabel } = opts;
  // Background
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#1c0f08');
  grad.addColorStop(1, '#0d0603');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Stars / ember dust
  ctx.fillStyle = 'rgba(255,180,90,0.25)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173.3 + state.distance * 0.15) % width;
    const y = (i * 97.7) % height;
    ctx.fillRect(width - x, y, 2, 2);
  }

  const segs = state.level.segments;
  const firstIdx = Math.max(0, Math.floor((state.distance - playerX) / SEGMENT_SPACING) - 1);
  const lastIdx = Math.min(segs.length - 1, Math.ceil((state.distance + (width - playerX)) / SEGMENT_SPACING) + 1);

  // Draw path segments
  for (let i = firstIdx; i <= lastIdx; i++) {
    const seg = segs[i];
    const x = segmentScreenX(i, state.distance, playerX);
    const y = centerY + seg.y;
    const w = SEGMENT_SPACING;

    // Main path band
    ctx.fillStyle = seg.ignited ? 'rgba(255,120,30,0.35)' : 'rgba(120,80,50,0.25)';
    ctx.fillRect(x, y - 26, w, 52);
    ctx.strokeStyle = seg.ignited ? '#ff8c3a' : '#5a3a22';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y - 26, w, 52);

    // Branch
    if (seg.branch) {
      const by = y + seg.branch.offsetY;
      ctx.strokeStyle = '#c96a2a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, by);
      ctx.stroke();
      ctx.fillStyle = 'rgba(200,110,40,0.18)';
      ctx.fillRect(x, by - 18, w, 36);
    }

    // Obstacles on main path
    for (const ob of seg.obstacles) {
      const ox = x + ob.t * w;
      const oy = y + ob.dy;
      ctx.fillStyle = seg.ignited ? '#3a2415' : '#1a0f08';
      ctx.beginPath();
      ctx.arc(ox, oy, ob.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = seg.ignited ? '#ffb347' : '#6b4a2e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    // Branch obstacles
    if (seg.branch) {
      const by = y + seg.branch.offsetY;
      for (const ob of seg.branch.obstacles) {
        const ox = x + ob.t * w;
        const oy = by + ob.dy;
        ctx.fillStyle = '#241207';
        ctx.beginPath();
        ctx.arc(ox, oy, ob.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e08a3a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Ignited glow
    if (seg.ignited) {
      const glow = ctx.createRadialGradient(x + w / 2, y, 4, x + w / 2, y, 60);
      glow.addColorStop(0, 'rgba(255,150,50,0.35)');
      glow.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 30, y - 60, w + 60, 120);
    }
  }

  // Player
  const curIdx = currentSegmentIndex(state);
  const curSeg = segs[curIdx];
  const playerY = curSeg
    ? centerY + curSeg.y + (state.path === 'branch' && curSeg.branch ? curSeg.branch.offsetY : 0)
    : centerY;
  const heatFrac = state.heat.value / MAX_HEAT;
  const flame = ctx.createRadialGradient(playerX, playerY, 2, playerX, playerY, PLAYER_R * 2.4);
  flame.addColorStop(0, '#fff3c4');
  flame.addColorStop(0.4, '#ffb347');
  flame.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(playerX, playerY, PLAYER_R * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(playerX, playerY, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(playerX, playerY, PLAYER_R * 0.45, 0, Math.PI * 2);
  ctx.fill();

  // Heat meter (right side)
  const mx = width - 34;
  const my = 60;
  const mh = height - 120;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(mx - 6, my - 6, 22, mh + 12);
  const fillH = mh * heatFrac;
  const heatGrad = ctx.createLinearGradient(0, my + mh, 0, my);
  heatGrad.addColorStop(0, '#ff8c3a');
  heatGrad.addColorStop(1, '#ff2d00');
  ctx.fillStyle = heatGrad;
  ctx.fillRect(mx, my + mh - fillH, 10, fillH);
  ctx.strokeStyle = state.heat.reroute ? '#ff2d00' : '#5a3a22';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, 10, mh);
  // Threshold marker
  const ty = my + mh - mh * (state.heat.threshold / MAX_HEAT);
  ctx.strokeStyle = '#ffd27a';
  ctx.beginPath();
  ctx.moveTo(mx - 4, ty);
  ctx.lineTo(mx + 14, ty);
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HEAT', mx + 5, my - 12);

  // HUD: score, seed badge
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe0b0';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`SCORE ${Math.floor(state.score)}`, 16, 32);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#c98a4a';
  ctx.fillText(`IGNITED ${state.ignited}  REROUTES ${state.reroutes}  LIVES ${state.lives}`, 16, 52);
  ctx.fillText(`DIST ${Math.floor(state.distance)}px  DIFF x${state.difficulty.toFixed(2)}`, 16, 70);
  if (bestScore !== undefined) {
    ctx.fillStyle = '#ffd27a';
    ctx.fillText(`BEST ${Math.floor(bestScore)}`, 16, 88);
  }

  // Daily seed badge
  const badge = `SEED ${seedLabel ?? todayString()}`;
  ctx.font = 'bold 12px monospace';
  const bw = ctx.measureText(badge).width + 20;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(width / 2 - bw / 2, 12, bw, 24);
  ctx.strokeStyle = '#ff8c3a';
  ctx.lineWidth = 1;
  ctx.strokeRect(width / 2 - bw / 2, 12, bw, 24);
  ctx.fillStyle = '#ffb347';
  ctx.textAlign = 'center';
  ctx.fillText(badge, width / 2, 28);

  // Reroute prompt
  if (state.heat.reroute && state.status === 'running') {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, height - 90, width, 90);
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HEAT CRITICAL — REROUTE!', width / 2, height - 58);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#ffe0b0';
    const hasBranch = !!curSeg?.branch;
    ctx.fillText(hasBranch ? '[←] MAIN   [→] BRANCH' : '[←] MAIN (no branch)', width / 2, height - 30);
  }

  // Game over overlay
  if (state.status === 'over') {
    ctx.fillStyle = 'rgba(10,4,2,0.78)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ff8c3a';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RUN OVER', width / 2, height / 2 - 20);
    ctx.fillStyle = '#ffe0b0';
    ctx.font = '18px monospace';
    ctx.fillText(`Score ${Math.floor(state.score)}  ·  ${state.ignited} ignited  ·  ${state.reroutes} reroutes`, width / 2, height / 2 + 16);
    ctx.fillStyle = '#c98a4a';
    ctx.font = '14px monospace';
    ctx.fillText(`Distance ${Math.floor(state.distance)}px`, width / 2, height / 2 + 38);
    if (bestScore !== undefined) {
      ctx.fillStyle = '#ffd27a';
      ctx.font = '16px monospace';
      ctx.fillText(`Best ${Math.floor(bestScore)}`, width / 2, height / 2 + 40);
    }
    ctx.fillStyle = '#c98a4a';
    ctx.font = '14px monospace';
    ctx.fillText('Press ENTER to restart', width / 2, height / 2 + 68);
  }
}
