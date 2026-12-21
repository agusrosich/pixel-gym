// Pixel Gym: guardado. En la versión instalable los datos quedan en este dispositivo (localStorage).
import { sortSessions, demoData } from "./logic.js";
import { demoFast } from "./fast.js";

const use = n => (window.claude?.use ? window.claude.use(n) : Promise.resolve(null));
const LSK = "pixelgym.v1";
const emptyData = () => ({ profile: null, plan: null, fast: null, sessions: new Map(), rec: new Map() });

export const S = {
  mode: "loading",       // loading | db | local
  why: "",               // por qué estamos en modo local
  ready: false,          // hay datos confirmados para mostrar
  slow: false,           // la cuenta tarda en responder
  canSkip: false,        // ofrecer "seguir en modo local" mientras carga
  demoOn: false,
  status: { k: "load", t: "Cargando…" },
  importable: null,      // datos de este navegador que se pueden pasar a la cuenta
  real: emptyData(),
  demo: null,
  onChange: () => {},
  onToast: () => {}
};

let db = null, uidv = null, unsubs = [], slowTimer = 0, skipTimer = 0, fallbackTimer = 0, gen = 0;
const confirmed = { profile: false, plan: false, fast: false, ses: false, rec: false };
const pend = new Map();
let viewCache = null;

// ---------- utilidades ----------
const clean = v => JSON.parse(JSON.stringify(v ?? null));
function stable(v) {
  if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}";
  return JSON.stringify(v ?? null);
}
const same = (a, b) => stable(a) === stable(b);
const month = d => String(d).slice(0, 7);
const cur = () => (S.demoOn ? S.demo : S.real);

function changed() { viewCache = null; S.onChange(); }
function setStatus(k, t) { S.status = { k, t }; S.onChange("status"); }
function statusIdle() {
  if (S.demoOn) return setStatus("demo", "Demo: no se guarda");
  if (S.mode === "local") return setStatus("ok", "Guardado");
  if (S.mode === "db") {
    for (const p of pend.values()) if (p.dirty || p.inflight) return setStatus("saving", "Guardando…");
    return setStatus("ok", "Guardado");
  }
}

