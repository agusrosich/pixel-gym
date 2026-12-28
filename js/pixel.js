// Pixel Gym: motor pixel art (sprites, íconos, figura animada, mapa muscular y escena del gimnasio)

export const reduced = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();

export const P = {
  out: "#1a1423", sk: "#f1b38a", sk2: "#c9845f", hair: "#3a2418", sh: "#ff6b4a", sh2: "#c9452e",
  pt: "#26323f", pt2: "#1b242e", shoe: "#f6f1e4", shoe2: "#b9b3a6",
  plate: "#e23d3d", plate2: "#a82b30", hub: "#c7ccd6", iron: "#4d5864", iron2: "#8995a1",
  pad: "#3d4856", frame: "#8d99a6", cable: "#d9dde3", tower: "#1d2a33", tower2: "#2c3c47",
  glove: "#e23d3d", glove2: "#a82b30", glove3: "#ff8a7a", sk3: "#ffd2ab", sh3: "#ff9474", pt3: "#3a4a5b", hair2: "#5e3d28", plate3: "#ff7a6b", pad2: "#5a6878"
};

// ---------- utilidades de dibujo ----------
const D2R = Math.PI / 180;
const dir = a => [Math.sin(a * D2R), -Math.cos(a * D2R)];
const ang = v => Math.atan2(v[0], -v[1]) / D2R;
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
const angLerp = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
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
// Cápsula de radio variable (r1 en p, r2 en q). Usa la posición exacta, sin redondear las puntas: el borde avanza
// de a un píxel por vez y el miembro no "salta" entero al moverse.
function seg(g, p, q, r1, r2, c) {
  const dx = q[0] - p[0], dy = q[1] - p[1], n = dx * dx + dy * dy || 1e-6, R = Math.max(r1, r2);
  const x0 = Math.floor(Math.min(p[0], q[0]) - R), x1 = Math.ceil(Math.max(p[0], q[0]) + R);
  const y0 = Math.floor(Math.min(p[1], q[1]) - R), y1 = Math.ceil(Math.max(p[1], q[1]) + R);
  g.fillStyle = c;
  for (let y = y0; y <= y1; y++) {
    let a = null, b = 0;
    for (let x = x0; x <= x1; x++) {
      const vx = x + 0.5 - p[0], vy = y + 0.5 - p[1], t = Math.min(1, Math.max(0, (vx * dx + vy * dy) / n));
      const r = r1 + (r2 - r1) * t, ex = vx - dx * t, ey = vy - dy * t;
      if (ex * ex + ey * ey <= r * r) { if (a === null) a = x; b = x; }
    }
    if (a !== null) g.fillRect(a, y, b - a + 1, 1);
  }
}
// Miembro con volumen: sombra, tono base y brillo del lado de la luz (arriba a la izquierda). cols = [sombra, base, brillo].
function limb(g, p, q, r1, r2, cols) {
  const at = (v, k) => [v[0] - 0.55 * k, v[1] - 0.7 * k];
  seg(g, p, q, r1, r2, cols[0]);
  seg(g, at(p, 0.5), at(q, 0.5), r1 - 0.4, r2 - 0.4, cols[1]);
  if (cols[2] && Math.min(r1, r2) > 1.3) seg(g, at(p, 1.1), at(q, 1.1), r1 - 1.15, r2 - 1.15, cols[2]);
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
const FPS = 30;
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
const ramp = (u, a, b) => ease((u - a) / (b - a));                       // 0 → 1 entre a y b
const bump = (u, a, b) => (u <= a || u >= b ? 0 : 0.5 - 0.5 * Math.cos((2 * Math.PI * (u - a)) / (b - a))); // 0 → 1 → 0
// Mano (vista de frente) a partir de los ángulos del brazo y del antebrazo.
const armFK = (hy, a1, a2) => { const u = dir(a1), v = dir(a2); return { w: [5 + 7 * u[0] + 7 * v[0], hy - L.T + 1 + 7 * u[1] + 7 * v[1]] }; };
// Paso: apoyo (st = fracción del ciclo con el pie en el piso, a velocidad constante) y balanceo por el aire.
function gait(u, st, half, lift, kick) {
  u = ((u % 1) + 1) % 1;
  if (u < st) { const q = u / st; return { p: [30 + half - 2 * half * q, 48.6 - 1.4 * ramp(q, 0.7, 1)], ft: lerp(76, 90, ramp(q, 0, 0.25)) + 40 * kick * ramp(q, 0.65, 1) }; }
  const q = (u - st) / (1 - st);
  return { p: [30 - half + 2 * half * ease(q), 48.6 - 1.4 * (1 - ramp(q, 0, 0.3)) - lift * Math.sin(Math.PI * q ** 0.75)], ft: lerp(90 + 40 * kick, 76, ramp(q, 0.15, 0.95)) + 30 * kick * bump(q, 0, 0.7) };
}
// Cuerpo recto de tobillos a hombros, a th grados del piso, apoyado en E. s: hacia dónde queda la cabeza (1 derecha, -1 izquierda).
const plankAt = (E, th, s = 1) => ({ h: add(E, dir(s * (90 - th)), L.F + L.S - 0.2), t: s * (90 - th) });
const GUARD = { h: [29, 34.4], t: 8, tw: 0.8, w: [5.5, -3.5], w2: [3.6, -2.6], a: [36, 50], a2: [23, 50], ft: 90, ft2: 95 };
// Cada paso: [segundo, pose, etiqueta, "hit" si llega acelerando]. Lo que no se indica queda como en la guardia.
const COMBO = [
  [0, {}, "Guardia"], [0.2, { h: [28.4, 34.8] }, "Jab"],
  [0.34, { h: [30, 34.4], t: 10, tw: 2, w: [12.6, -1.5], a: [37.5, 50] }, "Jab", "hit"], [0.41, { h: [30, 34.4], t: 10, tw: 2, w: [12.6, -1.5], a: [37.5, 50] }, "Jab"],
  [0.58, { a: [37, 50] }, "Jab"],
  [0.72, { h: [30, 34.4], t: 10, tw: 2, w: [12.6, -1], a: [37.5, 50] }, "Jab", "hit"], [0.78, { h: [30, 34.4], t: 10, tw: 2, w: [12.6, -1], a: [37.5, 50] }, "Jab"],
  [0.92, { h: [29, 34.8], t: 9, tw: 1.4, a: [37.5, 50] }, "Directo"],
  [1.04, { h: [31.6, 34.6], t: 15, tw: -2.4, w: [4, -3.5], w2: [12.8, -0.5], a: [37.5, 50], a2: [24, 48], ft2: 135 }, "Directo", "hit"], [1.13, { h: [31.6, 34.6], t: 15, tw: -2.4, w: [4, -3.5], w2: [12.8, -0.5], a: [37.5, 50], a2: [24, 48], ft2: 135 }, "Directo"],
  [1.36, { h: [29.6, 37.6], t: 16, tw: -1, w: [5, 4.5], a: [37.5, 50] }, "Uppercut"],
  [1.5, { h: [31.4, 33.6], t: 5, tw: 2, w: [10.6, -2.5], a: [37.5, 50], a2: [23.5, 49], ft2: 115 }, "Uppercut", "hit"], [1.62, { h: [31.4, 33.4], t: 3, tw: 2, w: [9.4, -6], a: [37.5, 50], a2: [23.5, 49], ft2: 115 }, "Uppercut"],
  [1.92, {}, "Guardia"], [2.14, { h: [28.4, 35] }, "Esquive"],
  [2.34, { h: [28, 40.6], t: 38, w: [5, -2.5], a2: [21, 50] }, "Esquive"], [2.62, { h: [30, 40.4], t: 38, w: [5, -2.5], a2: [21, 50] }, "Esquive"],
  [2.95, { h: [30, 34.4] }, "Guardia"], [3.6, {}, "Guardia"]
];
// El compañero de sparring recibe los golpes en la guardia y contesta con un jab justo cuando lo esquivás.
const REPLY = [
  [0, {}], [0.34, {}], [0.4, { h: [28.2, 34.5], t: 4 }], [0.6, {}], [0.72, {}], [0.78, { h: [28, 34.5], t: 3 }], [0.98, {}], [1.04, {}],
  [1.12, { h: [27, 34.6], t: -2, w: [5, -4.5] }], [1.42, { h: [28, 34.5], t: 4 }], [1.5, { h: [28, 34.5], t: 4 }], [1.6, { h: [26.8, 34.2], t: -7, w: [5, -5] }],
  [2, {}], [2.2, { h: [28.4, 34.8] }], [2.36, { h: [30.4, 34.4], t: 11, tw: 2, w: [13, -4], a: [37.5, 50] }, "", "hit"], [2.46, { h: [30.4, 34.4], t: 11, tw: 2, w: [13, -4], a: [37.5, 50] }], [2.72, {}], [3.6, {}]
];

export const TPL = {
  // Cíclicas (cyc: pose en función de la fase 0..1).
  // Quieto: respira (br sube el pecho), pasa el peso de una pierna a la otra y cada tanto mira alrededor.
  idle: { cyc: u => {
    const b = 0.5 - 0.5 * Math.cos(4 * Math.PI * u), w = Math.sin(2 * Math.PI * u);
    return { h: [30 + 0.5 * w, 32.2], t: 1 - 1.5 * b, br: 0.9 * b, w: [2 + 0.4 * b, 12.4], w2: [1.6, 12.4], a: [31.5, 50], a2: [28.5, 50], hd: 9 * bump(u, 0.55, 0.85) };
  }, hr: 1, dur: 5.6 },
  // Doble bíceps de frente: sube los brazos, aprieta dos veces y afloja.
  flex: { view: "front", smile: 1, still: 0.5, cyc: u => {
    const r = ramp(u, 0.08, 0.26) - ramp(u, 0.86, 1), sq = bump(u, 0.32, 0.5) + bump(u, 0.55, 0.76);
    return { c: [32, 32 + 0.7 * sq], ...armFK(32 + 0.7 * sq, lerp(170, 84, r) - 4 * sq, lerp(162, 0, r) - 20 * sq), a: [4.5, 50], pump: r * (0.5 + 0.5 * sq) };
  }, dur: 3.6 },
  // Festejo: toma impulso, salta con los brazos en V y cae amortiguando.
  cheer: { view: "front", smile: 1, still: 0.5, land: 0.78, cyc: u => {
    const air = u > 0.22 && u < 0.78 ? (u - 0.22) / 0.56 : 0, up = 28 * air * (1 - air), dip = 3.2 * (bump(u, 0, 0.24) + bump(u, 0.76, 1)), r = ramp(u, 0.12, 0.34) - 0.6 * ramp(u, 0.8, 1) - 0.4 * (1 - ramp(u, 0, 0.12));
    const y = 32 + dip - up;
    return { c: [32, y], ...armFK(y, lerp(150, 38, r), lerp(120, 16, r)), a: [4.5 + 2.5 * Math.sin(Math.PI * air), 50 - up] };
  }, dur: 0.95 },
  // Trote y caminata en cinta: el pie apoyado retrocede a la misma velocidad que la banda (belt, en píxeles por segundo).
  run: { cyc: u => {
    const A = gait(u, 0.38, 6.2, 8.5, 1), B = gait(u + 0.5, 0.38, 6.2, 8.5, 1), s = Math.cos(2 * Math.PI * (u - 0.03)), k = 0.5 + 0.5 * s;
    return { h: [30, 31.3 + 0.9 * Math.cos(4 * Math.PI * (u - 0.19))], t: 11 + 1.5 * Math.cos(4 * Math.PI * u), a: A.p, ft: A.ft, a2: B.p, ft2: B.ft, tw: -1.3 * s, w: lp([7.5, 3], [-3.5, 7], k), w2: lp([-3.5, 7], [7.5, 3], k) };
  }, hr: 1, ep: [-1, 0.6], ep2: [-1, 0.6], sides: { arm: 1, arm2: 1 }, eq: ["tread"], belt: 12.4 / (0.38 * 0.7), lab: ["Trote", "Trote"], dur: 0.7 },
  walk: { cyc: u => {
    const A = gait(u, 0.6, 5, 2.6, 0.5), B = gait(u + 0.5, 0.6, 5, 2.6, 0.5), s = Math.cos(2 * Math.PI * (u - 0.03));
    const arm = v => { const d = dir(176 + 24 * v); return [d[0] * 13, d[1] * 13]; };
    return { h: [30, 31.7 - 0.5 * Math.cos(4 * Math.PI * (u - 0.3))], t: 4, a: A.p, ft: A.ft, a2: B.p, ft2: B.ft, tw: -0.8 * s, w: arm(s), w2: arm(-s) };
  }, hr: 1, ep: [-1, 0.6], ep2: [-1, 0.6], sides: { arm: 1, arm2: 1 }, eq: ["tread"], belt: 10 / (0.6 * 1.15), lab: ["Caminata", "Caminata"], dur: 1.15 },
  bike: { cyc: u => {
    const a = 2 * Math.PI * u, C = [32, 43.5], r = 4.5, s = Math.sin(a);
    return { h: [25, 33 + 0.3 * s], t: 29 + 1.2 * Math.cos(2 * a), w: [40, 26.5], w2: [39, 27], a: [C[0] + r * Math.cos(a), C[1] + r * s], a2: [C[0] - r * Math.cos(a), C[1] - r * s], ft: 100 - 14 * Math.cos(a), ft2: 100 + 14 * Math.cos(a) };
  }, kp: [1, -0.6], kp2: [1, -0.6], ep: [-1, 0.2], ep2: [-1, 0.2], eq: ["bike"], lab: ["Pedaleo", "Pedaleo"], dur: 0.95 },
  // Boxeo: combinación completa por fotogramas clave (seq, tiempos en segundos). hits = instantes de contacto.
  box: { seq: COMBO, hits: [0.34, 0.72, 1.04, 1.5], bounce: 0.5, hr: 1, ep: [-0.4, 1], ep2: [-0.4, 1], eq: ["bag", "gloves"], trail: 1, still: 0.36 / 3.6, dur: 3.6 },
  guard: { cyc: u => {
    const s = Math.sin(2 * Math.PI * u), b = Math.cos(4 * Math.PI * u);
    return { ...GUARD, h: [29 + 0.8 * s, 34.6 + 0.7 * b], w: [5.5 + 0.4 * s, -3.4 - 0.5 * b], w2: [3.6, -2.6 + 0.4 * b] };
  }, hr: 1, ep: [-0.4, 1], ep2: [-0.4, 1], eq: ["bag", "gloves"], dur: 1.5 },
  squat: { pw: { t: 0.8 }, f: [{ h: [30, 32], t: 0, w: [-2, 0], a: [30, 50] }, { h: [22, 42], t: 45, w: [-2, 0], a: [30, 50] }], hr: 1, ep: [0, 1], eq: ["plateBack"], lab: ["Bajada", "Subida"], dur: 2.6 },
  goblet: { f: [{ h: [30, 32], t: 0, w: [4, 4], a: [30, 50] }, { h: [23, 43], t: 25, w: [4, 4], a: [30, 50] }], hr: 1, ep: [0.3, 1], eq: ["tool"], lab: ["Bajada", "Subida"], dur: 2.6 },
  bwsquat: { f: [{ h: [30, 32], t: 0, w: [11, 1], a: [30, 50] }, { h: [23, 43], t: 35, w: [11, 1], a: [30, 50] }], hr: 1, ep: [0, 1], lab: ["Bajada", "Subida"], dur: 2.4 },
  deadlift: { pw: { t: 1.4 }, land: 0, f: [{ h: [24, 37], t: 50, w: [33, 45], a: [30, 50] }, { h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }], ep: [0, 1], eq: ["plateHand"], pr: 6, lab: ["Subida", "Bajada"], dur: 2.6 },
  rdl: { pw: { t: 0.9 }, f: [{ h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }, { h: [25, 34], t: 70, w: [35, 43], a: [30, 50] }], ep: [0, 1], sides: { arm: 1 }, eq: ["plateHand"], lab: ["Bajada", "Subida"], dur: 2.8 },
  bench: { f: [{ h: [38, 35], t: -90, w: [27, 22], a: [44, 50] }, { h: [38, 35], t: -90, w: [28, 30], a: [44, 50] }], kp: [0, -1], ep: [0, 1], eq: ["pad", "plateHand"], lab: ["Bajada", "Empuje"], dur: 2.4 },
  inclineDb: { f: [{ h: [36, 39], t: -55, w: [25, 19], a: [46, 50] }, { h: [36, 39], t: -55, w: [28, 29], a: [46, 50] }], kp: [0.4, -1], ep: [0.3, 1], eq: ["pad", "tool"], lab: ["Bajada", "Empuje"], dur: 2.4 },
  machinePress: { f: [{ h: [24, 40], t: 0, w: [31, 27], a: [34, 50] }, { h: [24, 40], t: 0, w: [37, 26], a: [34, 50] }], kp: [1, -1], ep: [-0.6, 0.8], eq: ["seat", "pad", "handle"], lab: ["Empuje", "Vuelta"], dur: 2.2 },
  // Cuerpo recto que gira sobre la punta de los pies; las manos quedan fijas en el piso.
  pushup: { fn: p => ({ ...plankAt([9, 48], lerp(22.5, 6, p)), w: [37, 50], a: [9, 48], ft: 160 }), kp: [0, -1], ep: [-1, -0.5], lab: ["Bajada", "Empuje"], dur: 2.4 },
  dip: { f: [{ h: [29, 25], t: 10, w: [33, 27], a: [24, 40] }, { h: [28, 32], t: 25, w: [33, 27], a: [22, 46] }], kp: [1, 0.5], ep: [-1, -0.3], eq: ["low"], lab: ["Bajada", "Empuje"], dur: 2.2 },
  ohp: { f: [{ h: [30, 32], t: 0, w: [33, 21], a: [30, 50] }, { h: [30, 32], t: 0, w: [30, 6], a: [30, 50] }], ep: [0.4, 1], eq: ["plateHand"], lab: ["Empuje", "Bajada"], dur: 2.4 },
  seatedOhp: { f: [{ h: [29, 40], t: 0, w: [32, 27], a: [38, 50] }, { h: [29, 40], t: 0, w: [30, 14], a: [38, 50] }], kp: [1, -1], ep: [0.3, 1], eq: ["seat", "pad", "tool"], lab: ["Empuje", "Bajada"], dur: 2.4 },
  // V invertida con piernas estiradas; la cabeza baja por delante de las manos y los codos se abren (por eso el brazo se ve más corto).
  pikePushup: { f: [{ h: [24.7, 30.6], t: 140, w: [41, 50], e: [4.3, 5.1], a: [19, 47.5], ft: 130, hd: -14 }, { h: [30.3, 34.2], t: 143, w: [41, 50], e: [-2, 2.2], a: [19, 47.5], ft: 130, hd: -28 }], kp: [1, 0], ep: [-1, 0.5], lab: ["Bajada", "Empuje"], dur: 2.4 },
  // Termina con el codo alto y abierto hacia afuera (de perfil, el brazo se acorta) y la mano al lado de la oreja: rotación externa.
  facePull: { f: [{ h: [30, 32], t: 2, w: [12.9, -4.6], e: [6.5, -2.2], a: [31.5, 50], a2: [27.5, 50] }, { h: [29.6, 32], t: -4, w: [-1.5, -8], e: [-3.2, -0.6], a: [31.5, 50], a2: [27.5, 50] }], hr: 1, ep: [-1, 0], eq: ["cable"], rope: 1, pulley: [58, 14], tower: 56, lab: ["Tirón", "Vuelta"], tempo: [0.25, 0.85, 0.65, 1.25], dur: 3 },
  pullup: { f: [{ h: [32, 31], t: 0, w: [32, 6], a: [26, 44] }, { h: [31, 24], t: 0, w: [32, 6], a: [25, 37] }], kp: [1, 0.3], ep: [0.3, 1], eq: ["bar"], lab: ["Subida", "Bajada"], dur: 2.4 },
  pulldown: { f: [{ h: [28, 40], t: -10, w: [28, 15], a: [37, 50] }, { h: [28, 40], t: -10, w: [30, 28], a: [37, 50] }], kp: [1, -1], ep: [-0.3, 1], eq: ["cable", "seat", "handle"], pulley: [28, 4], tower: 8, lab: ["Tirón", "Vuelta"], dur: 2.4 },
  row: { f: [{ h: [24, 34], t: 65, w: [35, 41], a: [30, 50] }, { h: [24, 34], t: 65, w: [31, 32], a: [30, 50] }], ep: [-0.6, -1], eq: ["plateHand"], lab: ["Tirón", "Bajada"], dur: 2.2 },
  dbRow: { f: [{ h: [24, 34], t: 70, w: [36, 43], w2: [45, 40], a: [30, 50] }, { h: [24, 34], t: 70, w: [30, 33], w2: [45, 40], a: [30, 50] }], ep: [-0.6, -1], ep2: [0.3, 1], eq: ["box", "tool"], box: [40, 41, 57], lab: ["Tirón", "Bajada"], dur: 2.2 },
  cableRow: { f: [{ h: [22, 42], t: 15, w: [38, 32], a: [39, 46] }, { h: [22, 42], t: -5, w: [27, 35], a: [39, 46] }], kp: [0, -1], ep: [-1, 0.2], eq: ["cable", "seat", "handle"], pulley: [58, 33], tower: 56, rects: [[42, 38, 2, 13]], lab: ["Tirón", "Vuelta"], dur: 2.4 },
  // Boca arriba, colgado de la barra: el cuerpo recto gira sobre los talones hasta que el pecho toca la barra.
  invertedRow: { fn: p => { const q = plankAt([56, 49], lerp(6, 23, p), -1); return { ...q, w: [33.3, 34.5], a: [56, 49], ft: 8, hd: 14 }; }, kp: [0, -1], ep: [0.4, 1], eq: ["rack", "barTip"], rackX: 33.3, lab: ["Tirón", "Bajada"], dur: 2.6 },
  curl: { arc: "elb", f: [{ h: [30, 32], t: 0, w: [31, 33], a: [30, 50] }, { h: [30, 32], t: 0, w: [35, 22], a: [30, 50] }], ep: [-0.2, 1], eq: ["tool"], lab: ["Subida", "Bajada"], dur: 2.2 },
  pushdown: { arc: "elb", f: [{ h: [30, 32], t: 8, w: [37, 26], a: [30, 50] }, { h: [30, 32], t: 8, w: [34, 33], a: [30, 50] }], ep: [-1, 0.3], eq: ["cable", "handle"], pulley: [40, 4], tower: 46, lab: ["Extensión", "Vuelta"], dur: 2.2 },
  skullcrusher: { arc: "elb", f: [{ h: [38, 35], t: -90, w: [24, 22], a: [44, 50] }, { h: [38, 35], t: -90, w: [18, 30], a: [44, 50] }], kp: [0, -1], ep: [0.3, -1], eq: ["pad", "tool"], lab: ["Bajada", "Extensión"], dur: 2.4 },
  ohExt: { arc: "elb", f: [{ h: [30, 32], t: 0, w: [30, 6], a: [30, 50] }, { h: [30, 32], t: 0, w: [25, 17], a: [30, 50] }], ep: [0.3, -1], eq: ["tool"], lab: ["Bajada", "Extensión"], dur: 2.4 },
  benchDip: { f: [{ h: [28, 37], t: 0, w: [26, 38], a: [40, 49], ft: 20 }, { h: [29, 44], t: 0, w: [26, 38], a: [40, 49], ft: 20 }], kp: [0, -1], ep: [-1, -0.3], eq: ["box"], box: [12, 39, 27], lab: ["Bajada", "Empuje"], dur: 2.2 },
  legPress: { f: [{ h: [26, 40], t: -65, w: [29, 43], a: [34.5, 31.5], ft: -45 }, { h: [26, 40], t: -65, w: [29, 43], a: [38.6, 27.4], ft: -45 }], kp: [0, -1], eq: ["rails", "pad", "sled"], lab: ["Empuje", "Bajada"], dur: 2.4 },
  lunge: { f: [{ h: [29, 34], t: 0, w: [1, 13], a: [37, 50], a2: [19, 48], ft2: 180 }, { h: [29, 41], t: 0, w: [1, 13], a: [37, 50], a2: [19, 48], ft2: 180 }], hr: 1, kp: [1, -0.2], kp2: [0, 1], eq: ["tool"], lab: ["Bajada", "Subida"], dur: 2.6 },
  splitSquat: { f: [{ h: [27, 35], t: 5, w: [1, 13], a: [36, 50], a2: [16, 39], ft2: -90 }, { h: [26, 42], t: 10, w: [1, 13], a: [36, 50], a2: [16, 39], ft2: -90 }], hr: 1, kp: [1, -0.2], kp2: [0, 1], eq: ["box", "tool"], box: [5, 40, 19], lab: ["Bajada", "Subida"], dur: 2.6 },
  legExt: { arc: "kne", f: [{ h: [26, 38], t: -5, w: [28, 42], a: [36, 47] }, { h: [26, 38], t: -5, w: [28, 42], a: [44, 38] }], kp: [0.2, -1], eq: ["seat", "pad", "roller"], lab: ["Extensión", "Bajada"], dur: 2.2 },
  legCurl: { arc: "kne", f: [{ h: [26, 35], t: 90, w: [46, 40], a: [8, 36] }, { h: [26, 35], t: 90, w: [46, 40], a: [17, 27] }], kp: [0, 1], ep: [0, 1], eq: ["pad", "roller"], padFront: 1, padX: [13, 6], lab: ["Flexión", "Bajada"], dur: 2.2 },
  hipThrust: { f: [{ h: [25.5, 49.5], t: -45, w: [1, -4], a: [38, 50] }, { h: [29, 41], t: -90, w: [1, -4], a: [38, 50] }], hh: 1, kp: [0, -1], eq: ["box", "plateHip"], box: [3, 42, 18], lab: ["Subida", "Bajada"], dur: 2.4 },
  glutebridge: { f: [{ h: [27, 46.4], t: -90, w: [28, 49.5], a: [36, 50], hd: 0 }, { h: [25.5, 40.5], t: -117, w: [28, 49.5], a: [36, 50], hd: 24 }], kp: [0, -1], ep: [0, -1], lab: ["Subida", "Bajada"], dur: 2.4 },
  calfRaise: { f: [{ h: [30, 32], t: 0, w: [1, 13], a: [30, 50], ft: 90 }, { h: [30, 30], t: 0, w: [1, 13], a: [30, 48], ft: 135 }], hr: 1, eq: ["tool"], lab: ["Subida", "Bajada"], dur: 1.8 },
  swing: { trail: 1, kbArm: 1, arc: "sho", f: [{ h: [24, 34], t: 60, w: [29, 41], a: [30, 50] }, { h: [30, 32], t: 0, w: [43, 21], a: [30, 50] }], ep: [-0.3, 1], eq: ["tool"], lab: ["Impulso", "Vuelta"], tempo: [0.06, 0.75, 0.1, 0.85], dur: 1.6 },
  plank: { fn: p => ({ ...plankAt([8, 48], 9.4 + 0.8 * p), w: [44.4, 49.6], a: [8, 48], ft: 160 }), ep: [-0.5, 1], lab: ["Sostené", "Sostené"], dur: 3 },
  crunch: { f: [{ h: [30, 46.4], t: -90, w: [3, -3], a: [40, 50] }, { h: [30, 46.4], t: -60, w: [3, -3], a: [40, 50] }], hr: 1, kp: [0, -1], ep: [1, 0], lab: ["Subida", "Bajada"], dur: 2.2 },
  hangingLegRaise: { f: [{ h: [32, 29], t: 0, w: [32, 4], a: [32, 47] }, { h: [32, 29], t: -8, w: [32, 4], a: [41, 38] }], kp: [1, -1], ep: [0.3, 1], eq: ["bar"], lab: ["Subida", "Bajada"], dur: 2.4 },
  pallof: { f: [{ h: [30, 32], t: 0, w: [34, 26], a: [30, 50] }, { h: [30, 32], t: 0, w: [43, 24], a: [30, 50] }], ep: [0, 1], eq: ["cable", "handle"], pulley: [12, 26], tower: 6, lab: ["Extensión", "Vuelta"], dur: 2.6 },
  // De rodillas a cabeza en bloque, girando sobre la rodilla: baja lento, las manos frenan en el piso y empujan para volver.
  nordic: { fn: p => {
    const th = 72 * p, K = [24, 49], d = dir(th), c = ramp(p, 0.55, 0.92), sho = add(K, d, L.F + L.T);
    return { h: add(K, d, L.F), t: th, hd: 0.15 * th, w: lp(add(sho, [4.5, 5]), [51, 50], c), a: [15, 49.5], ft: -90 };
  }, kp: [1, 1], ep: [-1, 0.8], eq: ["anchor"], lab: ["Bajada", "Subida"], tempo: [0.25, 2.8, 0.35, 1.1], dur: 4.5 },
  lateralRaise: { arc: "sho", view: "front", f: [{ c: [32, 32], w: [7, 33], a: [4, 50] }, { c: [32, 32], w: [16, 20], a: [4, 50] }], eq: ["tool"], lab: ["Subida", "Bajada"], dur: 2.4 },
  cableFly: { arc: "sho", view: "front", f: [{ c: [32, 32], w: [17, 15], a: [5, 50] }, { c: [32, 32], w: [3, 27], a: [5, 50] }], eq: ["cables"], lab: ["Cierre", "Apertura"], dur: 2.6 }
};

Object.assign(TPL, {
  shadow: { ...TPL.box, hits: [], eq: ["gloves"] }, guardShadow: { ...TPL.guard, eq: ["gloves"] },
  spar: { ...TPL.box, eq: ["partner", "gloves"] }, guardSpar: { ...TPL.guard, eq: ["partner", "gloves"] },
  mate: { ...TPL.box, seq: REPLY, hits: [], eq: ["gloves"], bounce: 0.4 }, mateGuard: { ...TPL.guard, eq: ["gloves"] }
});

// Trayectorias en arco: la mano gira alrededor del codo (elb) o del hombro (sho), y el pie alrededor de la rodilla (kne),
// en lugar de cortar camino en línea recta (que obligaba a mover la articulación que tiene que quedar quieta).
function polar(tpl, k) {
  if (tpl.view === "front") { const s = [5, k.c[1] - L.T + 1], v = sub(k.w, s); return { b: s, m: [0, 0], a: ang(v), r: Math.hypot(...v) }; }
  const leg = tpl.arc === "kne", b = leg ? k.h : add(k.h, dir(k.t), L.T), tgt = leg ? k.a : tpl.hr ? add(b, k.w) : k.w;
  if (tpl.arc === "sho") { const v = sub(tgt, b); return { b, m: [0, 0], a: ang(v), r: Math.hypot(...v) }; }
  const side = (tpl.sides || {})[leg ? "leg" : "arm"] ?? bendOf(b, tgt, (leg ? tpl.kp : tpl.ep) || [-0.4, 1])[0];
  const [mid, end] = leg ? ik(b, tgt, L.F, L.S, side) : ik(b, tgt, L.U, L.A, side), v = sub(end, mid);
  return { b, m: sub(mid, b), a: ang(v), r: Math.hypot(...v) };
}
function pose(tpl, ph) {
  if (tpl.cyc) return tpl.cyc(ph);
  if (tpl.fn) return tpl.fn(ph);
  if (tpl.seq) return seqPose(tpl, ph * tpl.dur);
  const A = tpl.f[0], B = tpl.f[1], k = {};
  for (const key in A) {
    const a = A[key], b = B[key] ?? a, e = tpl.pw && tpl.pw[key] ? Math.max(0, ph) ** tpl.pw[key] : ph;
    k[key] = Array.isArray(a) ? lp(a, b, e) : lerp(a, b, e);
  }
  if (tpl.arc) {
    const [p, q] = tpl._arc || (tpl._arc = [polar(tpl, A), polar(tpl, B)]);
    const b = tpl.view === "front" ? p.b : tpl.arc === "kne" ? k.h : add(k.h, dir(k.t), L.T);
    const end = add(add(b, lp(p.m, q.m, ph)), dir(angLerp(p.a, q.a, ph)), lerp(p.r, q.r, ph));
    k[tpl.arc === "kne" ? "a" : "w"] = tpl.hr && tpl.arc !== "kne" ? sub(end, b) : end;
  }
  return k;
}
function seqAt(tpl, s) { let i = 0; while (i < tpl.seq.length - 2 && tpl.seq[i + 1][0] <= s) i++; return i; }
function seqPose(tpl, s) {
  const i = seqAt(tpl, s), [t0, a0] = tpl.seq[i], [t1, b0, , hit] = tpl.seq[i + 1], x = Math.min(1, Math.max(0, (s - t0) / (t1 - t0)));
  const e = hit ? x * x : ease(x), k = {};
  for (const key in GUARD) { const a = a0[key] ?? GUARD[key], b = b0[key] ?? GUARD[key]; k[key] = Array.isArray(a) ? lp(a, b, e) : lerp(a, b, e); }
  k.h = [k.h[0], k.h[1] + (tpl.bounce || 0) * Math.sin((2 * Math.PI * 7 * s) / tpl.dur)];
  return k;
}

// ---------- ritmo de la repetición ----------
// Una repetición real no es una onda pareja: hay una pausa breve en cada extremo y la fase excéntrica
// (bajar, volver) es más lenta y controlada que la concéntrica. tempo = [pausa en A, A→B, pausa en B, B→A].
const ECC = new Set(["Bajada", "Vuelta", "Apertura"]);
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
  if (tpl.seq) return { ph: u, lab: tpl.seq[seqAt(tpl, u * dur) + 1][2] };
  const tp = tempoOf(tpl);
  if (!tp) { const s = Math.sin(2 * Math.PI * u); return { ph: 0.5 - 0.5 * Math.cos(2 * Math.PI * u), lab: s >= 0 ? lab[0] : lab[1] }; }
  // En cada extremo la carga se asienta un poco (SET) en vez de congelarse; el esfuerzo arranca con más decisión que la bajada.
  const [a, b, c] = tp, up = ECC.has(lab[0]) ? 1 : 0.86, dn = ECC.has(lab[1]) ? 1 : 0.86, SET = tpl.arc ? 0 : 0.03;
  if (u < a) return { ph: -SET * Math.sin((Math.PI * u) / a), lab: lab[0] };
  if (u < b) return { ph: ease(((u - a) / (b - a)) ** up), lab: lab[0] };
  if (u < c) return { ph: 1 + SET * Math.sin((Math.PI * (u - b)) / (c - b)), lab: lab[0] };
  return { ph: 1 - ease(((u - c) / (1 - c)) ** dn), lab: lab[1] };
}

