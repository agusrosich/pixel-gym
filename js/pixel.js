// Pixel Gym: motor pixel art (sprites, íconos, figura animada, mapa muscular y escena del gimnasio)

export const reduced = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();

export const P = {
  out: "#1a1423", sk: "#f1b38a", sk2: "#c9845f", hair: "#3a2418", sh: "#ff6b4a", sh2: "#c9452e",
  pt: "#26323f", pt2: "#1b242e", shoe: "#f6f1e4", shoe2: "#b9b3a6",
  plate: "#e23d3d", plate2: "#a82b30", hub: "#c7ccd6", iron: "#4d5864", iron2: "#8995a1",
  pad: "#3d4856", frame: "#8d99a6", cable: "#d9dde3", tower: "#1d2a33", tower2: "#2c3c47"
};

// ---------- utilidades de dibujo ----------
const D2R = Math.PI / 180;
const dir = a => [Math.sin(a * D2R), -Math.cos(a * D2R)];
const ang = v => Math.atan2(v[0], -v[1]) / D2R;
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const lerp = (a, b, t) => a + (b - a) * t;
const lp = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];

function px(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }
function rectO(g, x, y, w, h, c) { x = Math.round(x); y = Math.round(y); px(g, x - 1, y - 1, w + 2, h + 2, P.out); px(g, x, y, w, h, c); }
function line(g, p, q, w, c) {
  let x0 = Math.round(p[0]), y0 = Math.round(p[1]);
  const x1 = Math.round(q[0]), y1 = Math.round(q[1]);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  const o = Math.floor(w / 2);
  g.fillStyle = c;
  for (let i = 0; i < 400; i++) {
    g.fillRect(x0 - o, y0 - o, w, w);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function disc(g, cx, cy, r, c) {
  g.fillStyle = c;
  const x0 = Math.floor(cx - r - 1), x1 = Math.ceil(cx + r + 1), y0 = Math.floor(cy - r - 1), y1 = Math.ceil(cy + r + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) g.fillRect(x, y, 1, 1);
  }
}
export function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, "0")).join("");
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- íconos (se dibuja el relleno; el contorno se calcula) ----------
const ICOL = { o: "#061718", c: "#ff6b4a", g: "#ffd23f", a: "#5fd4c4", w: "#f6f1e4", s: "#f1b38a", h: "#3a2418", e: "#1a1423", d: "#3d6b67", r: "#e23d3d" };
const ICONS = {
  perfil: ["...hhh...", "..hhhhh..", "..sssss..", "..seses..", "..sssss..", "...sss...", ".ccccccc.", "ccccccccc", "ccccccccc"],
  planificacion: ["..g...g..", "ccccccccc", "ccccccccc", "wwwwwwwww", "wdwdwdwdw", "wwwwwwwww", "wdwdwgwdw", "wwwwwwwww"],
  entrenamiento: [".cc.....cc.", "ccc.....ccc", "cccwwwwwccc", "ccc.....ccc", ".cc.....cc."],
  ejercicios: [".ccc.ccc.", "cwwwcwwwc", "cwddcddwc", "cwwwcwwwc", "cwddcddwc", "cwwwcwwwc", "ccccccccc"],
  progresion: ["....g....", "...ggg...", "..ggggg..", ".ggggggg.", "ggggggggg", "...ggg...", "...ggg...", "...ggg..."],
  recuperacion: [".cc...cc.", "cwcc.cccc", "ccccccccc", "ccccccccc", ".ccccccc.", "..ccccc..", "...ccc...", "....c...."],
  estadisticas: ["......aa.", "......aa.", "...cc.aa.", "...cc.aa.", "gg.cc.aa.", "gg.cc.aa.", "ddddddddd"],
  star: ["....g....", "...ggg...", "ggggggggg", ".ggggggg.", "..ggggg..", ".ggg.ggg.", "gg.....gg"],
  moon: ["..www..", ".ww....", "ww.....", "ww.....", "ww.....", ".ww....", "..www.."],
  check: [".......a", "......aa", "a....aa.", "aa..aa..", ".aaaa...", "..aa...."],
  up: ["...a...", "..aaa..", ".aaaaa.", "aaaaaaa", "..aaa..", "..aaa.."],
  down: ["..ccc..", "..ccc..", "ccccccc", ".ccccc.", "..ccc..", "...c..."],
  keep: ["...g...", "...gg..", "ggggggg", "ggggggg", "...gg..", "...g..."],
  deload: ["ggggggg", ".ggggg.", "..ggg..", "...g...", "..ggg..", ".ggggg.", "ggggggg"],
  clock: ["..www..", ".wwdww.", "wwwdwww", "wwwddww", "wwwwwww", ".wwwww.", "..www.."],
  ayuno: ["aaaaaaa", ".wgggw.", "..wgw..", "...g...", "..w.w..", ".w.g.w.", "wggggg.", "aaaaaaa"],
  fuego: ["...c...", "..cc...", "..ccc.c", ".cgcccc", ".cggcc.", "ccgggcc", "ccgwgcc", ".cgggc."],
  gota: ["...a...", "..aaa..", ".aaaaa.", "aawaaaa", "aawaaaa", ".aaaaa.", "..aaa.."],
  boxeo: ["..ccccc..", ".ccccccc.", "cccwccccc", "ccwcccccc", "ccccccccc", "c.ccccccc", ".cccccccc", "..wwwwww.", "..wwwwww."],
  mas: ["aaaa.gggg", "aaaa.gggg", "aaaa.gggg", "aaaa.gggg", ".........", "cccc.wwww", "cccc.wwww", "cccc.wwww", "cccc.wwww"]
};
const iconCache = {};
export function iconURL(name, scale = 3) {
  const key = name + "@" + scale;
  if (iconCache[key]) return iconCache[key];
  const rows = ICONS[name];
  if (!rows) return "";
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = document.createElement("canvas");
  c.width = (w + 2) * scale; c.height = (h + 2) * scale;
  const g = c.getContext("2d");
  const f = (x, y) => y >= 0 && y < h && x >= 0 && x < rows[y].length && rows[y][x] !== ".";
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    let col = null;
    if (f(x, y)) col = ICOL[rows[y][x]];
    else if (f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1)) col = ICOL.o;
    if (col) { g.fillStyle = col; g.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale); }
  }
  return (iconCache[key] = c.toDataURL());
}

