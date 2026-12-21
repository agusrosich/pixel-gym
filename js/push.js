// Pixel Gym: notificaciones push (Web Push con claves VAPID propias, sin servidor).
// El celular se suscribe y genera un "código de avisos". Ese código se guarda como secreto
// en GitHub y el workflow .github/workflows/avisos.yml manda los avisos a la hora elegida.
import { EX } from "./data.js";
import { schedule as fastSchedule } from "./fast.js";

const KEY = "pixelgym.push";
const DEF = { train: 1080, recOn: false, rec: 540, fastOn: false, keys: null, code: "", codeFor: "" };

export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const permission = () => ("Notification" in window ? Notification.permission : "unsupported");

export function settings() {
  try { return { ...DEF, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch { return { ...DEF }; }
}
export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin almacenamiento */ }
}

// ---------- base64url ----------
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));

// Claves VAPID generadas en el propio celular (P-256). La privada solo viaja dentro del código.
let keysP = null;
function vapidKeys() {
  const k = settings().keys;
  if (k?.pub && k?.priv) return Promise.resolve(k);
  return (keysP ||= (async () => {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
    const keys = { pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)), priv: (await crypto.subtle.exportKey("jwk", kp.privateKey)).d };
    saveSettings({ ...settings(), keys });
    return keys;
  })().finally(() => { keysP = null; }));
}
// Prepara las claves antes del toque, así el permiso y la suscripción salen enseguida.
export const prepare = () => (supported() && window.isSecureContext ? vapidKeys().catch(() => null) : null);

// ---------- agenda ----------
const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const timeLabel = hm;
// fast: configuración del ayuno; solo entra en el código si se activaron sus avisos (así no cambia el de quien no ayuna).
export function scheduleOf(plan, s, from, fast) {
  const days = (plan?.days || []).map(d => ({ wd: d.wd, n: d.n, ex: (d.items || []).slice(0, 3).map(it => EX[it.ex]?.n || it.ex), k: (d.items || []).length }));
  const out = { train: s.train, rec: s.recOn ? s.rec : null, days, from: from || null };
  if (s.fastOn && fast?.cfg?.ok) out.fast = fastSchedule(fast.cfg);
  return out;
}
export const schedKey = (plan, s, from, fast) => JSON.stringify(scheduleOf(plan, s, from, fast));

// Pide permiso, suscribe este dispositivo y arma el código para GitHub.
// Llamar desde un toque del usuario (iOS lo exige para pedir permiso).
export async function subscribe(plan, from, fast) {
  if (!supported()) throw new Error("unsupported");
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") throw new Error(perm === "denied" ? "denied" : "dismissed");
  const keys = await vapidKeys();
  const s = settings();
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const k = sub.options?.applicationServerKey;
    if (!k || b64u(k) !== keys.pub) { await sub.unsubscribe(); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64u(keys.pub) });
  const site = new URL("./", location.href).href;
  const cfg = {
    v: 1, site, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    vapid: { pub: keys.pub, priv: keys.priv }, sub: sub.toJSON(), ...scheduleOf(plan, s, from, fast)
  };
  s.code = JSON.stringify(cfg);
  s.codeFor = schedKey(plan, s, from, fast);
  saveSettings(s);
  return s.code;
}

// Aviso local (sin pasar por GitHub) para comprobar que el celular los muestra.
export async function testNotify() {
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification("Pixel Gym", { body: "Así se ven tus avisos. Los de verdad los manda GitHub a la hora que elegiste.", icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "pg-prueba", data: { url: "./#perfil" } });
}

// Aviso local inmediato (por ejemplo, del ayuno mientras la app está abierta en segundo plano).
export async function localNotify(title, body, tag, url) {
  if (!supported() || permission() !== "granted") return false;
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification(title, { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag, renotify: true, data: { url } });
  return true;
}

// Desactivar: borra la suscripción de este dispositivo (el secreto de GitHub deja de servir).
export async function unsubscribe() {
  const s = settings();
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch { /* nada */ }
  s.code = ""; s.codeFor = "";
  saveSettings(s);
}