// Avance de la exhalación (0..1) o -1: se suelta el aire en la segunda mitad del esfuerzo.
function exhaleAt(tpl, time) {
  const tp = !tpl.seq && !tpl.cyc && tempoOf(tpl);
  if (!tp || !tpl.lab || ECC.has(tpl.lab[0]) === ECC.has(tpl.lab[1])) return -1;
  const dur = tpl.dur || 2.4, u = (((time % dur) + dur) % dur) / dur, [s, e] = ECC.has(tpl.lab[0]) ? [tp[2], 1] : [tp[0], tp[1]], len = e - s;
  const x = ((u - s - 0.5 * len + 1) % 1) / (0.85 * len);
  return x < 1 ? x : -1;
}

function plate(g, p, r) {
  disc(g, p[0], p[1], r + 1, P.out); disc(g, p[0], p[1], r, P.plate2); disc(g, p[0] - 0.4, p[1] - 0.4, r - 0.5, P.plate); disc(g, p[0], p[1], r - 1.8, P.plate2);
  px(g, p[0] - r * 0.62 - 0.5, p[1] - r * 0.62 - 0.5, 1, 1, P.plate3); px(g, p[0] - r * 0.3 - 0.5, p[1] - r * 0.85 - 0.5, 1, 1, P.plate3);
  disc(g, p[0], p[1], 1.5, P.hub);
}
function dumbbell(g, p) { disc(g, p[0], p[1], 3.4, P.out); disc(g, p[0], p[1], 2.5, P.iron); disc(g, p[0] - 0.4, p[1] - 0.5, 1.5, P.iron2); px(g, p[0] - 0.5, p[1] - 0.5, 1, 1, P.hub); }
// d: hacia dónde cuelga la pesa (en el swing sigue la línea del brazo).
function kettlebell(g, p, d = [0, 1]) {
  const c = add(p, d, 4), n = [d[1], -d[0]];
  for (const k of [-1.8, 1.8]) seg(g, add(p, n, k), add(c, n, k), 0.9, 0.9, P.out);
  seg(g, add(p, n, -1.8), add(p, n, 1.8), 0.9, 0.9, P.iron2);
  disc(g, c[0], c[1], 4.1, P.out); disc(g, c[0], c[1], 3.2, P.iron); disc(g, c[0] - 0.9, c[1] - 1, 1.2, P.iron2);
}
function handle(g, p) { rectO(g, p[0] - 1, p[1] - 2, 3, 5, P.frame); }
function drawTool(g, p, tool, d) {
  if (tool === "bb") plate(g, p, 4);
  else if (tool === "db") dumbbell(g, p);
  else if (tool === "kb") kettlebell(g, p, d);
  else if (tool === "cable") handle(g, p);
}
// Torre de polea: lift = cuántos píxeles subieron las placas elegidas de la pila.
function tower(g, x, lift = 0) {
  rectO(g, x, 2, 6, 50, P.tower);
  px(g, x + 1, 3, 1, 46, P.tower2); px(g, x + 4, 3, 1, 46, P.tower2);
  const up = Math.round(Math.min(26, Math.max(0, lift)));
  px(g, x + 2, 3, 2, 29 - up, P.tower); px(g, x + 2, 3, 1, 29 - up, P.frame);
  for (let i = 0; i < 6; i++) { const y = 32 + i * 3 - (i < 3 ? up : 0); px(g, x + 1, y, 4, 2, i < 3 ? P.frame : P.tower2); if (i === 2) px(g, x + 3, y, 1, 1, P.plate); }
}
// Recorrido del cable: distancia de la mano a la polea menos la más corta de toda la repetición.
function stroke(tpl, len, at) {
  if (tpl._cl == null) { tpl._cl = Infinity; for (let i = 0; i <= 10; i++) tpl._cl = Math.min(tpl._cl, at(i / 10)); }
  return len - tpl._cl;
}
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