// ---------- bucle de animación compartido ----------
// 20 fps: el movimiento se ve fluido y el redondeo a píxel enteros mantiene la estética retro.
const FPS = 20;
const items = new Set();
let io = null;
try { io = new IntersectionObserver(es => { for (const e of es) { const it = e.target._anim; if (it) it.vis = e.isIntersecting; } }); } catch { io = null; }
export function animate(canvas, draw) {
  const it = { canvas, draw, vis: true };
  canvas._anim = it;
  items.add(it);
  if (io) io.observe(canvas);
  try { draw(performance.now() / 1000); } catch (e) { console.error(e); }
  return it;
}
let lastT = -1;
function tick(ts) {
  const t = Math.floor((ts / 1000) * FPS) / FPS;
  if (t !== lastT) {
    lastT = t;
    for (const it of items) {
      if (!it.canvas.isConnected) { items.delete(it); if (io) io.unobserve(it.canvas); continue; }
      if (it.vis && !reduced) { try { it.draw(t); } catch (e) { console.error(e); items.delete(it); } }
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---------- figura (vista lateral con cinemática inversa) ----------
const L = { T: 12, HO: 6, U: 7, A: 7, F: 9, S: 9, FT: 3 };
// Cinemática inversa de dos segmentos.
// side (+1 / −1) fija hacia qué lado se dobla la articulación durante toda la repetición: así rodillas y codos
// no "saltan" de un lado al otro a mitad del movimiento. Cerca de la extensión completa la distancia se frena
// de forma suave (soft IK), para que la articulación no se trabe de golpe al estirarse.
const SOFT = 0.9;
function ik(a, b, L1, L2, side) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
  if (d < 0.01) { dx = 0; dy = 1; d = 1; }
  const ux = dx / d, uy = dy / d, ds = L1 + L2 - SOFT;
  const dd = Math.max(Math.abs(L1 - L2) + 0.6, d > ds ? ds + SOFT * (1 - Math.exp(-(d - ds) / SOFT)) : d);
  const x = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
  const qx = -uy * side, qy = ux * side;
  return [[a[0] + ux * x + qx * h, a[1] + uy * x + qy * h], [a[0] + ux * dd, a[1] + uy * dd]];
}
// Lado de flexión que pide la preferencia del fotograma (y qué tan clara es: |cos|).
function bendOf(a, b, pref) {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) * Math.hypot(pref[0], pref[1]) || 1;
  const c = (-dy * pref[0] + dx * pref[1]) / n;
  return [c < 0 ? -1 : 1, Math.abs(c)];
}

// Fotogramas clave: h cadera, t ángulo del torso (0 = vertical), w mano, a tobillo, ft ángulo del pie.
// hr: mano relativa al hombro. hh: mano relativa a la cadera. kp/ep: hacia dónde se doblan rodilla y codo.
export const TPL = {
  idle: { f: [{ h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }, { h: [30, 32.7], t: 0, w: [31, 33.7], a: [30, 50] }], dur: 2.6 },
  flex: { f: [{ h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }, { h: [30, 32], t: 0, w: [37, 13], a: [30, 50] }], ep: [1, 0.3], sides: { arm: 1 }, tempo: [0.5, 0.7, 0.9, 0.8], dur: 2.8 },
  cheer: { f: [{ h: [30, 32], t: 0, w: [35, 9], a: [30, 50] }, { h: [30, 29], t: 0, w: [36, 6], a: [30, 47] }], ep: [1, 0.3], dur: 0.7 },
  box: { f: [{ h: [29, 34], t: 8, w: [13.5, -2.5], w2: [4, -3], a: [36, 50], a2: [23, 50] }, { h: [30.5, 34], t: 15, w: [5, -4], w2: [13, -2], a: [36, 50], a2: [23, 50] }], hr: 1, ep: [-0.4, 1], ep2: [-0.4, 1], eq: ["bag", "gloves"], lab: ["Jab", "Directo"], tempo: [0.18, 0.32, 0.18, 0.32], dur: 0.9 },
  // Cíclicas (cyc: pose en función de la fase 0..1): trote en cinta y bicicleta fija para el calentamiento.
  run: { cyc: u => {
    const a = 2 * Math.PI * u, foot = th => [30 + 7 * Math.cos(th), Math.sin(th) > 0 ? 49 : 49 + 6.5 * Math.sin(th)];
    return { h: [30, 31.4 + 0.9 * Math.abs(Math.sin(a))], t: 12, a: foot(a), a2: foot(a + Math.PI), w: [1 - 4 * Math.cos(a), 8], w2: [1 + 4 * Math.cos(a), 8] };
  }, hr: 1, ep: [-1, 0.6], ep2: [-1, 0.6], eq: ["tread"], lab: ["Trote", "Trote"], dur: 0.72 },
  bike: { cyc: u => {
    const a = 2 * Math.PI * u, C = [32, 43.5], r = 4.5;
    return { h: [25, 33], t: 28, w: [40, 27], w2: [39, 27.5], a: [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)], a2: [C[0] - r * Math.cos(a), C[1] - r * Math.sin(a)], ft: 100, ft2: 100 };
  }, kp: [1, -0.6], kp2: [1, -0.6], ep: [-1, 0.2], ep2: [-1, 0.2], eq: ["bike"], lab: ["Pedaleo", "Pedaleo"], dur: 1 },
  guard: { f: [{ h: [29, 34], t: 8, w: [5, -4], w2: [3, -3], a: [36, 50], a2: [23, 50] }, { h: [29, 35], t: 9, w: [5, -3.4], w2: [3, -2.4], a: [36, 50], a2: [23, 50] }], hr: 1, ep: [-0.4, 1], ep2: [-0.4, 1], eq: ["bag", "gloves"], dur: 1.6 },
  squat: { f: [{ h: [30, 32], t: 0, w: [-2, 0], a: [30, 50] }, { h: [22, 42], t: 45, w: [-2, 0], a: [30, 50] }], hr: 1, ep: [0, 1], eq: ["plateBack"], lab: ["Bajada", "Subida"], dur: 2.6 },
  goblet: { f: [{ h: [30, 32], t: 0, w: [4, 4], a: [30, 50] }, { h: [23, 43], t: 25, w: [4, 4], a: [30, 50] }], hr: 1, ep: [0.3, 1], eq: ["tool"], lab: ["Bajada", "Subida"], dur: 2.6 },
  bwsquat: { f: [{ h: [30, 32], t: 0, w: [11, 1], a: [30, 50] }, { h: [23, 43], t: 35, w: [11, 1], a: [30, 50] }], hr: 1, ep: [0, 1], lab: ["Bajada", "Subida"], dur: 2.4 },
  deadlift: { f: [{ h: [24, 37], t: 50, w: [33, 45], a: [30, 50] }, { h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }], ep: [0, 1], eq: ["plateHand"], pr: 6, lab: ["Subida", "Bajada"], dur: 2.6 },
  rdl: { f: [{ h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }, { h: [25, 34], t: 70, w: [35, 43], a: [30, 50] }], ep: [0, 1], sides: { arm: 1 }, eq: ["plateHand"], lab: ["Bajada", "Subida"], dur: 2.8 },
  bench: { f: [{ h: [38, 35], t: -90, w: [27, 22], a: [44, 50] }, { h: [38, 35], t: -90, w: [28, 30], a: [44, 50] }], kp: [0, -1], ep: [0, 1], eq: ["pad", "plateHand"], lab: ["Bajada", "Empuje"], dur: 2.4 },
  inclineDb: { f: [{ h: [36, 39], t: -55, w: [25, 19], a: [46, 50] }, { h: [36, 39], t: -55, w: [28, 29], a: [46, 50] }], kp: [0.4, -1], ep: [0.3, 1], eq: ["pad", "tool"], lab: ["Bajada", "Empuje"], dur: 2.4 },
  machinePress: { f: [{ h: [24, 40], t: 0, w: [31, 27], a: [34, 50] }, { h: [24, 40], t: 0, w: [37, 26], a: [34, 50] }], kp: [1, -1], ep: [-0.6, 0.8], eq: ["seat", "pad", "handle"], lab: ["Empuje", "Vuelta"], dur: 2.2 },
  pushup: { f: [{ h: [25, 40], t: 75, w: [37, 50], a: [9, 48], ft: 180 }, { h: [26, 46], t: 85, w: [37, 50], a: [9, 48], ft: 180 }], kp: [0, -1], ep: [-1, -0.5], lab: ["Bajada", "Empuje"], dur: 2.2 },
  dip: { f: [{ h: [29, 25], t: 10, w: [33, 27], a: [24, 40] }, { h: [28, 32], t: 25, w: [33, 27], a: [22, 46] }], kp: [1, 0.5], ep: [-1, -0.3], eq: ["low"], lab: ["Bajada", "Empuje"], dur: 2.2 },
  ohp: { f: [{ h: [30, 32], t: 0, w: [33, 21], a: [30, 50] }, { h: [30, 32], t: 0, w: [30, 6], a: [30, 50] }], ep: [0.4, 1], eq: ["plateHand"], lab: ["Empuje", "Bajada"], dur: 2.4 },
  seatedOhp: { f: [{ h: [29, 40], t: 0, w: [32, 27], a: [38, 50] }, { h: [29, 40], t: 0, w: [30, 14], a: [38, 50] }], kp: [1, -1], ep: [0.3, 1], eq: ["seat", "pad", "tool"], lab: ["Empuje", "Bajada"], dur: 2.4 },
  pikePushup: { f: [{ h: [26.7, 32.9], t: 110, w: [40, 50], a: [22, 49], ft: 160 }, { h: [26.2, 37.1], t: 125, w: [40, 50], a: [22, 49], ft: 160 }], kp: [-1, 0], ep: [-1, -0.5], lab: ["Bajada", "Empuje"], dur: 2.2 },
  facePull: { f: [{ h: [30, 32], t: 0, w: [42, 17], a: [30, 50] }, { h: [30, 32], t: 0, w: [34, 15], a: [30, 50] }], ep: [-1, 0], eq: ["cable", "handle"], pulley: [58, 15], tower: 56, lab: ["Tirón", "Vuelta"], dur: 2.2 },
  pullup: { f: [{ h: [32, 31], t: 0, w: [32, 6], a: [26, 44] }, { h: [31, 24], t: 0, w: [32, 6], a: [25, 37] }], kp: [1, 0.3], ep: [0.3, 1], eq: ["bar"], lab: ["Subida", "Bajada"], dur: 2.4 },
  pulldown: { f: [{ h: [28, 40], t: -10, w: [28, 15], a: [37, 50] }, { h: [28, 40], t: -10, w: [30, 28], a: [37, 50] }], kp: [1, -1], ep: [-0.3, 1], eq: ["cable", "seat", "handle"], pulley: [28, 4], tower: 8, lab: ["Tirón", "Vuelta"], dur: 2.4 },
  row: { f: [{ h: [24, 34], t: 65, w: [35, 41], a: [30, 50] }, { h: [24, 34], t: 65, w: [31, 32], a: [30, 50] }], ep: [-0.6, -1], eq: ["plateHand"], lab: ["Tirón", "Bajada"], dur: 2.2 },
  dbRow: { f: [{ h: [24, 34], t: 70, w: [36, 43], w2: [45, 40], a: [30, 50] }, { h: [24, 34], t: 70, w: [30, 33], w2: [45, 40], a: [30, 50] }], ep: [-0.6, -1], ep2: [0.3, 1], eq: ["box", "tool"], box: [40, 41, 57], lab: ["Tirón", "Bajada"], dur: 2.2 },
  cableRow: { f: [{ h: [22, 42], t: 15, w: [38, 32], a: [39, 46] }, { h: [22, 42], t: -5, w: [27, 35], a: [39, 46] }], kp: [0, -1], ep: [-1, 0.2], eq: ["cable", "seat", "handle"], pulley: [58, 33], tower: 56, rects: [[42, 38, 2, 13]], lab: ["Tirón", "Vuelta"], dur: 2.4 },
  invertedRow: { f: [{ h: [26, 45.7], t: 76, w: [40, 29.5], a: [9, 49], ft: 20 }, { h: [24, 40.5], t: 58, w: [40, 29.5], a: [9, 49], ft: 20 }], kp: [0, -1], ep: [-0.5, 1], eq: ["low"], lab: ["Tirón", "Bajada"], dur: 2.2 },
  curl: { f: [{ h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }, { h: [30, 32], t: 0, w: [35, 22], a: [30, 50] }], ep: [-0.2, 1], eq: ["tool"], lab: ["Subida", "Bajada"], dur: 2.2 },
  pushdown: { f: [{ h: [30, 32], t: 8, w: [37, 26], a: [30, 50] }, { h: [30, 32], t: 8, w: [34, 33], a: [30, 50] }], ep: [-1, 0.3], eq: ["cable", "handle"], pulley: [40, 4], tower: 46, lab: ["Extensión", "Vuelta"], dur: 2.2 },
  skullcrusher: { f: [{ h: [38, 35], t: -90, w: [24, 22], a: [44, 50] }, { h: [38, 35], t: -90, w: [18, 30], a: [44, 50] }], kp: [0, -1], ep: [0.3, -1], eq: ["pad", "tool"], lab: ["Bajada", "Extensión"], dur: 2.4 },
  ohExt: { f: [{ h: [30, 32], t: 0, w: [30, 6], a: [30, 50] }, { h: [30, 32], t: 0, w: [25, 17], a: [30, 50] }], ep: [0.3, -1], eq: ["tool"], lab: ["Bajada", "Extensión"], dur: 2.4 },
  benchDip: { f: [{ h: [28, 37], t: 0, w: [26, 38], a: [40, 49], ft: 20 }, { h: [29, 44], t: 0, w: [26, 38], a: [40, 49], ft: 20 }], kp: [0, -1], ep: [-1, -0.3], eq: ["box"], box: [12, 39, 27], lab: ["Bajada", "Empuje"], dur: 2.2 },
  legPress: { f: [{ h: [26, 40], t: -65, w: [29, 43], a: [34.5, 31.5], ft: -45 }, { h: [26, 40], t: -65, w: [29, 43], a: [38.6, 27.4], ft: -45 }], kp: [0, -1], eq: ["rails", "pad", "sled"], lab: ["Empuje", "Bajada"], dur: 2.4 },
  lunge: { f: [{ h: [29, 34], t: 0, w: [1, 13], a: [37, 50], a2: [19, 48], ft2: 180 }, { h: [29, 41], t: 0, w: [1, 13], a: [37, 50], a2: [19, 48], ft2: 180 }], hr: 1, kp: [1, -0.2], kp2: [0, 1], eq: ["tool"], lab: ["Bajada", "Subida"], dur: 2.6 },
  splitSquat: { f: [{ h: [27, 35], t: 5, w: [1, 13], a: [36, 50], a2: [16, 39], ft2: -90 }, { h: [26, 42], t: 10, w: [1, 13], a: [36, 50], a2: [16, 39], ft2: -90 }], hr: 1, kp: [1, -0.2], kp2: [0, 1], eq: ["box", "tool"], box: [5, 40, 19], lab: ["Bajada", "Subida"], dur: 2.6 },
  legExt: { f: [{ h: [26, 38], t: -5, w: [28, 42], a: [36, 47] }, { h: [26, 38], t: -5, w: [28, 42], a: [44, 38] }], kp: [0.2, -1], eq: ["seat", "pad", "roller"], lab: ["Extensión", "Bajada"], dur: 2.2 },
  legCurl: { f: [{ h: [26, 35], t: 90, w: [46, 40], a: [8, 36] }, { h: [26, 35], t: 90, w: [46, 40], a: [17, 27] }], kp: [0, 1], ep: [0, 1], eq: ["pad", "roller"], padFront: 1, padX: [13, 6], lab: ["Flexión", "Bajada"], dur: 2.2 },
  hipThrust: { f: [{ h: [25.5, 49.5], t: -45, w: [1, -4], a: [38, 50] }, { h: [29, 41], t: -90, w: [1, -4], a: [38, 50] }], hh: 1, kp: [0, -1], eq: ["box", "plateHip"], box: [3, 42, 18], lab: ["Subida", "Bajada"], dur: 2.4 },
  glutebridge: { f: [{ h: [27, 48], t: -90, w: [24, 50], a: [36, 50] }, { h: [25, 42], t: -121, w: [24, 50], a: [36, 50] }], kp: [0, -1], ep: [0, 1], lab: ["Subida", "Bajada"], dur: 2.4 },
  calfRaise: { f: [{ h: [30, 32], t: 0, w: [1, 13], a: [30, 50], ft: 90 }, { h: [30, 30], t: 0, w: [1, 13], a: [30, 48], ft: 135 }], hr: 1, eq: ["tool"], lab: ["Subida", "Bajada"], dur: 1.8 },
  swing: { f: [{ h: [24, 34], t: 60, w: [29, 41], a: [30, 50] }, { h: [30, 32], t: 0, w: [43, 21], a: [30, 50] }], ep: [-0.3, 1], eq: ["tool"], lab: ["Impulso", "Vuelta"], tempo: [0.06, 0.75, 0.1, 0.85], dur: 1.6 },
  plank: { f: [{ h: [25, 44], t: 85, w: [44, 50], a: [8, 48], ft: 180 }, { h: [25, 43.4], t: 85, w: [44, 50], a: [8, 48], ft: 180 }], ep: [-0.5, 1], lab: ["Sostené", "Sostené"], dur: 3 },
  crunch: { f: [{ h: [30, 48], t: -90, w: [3, -3], a: [40, 50] }, { h: [30, 48], t: -60, w: [3, -3], a: [40, 50] }], hr: 1, kp: [0, -1], ep: [1, 0], lab: ["Subida", "Bajada"], dur: 2.2 },
  hangingLegRaise: { f: [{ h: [32, 29], t: 0, w: [32, 4], a: [32, 47] }, { h: [32, 29], t: -8, w: [32, 4], a: [41, 38] }], kp: [1, -1], ep: [0.3, 1], eq: ["bar"], lab: ["Subida", "Bajada"], dur: 2.4 },
  pallof: { f: [{ h: [30, 32], t: 0, w: [34, 26], a: [30, 50] }, { h: [30, 32], t: 0, w: [43, 24], a: [30, 50] }], ep: [0, 1], eq: ["cable", "handle"], pulley: [12, 26], tower: 6, lab: ["Extensión", "Vuelta"], dur: 2.6 },
  nordic: { f: [{ h: [26, 41], t: 0, w: [4, 9], a: [17, 50], ft: -90 }, { h: [33.8, 45.5], t: 60, w: [4, 9], a: [17, 50], ft: -90 }], hr: 1, kp: [1, 1], ep: [0.5, 1], eq: ["anchor"], lab: ["Bajada", "Subida"], dur: 3 },
  lateralRaise: { view: "front", f: [{ c: [32, 32], w: [7, 33], a: [4, 50] }, { c: [32, 32], w: [16, 20], a: [4, 50] }], eq: ["tool"], lab: ["Subida", "Bajada"], dur: 2.4 },
  cableFly: { view: "front", f: [{ c: [32, 32], w: [17, 15], a: [5, 50] }, { c: [32, 32], w: [3, 27], a: [5, 50] }], eq: ["cables"], lab: ["Cierre", "Apertura"], dur: 2.6 }
};

