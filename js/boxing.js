// Pixel Gym: modo boxeo (rounds, descansos, calorías y sonidos de ring).
// Los tiempos van en segundos desde que tocaste «Empezar»; los primeros PREP_S son de preparación.

export const PREP_S = 10; // cuenta para ponerte los guantes
export const WARN_S = 10; // la tabla suena cuando faltan estos segundos del round
// Intensidad: MET del Compendio de Actividades Físicas (sombra ~5; bolsa 5,5; sparring 7,8; en el ring 12,8).
// a y g: animación del personaje en el round y en guardia.
export const INT = [
  { id: "sombra", n: "Sombra", met: 5, rpe: 5, a: "shadow", g: "guardShadow", d: "Golpeás al aire: técnica, guardia y desplazamientos. No necesitás nada." },
  { id: "bolsa", n: "Bolsa", met: 5.5, rpe: 6, a: "box", g: "guard", d: "Combinaciones contra la bolsa pesada: potencia y resistencia." },
  { id: "sparring", n: "Sparring", met: 7.8, rpe: 7, a: "spar", g: "guardSpar", d: "Con un compañero o con manoplas: golpeás, te defendés y te movés." },
  { id: "combate", n: "Combate", met: 12.8, rpe: 9, a: "spar", g: "guardSpar", d: "Ritmo de pelea, a toda intensidad." }
];
const REST_MET = 2; // en el descanso seguís parado y moviéndote un poco
export const intOf = id => INT.find(x => x.id === id) || INT[1];

export const LIM = { rounds: [1, 20], round: [30, 600], rest: [0, 300] };
// bg: los sonidos salen de una pista continua que sigue sonando con la pantalla apagada (ver trackBlob).
export const defCfg = () => ({ rounds: 6, round: 180, rest: 60, int: "bolsa", bg: true });
const clampN = (v, [a, b], d) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.round(+v))) : d);
export function normCfg(c) {
  const d = defCfg();
  return { rounds: clampN(c?.rounds, LIM.rounds, d.rounds), round: clampN(c?.round, LIM.round, d.round), rest: clampN(c?.rest, LIM.rest, d.rest), int: intOf(c?.int).id, bg: c?.bg !== false };
}

export const total = c => PREP_S + c.rounds * c.round + (c.rounds - 1) * c.rest;
const startOf = (c, i) => PREP_S + i * (c.round + c.rest); // i desde 0

// Qué toca en el segundo s: preparación, round, descanso o terminado. i es el número de round (desde 1).
export function phaseAt(c, s) {
  if (s < PREP_S) return { k: "prep", i: 0, len: PREP_S, left: PREP_S - s };
  const per = c.round + c.rest, i = Math.min(c.rounds - 1, Math.floor((s - PREP_S) / per)), off = s - startOf(c, i);
  if (off < c.round) return { k: "round", i: i + 1, len: c.round, left: c.round - off };
  if (i < c.rounds - 1 && off < per) return { k: "rest", i: i + 1, len: c.rest, left: per - off };
  return { k: "done", i: c.rounds, len: 0, left: 0 };
}

// Sonidos: campana al empezar cada round, tabla ×3 cuando faltan WARN_S y tres campanas al terminarlo.
// Sin descanso entre rounds, la campana del round siguiente ya marca el cambio.
export function events(c) {
  const ev = [];
  for (let i = 0; i < c.rounds; i++) {
    const a = startOf(c, i), last = i === c.rounds - 1;
    ev.push({ t: a, k: "bell" });
    if (c.round > WARN_S + 5) ev.push({ t: a + c.round - WARN_S, k: "clap" });
    if (last || c.rest > 0) ev.push({ t: a + c.round, k: "end", last });
  }
  return ev.sort((x, y) => x.t - y.t);
}

// Segundos de round y de descanso cumplidos hasta s, y rounds hechos (cuenta el que pasó la mitad).
export function work(c, s) {
  let roundS = 0, restS = 0, done = 0;
  for (let i = 0; i < c.rounds; i++) {
    const a = startOf(c, i), r = Math.min(c.round, Math.max(0, s - a));
    roundS += r;
    if (r >= c.round / 2) done++;
    if (i < c.rounds - 1) restS += Math.min(c.rest, Math.max(0, s - a - c.round));
  }
  return { roundS, restS, done };
}
// kcal ≈ MET × kg × horas (1 MET ≈ 1,05 kcal por kg y hora).
export function kcal(c, s, kg) {
  const w = work(c, s);
  return ((intOf(c.int).met * w.roundS + REST_MET * w.restS) * (kg || 70) * 1.05) / 3600;
}
export const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