// ---------- efectos ----------
function star(g, p, x) { // chispazo de impacto, x = 0..1
  const c = x < 0.5 ? "#fff6c9" : "#ffd23f", r0 = 1 + x * 3, n = x < 0.6 ? 2 : 1;
  for (let i = 0; i < 8; i++) { const v = dir(i * 45 + 10), k = i % 2 ? 0.7 : 1; for (let j = 0; j < n; j++) px(g, p[0] + v[0] * (r0 * k + j + 1), p[1] + v[1] * (r0 * k + j + 1), 1, 1, c); }
}
function dust(g, xs, x) { // polvo al apoyar, x = 0..1
  for (const cx of xs) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) if (x < 0.9 - i * 0.25) px(g, cx + s * (3 + x * (5 + 3 * i)), 51 - Math.sin(Math.PI * x) * (1.5 + i * 1.5), 1, 1, i ? "#5d8a85" : "#a9c8c2");
}
function breath(g, J) {
  const x = J.fx.ex; if (x < 0) return;
  const f = dir(J.ht + 90), u = dir(J.ht), m = add(add(J.hd, f, 5), u, -1.6);
  for (let i = 0; i < 3; i++) { const y = x * 1.3 - i * 0.18; if (y > 0 && y < 0.95) { const p = add(add(m, f, 1 + y * 6), u, (i - 1) * y * 2); px(g, p[0], p[1], y < 0.5 ? 2 : 1, 1, y < 0.6 ? "#d6ece7" : "#5d8a85"); } }
}
// Sombra de contacto: sigue el ancho del cuerpo y se achica cuando se despega del piso.
function shade(g, pts) {
  let a = 99, b = -99, low = 0;
  for (const p of pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); low = Math.max(low, p[1]); }
  const air = Math.max(0, 48 - low), m = (a + b) / 2, h = Math.max(3, (b - a) / 2 + 3 - air * 0.4);
  px(g, m - h, 52, Math.round(h * 2), 1, "#0a1f20"); if (air < 5) px(g, m - h + 2, 53, Math.round(h * 2 - 4), 1, "#040f10");
}