Object.assign(TPL, {
  shadow: { ...TPL.box, eq: ["gloves"] }, guardShadow: { ...TPL.guard, eq: ["gloves"] },
  spar: { ...TPL.box, eq: ["partner", "gloves"] }, guardSpar: { ...TPL.guard, eq: ["partner", "gloves"] },
  guardBare: { ...TPL.guard, eq: [] }
});

function pose(tpl, ph) {
  if (tpl.cyc) return tpl.cyc(ph);
  const A = tpl.f[0], B = tpl.f[1], k = {};
  for (const key in A) {
    const a = A[key], b = B[key] ?? a;
    k[key] = Array.isArray(a) ? lp(a, b, ph) : lerp(a, b, ph);
  }
  return k;
}

// ---------- ritmo de la repetición ----------
// Una repetición real no es una onda pareja: hay una pausa breve en cada extremo y la fase excéntrica
// (bajar, volver) es más lenta y controlada que la concéntrica. tempo = [pausa en A, A→B, pausa en B, B→A].
const ECC = new Set(["Bajada", "Vuelta", "Apertura"]);
const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
function tempoOf(tpl) {
  if (tpl._tempo !== undefined) return tpl._tempo;
  let tp = tpl.tempo || null;
  const lab = tpl.lab;
  if (!tp && lab && lab[0] !== lab[1]) {
    const e0 = ECC.has(lab[0]), e1 = ECC.has(lab[1]);
    tp = [e1 ? 0.14 : 0.32, e0 ? 1.3 : 0.95, e0 ? 0.14 : 0.32, e1 ? 1.3 : 0.95];
  }
  if (tp) { const s = tp.reduce((a, b) => a + b, 0); let acc = 0; tp = tp.map(v => (acc += v / s)); }
  return (tpl._tempo = tp);
}
// Devuelve la fase (0 = fotograma A, 1 = fotograma B) y la etiqueta del tramo para un instante dado.
function phaseAt(tpl, time) {
  const dur = tpl.dur || 2.4, u = (((time % dur) + dur) % dur) / dur, lab = tpl.lab || ["", ""];
  if (tpl.cyc) return { ph: u, lab: u < 0.5 ? lab[0] : lab[1] };
  const tp = tempoOf(tpl);
  if (!tp) { const s = Math.sin(2 * Math.PI * u); return { ph: 0.5 - 0.5 * Math.cos(2 * Math.PI * u), lab: s >= 0 ? lab[0] : lab[1] }; }
  const [a, b, c] = tp;
  if (u < a) return { ph: 0, lab: lab[0] };
  if (u < b) return { ph: ease((u - a) / (b - a)), lab: lab[0] };
  if (u < c) return { ph: 1, lab: lab[0] };
  return { ph: 1 - ease((u - c) / (1 - c)), lab: lab[1] };
}

