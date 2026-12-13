// input.js — mouse and keyboard, translated into tile and button events.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './config.js';
import { layoutButtons, W, H } from './ui.js';

export function attachInput(canvas, G, handlers) {
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  };
  const toTile = (p) => {
    const x = Math.floor((p.x - BOARD_X) / TILE), y = Math.floor((p.y - BOARD_Y) / TILE);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    handlers.hover(toTile(p), p);
  });
  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    for (const b of layoutButtons(G)) {
      if (b.enabled === false) continue;
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        handlers.button(b.id);
        return;
      }
    }
    const t = toTile(p);
    if (t) handlers.tile(t.x, t.y);
  });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    const cur = G.hover || { x: 0, y: 0 };
    const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (moves[k]) {
      e.preventDefault();
      const [dx, dy] = moves[k];
      handlers.hover({ x: Math.max(0, Math.min(COLS - 1, cur.x + dx)),
        y: Math.max(0, Math.min(ROWS - 1, cur.y + dy)) }, null);
    } else if (k === 'enter' || k === ' ') {
      e.preventDefault();
      if (G.forecastTarget) handlers.button('confirm');
      else if (G.hover) handlers.tile(G.hover.x, G.hover.y);
    } else if (k === 'escape') handlers.cancel();
    else if (k === 't') handlers.button('threat');
    else if (k === 'tab') { e.preventDefault(); handlers.cycleHero(); }
  });
}