const EQD = {
  pad: { back: 1, f(g, J, tpl) {
    const side = dir(J.t + (tpl.padFront ? 90 : -90));
    const [bx, fx] = tpl.padX || [5, 6];
    const a = add(add(J.hip, J.td, -bx), side, 4.5), b = add(add(J.sho, J.td, fx), side, 4.5);
    const low = a[1] > b[1] ? a : b, high = a[1] > b[1] ? b : a;
    line(g, [low[0], low[1] + 2], [low[0], 52], 2, P.frame);
    if (Math.abs(a[1] - b[1]) < 6) line(g, [high[0], high[1] + 2], [high[0], 52], 2, P.frame);
    line(g, a, b, 5, P.out); line(g, a, b, 3, P.pad); line(g, add(a, side, -1), add(b, side, -1), 1, P.pad2);
  } },
  seat: { back: 1, f(g, J) { const x = Math.round(J.hip[0]), y = Math.round(J.hip[1] + 3); px(g, x, y + 3, 2, 52 - (y + 3), P.frame); rectO(g, x - 6, y, 13, 3, P.pad); px(g, x - 6, y, 13, 1, P.pad2); } },
  box: { back: 1, f(g, J, tpl) { const [x0, y0, x1] = tpl.box; px(g, x0 + 1, y0 + 3, 2, 52 - y0 - 3, P.frame); px(g, x1 - 3, y0 + 3, 2, 52 - y0 - 3, P.frame); rectO(g, x0, y0, x1 - x0, 3, P.pad); px(g, x0, y0, x1 - x0, 1, P.pad2); } },
  bar: { back: 1, f(g, J, tpl) { const y = Math.round(tpl.f[0].w[1]); px(g, 13, y - 2, 39, 3, P.out); px(g, 14, y - 1, 37, 1, P.frame); px(g, 13, y, 3, 52 - y, P.out); px(g, 14, y, 1, 52 - y, P.frame); px(g, 49, y, 3, 52 - y, P.out); px(g, 50, y, 1, 52 - y, P.frame); } },
  low: { back: 1, f(g, J, tpl) { const x = Math.round(tpl.f[0].w[0]), y = Math.round(tpl.f[0].w[1]); px(g, x - 1, y + 1, 3, 52 - y - 1, P.out); px(g, x, y + 2, 1, 52 - y - 2, P.frame); rectO(g, x - 1, y - 1, 3, 2, P.frame); } },
  // Rack de costado: parante con agujeros detrás del cuerpo; barTip es la punta de la barra, por delante de la mano.
  rack: { back: 1, f(g, J, tpl) { const x = Math.round(tpl.rackX) - 1; rectO(g, x, 14, 3, 38, P.tower2); for (let y = 17; y < 50; y += 4) px(g, x + 1, y, 1, 1, P.frame); rectO(g, x - 4, 50, 11, 2, P.tower2); } },
  barTip: { f(g, J) { disc(g, J.hand[0], J.hand[1], 2.4, P.out); disc(g, J.hand[0], J.hand[1], 1.5, P.hub); } },
  cable: { back: 1, f(g, J, tpl) {
    const [qx, qy] = tpl.pulley, tx = tpl.tower;
    tower(g, tx, stroke(tpl, dist(J.hand, tpl.pulley), i => dist(solveSide(tpl, pose(tpl, i), lockSides(tpl)).hand, tpl.pulley)));
    if (qx < tx || qx > tx + 6) { const x0 = Math.min(qx, tx + 3), x1 = Math.max(qx, tx + 3); px(g, x0, qy - 2, x1 - x0 + 1, 3, P.out); px(g, x0, qy - 1, x1 - x0 + 1, 1, P.tower2); }
    line(g, [qx, qy], J.hand, 1, P.cable);
    if (tpl.rope) { // soga: tramo grueso junto a la mano, con el nudo donde se une al cable
      const v = sub([qx, qy], J.hand), n = Math.hypot(...v) || 1, k = add(J.hand, v, 8 / n);
      seg(g, J.hand, k, 1.6, 1.6, P.out); seg(g, J.hand, k, 0.8, 0.8, "#d9b98a"); disc(g, k[0], k[1], 1.6, P.hub);
    }
    disc(g, qx, qy, 2.3, P.out); disc(g, qx, qy, 1.4, P.frame);
  } },
  rails: { back: 1, f(g) { line(g, [32, 52], [62, 22], 4, P.out); line(g, [32, 52], [62, 22], 2, P.tower2); } },
  plateHand: { f(g, J, tpl) { plate(g, J.hand, tpl.pr || 5); } },
  plateBack: { f(g, J) { plate(g, add(add(J.sho, dir(J.t - 90), 2), [0, -1]), 5); } },
  plateHip: { f(g, J) { plate(g, add(J.hip, [1, -4]), 5); } },
  tool: { f(g, J, tpl, tool) { drawTool(g, J.hand, tool, tpl.kbArm ? dir(ang(sub(J.hand, J.sho))) : undefined); } },
  // Bolsa colgada: cada golpe la empuja y vuelve como un péndulo que se amortigua.
  bag: { back: 1, f(g, J, tpl) {
    let sw = 0;
    const T = tpl.dur, s = ((J.fx.time % T) + T) % T;
    for (const h of tpl.hits || []) for (const ago of [s - h, s - h + T]) if (ago >= 0 && ago < 3) sw += Math.exp(-2.1 * ago) * Math.sin(5.2 * ago) * 4.2;
    if (!tpl.hits) sw = 0.7 * Math.sin((2 * Math.PI * J.fx.time) / 3);
    sw = Math.max(-1.5, Math.min(7, sw));
    const at = y => 47 + Math.round((sw * y) / 37);
    for (let y = 0; y < 7; y++) px(g, at(y) + 3 + (y % 2), y, 1, 1, y % 2 ? P.frame : P.hub);
    for (let y = 6; y <= 37; y++) px(g, at(y) - 1, y, 10, 1, P.out);
    for (let y = 7; y <= 36; y++) {
      const x = at(y), band = y === 13 || y === 30;
      px(g, x, y, 8, 1, band ? "#5c1a20" : "#b3343c"); if (!band) { px(g, x + 1, y, 1, 1, "#e8747a"); px(g, x + 2, y, 1, 1, "#d9555c"); px(g, x + 6, y, 2, 1, "#7e2129"); }
    }
    px(g, at(20) + 3, 19, 3, 1, "#f6f1e4"); px(g, at(20) + 3, 21, 3, 1, "#f6f1e4");
  } },
  // Cinta de correr: la banda va a la velocidad del pie apoyado.
  tread: { back: 1, f(g, J, tpl) {
    const off = ((J.fx.time * (tpl.belt || 20)) % 6 + 6) % 6;
    rectO(g, 12, 50, 40, 2, "#1d2a33");
    for (let x = 18; x >= 0 && x < 58; x += 6) { const a = Math.round(x - off); if (a >= 12 && a < 51) px(g, a, 50, 2, 1, "#5a6878"); }
    line(g, [49, 50], [53, 28], 3, P.out); line(g, [49, 50], [53, 28], 1, P.frame);
    rectO(g, 44, 28, 10, 2, P.frame); rectO(g, 51, 23, 6, 5, "#2c3c47");
    for (let i = 0; i < 4; i++) { const h = 1 + Math.round(1 + Math.sin(J.fx.time * 6 + i * 1.7)); px(g, 52 + i, 27 - h, 1, h, "#5fd4c4"); }
  } },
  // Bicicleta fija: asiento, cuadro, volante de inercia que gira y bielas que siguen a los pies.
  bike: { back: 1, f(g, J) {
    const C = [32, 43.5], s = [25, 33], w = J.fx.time * 500;
    line(g, [s[0] + 1, s[1] + 3], [29, 50], 3, P.out); line(g, [s[0] + 1, s[1] + 3], [29, 50], 1, P.frame);
    line(g, C, [39, 27], 3, P.out); line(g, C, [39, 27], 1, P.frame);
    rectO(g, 16, 50, 32, 2, P.frame);
    disc(g, 41, 44, 6, P.out); disc(g, 41, 44, 5, P.iron2); disc(g, 41, 44, 4, "#2c3c47");
    for (let i = 0; i < 3; i++) line(g, [40.5, 43.5], add([40.5, 43.5], dir(w + i * 120), 3.4), 1, P.iron2);
    disc(g, 41, 44, 1.3, P.hub);
    rectO(g, s[0] - 4, s[1] + 2, 8, 2, P.pad); px(g, s[0] - 4, s[1] + 2, 8, 1, P.pad2); rectO(g, 37, 26, 6, 2, P.pad);
    for (const a of [J.ank2, J.ank]) { line(g, C, a, 1, P.frame); px(g, a[0] - 1, a[1] + 1, 4, 1, P.hub); }
    disc(g, C[0], C[1], 1.8, P.out); disc(g, C[0], C[1], 1, P.hub);
  } },
  // Compañero de sparring: la misma figura espejada, de azul.
  partner: { back: 1, f(g, J, tpl) {
    const q = poseAt(tpl.hits ? "mate" : "mateGuard", J.fx.time + (tpl.hits ? 0 : 0.4)), keep = { ...P };
    g.save(); g.translate(81, 0); g.scale(-1, 1);
    Object.assign(P, { sh: "#3b6fd8", sh2: "#2a4f9e", sh3: "#6f9bf0", pt: "#1d2a33", pt2: "#141d24", pt3: "#2c3c47", hair: "#120c08", hair2: "#3a2f2a", glove: "#3b6fd8", glove2: "#2a4f9e", glove3: "#8fb2ff" });
    try { renderSide(g, q.tpl, q.J, "none"); } finally { Object.assign(P, keep); g.restore(); }
  } },
  gloves: {},
  handle: { f(g, J) { handle(g, J.hand); } },
  sled: { f(g, J) {
    const v = sub(J.ank, J.hip), n = Math.hypot(v[0], v[1]) || 1, u = [v[0] / n, v[1] / n], q = [u[1], -u[0]];
    const c = add(J.ank, u, 2.5);
    const d = add(c, u, 3);
    for (const k of [-4.5, 4.5]) { line(g, add(d, q, k), add(add(d, q, k), u, 2), 5, P.out); line(g, add(d, q, k), add(add(d, q, k), u, 2), 3, P.plate); }
    line(g, add(c, q, -7), add(c, q, 7), 4, P.out); line(g, add(c, q, -7), add(c, q, 7), 2, P.frame);
  } },
  roller: { f(g, J) { disc(g, J.ank[0] + 1, J.ank[1] - 1, 2.6, P.out); disc(g, J.ank[0] + 1, J.ank[1] - 1, 1.7, P.pad); } },
  anchor: { f(g, J) { const [x, y] = J.ank; rectO(g, x - 4, y - 7, 2, 9, P.frame); disc(g, x, y - 4, 3.2, P.out); disc(g, x, y - 4, 2.2, P.pad); px(g, x - 1, y - 6, 2, 1, P.pad2); } }
};