function plate(g, p, r) { disc(g, p[0], p[1], r + 1, P.out); disc(g, p[0], p[1], r, P.plate); disc(g, p[0], p[1], r - 1.6, P.plate2); disc(g, p[0], p[1], 1.5, P.hub); }
function dumbbell(g, p) { disc(g, p[0], p[1], 3.3, P.out); disc(g, p[0], p[1], 2.4, P.iron); px(g, p[0] - 1, p[1] - 2, 1, 1, P.iron2); }
function kettlebell(g, p) { disc(g, p[0], p[1] + 3, 4.2, P.out); disc(g, p[0], p[1] + 3, 3.3, P.iron); px(g, p[0] - 2, p[1] - 2, 5, 1, P.out); px(g, p[0] - 1, p[1] + 1, 1, 1, P.iron2); }
function handle(g, p) { rectO(g, p[0] - 1, p[1] - 2, 3, 5, P.frame); }
function drawTool(g, p, tool) {
  if (tool === "bb") plate(g, p, 4);
  else if (tool === "db") dumbbell(g, p);
  else if (tool === "kb") kettlebell(g, p);
  else if (tool === "cable") handle(g, p);
}
function tower(g, x) { rectO(g, x, 2, 6, 50, P.tower); for (let y = 32; y < 50; y += 3) px(g, x + 1, y, 4, 2, P.tower2); }

const EQD = {
  pad: { back: 1, f(g, J, tpl) {
    const side = dir(J.t + (tpl.padFront ? 90 : -90));
    const [bx, fx] = tpl.padX || [5, 6];
    const a = add(add(J.hip, J.td, -bx), side, 4.5), b = add(add(J.sho, J.td, fx), side, 4.5);
    const low = a[1] > b[1] ? a : b, high = a[1] > b[1] ? b : a;
    line(g, [low[0], low[1] + 2], [low[0], 52], 2, P.frame);
    if (Math.abs(a[1] - b[1]) < 6) line(g, [high[0], high[1] + 2], [high[0], 52], 2, P.frame);
    line(g, a, b, 5, P.out); line(g, a, b, 3, P.pad);
  } },
  seat: { back: 1, f(g, J) { const x = Math.round(J.hip[0]), y = Math.round(J.hip[1] + 3); px(g, x, y + 3, 2, 52 - (y + 3), P.frame); rectO(g, x - 6, y, 13, 3, P.pad); } },
  box: { back: 1, f(g, J, tpl) { const [x0, y0, x1] = tpl.box; px(g, x0 + 1, y0 + 3, 2, 52 - y0 - 3, P.frame); px(g, x1 - 3, y0 + 3, 2, 52 - y0 - 3, P.frame); rectO(g, x0, y0, x1 - x0, 3, P.pad); } },
  bar: { back: 1, f(g, J, tpl) { const y = Math.round(tpl.f[0].w[1]); px(g, 13, y - 2, 39, 3, P.out); px(g, 14, y - 1, 37, 1, P.frame); px(g, 13, y, 3, 52 - y, P.out); px(g, 14, y, 1, 52 - y, P.frame); px(g, 49, y, 3, 52 - y, P.out); px(g, 50, y, 1, 52 - y, P.frame); } },
  low: { back: 1, f(g, J, tpl) { const x = Math.round(tpl.f[0].w[0]), y = Math.round(tpl.f[0].w[1]); px(g, x - 1, y + 1, 3, 52 - y - 1, P.out); px(g, x, y + 2, 1, 52 - y - 2, P.frame); rectO(g, x - 1, y - 1, 3, 2, P.frame); } },
  cable: { back: 1, f(g, J, tpl) {
    const [qx, qy] = tpl.pulley, tx = tpl.tower;
    tower(g, tx);
    if (qx < tx || qx > tx + 6) { const x0 = Math.min(qx, tx + 3), x1 = Math.max(qx, tx + 3); px(g, x0, qy - 2, x1 - x0 + 1, 3, P.out); px(g, x0, qy - 1, x1 - x0 + 1, 1, P.tower2); }
    line(g, [qx, qy], J.hand, 1, P.cable);
    disc(g, qx, qy, 2.3, P.out); disc(g, qx, qy, 1.4, P.frame);
  } },
  rails: { back: 1, f(g) { line(g, [32, 52], [62, 22], 4, P.out); line(g, [32, 52], [62, 22], 2, P.tower2); } },
  plateHand: { f(g, J, tpl) { plate(g, J.hand, tpl.pr || 5); } },
  plateBack: { f(g, J) { plate(g, add(add(J.sho, dir(J.t - 90), 2), [0, -1]), 5); } },
  plateHip: { f(g, J) { plate(g, add(J.hip, [1, -4]), 5); } },
  tool: { f(g, J, tpl, tool) { drawTool(g, J.hand, tool); } },
  // Bolsa de boxeo colgada frente al personaje: se mueve un poco cuando le llega el golpe.
  bag: { back: 1, f(g, J) {
    const hit = Math.max(J.hand[0], J.hand2[0]) > 45 ? 1 : 0, x = 47 + hit;
    line(g, [50, 0], [x + 3.5, 7], 1, P.frame);
    rectO(g, x, 7, 8, 30, "#b3343c"); px(g, x + 1, 8, 2, 28, "#d9555c"); px(g, x + 6, 8, 2, 28, "#7e2129");
    px(g, x, 13, 8, 1, P.out); px(g, x, 30, 8, 1, P.out);
  } },
  // Cinta de correr: banda que corre hacia atrás, parante y baranda.
  tread: { back: 1, f(g) {
    const off = reduced ? 0 : Math.floor((performance.now() / 60) % 6);
    rectO(g, 12, 50, 40, 2, "#1d2a33");
    for (let x = 12 + (5 - off); x < 52; x += 6) px(g, x, 50, 2, 1, "#3d4856");
    line(g, [49, 50], [53, 28], 3, P.out); line(g, [49, 50], [53, 28], 1, P.frame);
    rectO(g, 44, 28, 10, 2, P.frame); rectO(g, 51, 24, 6, 4, "#2c3c47"); px(g, 52, 25, 3, 1, "#5fd4c4");
  } },
  // Bicicleta fija: asiento, cuadro, volante de inercia y bielas que siguen a los pies.
  bike: { back: 1, f(g, J) {
    const C = [32, 43.5];
    line(g, [J.hip[0] + 1, J.hip[1] + 3], [29, 50], 3, P.out); line(g, [J.hip[0] + 1, J.hip[1] + 3], [29, 50], 1, P.frame);
    line(g, C, [39, 27], 3, P.out); line(g, C, [39, 27], 1, P.frame);
    rectO(g, 16, 50, 32, 2, P.frame);
    disc(g, 41, 44, 5.5, P.out); disc(g, 41, 44, 4.5, "#3d4856"); disc(g, 41, 44, 1.5, P.hub);
    rectO(g, J.hip[0] - 4, J.hip[1] + 2, 8, 2, P.pad); rectO(g, 37, 26, 6, 2, P.pad);
    for (const a of [J.ank, J.ank2]) line(g, C, a, 1, P.frame);
    disc(g, C[0], C[1], 1.6, P.out);
  } },
  // Compañero de sparring: la misma figura espejada, con remera azul y guantes azules; retrocede al recibir.
  partner: { back: 1, f(g, J) {
    const hit = Math.max(J.hand[0], J.hand2[0]) > 42 ? 1 : 0, q = poseAt("guardBare", reduced ? 0 : performance.now() / 1000 + 0.4);
    const keep = { sh: P.sh, sh2: P.sh2, pt: P.pt, pt2: P.pt2, hair: P.hair };
    g.save(); g.translate(80 + hit, 0); g.scale(-1, 1);
    Object.assign(P, { sh: "#3b6fd8", sh2: "#2a4f9e", pt: "#1d2a33", pt2: "#141d24", hair: "#120c08" });
    renderSide(g, q.tpl, q.J, "none");
    for (const h of [q.J.hand2, q.J.hand]) { disc(g, h[0], h[1], 2.6, P.out); disc(g, h[0], h[1], 1.8, "#3b6fd8"); }
    Object.assign(P, keep); g.restore();
  } },
  gloves: { f(g, J) { for (const h of [J.hand2, J.hand]) { disc(g, h[0], h[1], 2.6, P.out); disc(g, h[0], h[1], 1.8, "#e23d3d"); px(g, h[0] - 1, h[1] - 1, 1, 1, "#ff8a7a"); } } },
  handle: { f(g, J) { handle(g, J.hand); } },
  sled: { f(g, J) {
    const v = sub(J.ank, J.hip), n = Math.hypot(v[0], v[1]) || 1, u = [v[0] / n, v[1] / n], q = [u[1], -u[0]];
    const c = add(J.ank, u, 2.5);
    line(g, add(c, q, -7), add(c, q, 7), 4, P.out); line(g, add(c, q, -7), add(c, q, 7), 2, P.frame);
  } },
  roller: { f(g, J) { disc(g, J.ank[0] + 1, J.ank[1] - 1, 2.6, P.out); disc(g, J.ank[0] + 1, J.ank[1] - 1, 1.7, P.pad); } },
  anchor: { f(g, J) { rectO(g, J.ank[0] - 3, J.ank[1] - 4, 7, 2, P.pad); } }
};

