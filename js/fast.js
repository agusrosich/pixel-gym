// Pixel Gym: ayuno intermitente (protocolos, fases, calorías estimadas, estadísticas y agenda de avisos).
// Todo lo que se muestra es una estimación: las fases son aproximadas y varían según la persona y lo que come.

const HOUR = 3600e3;

export const PROTOCOLS = [
  { id: "12:12", h: 12, n: "12:12", d: "Para empezar: 12 h de ayuno, en buena parte durmiendo." },
  { id: "14:10", h: 14, n: "14:10", d: "Un paso más: ventana de comida de 10 h." },
  { id: "16:8", h: 16, n: "16:8", d: "El más usado: 16 h de ayuno y 8 h para comer." },
  { id: "18:6", h: 18, n: "18:6", d: "Exigente: ventana de comida de 6 h." },
  { id: "20:4", h: 20, n: "20:4", d: "Avanzado: ventana de comida de 4 h." },
  { id: "23:1", h: 23, n: "Una comida (OMAD)", d: "Muy avanzado: una sola comida al día." }
];

// Fases del ayuno. Las horas son orientativas (los estudios muestran mucha variación entre personas).
// fat: fracción aproximada de la energía que sale de la grasa al comienzo de cada fase.
export const PHASES = [
  { h: 0, id: "digest", n: "Digestión", fat: 0.3, d: "Usás la energía de la última comida: el azúcar y la insulina están altos." },
  { h: 4, id: "glucogeno", n: "Usando glucógeno", fat: 0.45, d: "Baja la insulina y tu cuerpo empieza a tirar de las reservas de azúcar del hígado." },
  { h: 12, id: "quema", n: "Quema de grasa", fat: 0.65, d: "Con menos glucógeno disponible, la grasa pasa a ser una fuente de energía cada vez más importante." },
  { h: 18, id: "cetosis", n: "Cetosis inicial", fat: 0.78, d: "El glucógeno del hígado queda bajo y empiezan a subir los cuerpos cetónicos (antes si comés pocos carbohidratos)." },
  { h: 24, id: "profundo", n: "Ayuno prolongado", fat: 0.85, d: "Más de un día sin comer: hacelo solo con supervisión de un profesional de la salud." }
];
export const BURN_H = 12;
export const MAX_H = 36;

export const ACTIVITY = [
  { v: 1.2, n: "Poca", d: "Trabajo sentado, casi sin ejercicio" },
  { v: 1.375, n: "Ligera", d: "Ejercicio 1 a 3 días por semana" },
  { v: 1.55, n: "Moderada", d: "Ejercicio 3 a 5 días por semana" },
  { v: 1.725, n: "Alta", d: "Ejercicio intenso casi todos los días" }
];

export const defCfg = profile => ({ proto: "16:8", hours: 16, open: 720, sex: "", age: null, height: null, weight: profile?.bw || null, act: 1.375, ok: false, notify: true });
export const emptyFast = profile => ({ cfg: defCfg(profile), cur: null, log: [], weights: [] });
export const windowH = cfg => Math.max(0, 24 - (cfg?.hours || 16));

export function phaseIdx(h) { let i = 0; while (i + 1 < PHASES.length && h >= PHASES[i + 1].h) i++; return i; }

// ---------- energía ----------
// Metabolismo basal (Mifflin-St Jeor). Sin sexo, edad o altura usamos una aproximación por peso.
export function bmr(cfg, profile) {
  const w = cfg?.weight || profile?.bw || 70;
  if (cfg?.sex && cfg.age && cfg.height) return 10 * w + 6.25 * cfg.height - 5 * cfg.age + (cfg.sex === "m" ? 5 : -161);
  return 22 * w;
}
export const bodyComplete = cfg => !!(cfg?.sex && cfg.age && cfg.height && cfg.weight);
export const kcalPerHour = (cfg, profile) => (bmr(cfg, profile) * (cfg?.act || 1.375)) / 24;
// Integral de la fracción de grasa (lineal entre fases) de 0 a h horas.
function fatHours(h) {
  let acc = 0;
  for (let i = 0; i < PHASES.length; i++) {
    const a = PHASES[i], b = PHASES[i + 1];
    if (h <= a.h) break;
    if (!b) { acc += (h - a.h) * a.fat; break; }
    const e = Math.min(h, b.h), fe = a.fat + ((b.fat - a.fat) * (e - a.h)) / (b.h - a.h);
    acc += ((a.fat + fe) / 2) * (e - a.h);
  }
  return acc;
}
// Fracción de la energía que sale de la grasa a las h horas de ayuno (lineal entre fases, como fatHours).
export function fatAt(h) {
  for (let i = PHASES.length - 1; i >= 0; i--) {
    const a = PHASES[i], b = PHASES[i + 1];
    if (h >= a.h) return b ? a.fat + ((b.fat - a.fat) * (h - a.h)) / (b.h - a.h) : a.fat;
  }
  return PHASES[0].fat;
}
// Calorías gastadas y gramos de grasa usados (estimados) tras h horas de ayuno.
export function burned(h, cfg, profile) {
  const r = kcalPerHour(cfg, profile);
  const kcal = r * h, fatK = r * fatHours(h);
  return { kcal, fatK, fatG: fatK / 9 };
}