// fx: { blink: ojos cerrados, ex: exhalando, smile }
function head(g, c, front, up, frontView, fx = {}) {
  disc(g, c[0], c[1], 5, P.out);
  const r = 4;
  for (let y = Math.floor(c[1] - r - 1); y <= c[1] + r + 1; y++) for (let x = Math.floor(c[0] - r - 1); x <= c[0] + r + 1; x++) {
    const vx = x + 0.5 - c[0], vy = y + 0.5 - c[1];
    if (vx * vx + vy * vy > r * r) continue;
    const f = vx * front[0] + vy * front[1], u = vx * up[0] + vy * up[1];
    const hairy = frontView ? u > 1.4 || (u > 0.4 && Math.abs(vx) > 2.9) : (f < 0.4 && u > -1.2) || u > 2.1;
    g.fillStyle = hairy ? (vx + vy < -3.6 ? P.hair2 : P.hair) : vx + vy > 3.4 ? P.sk2 : P.sk;
    g.fillRect(x, y, 1, 1);
  }
  const dot = (p, col, h = 1) => { g.fillStyle = col; g.fillRect(Math.floor(p[0]), Math.floor(p[1]), 1, h); };
  if (frontView) {
    const x = Math.floor(c[0]), y = Math.floor(c[1]);
    for (const ex of [x - 2, x + 1]) { g.fillStyle = fx.blink ? P.sk2 : P.out; g.fillRect(ex, y, 1, fx.blink ? 1 : 2 - (fx.smile ? 1 : 0)); }
    g.fillStyle = P.sk2; g.fillRect(x - 1, y + 2, 2, 1);
    if (fx.smile) { g.fillStyle = "#fff6ea"; g.fillRect(x - 1, y + 2, 2, 1); g.fillStyle = P.sk2; g.fillRect(x - 2, y + 1, 1, 1); g.fillRect(x + 1, y + 1, 1, 1); }
  } else {
    dot(add(add(c, front, -0.4), up, -0.6), P.sk2);                                   // oreja
    dot(add(add(c, front, 2.3), up, 0.5), fx.blink ? P.sk2 : P.out);                  // ojo
    if (fx.ex >= 0) dot(add(add(c, front, 3), up, -1.8), "#7a3a2c");                  // boca abierta al soltar el aire
  }
}