function head(g, c, front, up, frontView) {
  disc(g, c[0], c[1], 5, P.out);
  const r = 4;
  for (let y = Math.floor(c[1] - r - 1); y <= c[1] + r + 1; y++) for (let x = Math.floor(c[0] - r - 1); x <= c[0] + r + 1; x++) {
    const vx = x + 0.5 - c[0], vy = y + 0.5 - c[1];
    if (vx * vx + vy * vy > r * r) continue;
    const hairy = frontView ? (vx * up[0] + vy * up[1]) > 1.2 : ((vx * front[0] + vy * front[1]) < 0.6 && (vx * up[0] + vy * up[1]) > -1.2);
    g.fillStyle = hairy ? P.hair : P.sk;
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = P.out;
  if (frontView) { g.fillRect(Math.round(c[0] - 2), Math.round(c[1]), 1, 1); g.fillRect(Math.round(c[0] + 1), Math.round(c[1]), 1, 1); }
  else { const e = add(add(c, front, 2.2), up, 0.6); g.fillRect(Math.floor(e[0]), Math.floor(e[1]), 1, 1); }
}

function leg(g, hip, kne, ank, ft, back) {
  const fa = ft ?? ang(sub(ank, kne)) - 90;
  const toe = add(ank, dir(fa), L.FT);
  line(g, hip, kne, 6, P.out); line(g, kne, ank, 5, P.out); line(g, ank, toe, 4, P.out);
  const m = lp(hip, kne, 0.55);
  line(g, hip, m, 4, back ? P.pt2 : P.pt); line(g, m, kne, 4, back ? P.sk2 : P.sk);
  line(g, kne, ank, 3, back ? P.sk2 : P.sk);
  line(g, ank, toe, 2, back ? P.shoe2 : P.shoe);
}
function arm(g, sho, elb, hand, back) {
  line(g, sho, elb, 5, P.out); line(g, elb, hand, 5, P.out);
  const m = lp(sho, elb, 0.4);
  line(g, sho, m, 3, back ? P.sh2 : P.sh); line(g, m, elb, 3, back ? P.sk2 : P.sk);
  line(g, elb, hand, 3, back ? P.sk2 : P.sk);
}

// Resuelve las articulaciones de la vista lateral. Con sides = null usa la preferencia de cada fotograma
// y además informa qué lado pidió cada miembro (para fijarlo después con lockSides).
function solveSide(tpl, k, sides) {
  const td = dir(k.t), hip = k.h, sho = add(hip, td, L.T), hd = add(sho, td, L.HO);
  const tgt = w => (tpl.hr ? add(sho, w) : tpl.hh ? add(hip, w) : w);
  const ep = tpl.ep || [-0.4, 1], kp = tpl.kp || [1, -0.2];
  const hT = tgt(k.w), hT2 = k.w2 ? tgt(k.w2) : hT, aT = k.a, aT2 = k.a2 || aT;
  const bend = sides ? null : { arm: bendOf(sho, hT, ep), arm2: bendOf(sho, hT2, tpl.ep2 || ep), leg: bendOf(hip, aT, kp), leg2: bendOf(hip, aT2, tpl.kp2 || kp) };
  const sd = key => (sides ? sides[key] : bend[key][0]);
  const [elb, hand] = ik(sho, hT, L.U, L.A, sd("arm"));
  const [elb2, hand2] = k.w2 ? ik(sho, hT2, L.U, L.A, sd("arm2")) : [elb, hand];
  const [kne, ank] = ik(hip, aT, L.F, L.S, sd("leg"));
  const [kne2, ank2] = k.a2 ? ik(hip, aT2, L.F, L.S, sd("leg2")) : [kne, ank];
  const ft = k.ft ?? ang(sub(ank, kne)) - 90;
  const ft2 = k.ft2 ?? k.ft ?? ang(sub(ank2, kne2)) - 90;
  return { t: k.t, td, hip, sho, hd, elb, hand, elb2, hand2, kne, ank, kne2, ank2, ft, ft2, bend };
}
// Fija, para toda la repetición, el lado de flexión de cada miembro: el que el fotograma pide con más claridad.
function lockSides(tpl) {
  if (tpl._sides) return tpl._sides;
  const best = {};
  for (let i = 0; i <= 20; i++) {
    const ph = i / 20;
    const b = tpl.view === "front" ? frontBends(tpl, pose(tpl, ph)) : solveSide(tpl, pose(tpl, ph), null).bend;
    for (const key in b) if (!best[key] || b[key][1] > best[key][1]) best[key] = b[key];
  }
  const s = {};
  for (const key in best) s[key] = best[key][0];
  return (tpl._sides = { ...s, ...tpl.sides }); // tpl.sides: lado elegido a mano cuando la pose final manda
}

function renderSide(g, tpl, J, tool) {
  const front = dir(J.t + 90);
  const o = [-Math.round(front[0]), -Math.round(front[1])];
  const eq = tpl.eq || [];
  for (const id of eq) if (EQD[id] && EQD[id].back) EQD[id].f(g, J, tpl, tool);
  for (const r of tpl.rects || []) rectO(g, r[0], r[1], r[2], r[3], P.frame);
  leg(g, add(J.hip, o), add(J.kne2, o), add(J.ank2, o), J.ft2, true);
  arm(g, add(J.sho, o), add(J.elb2, o), add(J.hand2, o), true);
  line(g, J.hip, J.sho, 8, P.out);
  const hm = add(J.hip, J.td, 3);
  line(g, J.hip, hm, 6, P.pt); line(g, hm, J.sho, 6, P.sh);
  line(g, J.sho, add(J.sho, J.td, 2.5), 3, P.sk);
  head(g, J.hd, front, J.td, false);
  leg(g, J.hip, J.kne, J.ank, J.ft, false);
  arm(g, J.sho, J.elb, J.hand, false);
  for (const id of eq) if (EQD[id] && !EQD[id].back) EQD[id].f(g, J, tpl, tool);
}

// Mezcla dos poses laterales (para pasar de un ejercicio a otro sin saltos).
// Brazos y piernas se mezclan relativos al hombro y la cadera, así acompañan al torso.
const angLerp = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
export function blendPose(A, B, t) {
  if (!A || !B || t >= 1) return B;
  const T = angLerp(A.t, B.t, t), td = dir(T), hip = lp(A.hip, B.hip, t), sho = add(hip, td, L.T);
  const rel = (key, base, nb) => add(nb, lp(sub(A[key], A[base]), sub(B[key], B[base]), t));
  return {
    t: T, td, hip, sho, hd: add(sho, td, L.HO),
    elb: rel("elb", "sho", sho), hand: rel("hand", "sho", sho), elb2: rel("elb2", "sho", sho), hand2: rel("hand2", "sho", sho),
    kne: rel("kne", "hip", hip), ank: rel("ank", "hip", hip), kne2: rel("kne2", "hip", hip), ank2: rel("ank2", "hip", hip),
    ft: angLerp(A.ft, B.ft, t), ft2: angLerp(A.ft2, B.ft2, t)
  };
}

function frontBends(tpl, k) {
  const cx = k.c[0], hy = k.c[1], sy = hy - L.T;
  return {
    aR: bendOf([cx + 5, sy + 1], [cx + k.w[0], k.w[1]], [1, 0.4]), aL: bendOf([cx - 5, sy + 1], [cx - k.w[0], k.w[1]], [-1, 0.4]),
    lR: bendOf([cx + 2.5, hy], [cx + k.a[0], k.a[1]], [0.2, -1]), lL: bendOf([cx - 2.5, hy], [cx - k.a[0], k.a[1]], [-0.2, -1])
  };
}
function drawFront(g, tpl, k, tool) {
  const cx = k.c[0], hy = k.c[1], sy = hy - L.T, sd = lockSides(tpl);
  const shR = [cx + 5, sy + 1], shL = [cx - 5, sy + 1];
  const [eR, hR] = ik(shR, [cx + k.w[0], k.w[1]], L.U, L.A, sd.aR);
  const [eL, hL] = ik(shL, [cx - k.w[0], k.w[1]], L.U, L.A, sd.aL);
  const hpR = [cx + 2.5, hy], hpL = [cx - 2.5, hy];
  const [kR, aR] = ik(hpR, [cx + k.a[0], k.a[1]], L.F, L.S, sd.lR);
  const [kL, aL] = ik(hpL, [cx - k.a[0], k.a[1]], L.F, L.S, sd.lL);
  const cables = (tpl.eq || []).includes("cables");
  if (cables) { tower(g, 0); tower(g, 58); line(g, [3, 6], hL, 1, P.cable); line(g, [61, 6], hR, 1, P.cable); disc(g, 3, 6, 2.3, P.out); disc(g, 61, 6, 2.3, P.out); }
  for (const [hp, kn, an, s] of [[hpL, kL, aL, -1], [hpR, kR, aR, 1]]) {
    line(g, hp, kn, 6, P.out); line(g, kn, an, 5, P.out);
    const m = lp(hp, kn, 0.55);
    line(g, hp, m, 4, P.pt); line(g, m, kn, 4, P.sk); line(g, kn, an, 3, P.sk);
    const toe = [an[0] + s * 2, an[1] + 1];
    line(g, an, toe, 4, P.out); line(g, an, toe, 2, P.shoe);
  }
  line(g, [cx, hy + 1], [cx, sy + 1], 12, P.out);
  line(g, [cx, hy + 1], [cx, hy - 2], 10, P.pt); line(g, [cx, hy - 2], [cx, sy + 1], 10, P.sh);
  head(g, [cx, sy - 5], [0, 1], [0, -1], true);
  for (const [s, e, h] of [[shL, eL, hL], [shR, eR, hR]]) {
    line(g, s, e, 5, P.out); line(g, e, h, 5, P.out);
    const m = lp(s, e, 0.4);
    line(g, s, m, 3, P.sh); line(g, m, e, 3, P.sk); line(g, e, h, 3, P.sk);
  }
  if ((tpl.eq || []).includes("tool")) { drawTool(g, hL, tool); drawTool(g, hR, tool); }
  if (cables) { handle(g, hL); handle(g, hR); }
}

export const FIG_W = 64, FIG_H = 56;
export function phaseOf(name, time) { return phaseAt(TPL[name] || TPL.idle, time).lab; }
// Pose de un ejercicio en un instante (o en una fase fija, 0..1).
export function poseAt(name, time, fixed) {
  const tpl = TPL[name] || TPL.idle;
  const ph = fixed != null ? fixed : phaseAt(tpl, time).ph;
  const k = pose(tpl, ph);
  return { tpl, k, J: tpl.view === "front" ? null : solveSide(tpl, k, lockSides(tpl)) };
}
export function renderPose(g, p, tool) {
  if (p.J) renderSide(g, p.tpl, p.J, tool); else drawFront(g, p.tpl, p.k, tool);
}
export function drawFigure(g, name, tool, time, fixed) {
  const p = poseAt(name, time, fixed);
  renderPose(g, p, tool);
  return p;
}

// Lienzo de ejercicio ("video" pixel). ctl: {speed, paused, onPhase}
export function mountFigure(canvas, name, tool, ctl = {}) {
  canvas.width = FIG_W; canvas.height = FIG_H;
  const g = canvas.getContext("2d");
  let eff = 0, last = null, lab = "";
  const draw = t => {
    if (last == null) { last = t; eff = t; } // fase continua entre re-renderizados
    if (!ctl.paused) eff += (t - last) * (ctl.speed || 1);
    last = t;
    g.fillStyle = "#0b2526"; g.fillRect(0, 0, FIG_W, FIG_H);
    g.fillStyle = "#103436"; for (let x = 0; x < FIG_W; x += 8) g.fillRect(x, 0, 1, 52);
    g.fillStyle = "#061718"; g.fillRect(0, 52, FIG_W, 4);
    g.fillStyle = "#24605c"; g.fillRect(0, 52, FIG_W, 1);
    drawFigure(g, name, tool, eff, reduced ? 1 : null);
    if (ctl.onPhase) { const l = phaseOf(name, eff); if (l !== lab) { lab = l; ctl.onPhase(l); } }
  };
  return animate(canvas, draw);
}

// ---------- llama del ayuno (crece con la fase) ----------
// level(): 0 (recién empieza) a 4 (ayuno prolongado). Cambia de tamaño con suavidad, nunca de golpe.
const FLAME = ["#a82b30", "#ff6b4a", "#ffd23f", "#fff1c9"];
// Llama de 32×32 con esquina en (ox, oy). cur: intensidad de 0 (brasa) a 4 (fuego grande).
function drawFlame(g, ox, oy, cur, t) {
  px(g, ox + 6, oy + 28, 20, 3, "#061718"); px(g, ox + 8, oy + 27, 16, 1, "#3d4856");
  const s = 0.45 + cur * 0.14; // escala de la llama
  for (let y = 0; y < 26; y++) {
    const v = y / 26; // 0 abajo, 1 arriba
    const wob = reduced ? 0 : Math.sin(t * 7 + y * 0.55) * (0.6 + v * 1.4) + Math.sin(t * 3.3 + y * 0.2) * 0.5;
    const half = (1 - v) ** 0.8 * 9.5 * s * (v < 0.15 ? 0.75 + v * 1.6 : 1);
    if (half < 0.6 || v > 0.45 + s * 0.55) continue;
    const cx = ox + 16 + wob * v, yy = oy + 27 - y;
    for (let k = 0; k < 4; k++) { // de afuera (rojo oscuro) hacia adentro (casi blanco)
      const hw = half * (1 - k * 0.24) - (k ? v * k * 0.8 : 0);
      if (hw < 0.5) continue;
      px(g, Math.round(cx - hw), yy, Math.max(1, Math.round(hw * 2)), 1, FLAME[k]);
    }
  }
  if (!reduced && cur > 1.5) for (let i = 0; i < Math.round(cur); i++) { // chispas
    const p = ((t * 0.9 + i * 0.37) % 1), x = ox + 16 + Math.sin(i * 2.1 + t * 2) * 6, y = oy + 24 - p * 22;
    if (p < 0.85) px(g, x, y, 1, 1, i % 2 ? "#ffd23f" : "#ff9a7e");
  }
}
export function mountFlame(canvas, level) {
  const W = 32, H = 32;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  let cur = null;
  return animate(canvas, t => {
    const target = Math.max(0, Math.min(4, level()));
    cur = cur == null ? target : cur + (target - cur) * 0.08;
    g.clearRect(0, 0, W, H);
    drawFlame(g, 0, 0, cur, t);
  });
}

// Reloj de 24 horas (00 arriba, 06 a la derecha, 12 abajo, 18 a la izquierda) con la llama en el centro.
// state() devuelve { key, ring(m) → color del minuto m del día (0 a 1439), now: minuto actual, level, marks: [{ m, c }] }.
// El anillo se vuelve a pintar solo cuando cambia key.
export function mountDial(canvas, state) {
  const S = 64, C = 32, RO = 29.5, RI = 23.5, TAU = Math.PI * 2;
  canvas.width = S; canvas.height = S;
  const g = canvas.getContext("2d");
  const ring = document.createElement("canvas");
  ring.width = S; ring.height = S;
  const rg = ring.getContext("2d");
  const cells = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - C, dy = y + 0.5 - C, r = Math.hypot(dx, dy);
    if (r > RO + 1 || r < RI - 1) continue;
    const a = (Math.atan2(dx, -dy) + TAU) % TAU;
    cells.push({ x, y, edge: r > RO || r < RI, m: Math.min(1439, Math.floor((a / TAU) * 1440)) });
  }
  const at = (m, r) => [C + Math.sin((m / 1440) * TAU) * r, C - Math.cos((m / 1440) * TAU) * r];
  function paint(st) {
    rg.clearRect(0, 0, S, S);
    disc(rg, C, C, RI - 1, "#0b2526");
    for (const c of cells) { rg.fillStyle = c.edge ? "#061718" : st.ring(c.m) || "#1d4644"; rg.fillRect(c.x, c.y, 1, 1); }
    // horas 00, 06, 12 y 18 por fuera del anillo
    for (const [m, col] of [[0, "#a9c8c2"], [360, "#5d8a85"], [720, "#ffd23f"], [1080, "#5d8a85"]]) {
      for (let r = RO + 1.2; r <= RO + 2.4; r += 0.6) { const [x, y] = at(m, r); rg.fillStyle = col; rg.fillRect(Math.floor(x), Math.floor(y), 1, 1); }
    }
    // marcas (última comida, meta, cierre de la ventana) cruzando el anillo
    for (const mk of st.marks || []) for (let r = RI - 0.5; r <= RO + 0.5; r += 0.5) { const [x, y] = at(mk.m, r); rg.fillStyle = mk.c; rg.fillRect(Math.floor(x), Math.floor(y), 1, 1); }
  }
  let key = null, cur = null;
  return animate(canvas, t => {
    const st = state();
    if (!st) return;
    if (st.key !== key) { key = st.key; paint(st); }
    const target = Math.max(0, Math.min(4, st.level || 0));
    cur = cur == null ? target : cur + (target - cur) * 0.08;
    g.clearRect(0, 0, S, S);
    g.drawImage(ring, 0, 0);
    drawFlame(g, 16, 13, cur, t);
    // ahora: perilla que late
    const [nx, ny] = at(st.now, (RO + RI) / 2), x = Math.round(nx - 0.5), y = Math.round(ny - 0.5), big = reduced || Math.floor(t * 2) % 2 === 0;
    px(g, x - 2, y - 2, 5, 5, "#061718");
    px(g, x - 1, y - 1, 3, 3, big ? "#f6f1e4" : "#ffd23f");
  });
}

