// Pixel Gym: lógica de entrenamiento (fechas, periodización, progresión, recuperación y estadísticas)
import { EX, EQUIP, GOALCFG, LEVELS, MUSCLES, SLOTS, SPLITS, MN, AREA_N } from "./data.js";

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);
export const num = v => (typeof v === "number" && Number.isFinite(v) ? v : null);
const sum = a => a.reduce((x, y) => x + y, 0);

// ---------- fechas locales (nunca toISOString) ----------
export const pad2 = n => String(n).padStart(2, "0");
export const dstr = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const pdate = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const today = () => dstr(new Date());
export const addDays = (s, n) => { const d = pdate(s); d.setDate(d.getDate() + n); return dstr(d); };
export const diffDays = (a, b) => Math.round((pdate(a) - pdate(b)) / 864e5);
export const weekday = s => (pdate(s).getDay() + 6) % 7;
export const mondayOf = s => addDays(s, -weekday(s));
const WDS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const MSH = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const fdate = s => { const d = pdate(s); return `${WDS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MSH[d.getMonth()]}`; };
export const fshort = s => { const d = pdate(s); return `${d.getDate()} ${MSH[d.getMonth()]}`; };

// ---------- números ----------
const NF1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const NF2 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });
export const fnum = n => NF1.format(n);
export const fkg = n => NF2.format(n) + " kg";
export const ftime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + pad2(s % 60); };
export function parseNum(v) {
  if (v == null) return null;
  const s = String(v).trim().replace(",", ".");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// ---------- series ----------
export function setRIR(s) {
  const r = num(s.rir);
  if (r != null) return r;
  const p = num(s.rpe);
  return p != null ? clamp(10 - p, 0, 5) : null;
}
export const e1rm = (w, r, rir) => (w > 0 && r > 0 ? w * (1 + Math.min(r + (rir ?? 0), 24) / 30) : 0);
export const setE1 = s => e1rm(num(s.w) || 0, num(s.r) || 0, setRIR(s));
export const doneSets = ex => (ex.sets || []).filter(s => s.done && (num(s.r) || 0) > 0);
export const isEffective = s => { const r = setRIR(s); return r == null || r <= 4; };
export const exName = id => EX[id]?.n || id;

export function sessionStats(s) {
  let sets = 0, vol = 0, eff = 0, reps = 0;
  for (const ex of s.ex || []) {
    const sec = EX[ex.ex]?.unit === "s";
    for (const st of doneSets(ex)) {
      sets++;
      if (isEffective(st)) eff++;
      if (!sec) { vol += (num(st.w) || 0) * (num(st.r) || 0); reps += num(st.r) || 0; }
    }
  }
  const dur = s.end && s.start ? Math.max(1, Math.round((s.end - s.start) / 60000)) : null;
  return { sets, vol, eff, reps, dur };
}

export function sortSessions(arr) {
  return arr.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start || 0) - (b.start || 0)));
}

// Historial de un ejercicio: [{date, sid, sets, target}] de más viejo a más nuevo
export function history(sessions, exId, date, excludeId) {
  const out = [];
  for (const s of sessions) {
    if (s.status !== "done" || s.id === excludeId || (date && s.date > date)) continue;
    let sets = [], target = null;
    for (const ex of s.ex || []) if (ex.ex === exId) { sets = sets.concat(doneSets(ex)); target = target || ex.target || null; }
    if (sets.length) out.push({ date: s.date, sid: s.id, sets, target, start: s.start || 0 });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start));
}
export function bestOf(entry) {
  let e1 = 0, reps = 0, w = 0;
  for (const s of entry.sets) {
    const ww = num(s.w) || 0, v = setE1(s);
    if (v > e1) e1 = v;
    if (ww > w) w = ww;
    if (!(ww > 0)) reps = Math.max(reps, num(s.r) || 0);
  }
  return { e1, reps, w };
}
export function lastStr(entry, unit) {
  if (!entry) return "";
  const ws = entry.sets.map(s => num(s.w) || 0), rs = entry.sets.map(s => num(s.r) || 0);
  const u = unit === "s" ? " s" : "";
  if (ws.every(w => w === ws[0])) return (ws[0] > 0 ? fkg(ws[0]) + " × " : "") + rs.join(", ") + u;
  return entry.sets.map((s, i) => (ws[i] > 0 ? fnum(ws[i]) + "×" : "") + rs[i] + u).join(" · ");
}