// ---------- sonidos (sintetizados con Web Audio: suenan por los auriculares si están conectados) ----------
const BUS = new WeakMap(), NOISE = new WeakMap();
function bus(ctx) {
  let b = BUS.get(ctx);
  if (!b) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.25;
    b = ctx.createGain(); b.gain.value = 0.9;
    b.connect(comp).connect(ctx.destination);
    BUS.set(ctx, b);
  }
  return b;
}
function noise(ctx) {
  let n = NOISE.get(ctx);
  if (!n) {
    n = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.4), ctx.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    NOISE.set(ctx, n);
  }
  return n;
}
function env(g, t0, peak, attack, end) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
}
// Campana de ring: parciales inarmónicos que se apagan a distinto ritmo (los graves resuenan más),
// un gemelo levemente desafinado del fundamental para el batido y el golpe metálico del martillo.
// [relación de frecuencia, amplitud, segundos hasta apagarse (−60 dB)]
const BELL = [[1, 1.5, 5], [1.003, 0.8, 4.5], [2, 0.6, 3], [2.76, 0.5, 2.2], [4.07, 0.35, 1.4], [5.4, 0.25, 0.9], [6.8, 0.15, 0.55], [8.9, 0.1, 0.35]];
const BELL_SUM = BELL.reduce((a, p) => a + p[1], 0);
export function bell(ctx, t0, len = 1, vol = 0.8, f = 880) {
  const out = bus(ctx), top = ctx.sampleRate * 0.45; // la pista usa una frecuencia de muestreo baja: sin parciales que no entran
  for (const [r, a, t60] of BELL) {
    if (f * r > top) continue;
    const o = ctx.createOscillator(), g = ctx.createGain(), end = t0 + t60 * len;
    o.frequency.value = f * r;
    env(g, t0, (vol * a) / BELL_SUM, 0.003, end);
    o.connect(g).connect(out); o.start(t0); o.stop(end + 0.05);
  }
  const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise(ctx); hp.type = "highpass"; hp.frequency.value = 2500;
  env(g, t0, vol * 0.3, 0.001, t0 + 0.04);
  s.connect(hp).connect(g).connect(out); s.start(t0); s.stop(t0 + 0.06);
}
// Tabla: el chasquido seco de dos maderas (ruido corto filtrado y la resonancia breve del tablón).
export function clap(ctx, t0, vol = 0.9) {
  const out = bus(ctx);
  const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise(ctx); bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 1.1;
  env(g, t0, vol, 0.0015, t0 + 0.07);
  s.connect(bp).connect(g).connect(out); s.start(t0); s.stop(t0 + 0.09);
  for (const [f, a, d] of [[560, 0.55, 0.09], [1150, 0.3, 0.05], [2300, 0.12, 0.03]]) {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(f * 1.08, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + 0.025);
    env(og, t0, a * vol, 0.0015, t0 + d);
    o.connect(og).connect(out); o.start(t0); o.stop(t0 + d + 0.02);
  }
}
export function play(ctx, k, t0 = ctx.currentTime + 0.02) {
  if (k === "bell") bell(ctx, t0);
  else if (k === "clap") for (let i = 0; i < 3; i++) clap(ctx, t0 + i * 0.32);
  else if (k === "end") for (let i = 0; i < 3; i++) bell(ctx, t0 + i * 0.5, i === 2 ? 1 : 0.6);
}
// iOS solo deja sonar el audio después de un toque: este sonido mudo destraba el contexto.
export function unlock(ctx) {
  try {
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
    s.buffer = b; s.connect(ctx.destination); s.start(0);
  } catch { /* nada */ }
}