// ---------- mapa muscular (frente y espalda) ----------
const BW = 23, BH = 48;
const SHAPES = {
  front: [
    ["n", "e", 11.5, 4.5, 3.5, 4.3], ["n", "r", 10, 8, 13, 10],
    ["n", "r", 7, 9, 16, 15], ["n", "r", 8, 15, 15, 25],
    ["C", "e", 13.8, 12.6, 2.3, 2.2], ["S", "e", 16.8, 11.2, 2.4, 2.6],
    ["A", "r", 9.5, 15, 14, 23.5], ["A", "r", 13.5, 16, 15, 23],
    ["n", "r", 16, 13, 19, 20], ["B", "e", 17.5, 16.5, 1.5, 3.2],
    ["F", "r", 17, 20, 20, 26], ["n", "r", 17.5, 26, 20.5, 28],
    ["p", "r", 7, 24, 16, 28], ["Q", "e", 14.3, 32.5, 2.5, 5.6],
    ["n", "r", 12, 38, 16, 46], ["K", "r", 15, 41, 16, 45], ["n", "r", 12, 46, 17, 48]
  ],
  back: [
    ["h", "e", 11.5, 4.5, 3.5, 4.3], ["n", "r", 10, 8, 13, 10],
    ["n", "r", 7, 9, 16, 15], ["n", "r", 8, 15, 15, 25],
    ["E", "e", 11.5, 10.6, 4.4, 2.8], ["E", "e", 13.8, 16.5, 2.2, 4], ["S", "e", 16.8, 11.2, 2.4, 2.6],
    ["L", "r", 9.5, 19.5, 14, 24],
    ["n", "r", 16, 13, 19, 20], ["T", "e", 17.5, 16.5, 1.5, 3.2],
    ["F", "r", 17, 20, 20, 26], ["n", "r", 17.5, 26, 20.5, 28],
    ["p", "r", 7, 24, 16, 28], ["U", "e", 14, 27, 2.4, 2.6], ["H", "e", 14.3, 33.5, 2.4, 4.8],
    ["n", "r", 12, 38, 16, 46], ["K", "e", 14, 42, 1.9, 3.2], ["n", "r", 12, 46, 17, 48]
  ]
};
export const REG = { C: "pecho", E: "espalda", S: "hombros", B: "biceps", T: "triceps", F: "antebrazos", A: "core", L: "lumbar", U: "gluteos", Q: "cuadriceps", H: "isquios", K: "gemelos" };
const BODYC = { n: "#2c5955", p: "#1d3d42", h: "#173232", o: "#061718", idle: "#3f7a74" };
let GRIDS = null;
function grids() {
  if (GRIDS) return GRIDS;
  GRIDS = {};
  for (const v of ["front", "back"]) {
    const gr = Array.from({ length: BH }, () => Array(BW).fill(null));
    for (const [r, k, a, b, c, d] of SHAPES[v]) {
      for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
        const X = x + 0.5, Y = y + 0.5;
        const inside = k === "e" ? ((X - a) / c) ** 2 + ((Y - b) / d) ** 2 < 1 : X >= a && X < c && Y >= b && Y < d;
        if (inside) { gr[y][x] = r; gr[y][BW - 1 - x] = r; }
      }
    }
    GRIDS[v] = gr;
  }
  return GRIDS;
}
const OFF = { front: 1, back: BW + 5 };
export function drawBody(canvas, colorFor) {
  const G = grids();
  canvas.width = BW * 2 + 6; canvas.height = BH + 2;
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, canvas.width, canvas.height);
  for (const v of ["front", "back"]) {
    const gr = G[v], ox = OFF[v];
    const f = (x, y) => (y >= 0 && y < BH && x >= 0 && x < BW ? gr[y][x] : null);
    for (let y = -1; y <= BH; y++) for (let x = -1; x <= BW; x++) {
      const r = f(x, y);
      let c = null;
      if (r) {
        const m = REG[r];
        c = m ? colorFor(m) || BODYC.idle : BODYC[r];
        const rr = f(x + 1, y), rb = f(x, y + 1);
        if ((rr && rr !== r && (REG[r] || REG[rr])) || (rb && rb !== r && (REG[r] || REG[rb]))) c = mix(c, "#000000", 0.28);
      } else if (f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1)) c = BODYC.o;
      if (c) { g.fillStyle = c; g.fillRect(ox + x, 1 + y, 1, 1); }
    }
  }
}
export function bodyHit(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor(((ev.clientX - r.left) / r.width) * canvas.width), y = Math.floor(((ev.clientY - r.top) / r.height) * canvas.height) - 1;
  const G = grids();
  for (const v of ["front", "back"]) {
    const gx = x - OFF[v];
    if (gx >= 0 && gx < BW && y >= 0 && y < BH) { const reg = G[v][y][gx]; return REG[reg] || null; }
  }
  return null;
}