// ---------- periodización ----------
export function weekInfo(plan, date) {
  if (!plan || !plan.start) return null;
  const W = clamp(plan.weeks || 5, 3, 8);
  const off = diffDays(mondayOf(date), mondayOf(plan.start));
  const base = { W, deload: false, rep: 0, sets: 0, rir: 0, load: 1 };
  if (off < 0) return { ...base, idx: -1, i: -1, cycle: 0, name: "Antes del inicio", pre: true };
  const idx = Math.floor(off / 7), i = idx % W, cycle = Math.floor(idx / W);
  Object.assign(base, { idx, i, cycle });
  if (i === W - 1) return { ...base, name: "Descarga", deload: true, rir: 2, load: 0.9 };
  const n = W - 1, f = n > 1 ? i / (n - 1) : 0, rir = Math.round(1 - 2 * f);
  if (plan.model === "lineal") return { ...base, name: i < n / 2 ? "Acumulación" : "Intensificación", rep: -Math.min(3, i), rir };
  if (plan.model === "bloques") {
    const k = Math.min(2, Math.floor((i * 3) / n));
    return [
      { ...base, name: "Acumulación", rep: 2, sets: 1, rir: 1 },
      { ...base, name: "Intensificación", rep: -1, sets: 0, rir: 0 },
      { ...base, name: "Realización", rep: -3, sets: -1, rir: -1 }
    ][k];
  }
  return { ...base, name: "Ondulante", rir, undulating: true };
}
export const PHASE_D = {
  "Acumulación": "Más volumen y reps en reserva: construís base.",
  "Intensificación": "Menos reps y más carga: sube la intensidad.",
  "Realización": "Pocas reps con cargas altas: momento de rendir.",
  "Descarga": "La mitad de las series y un 10% menos de carga para recuperar.",
  "Ondulante": "Cada día cambia el foco: fuerza, hipertrofia o resistencia.",
  "Antes del inicio": "Tu mesociclo todavía no empezó."
};
const FOCUS = [["Fuerza", -2], ["Hipertrofia", 0], ["Resistencia", 3]];
export function applyWeek(item, wi, dayIdx = 0) {
  const e = EX[item.ex] || {};
  let { sets, lo, hi, rir, rest } = item, focus = null;
  if (!wi || wi.pre) return { sets, lo, hi, rir, rest, load: 1, focus };
  let rep = wi.rep || 0;
  if (wi.undulating) { const k = (dayIdx + wi.i) % 3; rep = FOCUS[k][1]; focus = FOCUS[k][0]; }
  if (e.unit === "s") rep = 0;
  else if (e.k === "i") rep = Math.trunc(rep / 2);
  if (rep) { const minLo = e.k === "i" ? 6 : 2; lo = Math.max(minLo, lo + rep); hi = Math.max(lo + 1, hi + rep); }
  sets = wi.deload ? Math.max(1, Math.ceil(sets / 2)) : Math.max(1, sets + (wi.sets || 0));
  rir = clamp(rir + (wi.rir || 0), 0, 5);
  if (rep < 0) rest += 30; else if (rep > 1) rest = Math.max(45, rest - 15);
  return { sets, lo, hi, rir, rest, load: wi.load || 1, focus };
}

// ---------- perfil y rutina ----------
export const levelIdx = p => Math.max(0, LEVELS.findIndex(l => l.id === p?.level));
export function limMap(p) { const m = {}; for (const l of p?.limits || []) if (l.sev) m[l.area] = l.sev; return m; }

export function exCheck(exId, p) {
  const e = EX[exId], eq = new Set(p?.equip || []), lim = limMap(p);
  const missing = e.eq.filter(r => !r.split("|").some(x => eq.has(x)));
  const risk = e.st.filter(a => lim[a]).map(a => ({ area: a, sev: lim[a] }));
  return { ok: !missing.length, missing, risk, blocked: risk.some(r => r.sev !== "leve") };
}

export function cfgFor(exId, p, main) {
  const e = EX[exId], g = GOALCFG[p?.goal] || GOALCFG.hipertrofia, lvl = levelIdx(p);
  const isMain = !!main && e.k === "c";
  let c;
  if (e.unit === "s") c = { sets: 3, lo: 30, hi: 60, rir: 2, rest: 60 };
  else if (isMain) c = { ...g.main };
  else if (e.k === "c") c = { sets: g.main.sets, lo: Math.round((g.main.lo + g.acc.lo) / 2), hi: Math.round((g.main.hi + g.acc.hi) / 2), rir: g.main.rir, rest: Math.round((g.main.rest + g.acc.rest) / 2) };
  else c = { ...g.acc };
  if (lvl === 0) { c.rir = Math.min(5, c.rir + 1); if (!isMain) c.sets = Math.max(2, c.sets - 1); }
  if (lvl === 2 && isMain) c.sets += 1;
  if (!(e.inc > 0) && e.unit !== "s") { c.lo = Math.max(c.lo, 6); c.hi = Math.max(c.hi, c.lo + 6); }
  return c;
}
export const newItem = (exId, p, main) => ({ id: uid(), ex: exId, ...cfgFor(exId, p, main) });