// ---------- estado actual ----------
// El ciclo fluye solo: cuando se cierra la ventana de comida y no avisaste nada, el ayuno arranca
// desde el cierre (auto). Si pasaron más de MAX_H horas desde el cierre, damos el ciclo por perdido.
// cycle identifica la vuelta (ventana + su ayuno) para no repetir avisos al pasar de una a otro.
function fastSt(cfg, start, goal, now, extra) {
  const h = Math.max(0, (now - start) / HOUR), goalAt = start + goal * HOUR;
  return { mode: "fast", cfg, start, h, goal, pct: Math.min(1, h / goal), left: Math.max(0, goal - h), done: h >= goal, pi: phaseIdx(h), goalAt, burnAt: start + BURN_H * HOUR, winEnd: goalAt + Math.max(1, 24 - goal) * HOUR, ...extra };
}
export function status(f, now = Date.now()) {
  const cfg = f?.cfg || defCfg(), c = f?.cur;
  if (!c) return { mode: "idle", cfg };
  if (c.k === "fast") return fastSt(cfg, c.start, c.goal || cfg.hours, now, { cycle: c.cyc || "fast:" + c.start, water: c.water || 0 });
  const win = c.win || windowH(cfg) || 1, closeAt = c.start + win * HOUR;
  if (now >= closeAt) {
    if (now - closeAt > MAX_H * HOUR) return { mode: "idle", cfg, stale: true };
    return fastSt(cfg, closeAt, cfg.hours, now, { auto: true, cycle: "eat:" + c.start, eatStart: c.start, water: 0 });
  }
  const h = Math.max(0, (now - c.start) / HOUR);
  return { mode: "eat", cfg, start: c.start, h, win, pct: Math.min(1, h / win), left: Math.max(0, win - h), closeAt, nextGoalAt: closeAt + cfg.hours * HOUR, cycle: "eat:" + c.start };
}
// El ayuno en curso tal como hay que guardarlo (un ayuno automático pasa a ser uno de verdad).
export const realCur = (f, st) => (st.auto ? { k: "fast", start: st.start, goal: st.goal, water: 0, cyc: st.cycle } : f.cur);

// ---------- historial ----------
export const fastHours = x => Math.max(0, (x.end - x.start) / HOUR);
const ymd = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const endDate = x => ymd(x.end);
export function stats(f, today) {
  const log = (f?.log || []).slice().sort((a, b) => a.end - b.end);
  const ok = x => fastHours(x) >= (x.goal || 16) - 0.25;
  const byDay = new Map();
  for (const x of log) { const k = endDate(x); byDay.set(k, Math.max(byDay.get(k) || 0, ok(x) ? 1 : 0)); }
  // racha: días seguidos (hasta hoy o ayer) con al menos un ayuno completo
  let streak = 0;
  const day = new Date(today + "T12:00:00");
  if (!byDay.get(today)) day.setDate(day.getDate() - 1);
  for (;;) { const k = ymd(day.getTime()); if (byDay.get(k)) { streak++; day.setDate(day.getDate() - 1); } else break; }
  const weekAgo = Date.now() - 7 * 864e5, last7 = log.filter(x => x.end >= weekAgo);
  return {
    n: log.length, done: log.filter(ok).length, streak,
    avg7: last7.length ? last7.reduce((a, x) => a + fastHours(x), 0) / last7.length : null,
    longest: log.reduce((m, x) => Math.max(m, fastHours(x)), 0),
    rate: log.length ? log.filter(ok).length / log.length : null
  };
}

// ---------- agenda (para los avisos push que manda GitHub) ----------
export function schedule(cfg) {
  if (!cfg) return null;
  const open = cfg.open ?? 720, close = (open + windowH(cfg) * 60) % 1440;
  return { h: cfg.hours, win: windowH(cfg), open, close, burn: cfg.hours > BURN_H ? (close + BURN_H * 60) % 1440 : null };
}

// ---------- datos del cuerpo ----------
// Sexo, edad, altura y peso viven en el perfil; sin perfil, en la configuración del ayuno.
export function withBody(cfg, profile) {
  if (!profile) return cfg;
  return { ...cfg, sex: profile.sex || cfg?.sex || "", age: profile.age ?? cfg?.age ?? null, height: profile.height ?? cfg?.height ?? null, weight: profile.bw ?? cfg?.weight ?? null };
}

// ---------- seguridad ----------
export function warnings(cfg, profile) {
  const w = [];
  if (cfg.age && cfg.age < 18) w.push("Si tenés menos de 18 años, el ayuno intermitente no es para vos: tu cuerpo todavía está creciendo.");
  const kg = cfg.weight || profile?.bw;
  if (kg && cfg.height) { const bmi = kg / (cfg.height / 100) ** 2; if (bmi < 18.5) w.push(`Tu índice de masa corporal (${bmi.toFixed(1)}) está por debajo de lo saludable: no ayunes sin hablar antes con un profesional.`); }
  if (cfg.hours >= 20) w.push("Los protocolos de 20 horas o más son exigentes: subí de a poco y comé suficiente proteína en tu ventana.");
  return w;
}

// ---------- demo ----------
export function demoFast(profile) {
  const f = emptyFast(profile), now = Date.now();
  f.cfg = { ...f.cfg, sex: "m", age: 32, height: 178, weight: profile?.bw || 78, ok: true };
  const base = new Date(); base.setHours(20, 0, 0, 0);
  for (let i = 13; i >= 1; i--) {
    const start = base.getTime() - (i + 1) * 864e5 + ((i * 37) % 60 - 30) * 60e3;
    const hrs = i === 6 ? 13.5 : i === 10 ? 14.2 : 16 + ((i * 7) % 10) / 10;
    f.log.push({ id: "demo-f" + i, start, end: start + hrs * HOUR, goal: 16, water: 4 + (i % 4) });
  }
  f.cur = { k: "fast", start: now - 13.4 * HOUR, goal: 16, water: 3 };
  for (let i = 0; i < 6; i++) f.weights.push({ date: ymd(now - (35 - i * 7) * 864e5), kg: Math.round(((profile?.bw || 78) + 1.6 - i * 0.35) * 10) / 10 });
  return f;
}