// ---------- escena del héroe ----------
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function skyFor(h) {
  if (h >= 20 || h < 6) return { k: "noche", top: "#1d2550", bot: "#3b3f7c", moon: 1, cloud: "#4b5088", city: "#151a3a", lit: "#ffd23f", shaft: "rgba(170,180,255,0.05)" };
  if (h < 9) return { k: "alba", top: "#ff8c66", bot: "#ffd29a", sun: "#fff1c9", sy: 44, cloud: "#ffe6cc", city: "#7a3a4a", lit: "#ffd23f", shaft: "rgba(255,210,150,0.08)" };
  if (h >= 17) return { k: "tarde", top: "#ff6b4a", bot: "#ffc15e", sun: "#fff1c9", sy: 40, cloud: "#ffd9b8", city: "#6b2a3a", lit: "#ffd23f", shaft: "rgba(255,200,140,0.09)" };
  return { k: "dia", top: "#4fa3e0", bot: "#a7dcf2", sun: "#fff6c9", sy: 12, cloud: "#ffffff", city: "#2d5a7a", lit: "#d6ecff", shaft: "rgba(255,250,220,0.07)" };
}

export function makeHero(canvas) {
  const g = canvas.getContext("2d");
  const st = { anim: "idle", tool: "none", W: 200, H: 72, sc: 3, key: "", wins: [], clouds: [], lights: [], stars: [], conf: [], cx: 100, sky: null, A: null, B: null, clock: null, lastT: 0, t0: 0, from: null, bt: 0, lastJ: null };
  const BLEND = 0.45;

  function build() {
    const W = st.W, H = st.H, sky = (st.sky = skyFor(new Date().getHours())), R = rng(7 + W);
    st.key = sky.k + W;
    st.cx = W < 260 ? Math.round(W / 2) : Math.round(W * 0.64);
    const n = Math.max(1, Math.min(4, Math.floor((W - 30) / 74)));
    const ww = 40, wh = 30, gap = (W - n * ww) / (n + 1);
    st.wins = Array.from({ length: n }, (_, i) => [Math.round(gap + i * (ww + gap)), 7, ww, wh]);
    // capa A: cielo
    const A = document.createElement("canvas"); A.width = W; A.height = 60;
    const ga = A.getContext("2d");
    for (let y = 0; y < 60; y++) {
      const f = (y / 59) * 16;
      for (let x = 0; x < W; x++) { ga.fillStyle = f > BAYER[y & 3][x & 3] + 0.5 ? sky.bot : sky.top; ga.fillRect(x, y, 1, 1); }
    }
    const w0 = st.wins[st.wins.length - 1];
    if (sky.moon) { disc(ga, w0[0] + 28, 15, 4.5, "#f4f1d0"); disc(ga, w0[0] + 30, 13, 3.6, sky.top); }
    else if (sky.sun) { disc(ga, w0[0] + 26, sky.sy, 7, mix(sky.sun, sky.bot, 0.5)); disc(ga, w0[0] + 26, sky.sy, 5.5, sky.sun); }
    st.stars = sky.moon ? Array.from({ length: Math.round(W / 6) }, () => [Math.floor(R() * W), Math.floor(R() * 30) + 2, Math.floor(R() * 5)]) : [];
    st.clouds = Array.from({ length: 4 }, (_, i) => ({ x: R() * W, y: 10 + Math.floor(R() * 12), v: 1.2 + R() * 1.6, s: 1 + (i % 2) }));
    st.A = A;
    // capa B: pared, ventanas, piso y utilería
    const B = document.createElement("canvas"); B.width = W; B.height = H;
    const gb = B.getContext("2d");
    px(gb, 0, 0, W, 60, "#0e3133");
    for (let r = 0; r * 5 < 58; r++) {
      const off = (r % 2) * 6;
      for (let x = -off; x < W; x += 12) px(gb, x + 1, r * 5 + 1, 11, 4, ["#164543", "#14403f", "#174a47", "#133d3d"][Math.floor(R() * 4)]);
    }
    st.lights = [];
    for (const [wx, wy, w, h] of st.wins) {
      gb.clearRect(wx, wy, w, h);
      for (let bx = wx; bx < wx + w;) {
        const bw = 5 + Math.floor(R() * 5), bh = 6 + Math.floor(R() * 12);
        px(gb, bx, wy + h - bh, Math.min(bw, wx + w - bx), bh, sky.city);
        for (let ly = wy + h - bh + 2; ly < wy + h - 1; ly += 3) for (let lx = bx + 1; lx < Math.min(bx + bw, wx + w) - 1; lx += 2) if (R() < 0.45) st.lights.push({ x: lx, y: ly, p: Math.floor(R() * 7) });
        bx += bw + (R() < 0.3 ? 1 : 0);
      }
      gb.fillStyle = sky.shaft;
      gb.beginPath(); gb.moveTo(wx, wy + h); gb.lineTo(wx + w, wy + h); gb.lineTo(wx + w + 22, H); gb.lineTo(wx + 14, H); gb.closePath(); gb.fill();
      px(gb, wx - 3, wy - 3, w + 6, 3, "#0a2224"); px(gb, wx - 3, wy + h, w + 6, 3, "#0a2224");
      px(gb, wx - 3, wy, 3, h, "#0a2224"); px(gb, wx + w, wy, 3, h, "#0a2224");
      px(gb, wx + w / 2 - 1, wy, 2, h, "#0a2224"); px(gb, wx, wy + Math.round(h * 0.45), w, 2, "#0a2224");
      px(gb, wx - 4, wy + h + 3, w + 8, 2, "#2a6a66");
    }
    px(gb, 0, 58, W, 2, "#0a2224");
    px(gb, 0, 60, W, H - 60, "#0c2122");
    px(gb, 0, 60, W, 1, "#1d4a49");
    for (let x = 9; x < W; x += 18) px(gb, x, 61, 1, H - 61, "#0f292a");
    px(gb, 0, 66, W, 1, "#0f292a");
    // rack de mancuernas
    if (W >= 170) {
      const rx = 6;
      px(gb, rx, 46, 44, 2, "#2c3c47"); px(gb, rx, 54, 44, 2, "#2c3c47");
      px(gb, rx, 44, 2, 16, "#1d2a33"); px(gb, rx + 42, 44, 2, 16, "#1d2a33");
      const cols = ["#e23d3d", "#3b6fd8", "#ffd23f", "#8d99a6"];
      for (let i = 0; i < 6; i++) {
        const c = cols[i % 4], x = rx + 3 + i * 7;
        rectO(gb, x, 42, 2, 4, c); rectO(gb, x + 4, 42, 2, 4, c); px(gb, x + 2, 43, 2, 1, "#c7ccd6");
        if (i < 5) { rectO(gb, x + 1, 50, 2, 4, cols[(i + 2) % 4]); rectO(gb, x + 5, 50, 2, 4, cols[(i + 2) % 4]); px(gb, x + 3, 51, 2, 1, "#c7ccd6"); }
      }
    }
    // jaula con barra cargada
    const kx = W - 46;
    if (kx > st.cx + 26) {
      px(gb, kx, 20, 2, 40, "#1d2a33"); px(gb, kx + 30, 20, 2, 40, "#1d2a33"); px(gb, kx, 20, 32, 2, "#1d2a33");
      px(gb, kx - 6, 33, 44, 1, "#c7ccd6");
      rectO(gb, kx - 4, 27, 3, 13, "#e23d3d"); rectO(gb, kx + 33, 27, 3, 13, "#e23d3d");
      rectO(gb, kx, 29, 2, 9, "#3b6fd8"); rectO(gb, kx + 30, 29, 2, 9, "#3b6fd8");
    }
    // planta
    if (W >= 200) {
      const pxp = W - 10;
      rectO(gb, pxp - 3, 52, 7, 7, "#c4643a"); px(gb, pxp - 3, 52, 7, 1, "#d97a4e");
      for (const [dx, dy] of [[-4, -4], [-2, -8], [0, -11], [2, -7], [4, -3], [-1, -5], [1, -3]]) rectO(gb, pxp + dx, 52 + dy, 2, 3, dx % 4 === 0 ? "#2b8a52" : "#3fae6a");
    }
    // reloj
    // reloj entre ventanas, lejos de la cabeza del personaje
    const mids = [];
    for (let i = 0; i + 1 < st.wins.length; i++) mids.push(Math.round((st.wins[i][0] + st.wins[i][2] + st.wins[i + 1][0]) / 2));
    const lastW = st.wins[st.wins.length - 1];
    const ckx = mids.find(x => Math.abs(x - st.cx) >= 24) ?? (gap >= 16 ? Math.round(gap / 2) : Math.min(W - 10, lastW[0] + lastW[2] + 12));
    st.clock = [ckx, 13];
    disc(gb, ckx, 13, 6.5, "#061718"); disc(gb, ckx, 13, 5.5, "#f6f1e4");
    for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) px(gb, ckx + dx - 0.5, 13 + dy - 0.5, 1, 1, "#3d6b67");
    st.B = B;
  }

  function layout() {
    const w = canvas.parentElement ? canvas.parentElement.clientWidth : 360;
    st.sc = w < 520 ? 2 : w < 1000 ? 3 : 4;
    st.W = Math.ceil(w / st.sc);
    canvas.width = st.W; canvas.height = st.H;
    canvas.style.width = st.W * st.sc + "px"; canvas.style.height = st.H * st.sc + "px";
    build();
    draw(performance.now() / 1000);
  }

  function cloud(x, y, s, c) {
    const blocks = s > 1 ? [[0, 2, 14, 3], [3, 0, 7, 3], [9, 1, 4, 2]] : [[0, 1, 9, 2], [2, 0, 4, 2]];
    for (const [bx, by, bw, bh] of blocks) px(g, x + bx, y + by, bw, bh, c);
  }

  function draw(time) {
    if (!st.A) return;
    const sky = st.sky;
    if (sky.k + st.W !== st.key && skyFor(new Date().getHours()).k !== sky.k) build();
    const dt = Math.min(0.3, Math.max(0, time - st.lastT)); st.lastT = time;
    g.drawImage(st.A, 0, 0);
    for (const [x, y, p] of st.stars) if ((Math.floor(time * 2) + p) % 5) px(g, x, y, 1, 1, "#f4f1d0");
    g.save(); g.beginPath();
    for (const w of st.wins) g.rect(w[0], w[1], w[2], w[3]);
    g.clip();
    for (const c of st.clouds) cloud(Math.round(((c.x + time * c.v) % (st.W + 40)) - 20), c.y, c.s, sky.cloud);
    g.restore();
    g.drawImage(st.B, 0, 0);
    const blink = Math.floor(time / 2);
    for (const l of st.lights) if ((l.p + blink) % 9) px(g, l.x, l.y, 1, 1, sky.lit);
    const now = new Date(), [ckx, cky] = st.clock;
    const hA = ((now.getHours() % 12) + now.getMinutes() / 60) * 30, mA = now.getMinutes() * 6;
    line(g, [ckx, cky], add([ckx, cky], dir(hA), 2.6), 1, "#1a1423");
    line(g, [ckx, cky], add([ckx, cky], dir(mA), 4), 1, "#ff6b4a");
    px(g, st.cx - 12, 60, 26, 2, "#081a1b");
    g.save(); g.translate(st.cx - 32, 8);
    // Cada animación arranca desde su pose de reposo y se funde con la anterior durante BLEND segundos.
    const p = poseAt(st.anim, time - st.t0, reduced ? 1 : null);
    if (st.from && p.J && !reduced) {
      const a = (time - st.bt) / BLEND;
      if (a < 1) p.J = blendPose(st.from, p.J, ease(a)); else st.from = null;
    }
    renderPose(g, p, st.tool);
    st.lastJ = p.J;
    g.restore();
    if (st.conf.length) {
      for (const p of st.conf) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; px(g, p.x, p.y, p.w, 1, p.c); }
      st.conf = st.conf.filter(p => p.y < st.H);
    }
  }

  return {
    st, layout, draw,
    set(anim, tool) {
      anim = TPL[anim] ? anim : "idle"; tool = tool || "none";
      if (anim === st.anim && tool === st.tool) return;
      if (anim !== st.anim) { st.from = st.lastJ; st.bt = st.lastT; st.t0 = st.lastT; }
      st.anim = anim; st.tool = tool;
    },
    confetti() {
      const R = Math.random, cols = ["#ffd23f", "#ff6b4a", "#5fd4c4", "#f6f1e4"];
      for (let i = 0; i < 48; i++) st.conf.push({ x: st.cx + (R() - 0.5) * 16, y: 18, vx: (R() - 0.5) * 70, vy: -20 - R() * 40, c: cols[i % 4], w: 1 + (i % 2) });
    }
  };
}