export function generatePlan(p, prev) {
  const days = clamp(p.days || 3, 2, 6), split = SPLITS[days];
  const eq = new Set(p.equip || []), lim = limMap(p);
  const ok = id => {
    const e = EX[id];
    return !!e && e.eq.every(r => r.split("|").some(x => eq.has(x))) && !e.st.some(a => lim[a] === "moderada" || lim[a] === "severa");
  };
  const pref = [...new Set(p.prefDays || [])].sort((a, b) => a - b);
  const wds = pref.length === days ? pref : split.wd;
  const budget = Math.max(20, (p.minutes || 60) - 5) * 60;
  const est = it => it.sets * (((it.lo + it.hi) / 2) * (EX[it.ex].unit === "s" ? 1 : 3.5) + it.rest) + 60;
  const outDays = split.days.map((d, i) => {
    const used = new Set(), items = [];
    for (const slot of d.s) {
      const id = (SLOTS[slot] || []).find(x => ok(x) && !used.has(x));
      if (!id) continue;
      used.add(id);
      items.push(newItem(id, p, items.length < 2));
    }
    let tot = sum(items.map(est));
    while (tot > budget && items.length > 3) tot -= est(items.pop());
    return { id: "d" + i + uid().slice(0, 3), n: d.n, wd: wds[i], items };
  });
  const lvl = levelIdx(p);
  return {
    model: prev?.model || (lvl === 0 ? "lineal" : p.goal === "fuerza" ? "bloques" : "ondulante"),
    weeks: prev?.weeks || 5,
    start: prev?.start || mondayOf(today()),
    split: split.n,
    days: outDays
  };
}
export const plannedFor = (plan, date) => (plan?.days || []).filter(d => d.wd === weekday(date));

// ---------- recomendaciones de progresión ----------
export function isStalled(hist) {
  if (hist.length < 4) return false;
  const vals = hist.map(h => { const b = bestOf(h); return b.e1 > 0 ? b.e1 : b.reps; });
  return Math.max(...vals.slice(-3)) <= Math.max(...vals.slice(0, -3)) * 1.005;
}

export const KG_STEP = 5;