const tone = (k, back) => (back ? [P[k + "2"], P[k + "2"], null] : [P[k + "2"], P[k], P[k + "3"]]);
function leg(g, hip, kne, ank, ft, back) {
  const fa = ft ?? ang(sub(ank, kne)) - 90, fd = dir(fa);
  const heel = add(ank, fd, -0.7), toe = add(ank, fd, L.FT), m = lp(hip, kne, 0.58), c = lp(kne, ank, 0.35);
  seg(g, hip, kne, 3.8, 3, P.out); seg(g, kne, c, 3, 3, P.out); seg(g, c, ank, 3, 2.4, P.out); seg(g, heel, toe, 2.3, 2.1, P.out);
  limb(g, m, kne, 2.2, 1.9, tone("sk", back)); limb(g, kne, c, 1.9, 2, tone("sk", back)); limb(g, c, ank, 2, 1.4, tone("sk", back));
  limb(g, hip, m, 2.8, 2.5, tone("pt", back));
  seg(g, heel, toe, 1.35, 1.1, back ? P.shoe2 : P.shoe);
}
function arm(g, sho, elb, hand, back, glove) {
  const f = 1 - Math.min(1, dist(sho, hand) / (L.U + L.A)), b = lp(sho, elb, 0.55), m = lp(sho, elb, 0.38), r = 1.6 + 0.7 * f; // el bíceps se marca al flexionar
  seg(g, sho, b, 2.8, r + 1, P.out); seg(g, b, elb, r + 1, 2.4, P.out); seg(g, elb, hand, 2.5, 2.3, P.out);
  limb(g, b, elb, r, 1.5, tone("sk", back)); limb(g, elb, hand, 1.6, 1.3, tone("sk", back));
  limb(g, sho, m, 1.9, 1.8, tone("sh", back)); if (f > 0.35) limb(g, m, b, 1.6, r, tone("sk", back));
  if (glove) { disc(g, hand[0], hand[1], 3, P.out); disc(g, hand[0], hand[1], 2.2, P.glove2); disc(g, hand[0] - 0.3, hand[1] - 0.4, 1.7, back ? P.glove2 : P.glove); px(g, hand[0] - 1.5, hand[1] - 1.5, 1, 1, back ? P.glove : P.glove3); }
}

