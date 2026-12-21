// Pixel Gym: manda los avisos push. Lo ejecuta .github/workflows/avisos.yml cada media hora.
// Lee el secreto PUSH_CONFIG (el "código de avisos" que genera la app en Perfil → Notificaciones).
import * as webpush from "web-push";
import fs from "node:fs";
import path from "node:path";

const WINDOW = 120;                 // minutos de margen por si GitHub demora la ejecución
const STATE = process.env.STATE_FILE || ".avisos/enviados.json";
const PRUEBA = process.env.PRUEBA === "true";
const DRY = process.env.DRY_RUN === "1"; // para probar sin mandar nada
const NOW = process.env.NOW ? new Date(process.env.NOW) : new Date();
const WDS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]; // 0 = lunes, como en la app

const output = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const fail = msg => { console.error("::error::" + msg); process.exit(1); };

// ---------- configuración ----------
const raw = (process.env.PUSH_CONFIG || "").trim();
if (!raw) {
  console.log("Todavía no cargaste el secreto PUSH_CONFIG: en la app abrí Perfil → Notificaciones, tocá «Activar avisos» y pegá el código en Settings → Secrets and variables → Actions.");
  process.exit(0);
}
let cfg;
try { cfg = JSON.parse(raw); } catch { fail("PUSH_CONFIG no es un código válido: copialo de nuevo desde Perfil → Notificaciones (completo, sin cortes)."); }
if (!cfg?.vapid?.pub || !cfg?.vapid?.priv || !cfg?.sub?.endpoint || !cfg?.sub?.keys?.p256dh || !cfg?.sub?.keys?.auth) fail("Al código le faltan datos: generá uno nuevo en la app y reemplazá el secreto PUSH_CONFIG.");
const tz = cfg.tz || "UTC";

// ---------- hora local ----------
function local(date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(date).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute, wd: WDS.indexOf(p.weekday) };
}
function prevDay(d) {
  const t = new Date(d + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() - 1);
  return { date: t.toISOString().slice(0, 10), wd: (t.getUTCDay() + 6) % 7 };
}
const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const listY = a => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1]);

// ---------- qué toca mandar ----------
const now = local(NOW);
const y = prevDay(now.date);
const candidates = [{ date: now.date, wd: now.wd, ago: 0 }, { date: y.date, wd: y.wd, ago: 1440 }];

function trainMsg(wd) {
  const days = (cfg.days || []).filter(d => d.wd === wd);
  if (!days.length) return null;
  const names = days.map(d => d.n).filter(Boolean);
  const ex = days.flatMap(d => d.ex || []).slice(0, 3);
  const total = days.reduce((n, d) => n + (d.k || (d.ex || []).length), 0);
  const list = !ex.length ? "" : total > ex.length ? ex.join(", ") + " y más. " : listY(ex) + ". ";
  return {
    title: `Hoy toca: ${names.join(" + ") || "entrenamiento"}`,
    body: `${list}Abrí Pixel Gym y arrancá la sesión.`,
    url: "./#entrenamiento", tag: "pg-entreno"
  };
}
const hs = h => (h === 1 ? "1 hora" : `${h} horas`);
const fastMsg = {
  abre: f => ({ title: "Se abre tu ventana de comida", body: `Completaste ${hs(f.h)} de ayuno: ya podés comer. Tenés ${hs(f.win)}. Tocá «Empecé a comer» en Pixel Gym.`, url: "./#ayuno", tag: "pg-ayuno" }),
  cierra: f => ({ title: "Se cierra tu ventana de comida", body: `Es hora de dejar de comer: empieza tu ayuno de ${hs(f.h)}. Agua, café o té sin azúcar están permitidos.`, url: "./#ayuno", tag: "pg-ayuno" }),
  quema: () => ({ title: "Entraste en quema de grasa", body: "Llevás 12 horas de ayuno: tu cuerpo empieza a usar cada vez más grasa como energía. ¡Seguí así y tomá agua!", url: "./#ayuno", tag: "pg-quema" })
};
const recMsg = () => ({ title: "Check-in de recuperación", body: "¿Cómo dormiste y cómo llegás hoy? Anotalo en 30 segundos y ajustamos tu entrenamiento.", url: "./#recuperacion", tag: "pg-checkin" });

let state = { sent: {} };
try { state = JSON.parse(fs.readFileSync(STATE, "utf8")); if (!state.sent) state.sent = {}; } catch { /* primera vez */ }

const due = [];
if (PRUEBA) due.push({ id: null, msg: { title: "Pixel Gym", body: "¡Los avisos funcionan! Te vamos a avisar los días de entrenamiento.", url: "./#perfil", tag: "pg-prueba" } });
else {
  for (const c of candidates) {
    const check = (kind, target, make) => {
      if (target == null) return;
      const elapsed = now.min + c.ago - target;
      const id = `${c.date}:${kind}`;
      if (elapsed < 0 || elapsed >= WINDOW || state.sent[id]) return;
      const msg = make();
      if (msg) due.push({ id, msg });
    };
    const f = cfg.fast;
    if (f) {
      check("ayuno-abre", f.open, () => fastMsg.abre(f));
      check("ayuno-cierra", f.close, () => fastMsg.cierra(f));
      check("ayuno-quema", f.burn, () => fastMsg.quema(f));
    }
    if (cfg.from && c.date < cfg.from) continue;
    check("entreno", cfg.train, () => trainMsg(c.wd));
    check("checkin", cfg.rec, recMsg);
  }
}

console.log(`Hora local (${tz}): ${now.date} ${hm(now.min)}. Entrenamiento a las ${cfg.train == null ? "—" : hm(cfg.train)}${cfg.rec == null ? "" : `, check-in a las ${hm(cfg.rec)}`}${cfg.fast ? `. Ayuno: comer de ${hm(cfg.fast.open)} a ${hm(cfg.fast.close)}` : ""}.`);
if (!due.length) { console.log("Nada para mandar en este momento."); process.exit(0); }

// ---------- envío ----------
const subject = /^https:\/\//.test(cfg.site || "") ? cfg.site : "mailto:avisos@pixel-gym.invalid";
webpush.setVapidDetails(subject, cfg.vapid.pub, cfg.vapid.priv);

let changed = false;
for (const d of due) {
  if (DRY) { console.log("[prueba en seco] Mandaría:", JSON.stringify(d.msg)); }
  else {
    try {
      const res = await webpush.sendNotification(cfg.sub, JSON.stringify(d.msg), { TTL: 3 * 3600, urgency: "high", topic: d.msg.tag.replace(/[^A-Za-z0-9_-]/g, "") });
      console.log(`Enviado: «${d.msg.title}» (respuesta ${res.statusCode}).`);
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) fail("El celular ya no acepta avisos con este código (la suscripción venció o se borró la app). Abrí Pixel Gym → Perfil → Notificaciones, generá un código nuevo y reemplazá el secreto PUSH_CONFIG.");
      if (e.statusCode === 403 || e.statusCode === 401) fail(`El servicio de avisos rechazó las claves (${e.statusCode}): generá un código nuevo en la app y reemplazá el secreto PUSH_CONFIG. Detalle: ${e.body || e.message}`);
      fail(`No se pudo mandar el aviso (${e.statusCode || "sin respuesta"}): ${e.body || e.message}`);
    }
  }
  if (d.id) { state.sent[d.id] = NOW.toISOString(); changed = true; }
}

if (changed) {
  const limit = new Date(NOW.getTime() - 10 * 864e5).toISOString().slice(0, 10);
  for (const k of Object.keys(state.sent)) if (k.slice(0, 10) < limit) delete state.sent[k];
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
  output("sent", "true");
}