export function recommend(exId, t, ctx = {}) {
  const e = EX[exId] || { inc: 2.5, tool: "none", m: [], st: [], unit: "reps" };
  const hist = ctx.hist || [], last = hist[hist.length - 1];
  const step = KG_STEP; // todos los pesos sugeridos terminan en 0 o 5
  const rnd = w => Math.max(0, Math.round(w / step) * step);
  const sec = e.unit === "s", u = sec ? "s" : "reps";
  const out = { w: null, reps: t.lo, sets: t.sets, rir: t.rir, rest: t.rest, status: "new", why: "", notes: [], last: last || null };
  if (!last) {
    out.why = e.inc > 0
      ? `Elegí un peso con el que llegues a ${t.lo}-${t.hi} ${u} dejando ${t.rir} en reserva.`
      : `Hacé ${t.lo}-${t.hi} ${u} con buena técnica dejando ${t.rir} en reserva.`;
  } else {
    const done = last.sets;
    const topW = Math.max(0, ...done.map(s => num(s.w) || 0));
    const work = done.filter(s => (num(s.w) || 0) >= topW * 0.97);
    const minR = Math.min(...work.map(s => num(s.r) || 0));
    const rirs = work.map(setRIR).filter(v => v != null);
    const avg = rirs.length ? sum(rirs) / rirs.length : null;
    const hard = avg != null && avg < t.rir - 1.5, easy = avg != null && avg > t.rir + 1.5;
    const allTop = minR >= t.hi, miss = minR < t.lo;
    const lt = last.target || {};
    const changed = lt.lo != null && (lt.lo !== t.lo || lt.hi !== t.hi);
    if (topW > 0 && !sec) {
      const best = bestOf(last).e1;
      if (changed && best > 0) {
        const w = rnd(best / (1 + (t.lo + t.rir) / 30));
        Object.assign(out, { w, reps: t.lo, status: w > topW ? "up" : w < topW ? "down" : "keep", why: `Cambió el rango a ${t.lo}-${t.hi}: carga calculada con tu 1RM estimado (${fkg(Math.round(best))}).` });
      } else if (miss || hard) {
        let w = rnd(topW * 0.95);
        if (w >= topW) w = Math.max(0, Math.ceil(topW / step) * step - step);
        Object.assign(out, { w, reps: t.lo, status: "down", why: miss ? `La última vez no llegaste a ${t.lo} reps: bajá a ${fkg(w)} y consolidá.` : `La última vez quedaste sin reservas: bajá a ${fkg(w)} para entrenar con RIR ${t.rir}.` });
      } else if (allTop) {
        const w = rnd(topW + Math.max(step, e.inc || 0) * (easy ? 2 : 1));
        Object.assign(out, { w, reps: t.lo, status: "up", why: `Completaste ${t.hi} reps en todas las series${easy ? " con margen" : ""}: subí a ${fkg(w)}.` });
      } else {
        const r = clamp(minR + 1, t.lo, t.hi);
        const w = Math.max(step, Math.ceil(topW / step - 0.5) * step); // si quedó en el medio (ej. 22,5), redondea para abajo
        Object.assign(out, { w, reps: r, status: "keep", why: `Mantené ${fkg(w)} y buscá ${r} reps o más en cada serie hasta llegar a ${t.hi}.` });
        if (easy) out.notes.push("Te sobraron reservas: acercate más al RIR objetivo.");
      }
    } else if (allTop && e.inc > 0 && !sec) {
      const w = Math.max(step, rnd(e.inc));
      Object.assign(out, { w, reps: t.lo, status: "up", why: `Llegaste a ${t.hi} reps en todas las series: sumá ${fkg(w)} de lastre.` });
    } else if (allTop) {
      Object.assign(out, { w: 0, reps: t.hi, status: "up", why: sec ? `Sostuviste ${t.hi} s en todas: probá una variante más difícil.` : "Dominás el rango: hacé la bajada más lenta, una pausa abajo o una variante más difícil." });
    } else if (miss) {
      Object.assign(out, { w: 0, reps: t.lo, status: "keep", why: `Apuntá a ${t.lo} ${u} por serie; si no llegás, usá una variante más fácil.` });
    } else {
      const r = clamp(minR + (sec ? 5 : 1), t.lo, t.hi);
      Object.assign(out, { w: 0, reps: r, status: "up", why: sec ? `Sumá 5 s por serie: apuntá a ${r} s.` : `Sumá 1 rep por serie: apuntá a ${r}.` });
    }
  }
  if (t.load && t.load < 1) {
    if (out.w > 0) out.w = Math.max(step, Math.floor((out.w * t.load) / step) * step);
    out.status = "deload";
    out.why = `Semana de descarga: ${t.sets} ${t.sets === 1 ? "serie" : "series"} con menos carga para recuperar.`;
  }
  if (ctx.ready != null && ctx.ready < 50) {
    out.sets = Math.max(1, out.sets - 1);
    out.rir = Math.min(5, out.rir + 1);
    out.notes.push(`Preparación baja (${ctx.ready}): una serie menos y 1 rep más en reserva.`);
  }
  const sore = ctx.sore || {}, sm = e.m.filter(m => (sore[m] || 0) >= 2);
  if (sm.length) out.notes.push(`Tenés ${sm.map(m => MN[m].toLowerCase()).join(" y ")} con molestias: calentá bien y priorizá la técnica.`);
  const lim = ctx.limits || {};
  for (const a of e.st) if (lim[a]) out.notes.push(lim[a] === "leve" ? `Cuidá tu ${AREA_N[a].toLowerCase()}: si aparece dolor, cambiá por una alternativa.` : `Tenés una limitación ${lim[a]} en ${AREA_N[a].toLowerCase()}: mejor usá una alternativa.`);
  const pain = ctx.pain || {};
  for (const a of e.st) if ((pain[a] || 0) >= 2) out.notes.push(`Hoy anotaste dolor en ${AREA_N[a].toLowerCase()}: considerá una alternativa.`);
  if (isStalled(hist)) { out.stalled = true; out.notes.push("Llevás 3 sesiones sin mejorar: probá otro rango de reps o rotá a una alternativa."); }
  return out;
}

export function ctxFor(data, date) {
  const r = data.rec[date];
  return { ready: readiness(r), sore: r?.sore || {}, pain: r?.pain || {}, limits: limMap(data.profile) };
}
export function makeEx(data, item, wi, dayIdx, ctx, date, excludeId) {
  const t = applyWeek(item, wi, dayIdx);
  const hist = history(data.sessions, item.ex, date, excludeId);
  const rec = recommend(item.ex, t, { ...ctx, hist });
  const sets = Array.from({ length: rec.sets }, () => ({ w: rec.w, r: null, rpe: null, rir: null, done: false }));
  return {
    uid: uid(), ex: item.ex, sets,
    target: { sets: rec.sets, lo: t.lo, hi: t.hi, rir: rec.rir, rest: rec.rest, w: rec.w, reps: rec.reps, status: rec.status, why: rec.why, notes: rec.notes, focus: t.focus, last: rec.last ? lastStr(rec.last, EX[item.ex]?.unit) : "", lastDate: rec.last?.date || null }
  };
}
export function buildSession(data, day, date) {
  const plan = data.plan, wi = weekInfo(plan, date);
  const dayIdx = Math.max(0, (plan?.days || []).findIndex(d => d.id === day?.id));
  const ctx = ctxFor(data, date);
  return {
    id: uid(), date, dayId: day?.id || null, name: day?.n || "Sesión libre", start: Date.now(), status: "active",
    week: wi ? { i: wi.i, W: wi.W, name: wi.name, deload: wi.deload } : null,
    readiness: ctx.ready,
    ex: (day?.items || []).map(it => makeEx(data, it, wi, dayIdx, ctx, date))
  };
}