// Resuelve las articulaciones de la vista lateral. Con sides = null usa la preferencia de cada fotograma
// y además informa qué lado pidió cada miembro (para fijarlo después con lockSides).
function solveSide(tpl, k, sides) {
  const td = dir(k.t), hip = k.h, sho = add(hip, td, L.T + (k.br || 0));
  // El cuello compensa parte de la inclinación del torso: la mirada va al frente.
  const ht = (k.t > 0 && k.t <= 90 ? k.t * 0.75 : k.t) + (k.hd || 0), hd = add(sho, dir(ht), L.HO);
  // tw: giro del torso; adelanta un hombro y atrasa el otro.
  const fr = dir(k.t + 90), tw = k.tw || 0, s1 = add(sho, fr, tw), s2 = add(sho, fr, -tw);
  const tgt = (w, s) => (tpl.hr ? add(s, w) : tpl.hh ? add(hip, w) : w);
  const ep = tpl.ep || [-0.4, 1], kp = tpl.kp || [1, -0.2];
  const hT = tgt(k.w, s1), hT2 = k.w2 ? tgt(k.w2, s2) : hT, aT = k.a, aT2 = k.a2 || aT;
  const bend = sides ? null : { arm: bendOf(s1, hT, ep), arm2: bendOf(s2, hT2, tpl.ep2 || ep), leg: bendOf(hip, aT, kp), leg2: bendOf(hip, aT2, tpl.kp2 || kp) };
  const sd = key => (sides ? sides[key] : bend[key][0]);
  // k.e: codo dado a mano, para brazos que apuntan hacia la cámara y se ven acortados.
  const [elb, hand] = k.e ? [add(s1, k.e), hT] : ik(s1, hT, L.U, L.A, sd("arm"));
  const [elb2, hand2] = k.w2 ? ik(s2, hT2, L.U, L.A, sd("arm2")) : [elb, hand];
  const [kne, ank] = ik(hip, aT, L.F, L.S, sd("leg"));
  const [kne2, ank2] = k.a2 ? ik(hip, aT2, L.F, L.S, sd("leg2")) : [kne, ank];
  const foot = (a, n) => (a[1] > 48.5 ? 90 : ang(sub(a, n)) - 90); // apoyado en el piso, el pie queda plano
  const ft = k.ft ?? foot(ank, kne);
  const ft2 = k.ft2 ?? k.ft ?? foot(ank2, kne2);
  return { t: k.t, ht, td, hip, sho, s1, s2, hd, elb, hand, elb2, hand2, kne, ank, kne2, ank2, ft, ft2, bend };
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
  const front = dir(J.t + 90), hf = dir(J.ht + 90), hu = dir(J.ht);
  const o = [-front[0] * 1.3, -front[1] * 1.3];
  const eq = tpl.eq || [], gl = eq.includes("gloves"), fx = J.fx;
  shade(g, [J.hip, J.sho, J.kne, J.kne2, J.ank, J.ank2]);
  for (const id of eq) if (EQD[id].back) EQD[id].f(g, J, tpl, tool);
  for (const r of tpl.rects || []) rectO(g, r[0], r[1], r[2], r[3], P.frame);
  // Estela de los movimientos rápidos.
  for (const [p, q] of fx.trail || []) if (dist(p, q) > 1.6) { g.globalAlpha = 0.28; seg(g, p, q, 0.6, 1.9, "#fff1e0"); g.globalAlpha = 1; }
  leg(g, add(J.hip, o), add(J.kne2, o), add(J.ank2, J.ank2[1] > 48.5 ? [o[0], 0] : o), J.ft2, true); // el pie apoyado no baja del piso
  arm(g, add(J.s2, o), add(J.elb2, o), add(J.hand2, o), true, gl);
  const waist = add(J.hip, J.td, 3), chest = add(J.sho, J.td, -2.2);
  seg(g, J.hip, waist, 3.9, 3.7, P.out); seg(g, waist, chest, 3.7, 4.4, P.out); seg(g, J.sho, add(J.sho, hu, 2.5), 2.4, 2.4, P.out);
  seg(g, J.sho, add(J.sho, hu, 2.5), 1.5, 1.5, P.sk2);
  limb(g, waist, chest, 2.7, 3.4, tone("sh"));
  limb(g, J.hip, add(J.hip, J.td, 1.4), 2.9, 2.7, tone("pt"));
  head(g, J.hd, hf, hu, false, fx);
  leg(g, J.hip, J.kne, J.ank, J.ft, false);
  arm(g, J.s1, J.elb, J.hand, false, gl);
  for (const id of eq) if (EQD[id].f && !EQD[id].back) EQD[id].f(g, J, tpl, tool);
  breath(g, J);
  for (const h of fx.hits || []) star(g, [Math.max(J.hand[0], J.hand2[0]) + 2.5, h.y], h.x);
  if (fx.land >= 0) dust(g, tpl.eq && tpl.eq.includes("plateHand") ? [J.hand[0]] : [J.ank[0]], fx.land);
}