// ---------- pista continua (para que suene con la pantalla apagada) ----------
// iOS frena Web Audio cuando la app sale de primer plano, pero deja seguir un audio común que ya está sonando,
// como un podcast. Por eso, en ese modo, todo el boxeo es una sola pista: silencio y cada sonido en su segundo.
export const TRACK_RATE = 11025; // alcanza para la campana y la tabla, y la pista pesa poco
const TRACK_MAX_S = 2 * 3600; // más no entra con holgura en la memoria del celular
const CLIP_S = { bell: 5.3, clap: 1, end: 6.4 }; // lo que dura cada sonido con su eco
// Graba cada sonido una vez, sin tiempo real, para copiarlo en la pista.
export async function renderClips(rate = TRACK_RATE) {
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!OAC) return null;
  const out = { rate };
  for (const k of Object.keys(CLIP_S)) {
    const ctx = new OAC(1, Math.ceil(CLIP_S[k] * rate), rate);
    play(ctx, k, 0.01);
    const buf = await new Promise((res, rej) => { ctx.oncomplete = e => res(e.renderedBuffer); const p = ctx.startRendering(); if (p?.then) p.then(res, rej); });
    const d = buf.getChannelData(0);
    let n = d.length;
    while (n > 0 && Math.abs(d[n - 1]) < 2e-4) n--;
    out[k] = d.slice(0, n);
  }
  return out;
}
// WAV mono de n muestras con los tramos segs ([{ at, d }], sin pisarse). El silencio es un mismo bloque
// repetido: la memoria solo guarda los sonidos.
function wavBlob(n, segs, rate, bits) {
  const B = bits / 8, h = new DataView(new ArrayBuffer(44)), str = (o, s) => { for (let i = 0; i < s.length; i++) h.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); h.setUint32(4, 36 + n * B, true); str(8, "WAVE"); str(12, "fmt "); h.setUint32(16, 16, true);
  h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, rate, true); h.setUint32(28, rate * B, true);
  h.setUint16(32, B, true); h.setUint16(34, bits, true); str(36, "data"); h.setUint32(40, n * B, true);
  const zero = bits === 16 ? new Int16Array(rate) : new Uint8Array(rate).fill(128), parts = [h];
  const gap = k => { for (; k > 0; k -= rate) parts.push(k >= rate ? zero : zero.subarray(0, k)); };
  let pos = 0;
  for (const s of segs) {
    gap(s.at - pos);
    const q = bits === 16 ? new Int16Array(s.d.length) : new Uint8Array(s.d.length);
    for (let i = 0; i < s.d.length; i++) {
      const x = Math.max(-1, Math.min(1, s.d[i]));
      // En 8 bits, un ruido mínimo (dither) evita que la cola de la campana suene granulada.
      q[i] = bits === 16 ? Math.round(x * 32767) : Math.max(0, Math.min(255, Math.round(128 + x * 126 + Math.random() - Math.random())));
    }
    parts.push(q);
    pos = s.at + s.d.length;
  }
  gap(n - pos);
  return new Blob(parts, { type: "audio/wav" });
}
// Pista con los sonidos evs ([{ t: segundos desde que arranca la pista, k }]).
// Devuelve el WAV, cuánto dura (len) y hasta qué segundo trae los sonidos (cover).
export function trackBlob(evs, clips) {
  const rate = clips.rate, segs = [];
  let cover = 0;
  for (const e of [...evs].sort((a, b) => a.t - b.t)) {
    if (!clips[e.k] || e.t > TRACK_MAX_S) continue;
    const at = Math.round(e.t * rate), d = clips[e.k], p = segs[segs.length - 1];
    cover = e.t;
    if (p && at < p.at + p.d.length) { // se pisan: se mezclan en un solo tramo
      const m = new Float32Array(Math.max(p.d.length, at - p.at + d.length));
      m.set(p.d);
      for (let i = 0; i < d.length; i++) m[at - p.at + i] += d[i];
      p.d = m;
    } else segs.push({ at, d });
  }
  const last = segs[segs.length - 1], n = last ? last.at + last.d.length + Math.round(rate * 0.3) : rate;
  const bits = n * 2 <= 64e6 ? 16 : 8; // hasta ~48 min en 16 bits; más largo, en 8 para que no pese tanto
  return { blob: wavBlob(n, segs, rate, bits), len: n / rate, cover };
}
// Medio segundo mudo: destraba el reproductor dentro de un toque mientras se arma la pista.
export const silentBlob = () => wavBlob(4000, [], 8000, 8);
// Prueba de sonido: da tiempo a bloquear el celular antes de la primera campana.
export const TEST_EVS = [{ t: 5, k: "bell" }, { t: 9, k: "clap" }, { t: 13, k: "end" }];