// ---------- recuperación ----------
export function readiness(r) {
  if (!r) return null;
  const v = (x, d) => num(x) ?? d;
  const sleep = clamp((v(r.sleep, 7) - 4) / 4, 0, 1);
  const q = (v(r.quality, 3) - 1) / 4;
  const f = 1 - (v(r.fatigue, 5) - 1) / 9;
  const soreSum = sum(Object.values(r.sore || {}).map(x => num(x) || 0)) + 1.5 * sum(Object.values(r.pain || {}).map(x => num(x) || 0));
  const so = 1 - Math.min(1, soreSum / 10);
  const st = 1 - (v(r.stress, 3) - 1) / 4;
  return Math.round(100 * (0.25 * sleep + 0.15 * q + 0.3 * f + 0.2 * so + 0.1 * st));
}
export function readyInfo(v) {
  if (v == null) return { k: "none", t: "Sin check-in", d: "Hacé el check-in de recuperación para ajustar el entrenamiento de hoy." };
  if (v >= 75) return { k: "good", t: "Listo para todo", d: "Buen día para buscar récords." };
  if (v >= 50) return { k: "ok", t: "Entrená normal", d: "Seguí el plan y prestá atención a las señales del cuerpo." };
  return { k: "low", t: "Día suave", d: "Hacé una serie menos por ejercicio y dejá más reps en reserva." };
}

// ---------- volumen y rendimiento por músculo ----------
export function muscleSets(sessions, from, to) {
  const m = Object.fromEntries(MUSCLES.map(x => [x.id, 0]));
  for (const s of sessions) {
    if (s.status !== "done" || s.date < from || s.date > to) continue;
    for (const ex of s.ex || []) {
      const e = EX[ex.ex];
      if (!e) continue;
      const n = doneSets(ex).filter(isEffective).length;
      if (!n) continue;
      for (const id of e.m) m[id] += n;
      for (const id of e.s) m[id] += n * 0.5;
    }
  }
  return m;
}
const SMALL = { antebrazos: 0.45, lumbar: 0.45, core: 0.6, gemelos: 0.7 };
export function volTarget(p, m) {
  const g = GOALCFG[p?.goal] || GOALCFG.hipertrofia, [a, b] = g.vol[levelIdx(p)], k = SMALL[m] || 1;
  return [Math.round(a * k), Math.round(b * k)];
}
export function volumeAdvice(v, [a, b]) {
  if (v < a) return { k: "low", t: `Sumá ${Math.ceil(a - v)} ${Math.ceil(a - v) === 1 ? "serie" : "series"}` };
  if (v > b) return { k: "high", t: `Bajá ${Math.ceil(v - b)} ${Math.ceil(v - b) === 1 ? "serie" : "series"}` };
  return { k: "ok", t: "En rango" };
}
function bestIn(sessions, exId, from, to) {
  let best = 0, bw = false;
  for (const h of history(sessions, exId, to)) {
    if (h.date < from) continue;
    const b = bestOf(h);
    if (b.e1 > 0) best = Math.max(best, b.e1); else { bw = true; best = Math.max(best, b.reps); }
  }
  return { best, bw };
}
export function exTrend(sessions, exId, to) {
  const cur = bestIn(sessions, exId, addDays(to, -27), to), prev = bestIn(sessions, exId, addDays(to, -55), addDays(to, -28));
  return { cur: cur.best, prev: prev.best, bw: cur.bw, d: cur.best > 0 && prev.best > 0 ? (cur.best / prev.best - 1) * 100 : null };
}
export function musclePerf(sessions, from, to) {
  const per = {};
  const ids = new Set();
  for (const s of sessions) if (s.status === "done" && s.date >= from && s.date <= to) for (const ex of s.ex || []) ids.add(ex.ex);
  for (const id of ids) {
    const e = EX[id];
    if (!e) continue;
    const h = history(sessions, id, to).filter(x => x.date >= from);
    if (h.length < 2) continue;
    const v = x => { const b = bestOf(x); return b.e1 > 0 ? b.e1 : b.reps; };
    const a = v(h[0]), b = v(h[h.length - 1]);
    if (!(a > 0)) continue;
    for (const m of e.m) (per[m] = per[m] || []).push((b / a - 1) * 100);
  }
  const out = {};
  for (const m in per) out[m] = sum(per[m]) / per[m].length;
  return out;
}