// Mezcla dos poses laterales (para pasar de un ejercicio a otro sin saltos).
// Brazos y piernas se mezclan relativos al hombro y la cadera, así acompañan al torso.
export function blendPose(A, B, t) {
  if (!A || !B || t >= 1) return B;
  const T = angLerp(A.t, B.t, t), td = dir(T), hip = lp(A.hip, B.hip, t), sho = add(hip, td, lerp(dist(A.sho, A.hip), dist(B.sho, B.hip), t)), ht = angLerp(A.ht, B.ht, t);
  const rel = (key, base, nb) => add(nb, lp(sub(A[key], A[base]), sub(B[key], B[base]), t));
  return {
    t: T, ht, td, hip, sho, hd: add(sho, dir(ht), L.HO), s1: rel("s1", "sho", sho), s2: rel("s2", "sho", sho), fx: { ...B.fx, trail: null, hits: null },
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
function drawFront(g, tpl, k, tool, fx) {
  const cx = k.c[0], hy = k.c[1], sy = hy - L.T, sd = lockSides(tpl);
  const shR = [cx + 5, sy + 1], shL = [cx - 5, sy + 1];
  const [eR, hR] = ik(shR, [cx + k.w[0], k.w[1]], L.U, L.A, sd.aR);
  const [eL, hL] = ik(shL, [cx - k.w[0], k.w[1]], L.U, L.A, sd.aL);
  const hpR = [cx + 2.5, hy], hpL = [cx - 2.5, hy];
  const [kR, aR] = ik(hpR, [cx + k.a[0], k.a[1]], L.F, L.S, sd.lR);
  const [kL, aL] = ik(hpL, [cx - k.a[0], k.a[1]], L.F, L.S, sd.lL);
  const cables = (tpl.eq || []).includes("cables");
  shade(g, [aL, aR]);
  if (cables) {
    const up = stroke(tpl, dist([61, 6], hR), i => { const q = pose(tpl, i); return dist([61, 6], [cx + q.w[0], q.w[1]]); });
    tower(g, 0, up); tower(g, 58, up);
    line(g, [3, 6], hL, 1, P.cable); line(g, [61, 6], hR, 1, P.cable);
    for (const x of [3, 61]) { disc(g, x, 6, 2.3, P.out); disc(g, x, 6, 1.4, P.frame); }
  }
  const sk = tone("sk");
  for (const [hp, kn, an, s] of [[hpL, kL, aL, -1], [hpR, kR, aR, 1]]) {
    const m = lp(hp, kn, 0.55), c = lp(kn, an, 0.35), toe = [an[0] + s * 1.8, an[1] + 0.4];
    seg(g, hp, kn, 3.7, 3, P.out); seg(g, kn, c, 3, 3, P.out); seg(g, c, an, 3, 2.4, P.out); seg(g, an, toe, 2.3, 2.3, P.out);
    limb(g, m, kn, 2.3, 1.9, sk); limb(g, kn, c, 1.9, 2, sk); limb(g, c, an, 2, 1.4, sk); limb(g, hp, m, 2.8, 2.6, tone("pt"));
    seg(g, an, toe, 1.35, 1.35, P.shoe);
  }
  // Torso en V: ancho en los hombros y angosto en la cintura.
  const y0 = Math.round(sy - 1), y1 = Math.round(hy + 1), X = Math.round(cx);
  for (let y = y0 - 1; y <= y1 + 1; y++) { const h = Math.round(lerp(6, 4, Math.min(1, Math.max(0, (y - y0) / 9)))) - (y < y0 ? 1 : 0); px(g, X - h - 1, y, h * 2 + 2, 1, P.out); }
  for (let y = y0; y <= y1; y++) {
    const h = Math.round(lerp(6, 4, Math.min(1, (y - y0) / 9))) - (y === y0 ? 1 : 0), pt = y > hy - 2;
    px(g, X - h, y, h * 2, 1, pt ? P.pt : P.sh); px(g, X + h - 2, y, 2, 1, pt ? P.pt2 : P.sh2); px(g, X - h + 1, y, 1, 1, pt ? P.pt3 : P.sh3);
  }
  px(g, X - 3, y0 + 5, 2, 1, P.sh2); px(g, X + 1, y0 + 5, 2, 1, P.sh2); // pectorales
  seg(g, [cx, sy], [cx, sy - 2.5], 1.8, 1.8, P.sk2);
  head(g, [cx, sy - 5.4], [0, 1], [0, -1], true, { ...fx, smile: tpl.smile });
  for (const [s, e, h] of [[shL, eL, hL], [shR, eR, hR]]) arm(g, s, e, h, false, false);
  if (k.pump > 0.75 && !reduced) for (const s of [-1, 1]) { // destello en los bíceps al apretar
    const p = [cx + s * 13 - 0.5, sy - 6], n = Math.round((k.pump - 0.75) * 10);
    px(g, p[0], p[1], 1, 1, "#fff6c9"); for (let i = 1; i <= n; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) px(g, p[0] + a, p[1] + b, 1, 1, "#ffd23f");
  }
  if (fx.land >= 0) dust(g, [aL[0] - 1, aR[0] + 1], fx.land);
  if ((tpl.eq || []).includes("tool")) { drawTool(g, hL, tool); drawTool(g, hR, tool); }
  if (cables) { handle(g, hL); handle(g, hR); }
}

export const FIG_W = 64, FIG_H = 56;
export function phaseOf(name, time) { return phaseAt(TPL[name] || TPL.idle, time).lab; }
// Pose de un ejercicio en un instante (o en una fase fija, 0..1).
export function poseAt(name, time, fixed) {
  const tpl = TPL[name] || TPL.idle, dur = tpl.dur || 2.4, still = fixed != null;
  if (still) time = (tpl.still ?? 0) * dur; // efectos y equipo también quietos
  const at = t => pose(tpl, phaseAt(tpl, t).ph);
  const k = still ? pose(tpl, tpl.still ?? fixed) : at(time);
  const s = ((time % dur) + dur) % dur, fx = { time, ex: -1, land: -1, blink: false };
  const since = (at0, len) => { const x = (((s - at0) % dur) + dur) % dur / len; return x < 1 ? x : -1; };
  if (!still) {
    fx.ex = exhaleAt(tpl, time);
    if (tpl.land != null) fx.land = since(tpl.land * dur, 0.35);
    const b = (time + name.length * 0.7) % 3.7; fx.blink = b > 3.55 || (b > 1.2 && b < 1.32);
  }
  if (tpl.view === "front") return { tpl, k, J: null, fx };
  const sd = lockSides(tpl), J = solveSide(tpl, k, sd);
  J.fx = fx;
  if (!still) {
    // La cabeza llega un instante después que el torso.
    if (tpl.f || tpl.fn) { J.ht = angLerp(J.ht, solveSide(tpl, at(time - 0.08), sd).ht, 0.8); J.hd = add(J.sho, dir(J.ht), L.HO); }
    if (tpl.trail) { const p = solveSide(tpl, at(time - 0.05), sd); fx.trail = [[p.hand, J.hand], [p.hand2, J.hand2]]; }
    if (tpl.hits) fx.hits = tpl.hits.map(h => ({ x: since(h, 0.16), h })).filter(h => h.x >= 0).map(h => { const q = solveSide(tpl, pose(tpl, h.h / dur), sd); return { x: h.x, y: (q.hand[0] > q.hand2[0] ? q.hand : q.hand2)[1] }; });
  }
  return { tpl, k, J, fx };
}
export function renderPose(g, p, tool) {
  if (p.J) renderSide(g, p.tpl, p.J, tool); else drawFront(g, p.tpl, p.k, tool, p.fx);
}
export function drawFigure(g, name, tool, time, fixed) {
  const p = poseAt(name, time, fixed);
  renderPose(g, p, tool);
  return p;
}

// Fondo del lienzo de ejercicio: pared, haz de luz tramado y piso. Se dibuja una sola vez.
let FIGBG = null;
function figBg() {
  if (FIGBG) return FIGBG;
  const c = document.createElement("canvas"); c.width = FIG_W; c.height = FIG_H;
  const g = c.getContext("2d");
  px(g, 0, 0, FIG_W, 52, "#0b2526");
  for (let y = 0; y < 52; y++) for (let x = 0; x < FIG_W; x++) {
    const l = 1 - Math.hypot((x - 31.5) / 34, (y - 26) / 34); // más claro detrás del personaje
    if (l * 18 > BAYER[y & 3][x & 3] + 2) px(g, x, y, 1, 1, "#113436");
  }
  for (let x = 0; x < FIG_W; x += 8) px(g, x, 0, 1, 52, "#143c3d");
  px(g, 0, 49, FIG_W, 3, "#0d2c2d");
  px(g, 0, 52, FIG_W, 4, "#0a1f20"); px(g, 0, 52, FIG_W, 1, "#24605c"); for (let x = 3; x < FIG_W; x += 10) px(g, x, 54, 5, 1, "#0f292a");
  return (FIGBG = c);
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
    g.drawImage(figBg(), 0, 0);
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
    cur = cur == null ? target : cur + (target - cur) * 0.055;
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
    cur = cur == null ? target : cur + (target - cur) * 0.055;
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
  const st = { anim: "idle", tool: "none", W: 200, H: 72, sc: 3, key: "", wins: [], clouds: [], lights: [], stars: [], conf: [], cx: 100, sky: null, A: null, B: null, clock: null, lastT: 0, t0: 0, from: null, bt: 0, lastP: null, lastTool: "none", motes: [] };
  const off = document.createElement("canvas"); off.width = 72; off.height = 72;
  const og = off.getContext("2d");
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
    st.motes = Array.from({ length: 5 * n }, (_, i) => ({ w: i % n, x: R(), y: R(), v: 0.6 + R(), p: R() * 6 }));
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
    // polvo flotando en la luz de las ventanas
    if (!reduced) for (const m of st.motes) {
      const [wx, wy, ww, wh] = st.wins[m.w], q = (m.y + time * 0.02 * m.v) % 1, x = wx + q * 16 + m.x * ww + Math.sin(time * 0.6 + m.p) * 2;
      if (Math.sin(time * 1.1 * m.v + m.p) > -0.2) { g.globalAlpha = 0.35; px(g, x, wy + wh + 4 + q * (st.H - wy - wh - 14), 1, 1, sky.lit); g.globalAlpha = 1; }
    }
    g.save(); g.translate(st.cx - 32, 8);
    // Cada animación arranca desde su pose de reposo y se funde con la anterior durante BLEND segundos.
    const p = poseAt(st.anim, time - st.t0, reduced ? 1 : null);
    const a = st.from && !reduced ? (time - st.bt) / BLEND : 1;
    if (a >= 1) st.from = null;
    if (st.from && !(p.J && st.from.p.J)) {
      // Entre perfil y frente no hay mezcla posible: se da vuelta sobre su eje.
      const old = a < 0.5, w = Math.max(10, Math.round(36 * Math.abs(Math.cos(Math.PI * ease(a))))) * 2;
      og.clearRect(0, 0, 72, 72); og.save(); og.translate(4, 12);
      renderPose(og, old ? st.from.p : p, old ? st.from.tool : st.tool);
      og.restore(); g.imageSmoothingEnabled = false;
      g.drawImage(off, 32 - w / 2, -12, w, 72);
    } else {
      if (st.from) p.J = blendPose(st.from.p.J, p.J, ease(a));
      renderPose(g, p, st.tool);
    }
    st.lastP = p; st.lastTool = st.tool;
    g.restore();
    if (st.conf.length) {
      for (const p of st.conf) { // papelitos: frenan con el aire, se hamacan y giran
        p.vx *= 1 - 1.6 * dt; p.vy = Math.min(24, p.vy + 60 * dt); p.x += (p.vx + Math.sin(time * 5 + p.s) * 7) * dt; p.y += p.vy * dt;
        const f = Math.sin(time * 9 + p.s); px(g, p.x, p.y, f > 0 ? 2 : 1, Math.abs(f) > 0.6 ? 1 : 2, f > -0.3 ? p.c : mix(p.c, "#000000", 0.3));
      }
      st.conf = st.conf.filter(p => p.y < st.H);
    }
  }

  return {
    st, layout, draw,
    set(anim, tool) {
      anim = TPL[anim] ? anim : "idle"; tool = tool || "none";
      if (anim === st.anim && tool === st.tool) return;
      if (anim !== st.anim) { st.from = st.lastP && { p: st.lastP, tool: st.lastTool }; st.bt = st.lastT; st.t0 = st.lastT; }
      st.anim = anim; st.tool = tool;
      if (reduced) { st.from = null; draw(performance.now() / 1000); } // sin bucle de animación, la pose nueva se dibuja acá
    },
    confetti() {
      const R = Math.random, cols = ["#ffd23f", "#ff6b4a", "#5fd4c4", "#f6f1e4"];
      for (let i = 0; i < 64; i++) st.conf.push({ x: st.cx + (R() - 0.5) * 16, y: 18, vx: (R() - 0.5) * 70, vy: -30 - R() * 45, c: cols[i % 4], s: R() * 6 });
    }
  };
}