// ---------- vista de datos para la app ----------
export function data() {
  if (viewCache) return viewCache;
  const d = cur();
  const sessions = sortSessions([...d.sessions.values()]);
  const recList = [...d.rec.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  const rec = Object.fromEntries(recList.map(r => [r.date, r]));
  viewCache = { profile: d.profile, plan: d.plan, fast: d.fast, sessions, rec, recList, demo: S.demoOn };
  return viewCache;
}

// ---------- modo local (localStorage) ----------
function readLocal() { try { const raw = localStorage.getItem(LSK); return raw ? JSON.parse(raw) : null; } catch { return null; } }
function serialize(d, extra = {}) {
  return { v: 1, profile: d.profile, plan: d.plan, fast: d.fast, sessions: [...d.sessions.values()], rec: [...d.rec.values()], savedAt: Date.now(), ...extra };
}
function fromSerialized(o) {
  const d = emptyData();
  if (!o) return d;
  d.profile = o.profile || null; d.plan = o.plan || null; d.fast = o.fast || null;
  for (const s of o.sessions || []) if (s && s.id && s.date) d.sessions.set(s.id, s);
  for (const r of o.rec || []) if (r && r.date) d.rec.set(r.date, r);
  return d;
}
let lsTimer = 0;
function writeLocal(obj) {
  try { localStorage.setItem(LSK, JSON.stringify(obj)); return true; } catch { return false; }
}
function saveLocalSoon() {
  clearTimeout(lsTimer);
  setStatus("saving", "Guardando…");
  lsTimer = setTimeout(() => {
    const prev = readLocal();
    if (writeLocal(serialize(S.real, { syncedAt: prev?.syncedAt || 0 }))) statusIdle();
    else { setStatus("err", "No se pudo guardar"); S.onToast("Este navegador no permite guardar datos: lo que registres se pierde al cerrar."); }
  }, 300);
}
function startLocal(why) {
  gen++;
  clearTimeout(slowTimer); clearTimeout(skipTimer); clearTimeout(fallbackTimer);
  for (const u of unsubs) { try { u(); } catch { /* nada */ } }
  unsubs = [];
  const had = S.mode === "db" && S.ready;
  S.mode = "local"; S.why = why; S.ready = true; S.slow = false; S.canSkip = false;
  const local = fromSerialized(readLocal());
  if (had) {
    // La cuenta dejó de responder: conservamos lo que había en pantalla y lo mezclamos con lo local
    mergeData(local, serialize(S.real));
    S.real = local;
    writeLocal(serialize(S.real, { syncedAt: readLocal()?.syncedAt || 0 }));
  } else S.real = local;
  pend.clear();
  statusIdle();
  changed();
}

// ---------- mezcla (gana lo más nuevo) ----------
function mergeData(dst, src) {
  const out = { profile: false, plan: false, fast: false, ses: new Set(), rec: new Set() };
  if (!src) return out;
  const newer = (a, b) => !b || (a?.upd || 0) > (b?.upd || 0);
  if (src.profile && newer(src.profile, dst.profile)) { dst.profile = src.profile; out.profile = true; }
  if (src.plan && newer(src.plan, dst.plan)) { dst.plan = src.plan; out.plan = true; }
  if (src.fast && newer(src.fast, dst.fast)) { dst.fast = src.fast; out.fast = true; }
  for (const s of src.sessions || []) if (s?.id && s.date && newer(s, dst.sessions.get(s.id))) { dst.sessions.set(s.id, s); out.ses.add(month(s.date)); }
  for (const r of src.rec || []) if (r?.date && newer(r, dst.rec.get(r.date))) { dst.rec.set(r.date, r); out.rec.add(month(r.date)); }
  return out;
}
function localPending() {
  const o = readLocal();
  if (!o) return null;
  const since = o.syncedAt || 0;
  const ses = (o.sessions || []).filter(s => (s.upd || 1) > since).length;
  const rec = (o.rec || []).filter(r => (r.upd || 1) > since).length;
  const prof = (o.profile && (o.profile.upd || 1) > since) || (o.fast && (o.fast.upd || 1) > since) ? 1 : 0;
  return ses + rec + prof ? { ses, rec, prof } : null;
}
export function importLocal() {
  const o = readLocal();
  if (!o || S.mode !== "db") return;
  const m = mergeData(S.real, o);
  if (m.profile) persist("profile");
  if (m.plan) persist("plan");
  if (m.fast) persist("fast");
  for (const k of m.ses) persist("ses", k);
  for (const k of m.rec) persist("rec", k);
  o.syncedAt = Date.now();
  writeLocal(o);
  S.importable = null;
  changed();
  S.onToast("Listo: pasamos los datos de este navegador a tu cuenta.");
}
export function dismissImport() {
  const o = readLocal();
  if (o) { o.syncedAt = Date.now(); writeLocal(o); }
  S.importable = null;
  changed();
}

// ---------- cuenta (db) ----------
const P = {
  profile: () => `data/users/${uidv}/profile`,
  plan: () => `data/users/${uidv}/plan`,
  fast: () => `data/users/${uidv}/fast`,
  ses: () => `data/users/${uidv}/lists/sessions`,
  rec: () => `data/users/${uidv}/lists/recovery`
};
const allConfirmed = () => confirmed.profile && confirmed.plan && confirmed.fast && confirmed.ses && confirmed.rec;
const isPending = path => { const p = pend.get(path); return !!p && (p.dirty || p.inflight); };

function build(kind, m) {
  if (kind === "profile") return () => S.real.profile;
  if (kind === "plan") return () => S.real.plan;
  if (kind === "fast") return () => S.real.fast;
  if (kind === "ses") return () => {
    const items = {};
    for (const s of S.real.sessions.values()) if (month(s.date) === m) items[s.id] = s;
    return Object.keys(items).length ? { m, items } : null;
  };
  return () => {
    const days = {};
    for (const r of S.real.rec.values()) if (month(r.date) === m) days[r.date] = r;
    return Object.keys(days).length ? { m, days } : null;
  };
}
const DOCS = ["profile", "plan", "fast"];
function pathOf(kind, m) { return DOCS.includes(kind) ? P[kind]() : P[kind]() + "/" + m; }

function persist(kind, m) {
  if (S.demoOn) return;
  if (S.mode === "local") return saveLocalSoon();
  if (S.mode !== "db") return;
  const path = pathOf(kind, m);
  let p = pend.get(path);
  if (!p) { p = { timer: 0, inflight: false, dirty: false, tries: 0 }; pend.set(path, p); }
  p.build = build(kind, m); p.dirty = true;
  clearTimeout(p.timer);
  p.timer = setTimeout(() => flush(path), 450);
  setStatus("saving", "Guardando…");
}

async function flush(path) {
  const p = pend.get(path);
  if (!p || p.inflight || !p.dirty || S.mode !== "db" || !allConfirmed()) return;
  const myGen = gen;
  p.dirty = false; p.inflight = true;
  const body = p.build();
  try {
    if (body) await db.doc(path).set(clean(body));
    else await db.doc(path).delete();
    if (myGen !== gen) return;
    p.inflight = false; p.tries = 0;
  } catch (e) {
    if (myGen !== gen) return;
    p.inflight = false; p.dirty = true;
    const code = e?.code || "unavailable";
    if (code === "quota_exceeded") {
      p.dirty = false;
      setStatus("err", "No guardado");
      S.onToast("La base de datos de esta app está llena: no se pudo guardar el último cambio.");
      return;
    }
    if (code === "invalid_argument" || code === "transform_error") {
      if (body && JSON.stringify(body).length > 240000) {
        p.dirty = false;
        setStatus("err", "No guardado");
        S.onToast("Este mes tiene demasiados datos para guardarlos juntos.");
        return;
      }
      S.onToast("Tu cuenta no permite guardar en esta app: seguimos en modo local, en este navegador.");
      return startLocal("Tu acceso no permite guardar en la cuenta: los datos quedan en este navegador.");
    }
    if (code === "revoked" || code === "not_granted" || code === "capability_disabled" || code === "capability_removed") {
      S.onToast("Se perdió la conexión con tu cuenta: lo nuevo se guarda en este navegador.");
      return startLocal("Se perdió la conexión con tu cuenta: lo nuevo se guarda en este navegador.");
    }
    p.tries++;
    setStatus("err", "Sin conexión: reintentando");
    const wait = code === "unavailable" && p.tries === 1 ? 600 + Math.random() * 1400 : code === "resource_exhausted" ? 5000 : 10000;
    p.timer = setTimeout(() => flush(path), wait);
    return;
  }
  if (p.dirty) p.timer = setTimeout(() => flush(path), 60);
  else pend.delete(path);
  statusIdle();
}

function applyMonth(kind, m, body) {
  const d = S.real, map = kind === "ses" ? d.sessions : d.rec;
  const incoming = (kind === "ses" ? body?.items : body?.days) || {};
  const current = {};
  for (const [k, v] of map) if (month(v.date) === m) current[k] = v;
  if (same(current, incoming)) return false;
  for (const k in current) map.delete(k);
  for (const k in incoming) { const v = clean(incoming[k]); if (v && v.date) map.set(k, v); }
  return true;
}

function confirm(kind) {
  if (confirmed[kind]) return;
  confirmed[kind] = true;
  if (!allConfirmed()) return;
  clearTimeout(slowTimer); clearTimeout(skipTimer); clearTimeout(fallbackTimer);
  S.slow = false; S.canSkip = false; S.ready = true;
  S.importable = localPending();
  for (const path of pend.keys()) flush(path);
  statusIdle();
  changed();
}

function listenerError(e) {
  const code = e?.code || "unavailable";
  if (S.mode !== "db") return;
  if (!S.ready) {
    S.onToast("No pudimos leer tus datos de la cuenta: seguimos en modo local.");
    return startLocal("No pudimos leer tus datos de la cuenta: los datos quedan en este navegador.");
  }
  S.onToast(code === "revoked" ? "Se perdió la conexión con tu cuenta: lo nuevo se guarda en este navegador." : "Se cortó la sincronización con tu cuenta: lo nuevo se guarda en este navegador.");
  startLocal("Se perdió la conexión con tu cuenta: lo nuevo se guarda en este navegador.");
}

function subscribe() {
  const myGen = gen;
  const docListener = kind => snap => {
    if (myGen !== gen) return;
    let ch = false;
    if (!isPending(pathOf(kind))) {
      const val = snap.exists ? clean(snap.data()) : null;
      if (!same(val, S.real[kind])) { S.real[kind] = val; ch = true; }
    }
    if (!snap.metadata?.fromCache) confirm(kind);
    if (ch && S.ready) changed();
  };
  const colListener = kind => snap => {
    if (myGen !== gen) return;
    let ch = false;
    for (const c of snap.docChanges()) {
      const m = c.doc.id;
      if (isPending(pathOf(kind, m))) continue;
      ch = applyMonth(kind, m, c.type === "removed" ? null : c.doc.data()) || ch;
    }
    if (!snap.metadata?.fromCache) confirm(kind);
    if (ch && S.ready) changed();
  };
  try {
    unsubs.push(db.doc(P.profile()).onSnapshot(docListener("profile"), listenerError));
    unsubs.push(db.doc(P.plan()).onSnapshot(docListener("plan"), listenerError));
    unsubs.push(db.doc(P.fast()).onSnapshot(docListener("fast"), listenerError));
    unsubs.push(db.collection(P.ses()).onSnapshot(colListener("ses"), listenerError));
    unsubs.push(db.collection(P.rec()).onSnapshot(colListener("rec"), listenerError));
  } catch (e) {
    console.error(e);
    return startLocal("No pudimos conectar con tu cuenta: los datos quedan en este navegador.");
  }
  slowTimer = setTimeout(() => { if (myGen === gen && !S.ready) { S.slow = true; S.canSkip = true; changed(); } }, 10000);
}

export function skipToLocal() {
  startLocal("Elegiste usar la app sin cuenta: los datos quedan en este navegador.");
}

export async function init() {
  S.mode = "loading";
  setStatus("load", "Cargando…");
  const myGen = gen;
  skipTimer = setTimeout(() => { if (myGen === gen && !S.ready) { S.canSkip = true; changed(); } }, 6000);
  fallbackTimer = setTimeout(() => {
    if (myGen === gen && S.mode === "loading") startLocal("Tu cuenta no respondió: los datos quedan en este navegador.");
  }, 120000);
  let dbns = null, user = null, id = null, canWrite = null;
  try { [dbns, user] = await Promise.all([use("db"), use("user")]); } catch { dbns = null; }
  if (myGen !== gen) return; // ya pasamos a modo local
  if (dbns && user) {
    try { id = await user.id(); } catch { id = null; }
    try { canWrite = user.can ? await user.can("data.write") : null; } catch { canWrite = null; }
  }
  if (myGen !== gen) return;
  if (!dbns || !id) return startLocal("Tus datos se guardan en este dispositivo.");
  if (canWrite === false) return startLocal("Tu acceso es de solo lectura: los datos se guardan en este navegador.");
  db = dbns; uidv = id;
  S.mode = "db";
  clearTimeout(fallbackTimer);
  subscribe();
}

// ---------- cambios desde la app ----------
const stamp = o => ({ ...clean(o), upd: Date.now() });
export function saveProfile(p) { cur().profile = stamp(p); persist("profile"); changed(); }
export function savePlan(plan) { cur().plan = stamp(plan); persist("plan"); changed(); }
export function saveFast(f) { cur().fast = stamp(f); persist("fast"); changed(); }
export function saveSession(s) { const v = stamp(s); cur().sessions.set(v.id, v); persist("ses", month(v.date)); changed(); return v; }
export function deleteSession(id) {
  const s = cur().sessions.get(id);
  if (!s) return;
  cur().sessions.delete(id);
  persist("ses", month(s.date));
  changed();
}
export function saveRec(r) { const v = stamp(r); cur().rec.set(v.date, v); persist("rec", month(v.date)); changed(); }
export function deleteRec(date) {
  if (!cur().rec.has(date)) return;
  cur().rec.delete(date);
  persist("rec", month(date));
  changed();
}
export function wipe() {
  if (S.demoOn) return exitDemo();
  const d = S.real;
  const ms = new Set([...d.sessions.values()].map(s => month(s.date)));
  const mr = new Set([...d.rec.values()].map(r => month(r.date)));
  S.real = emptyData();
  if (S.mode === "local") { try { localStorage.removeItem(LSK); } catch { /* nada */ } statusIdle(); }
  else if (S.mode === "db") {
    persist("profile"); persist("plan"); persist("fast");
    for (const m of ms) persist("ses", m);
    for (const m of mr) persist("rec", m);
  }
  changed();
}
export function exportJSON() { return JSON.stringify(serialize(cur()), null, 2); }

// Importar una copia de seguridad (por ejemplo, la de la versión de Claude). Se mezcla: gana lo más nuevo.
export function importBackup(o) {
  if (typeof o === "string") o = JSON.parse(o);
  if (!o || typeof o !== "object" || !(o.profile || o.plan || o.fast || Array.isArray(o.sessions) || Array.isArray(o.rec))) throw new Error("formato");
  if (S.demoOn) exitDemo();
  const m = mergeData(S.real, o);
  if (m.profile) persist("profile");
  if (m.plan) persist("plan");
  if (m.fast) persist("fast");
  for (const k of m.ses) persist("ses", k);
  for (const k of m.rec) persist("rec", k);
  changed();
  const n = k => (o[k] || []).length;
  return { profile: m.profile, plan: m.plan, ses: n("sessions"), rec: n("rec") };
}

// ---------- demo ----------
export function enterDemo() {
  const d = demoData(), x = emptyData();
  x.profile = d.profile; x.plan = d.plan; x.fast = demoFast(d.profile);
  for (const s of d.sessions) x.sessions.set(s.id, s);
  for (const r of d.rec) x.rec.set(r.date, r);
  S.demo = x; S.demoOn = true;
  statusIdle(); changed();
}
export function exitDemo() { S.demoOn = false; S.demo = null; statusIdle(); changed(); }