// ---------- récords, experiencia y racha ----------
export function allPRs(sessions) {
  const best = {}, out = [];
  for (const s of sessions) {
    if (s.status !== "done") continue;
    const by = {};
    for (const ex of s.ex || []) (by[ex.ex] = by[ex.ex] || []).push(...doneSets(ex));
    for (const id in by) {
      let e1 = 0, e1s = null, rp = 0;
      for (const st of by[id]) {
        const w = num(st.w) || 0;
        if (w > 0) { const v = setE1(st); if (v > e1) { e1 = v; e1s = st; } }
        else rp = Math.max(rp, num(st.r) || 0);
      }
      const b = best[id] || (best[id] = { e1: 0, r: 0 });
      if (e1 > 0) {
        if (b.e1 > 0 && e1 > b.e1 + 0.05) out.push({ date: s.date, sid: s.id, ex: id, kind: "e1", v: e1, prev: b.e1, w: num(e1s.w), r: num(e1s.r) });
        b.e1 = Math.max(b.e1, e1);
      }
      if (rp > 0) {
        if (b.r > 0 && rp > b.r) out.push({ date: s.date, sid: s.id, ex: id, kind: "r", v: rp, prev: b.r, w: 0, r: rp });
        b.r = Math.max(b.r, rp);
      }
    }
  }
  return out;
}
// Mejor marca previa a una sesión (para detectar récords en vivo)
export function prevBest(sessions, exId, excludeId) {
  let e1 = 0, r = 0;
  for (const h of history(sessions, exId, null, excludeId)) { const b = bestOf(h); e1 = Math.max(e1, b.e1); r = Math.max(r, b.reps); }
  return { e1, r };
}
export const XP = { set: 10, session: 50, pr: 100, check: 15, round: 25, min: 2, rep: 0.5 };
export function xpOf(data, prs) {
  let xp = 0;
  for (const s of data.sessions) if (s.status === "done") xp += XP.session + XP.set * sessionStats(s).sets + XP.round * (s.box?.done || 0) + actXP(s.act) + absXP(s.abs);
  return xp + XP.pr * prs.length + XP.check * data.recList.length;
}
const TITLES = [[18, "Leyenda"], [12, "Campeón"], [8, "Veterano"], [5, "Atleta"], [3, "Aprendiz"], [1, "Novato"]];
export function levelOf(xp) {
  const n = Math.max(1, Math.floor((1 + Math.sqrt(1 + 0.032 * xp)) / 2));
  const cur = 125 * n * (n - 1), next = 125 * (n + 1) * n;
  return { n, cur, next, p: clamp((xp - cur) / (next - cur), 0, 1), title: TITLES.find(t => n >= t[0])[1] };
}
export function streak(sessions, t) {
  const weeks = new Set(sessions.filter(s => s.status === "done").map(s => mondayOf(s.date)));
  let w = mondayOf(t), n = 0;
  if (!weeks.has(w)) w = addDays(w, -7);
  while (weeks.has(w)) { n++; w = addDays(w, -7); }
  return n;
}

// ---------- series para gráficos ----------
export function weeklySeries(sessions, from, to) {
  const out = [];
  for (let w = mondayOf(from); w <= to; w = addDays(w, 7)) out.push({ wk: w, n: 0, vol: 0, sets: 0 });
  const idx = Object.fromEntries(out.map((x, i) => [x.wk, i]));
  for (const s of sessions) {
    if (s.status !== "done" || s.date < from || s.date > to) continue;
    const o = out[idx[mondayOf(s.date)]];
    if (!o) continue;
    const st = sessionStats(s);
    if (!s.of) o.n++; // el cierre es parte de la misma sesión
    o.vol += st.vol; o.sets += st.sets;
  }
  return out;
}
export function e1Series(sessions, exId, from, to) {
  const by = {};
  for (const h of history(sessions, exId, to)) {
    if (h.date < from) continue;
    const b = bestOf(h), v = b.e1 > 0 ? b.e1 : b.reps;
    if (!by[h.date] || v > by[h.date].v) by[h.date] = { date: h.date, v, bw: !(b.e1 > 0) };
  }
  return Object.values(by).sort((a, b) => (a.date < b.date ? -1 : 1));
}
export function dayCounts(sessions, from, to) {
  const m = {};
  for (const s of sessions) {
    if (s.status !== "done" || s.date < from || s.date > to) continue;
    const o = m[s.date] || (m[s.date] = { n: 0, sets: 0, names: [] });
    o.n++; o.sets += sessionStats(s).sets; o.names.push(s.name);
  }
  return m;
}

// ---------- datos de ejemplo (solo en memoria) ----------
function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const BASE1RM = { sentadilla: 125, "peso-muerto": 155, "peso-muerto-rumano": 120, "press-banca": 92, "press-militar": 57, "remo-barra": 88, "press-inclinado-mancuernas": 34, "press-hombro-mancuernas": 27, "remo-mancuerna": 42, "jalon-pecho": 82, "remo-polea": 84, prensa: 230, "hip-thrust": 145, "curl-femoral": 62, "extension-cuadriceps": 75, "elevaciones-laterales": 14, "face-pull": 32, "curl-barra": 46, "curl-mancuernas": 19, "curl-martillo": 21, "extension-triceps-polea": 42, "press-frances": 40, "extension-overhead": 30, pallof: 26, "aperturas-polea": 26, "elevacion-talones": 70, "kettlebell-swing": 40, "sentadilla-bulgara": 34, zancadas: 32, "sentadilla-goblet": 42, "press-pecho-maquina": 95 };
const BASEREPS = { dominadas: 7, fondos: 9, flexiones: 18, "remo-invertido": 10, "flexiones-pica": 8, "curl-nordico": 4, "puente-gluteo": 15, "sentadilla-libre": 20, "fondos-banco": 12, crunch: 15, "elevacion-piernas": 9, plancha: 40 };
export function demoData() {
  const R = mulberry(20241), t = today();
  const profile = {
    name: "Demo", bw: 78, level: "intermedio", years: 2, goal: "hipertrofia", days: 4, prefDays: [0, 1, 3, 4], minutes: 75,
    equip: EQUIP.map(e => e.id), limits: [{ area: "hombro", sev: "leve" }], limitNote: "Molesta un poco en el press por encima de la cabeza.", created: addDays(t, -60)
  };
  const plan = generatePlan(profile);
  plan.model = "ondulante"; plan.weeks = 5; plan.start = mondayOf(addDays(t, -56));
  const sessions = [];
  for (let wk = 0; wk < 9; wk++) {
    const mon = addDays(plan.start, wk * 7);
    plan.days.forEach((day, di) => {
      const date = addDays(mon, day.wd);
      if (date >= t || R() < 0.1) return;
      const wi = weekInfo(plan, date), dt = diffDays(date, plan.start);
      const st0 = pdate(date);
      st0.setHours(18, 20 + Math.floor(R() * 40), 0, 0);
      let clock = st0.getTime() + 6 * 60000;
      const s = { id: "demo-" + date + "-" + di, date, dayId: day.id, name: day.n, status: "done", start: st0.getTime(), week: { i: wi.i, W: wi.W, name: wi.name, deload: wi.deload }, ex: [] };
      for (const it of day.items) {
        const tg = applyWeek(it, wi, di), e = EX[it.ex], sets = [];
        const step = KG_STEP;
        const r0 = clamp(Math.round(tg.lo + R() * (tg.hi - tg.lo)), 1, 40);
        const rir0 = clamp(Math.round(tg.rir + (R() - 0.5) * 1.6), 0, 4);
        const one = (BASE1RM[it.ex] || 40) * (1 + 0.0026 * dt) * (0.985 + R() * 0.03);
        const w0 = BASEREPS[it.ex] != null ? 0 : Math.round(((one / (1 + (r0 + rir0) / 30)) * (tg.load || 1)) / step) * step;
        for (let k = 0; k < tg.sets; k++) {
          let r;
          if (BASEREPS[it.ex] != null) {
            r = Math.max(1, Math.round(BASEREPS[it.ex] * (1 + 0.005 * dt) - k * 0.8 + (R() - 0.5) * 2));
            if (e.unit === "s") r = Math.round(r / 5) * 5;
          } else r = Math.max(1, r0 - Math.floor(k * 0.6 + R() * 0.5));
          const rir = clamp(rir0 - (k > 1 ? 1 : 0), 0, 5);
          const rest = k ? Math.round(tg.rest * (0.85 + R() * 0.4)) : null;
          clock += (k ? rest * 1000 : 90000) + (e.unit === "s" ? r : r * 3) * 1000;
          sets.push({ w: w0, r, rir, rpe: 10 - rir, done: true, t: clock, rest });
        }
        s.ex.push({ uid: uid(), ex: it.ex, target: { sets: tg.sets, lo: tg.lo, hi: tg.hi, rir: tg.rir, rest: tg.rest, focus: tg.focus }, sets });
      }
      s.end = clock + 4 * 60000;
      s.srpe = clamp(Math.round(6 + R() * 3), 1, 10);
      s.notes = "";
      sessions.push(s);
    });
  }
  const rec = [];
  for (let i = 34; i >= 0; i--) {
    const date = addDays(t, -i), y = sessions.find(s => s.date === addDays(date, -1));
    const sleep = clamp(Math.round((6.2 + R() * 2.3) * 2) / 2, 4, 10);
    const quality = clamp(Math.round(2 + R() * 3), 1, 5);
    const fatigue = clamp(Math.round(3 + (y ? 2 : 0) + (R() - 0.5) * 3 - (sleep - 7)), 1, 10);
    const stress = clamp(Math.round(1 + R() * 3), 1, 5);
    const sore = {};
    if (y) { const ms = [...new Set(y.ex.flatMap(ex => EX[ex.ex].m))]; ms.slice(0, 3).forEach(m => { if (R() < 0.6) sore[m] = R() < 0.3 ? 2 : 1; }); }
    const pain = R() < 0.12 ? { hombro: 1 } : {};
    if (i > 0 && R() < 0.15) continue;
    rec.push({ date, sleep, quality, fatigue, stress, sore, pain, note: "" });
  }
  const rm = Object.fromEntries(rec.map(r => [r.date, r]));
  for (const s of sessions) s.readiness = readiness(rm[s.date]);
  return { profile, plan, sessions, rec };
}

// ---------- actividades por tu cuenta (correr, bici, boxeo sin el timer) ----------
// MET del Compendio de Actividades Físicas. Con la distancia, correr y caminar usan las fórmulas del ACSM
// y la bici, la tabla por velocidad del Compendio; si no, el MET típico por la intensidad que elegiste.
export const ACTS = [
  { id: "correr", n: "Correr", met: 9, a: "run", km: 1 },
  { id: "caminar", n: "Caminar", met: 4.3, a: "walk", km: 1 },
  { id: "bici", n: "Bicicleta", met: 7, a: "bike", km: 1 },
  { id: "sombra", n: "Sombra", met: 5, a: "shadow", box: 1 },
  { id: "bolsa", n: "Bolsa", met: 5.5, a: "box", box: 1 },
  { id: "sparring", n: "Sparring", met: 7.8, a: "spar", box: 1 }
];
export const ACT_INT = [{ id: "suave", n: "Suave", f: 0.8, rpe: 3 }, { id: "media", n: "Moderada", f: 1, rpe: 5 }, { id: "fuerte", n: "Fuerte", f: 1.25, rpe: 8 }];
export const actOf = id => ACTS.find(a => a.id === id) || ACTS[0];
export const actIntOf = id => ACT_INT.find(x => x.id === id) || ACT_INT[1];
export const ACT_LIM = { min: [1, 600], km: [0.1, 300] };
// Velocidad en m/min si la distancia y el tiempo son creíbles para esa actividad.
export function actSpeed(a) {
  const t = actOf(a?.type), min = num(a?.min), km = num(a?.km);
  if (!t.km || !(min > 0) || !(km > 0)) return null;
  const v = (km * 1000) / min, [lo, hi] = t.id === "correr" ? [90, 450] : t.id === "caminar" ? [30, 160] : [100, 800];
  return v >= lo && v <= hi ? v : null;
}
export function actMet(a) {
  const t = actOf(a?.type), v = actSpeed(a);
  if (v != null) {
    if (t.id === "correr") return (0.2 * v + 3.5) / 3.5;
    if (t.id === "caminar") return (0.1 * v + 3.5) / 3.5;
    const kmh = v * 0.06;
    return kmh < 16 ? 4 : kmh < 19 ? 6.8 : kmh < 22.5 ? 8 : kmh < 25.5 ? 10 : 12;
  }
  return t.met * actIntOf(a?.int).f;
}
export const actKcal = (a, kg) => Math.round((actMet(a) * (kg || 70) * (num(a?.min) || 0) * 1.05) / 60);
// Cierre de cada sesión de la rutina: abdominales y boxeo. Lo pendiente queda en la sesión, en post: { n, skip },
// y lo hecho se guarda como sesión aparte (kind "abs" o "box") con of: id de la sesión que cierra.
export const POST = { abs: 100, box: { rounds: 4, round: 180, rest: 60 } };
export const ABS = { met: 3.8, sec: 3, rpe: 6 }; // MET de calistenia moderada y segundos por repetición
export const absKcal = (reps, kg) => Math.round((ABS.met * (kg || 70) * reps * ABS.sec * 1.05) / 3600);
export const absXP = a => (a ? Math.round(XP.rep * clamp(num(a.reps) || 0, 0, 1000)) : 0);
export const actXP = a => (a ? XP.min * Math.round(clamp(num(a.min) || 0, 0, 300)) : 0);
