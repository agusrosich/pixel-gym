// Pixel Gym: interfaz (vistas, acciones y animaciones)
import { EX, EXERCISES, MUSCLES, MN, EQUIP, EQ_N, EQ_PRESETS, AREAS, AREA_N, SEVERITY, GOALS, GOAL_N, LEVELS, LEVEL_N, MODELS, WEEKDAYS, WD, MONTHS } from "./data.js";
import * as L from "./logic.js";
import * as ST from "./store.js";
import { S } from "./store.js";
import { iconURL, animate, mountFigure, mountDial, drawBody, bodyHit, makeHero, reduced } from "./pixel.js";
import * as F from "./fast.js";
import * as BX from "./boxing.js";
import * as PU from "./push.js";
import { $, $$, esc, toast, showTip, hideTip, openModal, closeModal, modalOpen, setupModal, lineChart, colChart, sweepCharts } from "./ui.js";

{
  // ---------- constantes ----------
  const VIEWS = ["perfil", "planificacion", "entrenamiento", "ejercicios", "progresion", "recuperacion", "ayuno", "boxeo", "estadisticas"];
  const VN = { perfil: "Perfil", planificacion: "Planificación", entrenamiento: "Entrenamiento", ejercicios: "Ejercicios", progresion: "Progresión", recuperacion: "Recuperación", ayuno: "Ayuno", boxeo: "Boxeo", estadisticas: "Estadísticas" };
  const STATUS_N = { up: "Subí", keep: "Mantené", down: "Bajá", deload: "Descarga", new: "Primera vez" };
  const STATUS_I = { up: "up", keep: "keep", down: "down", deload: "deload", new: "star" };
  const SORE_N = ["Sin molestia", "Leve", "Media", "Fuerte"];
  const PAIN_N = ["Sin dolor", "Leve", "Moderado", "Fuerte"];
  const Q_N = ["Muy mala", "Mala", "Normal", "Buena", "Excelente"];
  const STRESS_N = ["Muy bajo", "Bajo", "Medio", "Alto", "Muy alto"];
  const RAMP = ["#9c4636", "#e0583c", "#ff9a7e"];
  const RESTS = [30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300];
  const RANGES = [["4s", "4 semanas"], ["12s", "12 semanas"], ["6m", "6 meses"], ["todo", "Todo"]];
  const main = $("#main");

  const ui = {
    view: "entrenamiento", pdraft: null, recDate: null, rdraft: null, rdirty: false, qc: null,
    exQ: "", exM: "", exOwn: false, range: "12s", statEx: null, calM: null, calSel: null,
    openItem: null, histN: 15, histOpen: null, editId: null, sound: true, pick: null, fin: null, fdraft: null, fastN: 8
  };
  let after = [];

  // ---------- utilidades ----------
  const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const listY = a => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1]);
  const eqTxt = req => req.split("|").map(x => EQ_N[x] || x).join(" o ");
  const unitOf = e => (e?.unit === "s" ? "s" : "reps");
  const isBW = e => !!e && (!(e.inc > 0) || e.id === "dominadas" || e.id === "fondos");
  const fatN = v => (v <= 2 ? "Fresco" : v <= 4 ? "Bien" : v <= 6 ? "Moderada" : v <= 8 ? "Alta" : "Agotado");
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const ic = (n, cls = "ico", alt = "", sc = 2) => `<img class="${cls}" src="${iconURL(n, sc)}" alt="${esc(alt)}">`;
  const fig = (exId, cls = "thumb") => { const e = EX[exId]; return `<canvas class="fig ${cls}" data-fig="${e ? e.a : "idle"}" data-tool="${e ? e.tool : "none"}" width="64" height="56" aria-hidden="true"></canvas>`; };
  const statusIcon = s => ic(STATUS_I[s] || "keep", "ico st", STATUS_N[s] || "");
  const radioCard = (name, v, t, d, on) => `<label class="rcard"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"${on ? " checked" : ""}><span class="rc-t">${esc(t)}</span><span class="rc-d">${esc(d)}</span></label>`;
  const radioChip = (name, v, t, on, aria) => `<label class="chip"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"${on ? " checked" : ""}${aria ? ` aria-label="${esc(aria)}"` : ""}><span>${esc(t)}</span></label>`;
  const checkChip = (name, v, t, on, aria) => `<label class="chip"><input type="checkbox" name="${name}" id="${name}-${v}" value="${v}"${on ? " checked" : ""}${aria ? ` aria-label="${esc(aria)}"` : ""}><span>${esc(t)}</span></label>`;
  const meter = (label, p, val, cls, tipTxt) => `<div class="meter ${cls}"${tipTxt ? ` data-tip="${esc(tipTxt)}" tabindex="0"` : ""}><span class="ml">${esc(label)}</span><span class="mt"><span class="mfill" style="width:${Math.round(L.clamp(p, 0, 1) * 100)}%"></span></span><span class="mv">${esc(val)}</span></div>`;
  const sign = v => (v > 0 ? "+" : v < 0 ? "−" : "±") + L.fnum(Math.abs(v));
  const sleepOpts = v => { let h = ""; for (let x = 3; x <= 12; x += 0.5) h += `<option value="${x}"${x === v ? " selected" : ""}>${L.fnum(x)} h</option>`; return h; };
  const RPES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
  const rpeOpts = v => `<option value="">—</option>` + RPES.map(x => `<option value="${x}"${x === v ? " selected" : ""}>${L.fnum(x)}</option>`).join("");
  const rirOpts = v => `<option value="">—</option>` + [0, 1, 2, 3, 4, 5].map(x => `<option value="${x}"${x === v ? " selected" : ""}>${x === 5 ? "5+" : x}</option>`).join("");
  const tableTwin = (head, rows) => `<details class="twin"><summary>Ver tabla</summary><div class="scroll"><table class="tbl"><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;

  // ---------- estado derivado ----------
  const memo = new WeakMap();
  function stats(d) {
    let m = memo.get(d);
    if (m && m.t === L.today()) return m;
    const t = L.today(), prs = L.allPRs(d.sessions), xp = L.xpOf(d, prs);
    m = { t, prs, xp, lvl: L.levelOf(xp), active: d.sessions.find(s => s.status === "active") || null, ready: L.readiness(d.rec[t]), wi: L.weekInfo(d.plan, t), done: d.sessions.filter(s => s.status === "done"), streak: L.streak(d.sessions, t) };
    memo.set(d, m);
    return m;
  }
  function dayPlan(d, date) {
    const days = plannedOn(d.plan, date);
    const doneHere = d.sessions.filter(s => s.date === date && s.status === "done");
    return { days, doneHere, pending: days.filter(day => !doneHere.some(s => s.dayId === day.id)) };
  }
  function nextPlanned(d, from) {
    if (!d.plan) return null;
    for (let i = 0; i < 14; i++) { const date = L.addDays(from, i), dp = dayPlan(d, date); if (dp.pending.length) return { date, day: dp.pending[0] }; }
    return null;
  }
  const currentSession = d => (ui.editId ? d.sessions.find(x => x.id === ui.editId) : d.sessions.find(x => x.status === "active")) || null;
  function previewDay(d, day, date) {
    const wi = L.weekInfo(d.plan, date), di = Math.max(0, d.plan.days.findIndex(x => x.id === day.id)), ctx = L.ctxFor(d, date);
    return day.items.filter(it => EX[it.ex]).map(it => L.makeEx(d, it, wi, di, ctx, date));
  }

  // ---------- renderizado ----------
  let rq = 0, pendingRender = false, ptrDown = false;
  const isField = el => !!el && el.matches?.("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=date]), textarea");
  function schedule() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); }); }
  let routed = false;
  function render() {
    const a = document.activeElement;
    if (ptrDown || (a && main.contains(a) && isField(a))) { pendingRender = true; return; }
    pendingRender = false;
    const d = ST.data();
    if (S.ready && !routed) {
      routed = true;
      if (!VIEWS.includes(location.hash.slice(1))) ui.view = d.profile ? "entrenamiento" : "perfil";
    }
    paintStatus(); paintHUD(d); paintNav(d);
    after = [];
    if (!S.ready) { main.innerHTML = loadingView(); mountFigs(main); return; }
    const fid = a && a.id && main.contains(a) ? a.id : null;
    main.style.minHeight = main.offsetHeight + "px";
    try { main.innerHTML = banners(d) + VIEW[ui.view](d); }
    catch (e) { console.error(e); main.innerHTML = `<section class="panel"><h2>Algo salió mal</h2><p>No pudimos mostrar esta sección. Probá con otra.</p></section>`; }
    mountFigs(main);
    for (const f of after.splice(0)) { try { f(); } catch (e) { console.error(e); } }
    requestAnimationFrame(() => { main.style.minHeight = ""; });
    if (fid) { const el = document.getElementById(fid); if (el) el.focus({ preventScroll: true }); }
    sweepCharts();
  }
  function mountFigs(root) {
    root.querySelectorAll("canvas[data-fig]:not([data-on])").forEach(c => { c.dataset.on = "1"; mountFigure(c, c.dataset.fig, c.dataset.tool || "none"); });
  }
  document.addEventListener("pointerdown", () => { ptrDown = true; }, true);
  document.addEventListener("click", () => { ptrDown = false; }, true);
  document.addEventListener("pointerup", () => setTimeout(() => { ptrDown = false; if (pendingRender) schedule(); }, 350), true);
  document.addEventListener("pointercancel", () => { ptrDown = false; }, true);
  main.addEventListener("focusout", () => setTimeout(() => { if (pendingRender && !ptrDown) schedule(); }, 0));

  function loadingView() {
    return `<section class="panel loading"><canvas class="fig big" data-fig="idle" data-tool="none" width="64" height="56" aria-hidden="true"></canvas><p class="big">Cargando tu partida…</p>${S.slow ? `<p class="muted">Tus datos tardan en llegar. Puede ser la conexión: seguimos intentando.</p>` : ""}${S.canSkip ? `<button class="btn" data-act="skip-local">Usar sin cuenta, en este navegador</button>` : ""}</section>`;
  }
  function banners() {
    if (S.demoOn) return `<div class="banner demo" role="status">${ic("star")}<span>Estás viendo una demo con datos de ejemplo: nada se guarda.</span><button class="btn sm" data-act="demo-off">Salir de la demo</button></div>`;
    if (PU.isIOS() && !PU.standalone() && !localStorage.getItem("pixelgym.noinstall")) return `<div class="banner" role="status"><span>Instalá Pixel Gym en tu pantalla de inicio para usarla como app y recibir avisos.</span><button class="btn sm primary" data-act="install-help">Cómo instalarla</button><button class="btn sm ghost" data-act="install-no">Ahora no</button></div>`;
    if (S.importable && S.mode === "db") {
      const x = S.importable, parts = [x.ses ? plural(x.ses, "sesión", "sesiones") : "", x.rec ? plural(x.rec, "check-in", "check-ins") : "", x.prof ? "tu perfil" : ""].filter(Boolean);
      return `<div class="banner" role="status"><span>Encontramos datos guardados en este navegador (${esc(listY(parts))}).</span><button class="btn sm primary" data-act="import">Pasarlos a tu cuenta</button><button class="btn sm ghost" data-act="import-no">Ahora no</button></div>`;
    }
    return "";
  }
  function needProfile(title) {
    return `<h1 class="vt">${esc(title)}</h1><section class="panel empty-st"><canvas class="fig big" data-fig="idle" data-tool="none" width="64" height="56" aria-hidden="true"></canvas><div><h2>Primero creá tu personaje</h2><p>Con tu experiencia, objetivo, días disponibles, equipamiento y limitaciones armamos la rutina, el calendario y las recomendaciones.</p><div class="row wrap"><a class="btn primary" href="#perfil">Crear personaje</a><button class="btn" data-act="demo-on">Ver demo con datos de ejemplo</button></div></div></section>`;
  }

  // ---------- cabecera, HUD y héroe ----------
  function paintStatus() {
    const b = $("#status");
    if (!b) return;
    b.className = "status " + S.status.k;
    b.querySelector("span").textContent = S.status.t;
    b.setAttribute("aria-label", "Estado del guardado: " + S.status.t + (S.mode === "local" && S.why ? ". " + S.why : ""));
  }
  // Menú: barra de abajo con las secciones más usadas y «Más» con todas. En pantallas anchas entran todas.
  // Con el perfil hecho arrancan Entrenamiento y Ayuno; sin perfil, Perfil va primero.
  const NAV = ["entrenamiento", "ayuno", "boxeo", "planificacion", "recuperacion", "progresion", "estadisticas", "ejercicios", "perfil"];
  const NAV0 = ["perfil", "entrenamiento", "ayuno", "boxeo", "planificacion", "recuperacion", "progresion", "estadisticas", "ejercicios"];
  const BAR = ["entrenamiento", "ayuno", "planificacion", "progresion"], BAR0 = ["perfil", "entrenamiento", "ayuno", "planificacion"];
  const VS = { entrenamiento: "Entrenar", ayuno: "Ayuno", boxeo: "Boxeo", planificacion: "Plan", recuperacion: "Recuperar", progresion: "Progreso", estadisticas: "Estadísticas", ejercicios: "Ejercicios", perfil: "Perfil" };
  const VD = { entrenamiento: "La sesión de hoy y tu historial", ayuno: "Tu reloj de ayuno y la ventana de comida", boxeo: "Timer de rounds con campana y calorías", planificacion: "Calendario, periodización y rutina", recuperacion: "Check-in de sueño, fatiga y molestias", progresion: "Cargas y repeticiones de la próxima sesión", estadisticas: "Evolución de fuerza, volumen y frecuencia", ejercicios: "Técnica, músculos y alternativas", perfil: "Tu personaje, tus datos y los avisos" };
  const noProfile = d => S.ready && !d?.profile;
  let navKey = "";
  function paintNav(d) {
    const np = noProfile(d), order = np ? NAV0 : NAV, bar = np ? BAR0 : BAR, nav = $("#nav");
    if (order.join() !== navKey) {
      navKey = order.join();
      nav.innerHTML = order.map(v => `<a href="#${v}" data-v="${v}"${bar.includes(v) ? "" : ` class="x"`}><img src="${iconURL(v, 2)}" alt=""><span class="s">${VS[v]}</span><span class="l">${VN[v]}</span></a>`).join("")
        + `<button type="button" class="more" data-act="nav-more" aria-haspopup="dialog"><img src="${iconURL("mas", 2)}" alt=""><span>Más</span></button>`;
    }
    for (const a of $$("#nav a")) {
      const on = S.ready && a.dataset.v === ui.view;
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    const more = $("#nav .more"), off = S.ready && !bar.includes(ui.view);
    more.classList.toggle("on", off);
    more.setAttribute("aria-label", off ? `Más secciones. Estás en ${VN[ui.view]}` : "Más secciones");
  }
  // En el celular, la barra de abajo se esconde mientras escribís para no tapar lo que tipeás.
  const TYPING = "input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=color]):not([type=file]), textarea";
  document.addEventListener("focusin", e => { if (e.target.matches?.(TYPING)) document.body.classList.add("typing"); });
  document.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement?.matches?.(TYPING)) document.body.classList.remove("typing"); }, 60));
  let hero = null, cheerUntil = 0;
  function paintHUD(d) {
    const hud = $("#hud");
    if (!S.ready) { hud.innerHTML = `<div class="hud-id"><b>Pixel Gym</b><span>Cargando…</span></div>`; paintHero(d); return; }
    const st = stats(d), p = d.profile, info = L.readyInfo(st.ready);
    const inLvl = st.xp - st.lvl.cur, need = st.lvl.next - st.lvl.cur;
    const wk = st.wi && !st.wi.pre ? `Semana ${st.wi.i + 1}/${st.wi.W} · ${st.wi.name}` : p ? "Sin ciclo activo" : "Sin rutina";
    hud.innerHTML = `<div class="hud-id"><b>${esc(p?.name || "Sin personaje")}</b><span>${p ? `Nivel ${st.lvl.n} · ${esc(st.lvl.title)}` : "Creá tu personaje para empezar"}</span></div>
      ${meter("XP", st.lvl.p, `${inLvl}/${need}`, "xp", `Experiencia|${st.xp} XP en total|Faltan ${need - inLvl} para el nivel ${st.lvl.n + 1}`)}
      ${meter("Energía", st.ready == null ? 0 : st.ready / 100, st.ready == null ? "—" : String(st.ready), "hp " + info.k, `Preparación de hoy|${st.ready == null ? "Sin check-in" : st.ready + " de 100 · " + info.t}|${info.d}`)}
      <div class="hud-week"><span class="tag${st.wi?.deload ? " dl" : ""}">${esc(wk)}</span><span class="tag">Racha ${st.streak} sem</span></div>
      ${p ? `<a class="btn primary" href="#entrenamiento" id="hud-cta">${st.active ? "Seguir entrenando" : "Entrenar"}</a>` : `<a class="btn primary" href="#perfil" id="hud-cta">Crear personaje</a>`}
      ${ui.view === "boxeo" ? "" : hudBox()}${ui.view === "ayuno" ? "" : hudFast(d)}`;
    paintHero(d);
  }
  // Botón rápido para empezar o terminar el ayuno desde cualquier sección.
  function hudFast(d) {
    const f = d.fast;
    if (!f?.cfg?.ok) return "";
    const st = F.status(f);
    let txt, btn;
    if (st.mode === "fast") {
      txt = `<b id="hf-clock">${clockHM(st.h)}</b><span>de ayuno</span><small>${st.done ? "¡meta cumplida!" : `comés a las ${hhmm(st.goalAt)}`}</small>`;
      btn = `<button class="btn sm${st.done ? " primary" : ""}" data-act="fa-eat">Terminar ayuno</button>`;
    } else if (st.mode === "eat") {
      txt = `<b id="hf-clock">${clockHM(st.left)}</b><span>para comer</span><small>cierra a las ${hhmm(st.closeAt)}</small>`;
      btn = `<button class="btn sm primary" data-act="fa-start">Empezar ayuno</button>`;
    } else {
      txt = `<b>Ayuno</b><span>sin empezar</span><small>plan ${esc(f.cfg.proto)}</small>`;
      btn = `<button class="btn sm primary" data-act="fa-start">Empezar ayuno</button>`;
    }
    return `<div class="hud-fast ${st.mode}" id="hud-fast" data-k="${fastKey(st)}"><a class="hf-t" href="#ayuno" aria-label="Ver tu ayuno">${ic("ayuno")}<span>${txt}</span></a>${btn}</div>`;
  }
  function paintHero(d) {
    if (!hero) return;
    d = d || ST.data();
    let anim = "idle", tool = "none", say = "";
    if (!S.ready) say = "Cargando…";
    else {
      const st = stats(d), p = d.profile, s = currentSession(d);
      const dp = dayPlan(d, st.t);
      if (bxRun && (!bxRun.fin || ui.view === "boxeo")) {
        const { ph } = bxState();
        const it = BX.intOf(bxRun.cfg.int);
        anim = ph.k === "round" && !bxRun.paused && !bxRun.fin ? it.a : it.g;
        say = bxRun.fin ? "¡Buen trabajo!" : bxRun.paused ? "En pausa" : ph.k === "prep" ? "¡Guantes puestos!" : ph.k === "round" ? `Round ${ph.i}: ¡dale!` : "Respirá y soltá los brazos";
      } else if (ui.view === "boxeo") { anim = BX.intOf(bxCfg.int).g; say = "¿Unos rounds?"; }
      else if (!p && ui.view !== "ayuno") { say = "¡Hola! Creá tu personaje"; anim = "flex"; }
      else if (s && s.status === "active") {
        const ex = s.ex.find(x => x.sets.some(z => !z.done)) || s.ex[s.ex.length - 1];
        const e = ex && EX[ex.ex];
        if (e) { anim = e.a; tool = e.tool; say = "¡Vamos con " + e.n.toLowerCase() + "!"; } else say = "¡A entrenar!";
      } else if (ui.view === "ayuno" && d.fast?.cur) {
        const fs = F.status(d.fast);
        if (fs.mode === "fast") { anim = fs.done || fs.pi >= 2 ? "flex" : "idle"; say = fs.done ? "¡Meta cumplida: a comer!" : fs.pi >= 2 ? "¡Quemando grasa!" : `Ayunando · ${F.PHASES[fs.pi].n.toLowerCase()}`; }
        else { anim = "idle"; say = "Ventana de comida abierta"; }
      } else if (ui.view === "perfil") { anim = "flex"; say = `${p.name}, nivel ${st.lvl.n}`; }
      else if (ui.view === "entrenamiento" && postNext(d)) { const abs = postNext(d) === "abs"; anim = abs ? "crunch" : BX.intOf(bxCfg.int).g; say = abs ? "¡Faltan los abdominales!" : "¿Cerramos con boxeo?"; }
      else if (dp.pending.length) { const e = EX[dp.pending[0].items[0]?.ex]; if (e) { anim = e.a; tool = e.tool; } say = "Hoy toca " + dp.pending[0].n; }
      else if (dp.doneHere.length) { anim = "flex"; say = "¡Misión cumplida!"; }
      else { const nx = nextPlanned(d, L.addDays(st.t, 1)); say = nx ? `Descanso. Próxima: ${L.fdate(nx.date)}` : "Hoy descansamos"; }
    }
    if (Date.now() < cheerUntil) { anim = "cheer"; tool = "none"; }
    hero.set(anim, tool);
    const b = $("#bubble");
    if (b.textContent !== say) b.textContent = say;
    const x = hero.st.cx * hero.st.sc, w = $("#hero").clientWidth, bw = b.offsetWidth || 200;
    b.style.left = Math.round(L.clamp(x, bw / 2 + 8, Math.max(bw / 2 + 8, w - bw / 2 - 8))) + "px";
  }
  function cheer() { cheerUntil = Date.now() + 2800; hero?.confetti(); paintHero(); setTimeout(() => paintHero(), 2900); }

  // ---------- PERFIL ----------
  const newPlan = (p, prev) => ({ ...L.generatePlan(p, prev), ...(prev?.warm ? { warm: prev.warm } : {}), created: L.today() });
  // Calentamiento al empezar cada sesión de la rutina: plan.warm = { k, min }. Sin elegir, bici si hay máquinas.
  const WARM = {
    bici: { n: "Bicicleta fija", a: "bike", d: "Pedaleá a ritmo suave, con poca resistencia: tenés que poder hablar sin agitarte. En los últimos 2 minutos subí un poco la resistencia." },
    correr: { n: "Trote", a: "run", d: "Trotá suave en la cinta o afuera, a un ritmo que te deje conversar. En los últimos 2 minutos apurá un poco el paso." }
  };
  const WARM_MIN = [5, 8, 10, 12, 15];
  const warmOf = d => { const w = d.plan?.warm; return { k: w?.k && (WARM[w.k] || w.k === "no") ? w.k : (d.profile?.equip || []).includes("maquinas") ? "bici" : "correr", min: WARM_MIN.includes(w?.min) ? w.min : 8 }; };
  const warmLine = w => `${WARM[w.k].n} · ${w.min} min`;
  const planFrom = plan => (plan?.created && plan.created > plan.start ? plan.created : plan?.start || "0000-00-00");
  // Lo planificado para una fecha: los días fijos de la rutina más los cambios puntuales
  // («hoy no puedo», «hoy quiero entrenar»), guardados en plan.moves como { id, from, to } (to null = salteada).
  const plannedOn = (plan, date) => {
    if (!plan || date < planFrom(plan)) return [];
    const mv = plan.moves || [];
    const base = L.plannedFor(plan, date).filter(day => !mv.some(m => m.id === day.id && m.from === date));
    return base.concat(mv.filter(m => m.to === date).map(m => plan.days.find(x => x.id === m.id)).filter(day => day && !base.includes(day)));
  };
  const defProfile = () => ({ name: "", bw: null, height: null, age: null, sex: "", level: "principiante", years: 0, goal: "hipertrofia", days: 3, prefDays: [], minutes: 60, equip: EQ_PRESETS[0].eq.slice(), limits: [], limitNote: "" });
  // Datos del cuerpo que quizás ya cargaste en Ayuno antes de tenerlos en el perfil.
  const withFastBody = (p, d) => { const c = d.fast?.cfg || {}; return { ...p, bw: p.bw ?? c.weight ?? null, height: p.height ?? c.height ?? null, age: p.age ?? c.age ?? null, sex: p.sex || c.sex || "" }; };
  const VIEW = {};
  VIEW.perfil = d => {
    const p = d.profile;
    if (!ui.pdraft) ui.pdraft = withFastBody(p ? clone(p) : defProfile(), d);
    let h = "";
    if (!p) {
      h += `<h1 class="vt">Creá tu personaje</h1><p class="lead">Contale a Pixel Gym cómo entrenás: con eso armamos tu rutina, tu calendario y las recomendaciones de progresión.</p>
        <section class="panel demo-cta"><p>¿Querés mirar antes de completar nada?</p><button class="btn" data-act="demo-on">Ver demo con datos de ejemplo</button></section>`;
    } else h += `<h1 class="vt">Perfil</h1>` + charCard(d) + pushPanel(d);
    h += profileForm(ui.pdraft, !!p);
    if (p) h += dataPanel();
    return h;
  };
  function charCard(d) {
    const p = d.profile, st = stats(d), t = st.t;
    const from = L.addDays(t, -27);
    const doneN = st.done.filter(s => s.date >= from && !s.of).length;
    const planned = Math.max(1, (d.plan?.days.length || p.days || 3) * 4);
    const cons = Math.round(Math.min(1, doneN / planned) * 100);
    const rs = d.recList.filter(r => r.date >= L.addDays(t, -6)).map(L.readiness);
    const rec = rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) : null;
    const perf = Object.values(L.musclePerf(d.sessions, from, t));
    const prog = perf.length ? perf.reduce((a, b) => a + b, 0) / perf.length : null;
    return `<section class="panel char">
      <div class="charfig"><canvas class="fig hero-fig" data-fig="flex" data-tool="none" width="64" height="56" aria-hidden="true"></canvas></div>
      <div class="charinfo">
        <h2>${esc(p.name)}</h2>
        <p class="cls">Nivel ${st.lvl.n} · ${esc(st.lvl.title)} · ${esc(GOAL_N[p.goal] || "")} · ${esc(LEVEL_N[p.level] || "")}</p>
        ${meter("XP", st.lvl.p, `${st.xp - st.lvl.cur}/${st.lvl.next - st.lvl.cur}`, "xp")}
        ${meter("Constancia", cons / 100, cons + "%", "aqua", `Constancia|${doneN} de ${planned} sesiones planificadas en 4 semanas`)}
        ${meter("Recuperación", rec == null ? 0 : rec / 100, rec == null ? "—" : String(rec), "hp " + L.readyInfo(rec).k, "Recuperación|Preparación promedio de los últimos 7 días")}
        ${meter("Progreso", prog == null ? 0 : L.clamp(0.5 + prog / 20, 0, 1), prog == null ? "—" : sign(prog) + "%", "gold", "Progreso|Cambio promedio del 1RM estimado en 4 semanas")}
        <dl class="kv"><div><dt>Sesiones</dt><dd>${st.done.filter(s => !s.of).length}</dd></div><div><dt>Racha</dt><dd>${st.streak} sem</dd></div><div><dt>Récords</dt><dd>${st.prs.length}</dd></div><div><dt>Peso</dt><dd>${p.bw ? esc(L.fkg(p.bw)) : "—"}</dd></div></dl>
      </div></section>`;
  }
  function profileForm(f, has) {
    const lim = L.limMap(f), pd = f.prefDays || [];
    const hint = !pd.length ? "Si no elegís, repartimos los días en la semana." : pd.length === f.days ? "Perfecto: usamos esos días." : `Elegiste ${plural(pd.length, "día", "días")} y entrenás ${f.days}: si no coinciden, usamos los días sugeridos.`;
    return `<form class="panel pform" id="pf" novalidate>
      <h2>${has ? "Editar perfil" : "Tus datos"}</h2>
      <label class="fld"><span>Nombre del personaje</span><input id="pf-name" maxlength="30" autocomplete="off" value="${esc(f.name)}"></label>
      <fieldset class="fs"><legend>Tu cuerpo</legend>
        <p class="muted">Opcional. Los usamos para estimar las calorías que gastás durante el ayuno.</p>
        <div class="g3">
          <label class="fld"><span>Peso en kg</span><input id="pf-bw" inputmode="decimal" autocomplete="off" value="${f.bw ?? ""}"></label>
          <label class="fld"><span>Altura en cm</span><input id="pf-height" inputmode="numeric" autocomplete="off" value="${f.height ?? ""}"></label>
          <label class="fld"><span>Edad</span><input id="pf-age" inputmode="numeric" autocomplete="off" value="${f.age ?? ""}"></label>
        </div>
        <div class="fld"><span id="pf-sex-l">Sexo biológico</span><div class="seg" role="radiogroup" aria-labelledby="pf-sex-l">${radioChip("pf-sex", "f", "Mujer", f.sex === "f")}${radioChip("pf-sex", "m", "Hombre", f.sex === "m")}</div></div>
      </fieldset>
      <fieldset class="fs"><legend>Experiencia</legend><div class="cards3">${LEVELS.map(l => radioCard("pf-level", l.id, l.n, l.d, f.level === l.id)).join("")}</div>
        <label class="fld sm"><span>Años entrenando</span><input id="pf-years" inputmode="decimal" autocomplete="off" value="${f.years ?? ""}"></label></fieldset>
      <fieldset class="fs"><legend>Objetivo</legend><div class="cards5">${GOALS.map(g => radioCard("pf-goal", g.id, g.n, g.d, f.goal === g.id)).join("")}</div></fieldset>
      <fieldset class="fs"><legend>Disponibilidad</legend>
        <div class="fld"><span id="pf-days-l">Días por semana</span><div class="seg" role="radiogroup" aria-labelledby="pf-days-l">${[2, 3, 4, 5, 6].map(n => radioChip("pf-days", n, String(n), f.days === n, plural(n, "día", "días"))).join("")}</div></div>
        <div class="fld"><span id="pf-wd-l">Días preferidos (opcional)</span><div class="seg wd" role="group" aria-labelledby="pf-wd-l">${WD.map((w, i) => checkChip("pf-wd", i, w, pd.includes(i), WEEKDAYS[i])).join("")}</div><small class="hint" id="pf-hint">${esc(hint)}</small></div>
        <label class="fld sm"><span>Minutos por sesión</span><select id="pf-min">${[30, 45, 60, 75, 90, 120].map(m => `<option value="${m}"${f.minutes === m ? " selected" : ""}>${m} min</option>`).join("")}</select></label>
      </fieldset>
      <fieldset class="fs"><legend>Equipamiento</legend>
        <div class="row wrap">${EQ_PRESETS.map(x => `<button type="button" class="btn sm" data-act="eq-preset" data-id="${x.id}">${esc(x.n)}</button>`).join("")}</div>
        <div class="chips">${EQUIP.map(e => checkChip("pf-eq", e.id, e.n, f.equip.includes(e.id))).join("")}</div>
      </fieldset>
      <fieldset class="fs"><legend>Limitaciones físicas</legend>
        <p class="muted">Con una limitación moderada o severa evitamos los ejercicios que cargan esa zona; con una leve, te avisamos.</p>
        <div class="limgrid">${AREAS.map(a => `<label class="fld"><span>${esc(a.n)}</span><select id="pf-lim-${a.id}"><option value="">Sin molestias</option>${SEVERITY.map(s => `<option value="${s.id}"${lim[a.id] === s.id ? " selected" : ""}>${s.n}</option>`).join("")}</select></label>`).join("")}</div>
        <label class="fld"><span>Notas sobre lesiones o molestias (opcional)</span><textarea id="pf-note" maxlength="300" rows="2">${esc(f.limitNote || "")}</textarea></label>
        <p class="disc">Pixel Gym no reemplaza a un profesional de la salud: si algo duele, pará y consultá.</p>
      </fieldset>
      <p class="ferr" id="pf-err" role="alert"></p>
      <div class="row wrap"><button type="button" class="btn primary big" data-act="pf-save">${has ? "Guardar perfil" : "Crear personaje"}</button>${has ? `<button type="button" class="btn ghost" data-act="pf-reset">Descartar cambios</button>` : ""}</div>
    </form>`;
  }
  function readProfileForm() {
    const f = $("#pf");
    if (!f) return ui.pdraft;
    const val = id => $("#" + id)?.value ?? "";
    const radio = n => f.querySelector(`input[name="${n}"]:checked`)?.value;
    const checks = n => [...f.querySelectorAll(`input[name="${n}"]:checked`)].map(x => x.value);
    return {
      ...ui.pdraft,
      name: val("pf-name").slice(0, 30), bw: L.parseNum(val("pf-bw")), height: L.parseNum(val("pf-height")), age: L.parseNum(val("pf-age")), sex: radio("pf-sex") || "",
      level: radio("pf-level") || "principiante", years: L.parseNum(val("pf-years")),
      goal: radio("pf-goal") || "hipertrofia", days: +(radio("pf-days") || 3), prefDays: checks("pf-wd").map(Number), minutes: +val("pf-min") || 60,
      equip: checks("pf-eq"), limits: AREAS.map(a => ({ area: a.id, sev: val("pf-lim-" + a.id) })).filter(l => l.sev), limitNote: val("pf-note").slice(0, 300)
    };
  }
  function dataPanel() {
    const where = S.demoOn ? "Estás en la demo: nada se guarda." : "Se guardan solo en este dispositivo, dentro de la app. Si la borrás de la pantalla de inicio, se pierden: hacé una copia de seguridad de vez en cuando.";
    return `<section class="panel"><h2>Tus datos</h2><p>${esc(where)}</p><div class="row wrap">
      <button class="btn" data-act="data-copy">Copiar copia de seguridad</button>
      <button class="btn" data-act="data-dl">Descargar copia (JSON)</button>
      <button class="btn" data-act="data-import">Importar copia</button>
      ${S.demoOn ? "" : `<button class="btn danger" data-act="data-wipe">Borrar todos mis datos</button>`}</div></section>`;
  }

  // ---------- avisos (notificaciones push) ----------
  const timeOpts = v => { let o = ""; for (let m = 300; m <= 1350; m += 30) o += `<option value="${m}"${m === v ? " selected" : ""}>${PU.timeLabel(m)}</option>`; return o; };
  function pushPanel(d) {
    if (S.demoOn) return "";
    const s = PU.settings(), plan = d.plan;
    let b;
    if (PU.isIOS() && !PU.standalone()) b = `<p>Para recibir avisos en el iPhone, primero instalá la app: en Safari tocá <b>Compartir</b> y después <b>Agregar a pantalla de inicio</b>. Abrila desde el ícono nuevo y volvé a esta sección.</p><div class="row wrap"><button class="btn" data-act="install-help">Ver cómo instalarla</button></div>`;
    else if (!PU.supported() || !window.isSecureContext) b = `<p>${PU.isIOS() ? "Para recibir avisos tu iPhone necesita iOS 16.4 o posterior." : "Este navegador no admite notificaciones push. En el iPhone, usá la app instalada desde Safari."}</p>`;
    else if (PU.permission() === "denied") b = `<p>Las notificaciones están bloqueadas para Pixel Gym. Activalas en ${PU.isIOS() ? "<b>Ajustes → Notificaciones → Pixel Gym</b>" : "la configuración del navegador para este sitio"} y volvé a esta sección.</p>`;
    else {
      after.push(() => PU.prepare());
      const days = (plan?.days || []).slice().sort((x, y) => x.wd - y.wd).map(x => WEEKDAYS[x.wd].toLowerCase());
      const stale = s.code && s.codeFor !== PU.schedKey(plan, s, planFrom(plan), d.fast);
      b = `<p>Te avisamos los días que entrenás${days.length ? ` (${esc(listY(days))})` : ""} y, si querés, te recordamos el check-in de recuperación.</p>
        <div class="g2"><label class="fld"><span>Hora del aviso de entrenamiento</span><select id="ps-train">${timeOpts(s.train)}</select></label>
        <div class="fld"><span id="ps-rec-l">Check-in de recuperación</span><div class="row wrap">${checkChip("ps-rec", "on", "Todos los días", s.recOn, "Recordar el check-in todos los días")}<select id="ps-rect" aria-labelledby="ps-rec-l"${s.recOn ? "" : " disabled"}>${timeOpts(s.rec)}</select></div></div></div>
        <div class="fld"><span>Ayuno intermitente</span>${d.fast?.cfg?.ok ? `<div class="row wrap">${checkChip("ps-fast", "on", "Avisos de ayuno", s.fastOn, "Avisar cuándo abrir y cerrar la ventana de comida y al entrar en quema de grasa")}</div><small class="hint">Te avisamos cuando se abre y se cierra tu ventana de comida (${esc(fastWin(d.fast.cfg))}) y al entrar en quema de grasa. Siguen el horario de tu plan.</small>` : `<small class="hint">Configurá tu plan en la sección <a href="#ayuno">Ayuno</a> para recibir avisos de ayuno.</small>`}</div>`;
      if (!s.code) b += `<div class="row wrap"><button class="btn primary" data-act="push-on">Activar avisos</button></div><p class="hint">Te vamos a pedir permiso y después te damos un código para pegar en GitHub, que es quien manda los avisos.</p>`;
      else {
        if (stale) b += `<p class="ferr" role="status">Cambiaste la rutina, los horarios o el ayuno: generá un código nuevo y reemplazá el secreto PUSH_CONFIG en GitHub.</p><div class="row wrap"><button class="btn primary" data-act="push-on">Generar código nuevo</button></div>`;
        b += `<label class="fld"><span>Tu código de avisos</span><textarea id="ps-code" rows="3" readonly>${esc(s.code)}</textarea></label>
          <div class="row wrap"><button class="btn${stale ? "" : " primary"}" data-act="push-copy">Copiar código</button><button class="btn" data-act="push-test">Probar en este celular</button><button class="btn ghost" data-act="push-off">Desactivar</button></div>
          <ol class="steps"><li>Copiá el código. No lo compartas: con él se te pueden mandar avisos.</li><li>En GitHub abrí tu repositorio <b>pixel-gym</b> → <b>Settings</b> → <b>Secrets and variables</b> → <b>Actions</b> → <b>New repository secret</b>.</li><li>Nombre: <b>PUSH_CONFIG</b>. Valor: pegá el código y guardá. Si ya existía, tocá el lápiz y reemplazalo.</li><li>Para probar: pestaña <b>Actions</b> → <b>Avisos</b> → <b>Run workflow</b>, tildá «Mandar un aviso de prueba» y confirmá.</li></ol>
          <p class="hint">GitHub revisa cada media hora y a veces se demora: el aviso puede llegar unos minutos tarde.</p>`;
      }
    }
    return `<section class="panel" id="avisos"><h2>Notificaciones</h2>${b}</section>`;
  }
  const fastWin = c => { const x = F.schedule(c); return `de ${PU.timeLabel(x.open)} a ${PU.timeLabel(x.close)}`; };
  function installHelp() {
    openModal({ title: "Instalar Pixel Gym en el iPhone", body: `<ol class="steps"><li>Abrí esta página en <b>Safari</b>.</li><li>Tocá <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li><li>Elegí <b>Agregar a pantalla de inicio</b> (si no lo ves, tocá <b>Ver más</b>) y después <b>Agregar</b>.</li><li>Abrí Pixel Gym desde el ícono nuevo: ahí se guardan tus datos y funcionan los avisos.</li></ol><p class="hint">La app instalada guarda sus datos aparte de Safari: si ya cargaste algo acá, hacé una copia de seguridad desde Perfil e importala en la app.</p>`, actions: [{ t: "Entendido", act: "modal-close", primary: true }] });
  }

  // ---------- PLANIFICACIÓN ----------
  VIEW.planificacion = d => {
    if (!d.profile) return needProfile("Planificación");
    const plan = d.plan;
    if (!plan) return `<h1 class="vt">Planificación</h1><section class="panel"><p>Todavía no hay rutina.</p><button class="btn primary" data-act="plan-gen">Generar rutina</button></section>`;
    const wi = L.weekInfo(plan, L.today());
    return `<h1 class="vt">Planificación</h1><p class="lead">${esc(plan.split || "Rutina personalizada")} · ${plural(plan.days.length, "día", "días")} por semana · objetivo ${esc((GOAL_N[d.profile.goal] || "").toLowerCase())}</p>
      ${periodPanel(plan, wi)}${routinePanel(d, plan)}${calendarPanel(d, plan)}`;
  };
  function phaseOfWeek(plan, i) { return L.weekInfo({ ...plan, start: "2001-01-01" }, L.addDays("2001-01-01", i * 7)); }
  function periodPanel(plan, wi) {
    const W = plan.weeks || 5;
    const nodes = Array.from({ length: W }, (_, i) => {
      const w = phaseOfWeek(plan, i), cur = wi && !wi.pre && wi.i === i;
      const rir = "RIR " + (w.rir > 0 ? "+" : w.rir < 0 ? "−" : "±") + Math.abs(w.rir);
      const sub = w.deload ? "Mitad de series · −10% carga" : w.undulating ? "Foco que rota por día · " + rir : [w.rep ? (w.rep > 0 ? "+" : "−") + Math.abs(w.rep) + " reps" : "", w.sets ? (w.sets > 0 ? "+" : "−") + Math.abs(w.sets) + " serie" : "", rir].filter(Boolean).join(" · ");
      return `<li class="qn${w.deload ? " dl" : ""}${cur ? " cur" : ""}"${cur ? ' aria-current="step"' : ""}><span class="qi">${cur ? ic("star", "ico", "Semana actual") : w.deload ? ic("moon", "ico", "Descarga") : `S${i + 1}`}</span><b>Semana ${i + 1}</b><span>${esc(w.name)}</span><small>${esc(sub)}</small></li>`;
    }).join("");
    const now = wi?.pre ? `El ciclo empieza el ${L.fdate(L.mondayOf(plan.start))}.` : wi ? `Hoy estás en la semana ${wi.i + 1} de ${W} (ciclo ${wi.cycle + 1}): ${wi.name}. ${L.PHASE_D[wi.name] || ""}` : "";
    return `<section class="panel"><h2>Periodización</h2>
      <div class="cards3">${MODELS.map(m => radioCard("pl-model", m.id, m.n, m.d, plan.model === m.id)).join("")}</div>
      <div class="g2">
        <label class="fld"><span>Semanas por ciclo</span><select id="pl-weeks">${[4, 5, 6].map(n => `<option value="${n}"${W === n ? " selected" : ""}>${n} semanas</option>`).join("")}</select><small class="hint">La última semana de cada ciclo es de descarga.</small></label>
        <label class="fld"><span>Inicio del ciclo</span><input type="date" id="pl-start" value="${esc(plan.start)}"></label>
      </div>
      <p class="muted">${esc(now)}</p>
      <ol class="quest">${nodes}</ol></section>`;
  }
  function routinePanel(d, plan) {
    return `<section class="panel"><div class="ph"><h2>Rutina semanal</h2><button class="btn sm" data-act="plan-regen">Regenerar rutina</button></div>
      <p class="muted">Tocá un ejercicio para ajustar series, repeticiones, RIR y descanso, cambiarlo por una alternativa o reordenarlo.</p>
      ${warmPanel(d)}
      <div class="days">${plan.days.map(day => dayCard(day, d.profile)).join("")}</div>
      ${plan.days.length < 7 ? `<button class="btn" data-act="day-add">+ Agregar día</button>` : ""}</section>`;
  }
  function warmPanel(d) {
    const w = warmOf(d);
    return `<div class="warmed"><canvas class="fig sm" data-fig="${w.k === "no" ? "idle" : WARM[w.k].a}" data-tool="none" width="64" height="56" aria-hidden="true"></canvas>
      <div><h3>Calentamiento</h3><p class="muted">Al empezar cada sesión, antes del primer ejercicio.</p>
      <div class="seg" role="radiogroup" aria-label="Calentamiento">${[...Object.entries(WARM).map(([id, x]) => [id, x.n]), ["no", "Sin calentamiento"]].map(([id, n]) => radioChip("pw-k", id, n, w.k === id)).join("")}</div>
      ${w.k === "no" ? "" : `<label class="fld inline"><span>Minutos</span><select id="pw-min">${WARM_MIN.map(m => `<option value="${m}"${m === w.min ? " selected" : ""}>${m} min</option>`).join("")}</select></label>`}</div></div>`;
  }
  function dayCard(day, p) {
    const id = esc(day.id);
    return `<article class="day" id="day-${id}">
      <header class="dh"><input class="dname" id="dn-${id}" data-day="${id}" value="${esc(day.n)}" maxlength="30" aria-label="Nombre del día">
        <select class="dwd" id="dw-${id}" data-day="${id}" aria-label="Día de la semana">${WEEKDAYS.map((w, i) => `<option value="${i}"${day.wd === i ? " selected" : ""}>${w}</option>`).join("")}</select></header>
      ${day.items.length ? `<ol class="items">${day.items.map((it, ii) => itemRow(day, it, ii, p)).join("")}</ol>` : `<p class="muted">Sin ejercicios todavía.</p>`}
      <div class="row wrap"><button class="btn sm" data-act="it-add" data-day="${id}">+ Ejercicio</button><button class="btn sm ghost" data-act="day-del" data-day="${id}">Quitar día</button></div></article>`;
  }
  function itemRow(day, it, ii, p) {
    const e = EX[it.ex];
    if (!e) return "";
    const c = L.exCheck(it.ex, p), id = esc(it.id);
    const warn = [...c.missing.map(m => "Falta " + eqTxt(m).toLowerCase()), ...c.risk.map(r => `${AREA_N[r.area]}: limitación ${r.sev}`)];
    const rests = RESTS.includes(it.rest) ? RESTS : [...RESTS, it.rest].sort((a, b) => a - b);
    const nf = (label, k, max) => `<label class="fld"><span>${label}</span><input id="i${k}-${id}" data-pi="${id}" data-k="${k}" data-max="${max}" inputmode="numeric" autocomplete="off" value="${it[k]}"></label>`;
    return `<li><details class="it" id="it-${id}" data-item="${id}"${ui.openItem === it.id ? " open" : ""}>
      <summary>${fig(it.ex, "thumb sm")}<span class="nm">${esc(e.n)}</span><span class="meta">${it.sets} × ${it.lo}–${it.hi} ${unitOf(e)} · RIR ${it.rir} · ${L.ftime(it.rest)}</span>${warn.length ? ic("down", "ico warnic", "Atención") : ""}</summary>
      <div class="ited">${warn.length ? `<p class="warnt">${esc(warn.join(" · "))}</p>` : ""}
        <div class="g5">${nf("Series", "sets", 10)}${nf(e.unit === "s" ? "Seg. mín." : "Reps mín.", "lo", 300)}${nf(e.unit === "s" ? "Seg. máx." : "Reps máx.", "hi", 300)}
          <label class="fld"><span>RIR</span><select id="irir-${id}" data-pi="${id}" data-k="rir">${[0, 1, 2, 3, 4, 5].map(x => `<option value="${x}"${it.rir === x ? " selected" : ""}>${x}</option>`).join("")}</select></label>
          <label class="fld"><span>Descanso</span><select id="irest-${id}" data-pi="${id}" data-k="rest">${rests.map(s => `<option value="${s}"${it.rest === s ? " selected" : ""}>${L.ftime(s)}</option>`).join("")}</select></label></div>
        <div class="row wrap">
          <button class="btn sm" id="iu-${id}" data-act="it-up" data-item="${id}"${ii === 0 ? " disabled" : ""}>Subir</button>
          <button class="btn sm" id="id-${id}" data-act="it-down" data-item="${id}"${ii === day.items.length - 1 ? " disabled" : ""}>Bajar</button>
          <button class="btn sm" data-act="it-swap" data-item="${id}">Cambiar</button>
          <button class="btn sm" data-act="ex-open" data-ex="${e.id}">Técnica</button>
          <button class="btn sm ghost" data-act="it-del" data-item="${id}">Quitar</button></div></div></details></li>`;
  }
  function calendarPanel(d, plan) {
    const t = L.today(), ym = ui.calM || t.slice(0, 7), [y, m] = ym.split("-").map(Number);
    const start = L.mondayOf(ym + "-01"), lastDay = `${ym}-${L.pad2(new Date(y, m, 0).getDate())}`, end = L.addDays(L.mondayOf(lastDay), 6);
    const sel = ui.calSel || t, byDate = {};
    for (const s of d.sessions) (byDate[s.date] = byDate[s.date] || []).push(s);
    let cells = "";
    for (let dd = start; dd <= end; dd = L.addDays(dd, 1)) {
      const planned = plannedOn(plan, dd), done = (byDate[dd] || []).filter(s => s.status === "done"), wi = L.weekInfo(plan, dd);
      const missed = dd < t && planned.length > done.filter(s => !s.of).length;
      const state = done.length ? "done" : planned.length ? (dd < t ? "miss" : "plan") : "";
      const cls = ["cell", dd.slice(0, 7) === ym ? "" : "out", dd === t ? "today" : "", wi?.deload ? "dl" : "", state, dd === sel ? "sel" : ""].filter(Boolean).join(" ");
      const lab = `${L.fdate(dd)}: ${planned.length ? planned.map(x => x.n).join(", ") : "descanso"}${done.length ? ", hecho" : missed ? ", sin registrar" : ""}${wi?.deload ? ", semana de descarga" : ""}`;
      const name = done[0]?.name || planned[0]?.n || "";
      cells += `<button class="${cls}" id="c-${dd}" data-act="cal-sel" data-d="${dd}" aria-label="${esc(lab)}" aria-pressed="${dd === sel}"><span class="dn">${+dd.slice(8)}</span>${state ? `<span class="pip"></span>` : ""}${name ? `<span class="tag">${esc(name)}</span>` : ""}</button>`;
    }
    return `<section class="panel"><h2>Calendario</h2>
      <div class="calnav"><button class="btn sm" id="cal-prev" data-act="cal-prev" aria-label="Mes anterior">‹</button><h3 aria-live="polite">${esc(cap(MONTHS[m - 1]))} ${y}</h3><button class="btn sm" id="cal-next" data-act="cal-next" aria-label="Mes siguiente">›</button><button class="btn sm ghost" data-act="cal-today">Hoy</button></div>
      <div class="cal">${WD.map(w => `<span class="ch" aria-hidden="true">${w}</span>`).join("")}${cells}</div>
      <ul class="legend"><li><i class="lg plan"></i>Planificado</li><li><i class="lg done"></i>Hecho</li><li><i class="lg miss"></i>Sin registrar</li><li><i class="lg dl"></i>Semana de descarga</li></ul>
      ${calDay(d, plan, sel, byDate)}</section>`;
  }
  function calDay(d, plan, date, byDate) {
    const t = L.today(), wi = L.weekInfo(plan, date), planned = plannedOn(plan, date), ses = byDate[date] || [], rd = L.readiness(d.rec[date]);
    let h = `<div class="calday"><h3>${esc(cap(L.fdate(date)))}${date === t ? " · hoy" : ""}</h3><p class="muted">${wi && !wi.pre ? `Semana ${wi.i + 1} · ${esc(wi.name)}` : ""}${rd != null ? ` · Preparación ${rd}` : ""}</p>`;
    if (!planned.length && !ses.length) h += date < planFrom(plan) ? `<p class="muted">Antes del inicio de tu rutina.</p>` : `<p>Día de descanso.</p>`;
    const mv = plan.moves || [];
    for (const m of mv.filter(x => x.from === date)) { const day = plan.days.find(x => x.id === m.id); if (day) h += `<div class="cd-row"><span><b>${esc(day.n)}</b> · ${m.to ? `la pasaste ${esc(toDay(m.to))}` : "la salteaste"}</span></div>`; }
    for (const day of planned) {
      const s = ses.find(x => x.dayId === day.id), mvIn = mv.find(m => m.to === date && m.id === day.id);
      const act = s ? (s.status === "done" ? `<span class="okt">${ic("check")} Hecho</span>` : `<a class="btn sm" href="#entrenamiento">En curso</a>`)
        : date <= t ? `<button class="btn sm primary" data-act="start" data-day="${esc(day.id)}" data-date="${date}">${date === t ? "Entrenar" : "Registrar"}</button>` : `<span class="muted">Planificado</span>`;
      h += `<div class="cd-row"><span><b>${esc(day.n)}</b> · ${plural(day.items.length, "ejercicio", "ejercicios")}${mvIn ? ` · movida del ${esc(L.fdate(mvIn.from))}` : ""}</span>${act}</div>`;
    }
    for (const s of ses.filter(x => !planned.some(p => p.id === x.dayId))) h += `<div class="cd-row"><span><b>${esc(s.name)}</b></span><span class="okt">${s.status === "done" ? "Hecho" : "En curso"}</span></div>`;
    return h + "</div>";
  }
  const planCopy = () => clone(ST.data().plan);
  function findItem(plan, id) { for (const day of plan.days) { const i = day.items.findIndex(x => x.id === id); if (i >= 0) return { day, i, it: day.items[i] }; } return null; }
  function altIds(exId) {
    const e = EX[exId];
    if (!e) return [];
    const near = EXERCISES.filter(x => x.id !== exId && x.m.some(m => e.m.includes(m))).map(x => x.id);
    const ids = [...new Set([...e.alts, ...near])].filter(id => id !== exId && EX[id]);
    // Primero las que podés hacer con tu equipamiento y sin riesgo para tus limitaciones; después las del mismo
    // músculo principal; al final las que necesitan algo que no tenés.
    const p = ST.data().profile, score = id => { const c = L.exCheck(id, p), x = EX[id]; return (c.ok ? 0 : 4) + (c.blocked ? 2 : 0) + (e.alts.includes(id) ? 0 : 1) + (x.m[0] === e.m[0] ? 0 : 0.5); };
    return ids.map((id, i) => ({ id, s: score(id) + i / 1000 })).sort((a, b) => a.s - b.s).map(x => x.id);
  }
  const planUses = (plan, exId) => (plan?.days || []).filter(day => day.items.some(it => it.ex === exId)).length;
  // El ejercicio nuevo hereda series, reps, RIR y descanso si se mide igual (con carga, peso corporal o segundos).
  function swapItem(oldId, newId, base, main) {
    const a = EX[oldId], b = EX[newId];
    if (base && a && b && a.unit === b.unit && (a.inc > 0) === (b.inc > 0)) return { ...base, ex: newId };
    return { ...(base?.id ? { id: base.id } : {}), ex: newId, ...L.cfgFor(newId, ST.data().profile, main) };
  }

  // ---------- ENTRENAMIENTO ----------
  VIEW.entrenamiento = d => {
    if (!d.profile) return needProfile("Entrenamiento");
    const st = stats(d), s = currentSession(d);
    if (ui.editId && !s) ui.editId = null;
    if (s) return sessionView(d, s);
    return `<h1 class="vt">Entrenamiento</h1>${postPanel(d)}<div class="g2 top">${todayPanel(d, st)}${readyPanel(d, st)}</div>${historyPanel(d, st)}`;
  };
  // ---------- cierre de la rutina: abdominales y boxeo ----------
  // La última sesión de la rutina que terminaste hoy (o hace menos de 6 h, si entrenaste cerca de la medianoche).
  const postOf = d => d.sessions.filter(s => s.post && s.status === "done" && (s.date === L.today() || Date.now() - s.end < 6 * 3600e3)).pop() || null;
  const postDone = (d, s, k) => d.sessions.find(x => x.of === s.id && x.kind === k && x.status === "done") || null;
  // Solo las sesiones de la rutina hechas en el día, no las que registrás después.
  const closesDay = s => !!s.dayId && s.date === L.dstr(new Date(s.start));
  // Lo próximo que falta del cierre: "abs", "box" o null.
  const postNext = d => { const s = postOf(d); return s ? ["abs", "box"].find(k => !s.post.skip?.[k] && !postDone(d, s, k)) || null : null; };
  const postSet = f => { const s0 = postOf(ST.data()); if (!s0) return; const s = clone(s0); f(s.post); ST.saveSession(s); };
  const POST_BOX = `${L.POST.box.rounds} rounds de ${L.POST.box.round / 60} min`;
  const absLine = s => `${plural(s.abs?.reps || 0, "abdominal", "abdominales")} · ${NF0.format(s.abs?.kcal || 0)} kcal`;
  const postFig = (a, cls = "") => `<canvas class="fig ${cls}" data-fig="${a}" data-tool="none" width="64" height="56" aria-hidden="true"></canvas>`;
  function postPanel(d) {
    const s = postOf(d);
    if (!s) return "";
    if (bxCfg.bg) bxPrepClips();
    const row = (k, name) => {
      const x = postDone(d, s, k);
      if (x) return `<p class="post-r">${ic("check")}<span>${esc(k === "abs" ? absLine(x) : boxLine(x))}</span></p>`;
      return s.post.skip?.[k] ? `<p class="post-r off"><span>${name}: hoy no.</span><button class="link" data-act="post-undo" data-k="${k}">Deshacer</button></p>` : "";
    };
    return `<section class="panel" id="post"><h2>${postNext(d) ? "Para cerrar" : "Cierre de la rutina"}</h2>${row("abs", "Abdominales") || absCard(s.post.n || 0)}${row("box", "Boxeo") || boxCard()}</section>`;
  }
  function absCard(n) {
    const N = L.POST.abs, b = (v, t) => `<button class="btn" id="abs-${v < 0 ? "m" : "p"}${Math.abs(v)}" data-act="abs-n" data-n="${v}"${n + v < 0 ? " disabled" : ""}>${t}</button>`;
    return `<div class="post-c"><h3>${N} abdominales</h3>
      <div class="warm-row">${postFig("crunch")}<div><p>Hacelos en los bloques que quieras, por ejemplo 5 de 20, y andá sumando.</p><p class="muted">Subí con el abdomen, sin tirar del cuello.</p></div></div>
      ${meter("Hechos", n / N, `${n}/${N}`, "aqua")}
      <div class="acts">${b(-10, "−10")}${b(10, "+10")}${b(20, "+20")}</div>
      <div class="acts"><button class="btn primary" data-act="abs-all">Ya hice los ${N}</button>${n ? `<button class="btn ghost" data-act="abs-stop">Dejar en ${n}</button>` : `<button class="btn ghost" data-act="post-skip" data-k="abs">Hoy no puedo</button>`}</div></div>`;
  }
  function boxCard() {
    if (bxRun) return `<div class="post-c"><h3>Boxeo</h3><p>${bxRun.fin ? "Terminaste: guardalo en tu historial." : "El timer está en marcha."}</p><div class="acts"><a class="btn primary" href="#boxeo">${bxRun.fin ? "Ver y guardar" : "Ver el timer"}</a></div></div>`;
    return `<div class="post-c"><h3>Boxeo: ${POST_BOX}</h3><p class="muted">Con ${BX.mmss(L.POST.box.rest)} de descanso entre rounds.</p>
      <div class="seg" role="radiogroup" aria-label="Qué vas a hacer">${BX.INT.map(x => radioChip("bx-int", x.id, x.n, bxCfg.int === x.id)).join("")}</div>
      <div class="bx-pick">${bxFig(bxCfg.int)}<p id="bx-int-d">${esc(BX.intOf(bxCfg.int).d)}</p></div>
      <div class="acts"><button class="btn primary" data-act="post-box">Empezar boxeo</button><button class="btn ghost" data-act="post-skip" data-k="box">Hoy no puedo</button></div></div>`;
  }
  function hpBlock(v) {
    const info = L.readyInfo(v);
    return `<div class="hpbig ${info.k}"><span class="hpv">${v ?? "—"}</span><span class="mt"><span class="mfill" style="width:${v ?? 0}%"></span></span><span class="hpl">${esc(info.t)}</span></div>`;
  }
  function todayPanel(d, st) {
    const t = st.t, dp = dayPlan(d, t), FREE = `<button class="btn ghost" data-act="start-free">Sesión libre</button>`;
    let h = `<section class="panel today"><h2>Hoy · ${esc(L.fdate(t))}</h2>`;
    if (st.wi && !st.wi.pre) h += `<p><span class="tag${st.wi.deload ? " dl" : ""}">Semana ${st.wi.i + 1}/${st.wi.W} · ${esc(st.wi.name)}</span></p>`;
    const mv = (d.plan?.moves || []).filter(m => m.from === t || m.to === t);
    if (dp.pending.length) {
      const day = dp.pending[0], prev = previewDay(d, day, t), pulled = mv.find(m => m.to === t && m.id === day.id), w = warmOf(d);
      const extra = dp.doneHere.filter(x => x.kind === "act" || x.kind === "box");
      h += `<p class="big">${esc(day.n)}</p>${pulled ? `<p class="muted">La adelantaste: era ${esc(dayLabel(pulled.from))}. <button class="link" data-act="tr-undo" data-day="${esc(day.id)}" data-from="${pulled.from}">Deshacer</button></p>` : ""}${extra.length ? `<p class="muted">Hoy ya registraste: ${esc(extra.map(x => (x.kind === "box" ? boxLine(x) : actLine(x))).join("; "))}.</p>` : ""}<ul class="prev">${w.k !== "no" ? `<li class="warmli"><canvas class="fig thumb sm" data-fig="${WARM[w.k].a}" data-tool="none" width="64" height="56" aria-hidden="true"></canvas><span><b>Calentamiento</b><small>${esc(warmLine(w))}</small></span></li>` : ""}${prev.map(x => { const e = EX[x.ex], tg = x.target; return `<li>${fig(x.ex, "thumb sm")}<span><b>${esc(e.n)}</b><small>${tg.sets} × ${tg.lo}–${tg.hi} ${unitOf(e)}${tg.w > 0 ? " · " + esc(L.fkg(tg.w)) : ""} · ${esc(STATUS_N[tg.status])}</small></span>${statusIcon(tg.status)}</li>`; }).join("")}<li>${postFig("crunch", "thumb sm")}<span><b>Abdominales</b><small>${L.POST.abs} reps, al terminar</small></span></li><li>${postFig(BX.intOf(bxCfg.int).a, "thumb sm")}<span><b>Boxeo</b><small>${POST_BOX}, al terminar</small></span></li></ul>
        <div class="acts"><button class="btn primary big" data-act="start" data-day="${esc(day.id)}" data-date="${t}">Empezar entrenamiento</button><button class="btn" data-act="tr-skip" data-day="${esc(day.id)}">Hoy no puedo</button>${FREE}</div>`;
    } else if (dp.doneHere.length) {
      const s = dp.doneHere.filter(x => !x.of).pop() || dp.doneHere[dp.doneHere.length - 1], ss = L.sessionStats(s);
      h += `<p class="big">${postNext(d) ? "¡Rutina hecha!" : "¡Misión cumplida!"}</p><p>${s.kind === "box" ? esc(boxLine(s)) : s.kind === "abs" ? esc(absLine(s)) : s.kind === "act" ? esc(actLine(s)) : `${esc(s.name)}: ${plural(ss.sets, "serie", "series")} · ${esc(L.fnum(Math.round(ss.vol)))} kg${ss.dur ? ` · ${ss.dur} min` : ""}`}.</p><div class="acts">${FREE}</div>`;
    } else {
      const nx = nextPlanned(d, L.addDays(t, 1)), gone = mv.filter(m => m.from === t);
      h += `<p class="big">Día de descanso</p>${gone.map(m => { const day = d.plan.days.find(x => x.id === m.id); return day ? `<p class="moved">${m.to ? `Pasaste <b>${esc(day.n)}</b> al ${esc(L.fdate(m.to))}.` : `Salteaste <b>${esc(day.n)}</b>.`} <button class="link" data-act="tr-undo" data-day="${esc(m.id)}" data-from="${m.from}">Deshacer</button></p>` : ""; }).join("")}
        <p class="muted">${nx ? `Próxima sesión: ${esc(nx.day.n)}, ${esc(dayLabel(nx.date))}.` : "No hay sesiones planificadas."}</p>`;
      h += `<div class="acts">${d.plan?.days.length ? `<button class="btn primary big" data-act="tr-want">Hoy quiero entrenar</button>` : ""}${FREE}</div>`;
    }
    return h + `<a class="modecard" href="#boxeo">${ic("boxeo", "ico", "", 3)}<span><b>Modo boxeo</b><small>Rounds con campana, descanso y calorías</small></span><span class="go" aria-hidden="true">›</span></a>
      <button type="button" class="modecard" data-act="act-log"><canvas class="fig mc" data-fig="run" data-tool="none" width="64" height="56" aria-hidden="true"></canvas><span><b>Registrar actividad</b><small>¿Saliste a correr, en bici o boxeaste por tu cuenta?</small></span><span class="go" aria-hidden="true">›</span></button></section>`;
  }
  // "mañana (mar 22 dic)", "el jue 24 dic"; toDay: "a mañana (mar 22 dic)", "al jue 24 dic".
  const dayLabel = date => { const t = L.today(); return date === L.addDays(t, 1) ? `mañana (${L.fdate(date)})` : date === L.addDays(t, -1) ? `ayer (${L.fdate(date)})` : "el " + L.fdate(date); };
  const toDay = date => (date === L.addDays(L.today(), 1) ? `a mañana (${L.fdate(date)})` : "al " + L.fdate(date));
  function readyPanel(d, st) {
    const r = d.rec[st.t], info = L.readyInfo(st.ready);
    let h = `<section class="panel ready"><h2>¿Cómo llegás hoy?</h2>`;
    if (r) h += hpBlock(st.ready) + `<p>${esc(info.d)}</p><a class="btn sm" href="#recuperacion">Ver o editar el check-in</a>`;
    else {
      const q = ui.qc || (ui.qc = { sleep: 7.5, quality: 3, fatigue: 4 });
      h += `<p class="muted">Un check-in rápido ajusta las recomendaciones de hoy.</p>
        <div class="g2"><label class="fld"><span>Horas de sueño</span><select id="qc-sleep">${sleepOpts(q.sleep)}</select></label>
        <label class="fld"><span>Calidad del sueño</span><select id="qc-q">${Q_N.map((n, i) => `<option value="${i + 1}"${q.quality === i + 1 ? " selected" : ""}>${n}</option>`).join("")}</select></label></div>
        <div class="fld"><label for="qc-fat">Fatiga: <b id="qc-fat-v">${q.fatigue} · ${fatN(q.fatigue)}</b></label><input type="range" id="qc-fat" min="1" max="10" step="1" value="${q.fatigue}"></div>
        <div class="row wrap"><button class="btn primary" data-act="qc-save">Guardar check-in</button><a class="btn ghost" href="#recuperacion">Check-in completo</a></div>`;
    }
    return h + "</section>";
  }
  function historyPanel(d, st) {
    const list = st.done.slice().reverse(), prsBy = {};
    for (const pr of st.prs) prsBy[pr.sid] = (prsBy[pr.sid] || 0) + 1;
    const shown = list.slice(0, ui.histN);
    return `<section class="panel"><h2>Historial</h2>${list.length ? `<ol class="hist" id="hist">${shown.map(s => histItem(s, prsBy[s.id] || 0)).join("")}</ol>${list.length > shown.length ? `<button class="btn" data-act="hist-more">Ver más (${list.length - shown.length})</button>` : ""}` : `<p class="muted">Cuando termines tu primera sesión, aparece acá.</p>`}</section>`;
  }
  function histItem(s, nPR) {
    const ss = L.sessionStats(s), id = esc(s.id);
    if (s.kind === "box") {
      const b = s.box || {};
      return `<li><details id="h-${id}" data-hist="${id}"${ui.histOpen === s.id ? " open" : ""}><summary><span class="hd">${esc(L.fdate(s.date))}</span><b>${ic("boxeo", "ico", "")} Boxeo</b><span class="hm">${esc(`${b.done ?? 0}/${b.rounds ?? 0} rounds · ${NF0.format(b.kcal || 0)} kcal${ss.dur ? ` · ${ss.dur} min` : ""}`)}</span></summary>
      <div class="hbody"><p>${esc(BX.intOf(b.int).n)} · rounds de ${esc(BX.mmss(b.round || 0))} · descanso ${esc(b.rest ? BX.mmss(b.rest) : "sin descanso")}</p>
      <div class="row wrap"><button class="btn sm ghost" data-act="sess-del" data-id="${id}">Borrar</button></div></div></details></li>`;
    }
    if (s.kind === "abs") return `<li><details id="h-${id}" data-hist="${id}"${ui.histOpen === s.id ? " open" : ""}><summary><span class="hd">${esc(L.fdate(s.date))}</span><b>Abdominales</b><span class="hm">${esc(`${s.abs?.reps || 0} reps · ${NF0.format(s.abs?.kcal || 0)} kcal`)}</span></summary>
      <div class="hbody"><p>Al cerrar la sesión de la rutina.</p><div class="row wrap"><button class="btn sm ghost" data-act="sess-del" data-id="${id}">Borrar</button></div></div></details></li>`;
    if (s.kind === "act") {
      const a = s.act || {}, more = [`Intensidad ${L.actIntOf(a.int).n.toLowerCase()}`, actPace(a)].filter(Boolean).join(" · ");
      return `<li><details id="h-${id}" data-hist="${id}"${ui.histOpen === s.id ? " open" : ""}><summary><span class="hd">${esc(L.fdate(s.date))}</span><b>${esc(L.actOf(a.type).n)}</b><span class="hm">${esc(actMeta(a))}</span></summary>
      <div class="hbody"><p>${esc(more)}. Registrada por vos.</p>
      <div class="row wrap"><button class="btn sm ghost" data-act="sess-del" data-id="${id}">Borrar</button></div></div></details></li>`;
    }
    const lines = (s.ex || []).map(ex => { const e = EX[ex.ex], ds = L.doneSets(ex); return ds.length ? `<li><b>${esc(e?.n || ex.ex)}</b>: ${esc(L.lastStr({ sets: ds }, e?.unit))}</li>` : ""; }).join("");
    return `<li><details id="h-${id}" data-hist="${id}"${ui.histOpen === s.id ? " open" : ""}><summary><span class="hd">${esc(L.fdate(s.date))}</span><b>${esc(s.name)}</b><span class="hm">${plural(ss.sets, "serie", "series")} · ${esc(L.fnum(Math.round(ss.vol)))} kg${ss.dur ? ` · ${ss.dur} min` : ""}</span>${nPR ? `<span class="prb">${ic("star", "ico", "Récords")} ${nPR}</span>` : ""}</summary>
      <div class="hbody"><ul>${lines}</ul>${s.srpe ? `<p>Esfuerzo de la sesión: ${s.srpe}/10</p>` : ""}${s.notes ? `<p class="note">${esc(s.notes)}</p>` : ""}
      <div class="row wrap"><button class="btn sm" data-act="sess-edit" data-id="${id}">Editar</button><button class="btn sm ghost" data-act="sess-del" data-id="${id}">Borrar</button></div></div></details></li>`;
  }
  function clockTxt(start) {
    const s = Math.max(0, Math.floor((Date.now() - start) / 1000)), h = Math.floor(s / 3600);
    return (h ? h + ":" + L.pad2(Math.floor((s % 3600) / 60)) : Math.floor(s / 60)) + ":" + L.pad2(s % 60);
  }
  function sessionView(d, s) {
    const editing = s.status === "done", ss = L.sessionStats(s), total = s.ex.reduce((a, ex) => a + ex.sets.length, 0);
    let h = `<h1 class="vt">Entrenamiento</h1><section class="panel sesshead">
      <div class="shl"><h2>${esc(s.name)}</h2><p class="muted">${esc(cap(L.fdate(s.date)))}${s.week && s.week.i >= 0 ? ` · Semana ${s.week.i + 1} · ${esc(s.week.name)}` : ""}${s.readiness != null ? ` · Preparación ${s.readiness}` : ""}</p></div>
      ${editing ? `<span class="tag">Editando una sesión terminada</span>` : `<div class="clock" role="timer" aria-label="Tiempo de sesión"><span id="sess-clock" data-start="${s.start}">${clockTxt(s.start)}</span></div>`}
      <div class="prog">${meter("Series", total ? ss.sets / total : 0, `${ss.sets}/${total}`, "aqua")}</div></section>`;
    if (!editing && s.readiness != null && s.readiness < 50) h += `<p class="note-low">${ic("down")} Preparación baja: ya ajustamos una serie menos y más reps en reserva.</p>`;
    if (!editing && s.warm && !s.warm.done && WARM[s.warm.k]) h += warmCard(s.warm);
    h += s.ex.map(ex => exCard(d, s, ex)).join("");
    if (!s.ex.length) h += `<section class="panel"><p class="muted">Agregá ejercicios para empezar.</p></section>`;
    h += `<div class="sessf row wrap"><button class="btn" data-act="ex-add">+ Agregar ejercicio</button>${editing
      ? `<button class="btn primary big" data-act="sess-done-edit">Listo</button><button class="btn ghost" data-act="sess-del" data-id="${esc(s.id)}">Borrar sesión</button>`
      : `<button class="btn primary big" data-act="sess-finish">Terminar sesión</button><button class="btn ghost" data-act="sess-discard">Descartar sesión</button>`}</div>`;
    return h;
  }
  function warmCard(w) {
    const k = WARM[w.k];
    return `<section class="panel warm" id="warm"><h2>Calentamiento</h2>
      <div class="warm-row"><canvas class="fig" data-fig="${k.a}" data-tool="none" width="64" height="56" aria-hidden="true"></canvas>
      <div><p class="big">${esc(k.n)} · ${w.min} min</p><p>${esc(k.d)}</p><p class="muted">Después, hacé una o dos series livianas del primer ejercicio.</p></div></div>
      <div class="seg" role="radiogroup" aria-label="Cómo calentar">${Object.entries(WARM).map(([id, x]) => radioChip("warm-k", id, x.n, w.k === id)).join("")}</div>
      <div class="acts"><button class="btn primary" data-act="warm-go">Empezar ${w.min} min</button><button class="btn" data-act="warm-ok">Listo</button><button class="btn ghost" data-act="warm-skip">Saltear</button></div></section>`;
  }
  function prFlags(d, s, ex) {
    const pb = L.prevBest(d.sessions, ex.ex, s.id);
    let e1 = pb.e1, r = pb.r;
    for (const x of s.ex) if (x.ex === ex.ex && x !== ex) for (const z of x.sets) if (z.done) { const w = L.num(z.w) || 0; if (w > 0) e1 = Math.max(e1, L.setE1(z)); else r = Math.max(r, L.num(z.r) || 0); }
    return ex.sets.map(z => {
      if (!z.done) return false;
      const w = L.num(z.w) || 0;
      if (w > 0) { const v = L.setE1(z), hit = pb.e1 > 0 && v > e1 + 0.05; e1 = Math.max(e1, v); return hit; }
      const rr = L.num(z.r) || 0, hit = pb.r > 0 && rr > r; r = Math.max(r, rr); return hit;
    });
  }
  function exCard(d, s, ex) {
    const e = EX[ex.ex] || { id: ex.ex, n: ex.ex, a: "idle", tool: "none", unit: "reps" }, t = ex.target || {}, sec = e.unit === "s", k = esc(ex.uid);
    const prs = prFlags(d, s, ex);
    let prevW = null;
    const rows = ex.sets.map((st, j) => {
      const id = `${k}-${j}`, phW = prevW ?? (t.w > 0 ? t.w : null);
      if (st.w != null) prevW = st.w;
      return `<tr class="${st.done ? "done" : ""}"><td class="sn">${prs[j] ? ic("star", "ico", "Récord") : j + 1}</td>
        <td><input id="w-${id}" class="num" data-u="${k}" data-j="${j}" data-set="w" inputmode="decimal" autocomplete="off" value="${st.w ?? ""}" placeholder="${phW != null ? esc(L.fnum(phW)) : isBW(e) ? "PC" : "kg"}" aria-label="Kilos, serie ${j + 1}"></td>
        <td><input id="r-${id}" class="num" data-u="${k}" data-j="${j}" data-set="r" inputmode="numeric" autocomplete="off" value="${st.r ?? ""}" placeholder="${t.reps ?? t.lo ?? ""}" aria-label="${sec ? "Segundos" : "Repeticiones"}, serie ${j + 1}"></td>
        <td><select id="p-${id}" data-u="${k}" data-j="${j}" data-set="rpe" aria-label="RPE, serie ${j + 1}">${rpeOpts(st.rpe)}</select></td>
        <td><select id="i-${id}" data-u="${k}" data-j="${j}" data-set="rir" aria-label="RIR, serie ${j + 1}">${rirOpts(st.rir)}</select></td>
        <td><button id="ok-${id}" class="okb" data-act="set-ok" data-u="${k}" data-j="${j}" aria-pressed="${st.done ? "true" : "false"}" aria-label="Serie ${j + 1} hecha">${ic("check")}</button></td></tr>${st.done && st.rest ? `<tr class="restrow"><td></td><td colspan="5">${ic("clock", "ico sm")} ${L.ftime(st.rest)} de descanso antes de esta serie</td></tr>` : ""}`;
    }).join("");
    const reco = t.status && t.why ? `<div class="reco ${t.status}">${statusIcon(t.status)}<div><b>${esc(STATUS_N[t.status] || "")}.</b> ${esc(t.why)}${(t.notes || []).length ? `<ul>${t.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}</div></div>` : "";
    return `<section class="panel excard" id="ex-${k}">
      <div class="exh">${fig(ex.ex)}<div class="exht"><h3><button class="link" data-act="ex-open" data-ex="${esc(e.id)}">${esc(e.n)}</button></h3>
        <p class="meta">${t.sets ?? ex.sets.length} × ${t.lo ?? "?"}–${t.hi ?? "?"} ${sec ? "s" : "reps"} · RIR ${t.rir ?? "—"} · descanso ${L.ftime(t.rest || 90)}${t.focus ? ` · ${esc(t.focus)}` : ""}</p>
        ${t.last ? `<p class="last">Última vez (${esc(L.fshort(t.lastDate))}): ${esc(t.last)}</p>` : ""}</div></div>
      ${reco}
      <div class="scroll"><table class="sets"><thead><tr><th scope="col">Serie</th><th scope="col">Kg</th><th scope="col">${sec ? "Seg" : "Reps"}</th><th scope="col">RPE</th><th scope="col">RIR</th><th scope="col"><span class="vh">Hecha</span></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="row wrap exf"><button class="btn sm" data-act="set-add" data-u="${k}">+ Serie</button><button class="btn sm" data-act="set-del" data-u="${k}"${ex.sets.length ? "" : " disabled"}>− Serie</button><button class="btn sm" data-act="ex-swap" data-u="${k}">Alternativas</button><button class="btn sm ghost" data-act="ex-del" data-u="${k}">Quitar</button></div></section>`;
  }
  function sessFor(exUid) {
    const d = ST.data(), s0 = currentSession(d);
    if (!s0) return null;
    const s = clone(s0);
    return { d, s, ex: exUid ? s.ex.find(x => x.uid === exUid) : null };
  }
  const compactTarget = t => (t ? { sets: t.sets, lo: t.lo, hi: t.hi, rir: t.rir, rest: t.rest, w: t.w ?? null, reps: t.reps ?? null, status: t.status || null, focus: t.focus || null } : null);

  // ---------- temporizador de descanso ----------
  const timer = { end: 0, total: 0, on: false, done: false };
  let actx = null;
  function ensureAudio() {
    if (actx) { if (actx.state !== "running") actx.resume().catch(() => {}); return; }
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; }
  }
  function beep() {
    if (!actx || !ui.sound) return;
    try {
      const t0 = actx.currentTime;
      [0, 0.16, 0.32].forEach((dt, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = "square"; o.frequency.value = i === 2 ? 1320 : 880;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.07, t0 + dt + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.12);
        o.connect(g).connect(actx.destination);
        o.start(t0 + dt); o.stop(t0 + dt + 0.14);
      });
    } catch { /* sin sonido */ }
  }
  // lab: textos del timer mientras corre y al terminar (por defecto, los del descanso entre series).
  function startRest(sec, lab = null) { timer.total = sec; timer.end = Date.now() + sec * 1000; timer.on = true; timer.done = false; timer.lab = lab; paintTimer(); }
  function stopRest() { timer.on = false; paintTimer(); }
  function paintTimer() {
    const el = $("#timer");
    if (!timer.on) { el.hidden = true; document.body.classList.remove("has-timer"); return; }
    el.hidden = false; document.body.classList.add("has-timer");
    const left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
    if (left <= 0 && !timer.done) {
      timer.done = true; beep();
      try { navigator.vibrate?.([120, 60, 120]); } catch { /* nada */ }
      $("#sr").textContent = timer.lab ? timer.lab[1] : "Terminó el descanso.";
      setTimeout(() => { if (timer.on && timer.done && Date.now() - timer.end > 5000) stopRest(); }, 5600);
    }
    $("#t-label").textContent = timer.lab ? timer.lab[timer.done ? 1 : 0] : timer.done ? "¡A la próxima serie!" : "Descanso";
    $("#t-time").textContent = L.ftime(left);
    $("#t-fill").style.width = (timer.total ? Math.min(100, (1 - left / timer.total) * 100) : 100) + "%";
    el.classList.toggle("done", timer.done);
  }
  setInterval(() => {
    if (timer.on) paintTimer();
    const c = $("#sess-clock");
    if (c) c.textContent = clockTxt(+c.dataset.start);
    try { fastTick(); } catch (e) { console.error(e); }
  }, 250);

  // ---------- EJERCICIOS ----------
  VIEW.ejercicios = d => {
    const p = d.profile;
    after.push(renderExGrid);
    return `<h1 class="vt">Ejercicios</h1><p class="lead">${EXERCISES.length} ejercicios con animación, técnica correcta, músculos involucrados y alternativas.</p>
      <div class="panel filters">
        <label class="fld"><span>Buscar</span><input type="search" id="ex-q" value="${esc(ui.exQ)}" placeholder="Nombre o músculo" autocomplete="off"></label>
        <div class="chips scroll" role="group" aria-label="Filtrar por músculo">${[["", "Todos"], ...MUSCLES.map(m => [m.id, m.n])].map(([id, n]) => `<button class="chipb" id="exm-${id || "all"}" data-act="ex-m" data-m="${id}" aria-pressed="${ui.exM === id}">${esc(n)}</button>`).join("")}</div>
        <label class="chk"><input type="checkbox" id="ex-own"${ui.exOwn && p ? " checked" : ""}${p ? "" : " disabled"}><span>Solo con mi equipamiento${p ? "" : " (creá tu perfil primero)"}</span></label>
      </div>
      <p class="count" id="ex-count" aria-live="polite"></p><div class="exgrid" id="exgrid"></div>`;
  };
  function renderExGrid() {
    const g = $("#exgrid");
    if (!g) return;
    const p = ST.data().profile, q = norm(ui.exQ);
    const list = EXERCISES.filter(e => (!ui.exM || e.m.includes(ui.exM) || e.s.includes(ui.exM))
      && (!q || norm(e.n).includes(q) || [...e.m, ...e.s].some(m => norm(MN[m]).includes(q)))
      && (!ui.exOwn || !p || L.exCheck(e.id, p).ok))
      .sort((a, b) => (ui.exM ? (b.m.includes(ui.exM) ? 1 : 0) - (a.m.includes(ui.exM) ? 1 : 0) : 0));
    $("#ex-count").textContent = list.length === 1 ? "1 ejercicio" : `${list.length} ejercicios`;
    g.innerHTML = list.map(e => {
      const c = p ? L.exCheck(e.id, p) : null;
      return `<button class="exc" data-act="ex-open" data-ex="${e.id}">${fig(e.id, "card")}<span class="nm">${esc(e.n)}</span><span class="mus">${esc(e.m.map(m => MN[m]).join(" · "))}</span><span class="tags"><span class="tag">${e.k === "c" ? "Compuesto" : "Aislamiento"}</span>${c && !c.ok ? `<span class="tag warn">Falta equipo</span>` : ""}${c && c.risk.length ? `<span class="tag warn">Cuidado: ${esc(c.risk.map(r => AREA_N[r.area].toLowerCase()).join(", "))}</span>` : ""}</span></button>`;
    }).join("") || `<p class="muted">No hay ejercicios con esos filtros.</p>`;
    mountFigs(g);
  }
  let exdCtl = null;
  function openExercise(id) {
    const e = EX[id];
    if (!e) return;
    const d = ST.data(), p = d.profile, c = p ? L.exCheck(id, p) : null;
    let best = null;
    for (const x of L.history(d.sessions, id)) { const b = L.bestOf(x), v = b.e1 > 0 ? b.e1 : b.reps; if (!best || v > best.v) best = { v, date: x.date, bw: !(b.e1 > 0) }; }
    exdCtl = { speed: 1, paused: false, onPhase: l => { const el = $("#exd-phase"); if (el) el.textContent = l; } };
    const yt = "https://www.youtube.com/results?search_query=" + encodeURIComponent(e.n + " técnica");
    const mlist = ms => ms.map(m => MN[m]).join(", ");
    const warns = c ? [...c.missing.map(m => "Te falta " + eqTxt(m).toLowerCase()), ...c.risk.map(r => `Tenés una limitación ${r.sev} en ${AREA_N[r.area].toLowerCase()}`)] : [];
    const body = `<div class="exd">
      <div class="exd-a"><canvas id="exd-fig" class="fig xl" width="64" height="56" role="img" aria-label="Animación de ${esc(e.n)}"></canvas>
        <div class="exd-c"><button class="btn sm" id="exd-play" data-act="exd-play" aria-pressed="false">Pausa</button>
          <div class="seg" role="group" aria-label="Velocidad">${[0.5, 1, 2].map(v => `<button class="chipb" data-act="exd-speed" data-v="${v}" aria-pressed="${v === 1}">${v === 0.5 ? "0,5×" : v + "×"}</button>`).join("")}</div>
          <span class="phase" id="exd-phase"></span></div>
        <p class="tempo"><b>Tempo:</b> ${esc(e.tempo || "Controlado")}</p></div>
      <div class="exd-i">
        <p class="tags"><span class="tag">${e.k === "c" ? "Compuesto" : "Aislamiento"}</span><span class="tag">${esc(e.eq.length ? e.eq.map(eqTxt).join(" + ") : "Sin equipamiento")}</span><span class="tag">${e.inc > 0 ? `Saltos de ${esc(L.fkg(e.inc))}` : "Peso corporal"}</span></p>
        ${warns.length ? `<p class="warnt">${esc(warns.join(". "))}.</p>` : ""}
        <h3>Técnica correcta</h3><ol class="tech">${e.t.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
        <h3>Errores comunes</h3><ul class="errs">${e.e.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
        <h3>Músculos involucrados</h3>
        <div class="musc"><canvas id="exd-body" class="body" role="img" aria-label="Mapa muscular. Principales: ${esc(mlist(e.m))}${e.s.length ? ". Secundarios: " + esc(mlist(e.s)) : ""}"></canvas>
          <ul class="mlist"><li><i class="sw" style="background:${RAMP[2]}"></i><span><b>Principales:</b> ${esc(mlist(e.m))}</span></li>${e.s.length ? `<li><i class="sw" style="background:${RAMP[0]}"></i><span><b>Secundarios:</b> ${esc(mlist(e.s))}</span></li>` : ""}</ul></div>
        <h3>Alternativas</h3>${e.alts.length ? `<div class="alts row wrap">${e.alts.filter(a => EX[a]).map(a => `<button class="btn sm" data-act="ex-open" data-ex="${a}">${esc(EX[a].n)}</button>`).join("")}</div>` : `<p class="muted">Para este ejercicio no cargamos alternativas.</p>`}
        <p><a class="ext" href="${yt}" target="_blank" rel="noopener noreferrer">Ver videos reales en YouTube</a></p>
        ${best ? `<p class="best">${ic("star")} Tu mejor marca: ${best.bw ? esc(best.v + (e.unit === "s" ? " s" : " reps")) : "1RM estimado de " + esc(L.fkg(Math.round(best.v * 2) / 2))} (${esc(L.fshort(best.date))})</p>` : ""}
        ${p && d.plan?.days.length ? `<div class="row wrap end"><label class="fld inline"><span>Agregar a</span><select id="exd-day">${d.plan.days.map(x => `<option value="${esc(x.id)}">${esc(x.n)}</option>`).join("")}</select></label><button class="btn" data-act="exd-add" data-ex="${e.id}">Agregar a la rutina</button></div>` : ""}
      </div></div>`;
    openModal({ title: e.n, body, wide: true, onClose: () => { exdCtl = null; } });
    mountFigure($("#exd-fig"), e.a, e.tool, exdCtl);
    drawBody($("#exd-body"), m => (e.m.includes(m) ? RAMP[2] : e.s.includes(m) ? RAMP[0] : null));
  }
  // Selector de ejercicios (para la rutina y la sesión)
  function openPicker(title, ids, onPick) {
    ui.pick = { onPick, q: "", all: !ids, ids: ids || [] };
    openModal({ title, wide: true, body: pickerBody(), onClose: () => { ui.pick = null; } });
    mountFigs($("#modal"));
  }
  function pickerList() {
    const p = ST.data().profile, pk = ui.pick;
    let list = pk.all ? EXERCISES : pk.ids.map(id => EX[id]).filter(Boolean);
    const q = norm(pk.q);
    if (q) list = list.filter(e => norm(e.n).includes(q) || e.m.some(m => norm(MN[m]).includes(q)));
    return list.map(e => {
      const c = L.exCheck(e.id, p);
      const extra = [!c.ok ? "falta " + c.missing.map(m => eqTxt(m).toLowerCase()).join(", ") : "", c.risk.length ? "cuidado: " + c.risk.map(r => AREA_N[r.area].toLowerCase()).join(", ") : ""].filter(Boolean).join(" · ");
      return `<li><button class="pick" data-act="pick" data-ex="${e.id}">${fig(e.id, "thumb sm")}<span><b>${esc(e.n)}</b><small>${esc(e.m.map(m => MN[m]).join(", "))}${extra ? " · " + esc(extra) : ""}</small></span></button></li>`;
    }).join("") || `<li class="muted">No hay coincidencias.</li>`;
  }
  function pickerBody() {
    const pk = ui.pick;
    return `${pk.all ? `<label class="fld"><span>Buscar</span><input type="search" id="pk-q" placeholder="Nombre o músculo" value="${esc(pk.q)}" autocomplete="off"></label>` : `<p class="muted">Trabajan los mismos músculos. Arriba, las que podés hacer con tu equipamiento.</p>`}
      <ul class="picklist" id="pk-list">${pickerList()}</ul>${!pk.all ? `<button class="btn ghost" data-act="pick-all">Ver todos los ejercicios</button>` : ""}`;
  }

  // ---------- PROGRESIÓN ----------
  VIEW.progresion = d => {
    if (!d.profile) return needProfile("Progresión");
    const st = stats(d), t = st.t, p = d.profile, wi = st.wi;
    const nextWi = d.plan ? L.weekInfo(d.plan, L.addDays(t, 7)) : null;
    let h = `<h1 class="vt">Progresión</h1><p class="lead">Recomendaciones de carga, volumen y repeticiones según cómo rendiste en tus últimas sesiones.</p>
      <section class="panel"><h2>${wi && !wi.pre ? `Semana ${wi.i + 1} de ${wi.W}: ${esc(wi.name)}` : "Tu ciclo"}</h2><p>${esc(L.PHASE_D[wi?.name] || "Generá tu rutina para tener un ciclo.")}</p>${nextWi && !nextWi.pre ? `<p class="muted">La semana que viene: ${esc(nextWi.name)}.</p>` : ""}
      <h3>Qué te recomendamos</h3><ul class="advice">${advice(d, st).map(a => `<li>${ic(a.i, "ico st", "")}<span>${esc(a.t)}</span></li>`).join("")}</ul></section>`;
    const nx = nextPlanned(d, t);
    if (nx) {
      const recs = previewDay(d, nx.day, nx.date);
      h += `<section class="panel"><h2>Próxima sesión: ${esc(nx.day.n)}</h2><p class="muted">${esc(cap(L.fdate(nx.date)))}${nx.date === t ? " · hoy" : ""}</p><div class="recos">${recs.map(r => {
        const e = EX[r.ex], tg = r.target;
        return `<article class="rc ${tg.status}">${fig(r.ex, "thumb")}<div><h3>${esc(e.n)}</h3><p class="sug">${tg.w > 0 ? `<b>${esc(L.fkg(tg.w))}</b> × ` : ""}${tg.lo}–${tg.hi} ${unitOf(e)} · ${plural(tg.sets, "serie", "series")} · RIR ${tg.rir}</p><p class="stl">${statusIcon(tg.status)} ${esc(STATUS_N[tg.status])}</p><p class="why">${esc(tg.why)}</p>${tg.notes.length ? `<ul class="notes">${tg.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}</div></article>`;
      }).join("")}</div></section>`;
    }
    const ids = [...new Set(st.done.flatMap(s => (s.ex || []).map(x => x.ex)))].filter(id => EX[id]);
    if (ids.length) {
      const rows = ids.map(id => {
        const hs = L.history(d.sessions, id), tr = L.exTrend(d.sessions, id, t), last = hs[hs.length - 1];
        const stalled = L.isStalled(hs);
        const state = stalled ? ["keep", "Estancado"] : tr.d == null ? ["new", "Pocos datos"] : tr.d > 1 ? ["up", "Mejorando"] : tr.d < -1 ? ["down", "Bajando"] : ["keep", "Estable"];
        return { id, n: EX[id].n, tr, last, state, count: hs.length };
      }).sort((a, b) => b.count - a.count);
      h += `<section class="panel"><h2>Todos tus ejercicios</h2><div class="scroll"><table class="tbl"><thead><tr><th scope="col">Ejercicio</th><th scope="col">Mejor marca (4 sem)</th><th scope="col">Cambio</th><th scope="col">Última sesión</th><th scope="col">Estado</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row"><button class="link" data-act="ex-open" data-ex="${r.id}">${esc(r.n)}</button></th><td>${r.tr.cur > 0 ? esc(r.tr.bw ? r.tr.cur + (EX[r.id].unit === "s" ? " s" : " reps") : L.fkg(Math.round(r.tr.cur))) : "—"}</td><td>${r.tr.d == null ? "—" : esc(sign(r.tr.d) + "%")}</td><td>${r.last ? esc(L.fshort(r.last.date) + ": " + L.lastStr(r.last, EX[r.id].unit)) : "—"}</td><td><span class="stc">${statusIcon(r.state[0])} ${esc(r.state[1])}</span></td></tr>`).join("")}</tbody></table></div><p class="muted">Mejor marca: 1RM estimado con la fórmula de Epley ajustada por RIR; en peso corporal, máximo de repeticiones.</p></section>`;
    }
    const ms = L.muscleSets(d.sessions, L.addDays(t, -6), t);
    const rowsV = MUSCLES.map(m => { const tg = L.volTarget(p, m.id), v = ms[m.id]; return { m, v, tg, adv: L.volumeAdvice(v, tg) }; });
    h += `<section class="panel"><h2>Volumen semanal por músculo</h2><p class="muted">Series efectivas de los últimos 7 días (músculo principal cuenta 1, secundario ½) contra el rango recomendado para tu objetivo y experiencia.</p>${volBars(rowsV)}
      ${tableTwin(["Músculo", "Series (7 días)", "Objetivo", "Recomendación"], rowsV.map(r => [r.m.n, L.fnum(r.v), `${r.tg[0]}–${r.tg[1]}`, r.adv.t]))}</section>`;
    return h;
  };
  function volBars(rows, perf) {
    const max = Math.max(1, ...rows.map(r => Math.max(r.v, r.tg[1]))) * 1.08, pc = v => Math.round((v / max) * 1000) / 10;
    return `<div class="hbars"><p class="hb-key"><i class="sw band"></i> Rango objetivo <i class="sw fillk"></i> Tus series</p>${rows.map(r => {
      const extra = perf ? (perf[r.m.id] != null ? sign(perf[r.m.id]) + "% fuerza" : "Sin datos de fuerza") : r.adv.t;
      return `<div class="hbar" tabindex="0" data-tip="${esc(`${r.m.n}|${L.fnum(r.v)} series por semana|Objetivo ${r.tg[0]}–${r.tg[1]}|${extra}`)}"><span class="hl">${esc(r.m.n)}</span><span class="trk"><span class="band" style="left:${pc(r.tg[0])}%;width:${pc(r.tg[1] - r.tg[0])}%"></span><span class="fill" style="width:${pc(r.v)}%"></span></span><span class="hv">${esc(L.fnum(r.v))}</span><span class="ha ${perf ? "" : r.adv.k}">${perf ? (perf[r.m.id] != null ? ic(perf[r.m.id] >= 0 ? "up" : "down", "ico sm", "") + " " + esc(sign(perf[r.m.id]) + "%") : "—") : (r.adv.k === "ok" ? ic("check", "ico sm", "") : ic(r.adv.k === "low" ? "up" : "down", "ico sm", "")) + " " + esc(r.adv.t)}</span></div>`;
    }).join("")}</div>`;
  }
  function advice(d, st) {
    const out = [], t = st.t, p = d.profile;
    if (!st.done.length) return [{ i: "star", t: "Registrá tus primeras sesiones: con dos o tres ya podemos recomendarte cargas, repeticiones y volumen." }];
    if (st.wi?.deload) out.push({ i: "deload", t: "Semana de descarga: hacé la mitad de las series con un 10% menos de carga y priorizá el descanso." });
    const rs = d.recList.filter(r => r.date >= L.addDays(t, -6)).map(L.readiness);
    if (rs.length >= 3) {
      const avg = Math.round(rs.reduce((a, b) => a + b, 0) / rs.length);
      if (avg < 55 && !st.wi?.deload) out.push({ i: "down", t: `Tu preparación promedio de la semana es baja (${avg}): considerá adelantar la descarga o sacar una serie por ejercicio.` });
      else if (avg >= 75) out.push({ i: "up", t: `Venís bien recuperado (${avg} de preparación promedio): buen momento para apretar.` });
    }
    const ids = [...new Set(st.done.flatMap(s => (s.ex || []).map(x => x.ex)))];
    const stalled = ids.filter(id => L.isStalled(L.history(d.sessions, id)));
    if (stalled.length) out.push({ i: "keep", t: `${stalled.length === 1 ? "Un ejercicio estancado" : stalled.length + " ejercicios estancados"}: ${stalled.slice(0, 3).map(L.exName).join(", ")}. Probá otro rango de reps o una alternativa.` });
    const ms = L.muscleSets(d.sessions, L.addDays(t, -6), t), low = [], high = [];
    for (const m of MUSCLES) { const a = L.volumeAdvice(ms[m.id], L.volTarget(p, m.id)); if (a.k === "low") low.push(m.n.toLowerCase()); if (a.k === "high") high.push(m.n.toLowerCase()); }
    if (low.length) out.push({ i: "up", t: `Esta semana te falta volumen en ${listY(low.slice(0, 4))}${low.length > 4 ? " y otros" : ""}.` });
    if (high.length) out.push({ i: "down", t: `Mucho volumen en ${listY(high.slice(0, 3))}: si no progresás, sacá algunas series.` });
    const perf = Object.values(L.musclePerf(d.sessions, L.addDays(t, -27), t));
    if (perf.length) { const avg = perf.reduce((a, b) => a + b, 0) / perf.length; out.push({ i: avg >= 0 ? "up" : "down", t: `Tu fuerza estimada ${avg >= 0 ? "subió" : "bajó"} ${L.fnum(Math.abs(avg))}% en promedio en las últimas 4 semanas.` }); }
    return out.length ? out : [{ i: "check", t: "Vas bien: seguí la progresión del plan." }];
  }

  // ---------- RECUPERACIÓN ----------
  const newRec = date => ({ date, sleep: 7.5, quality: 3, fatigue: 4, stress: 2, sore: {}, pain: {}, note: "" });
  VIEW.recuperacion = d => {
    const t = L.today();
    if (!ui.recDate || ui.recDate > t) ui.recDate = t;
    const date = ui.recDate, saved = d.rec[date];
    if (!ui.rdraft || ui.rdraft.date !== date || (!ui.rdirty && saved && saved.upd !== ui.rdraft.upd)) { ui.rdraft = saved ? clone(saved) : newRec(date); ui.rdirty = false; }
    const r = ui.rdraft;
    after.push(() => {
      const c = $("#rs-body");
      drawBody(c, m => (r.sore[m] ? RAMP[r.sore[m] - 1] : null));
      c.addEventListener("click", e => { const m = bodyHit(c, e); if (m) cycleSore(m); });
    });
    let h = `<h1 class="vt">Recuperación</h1><p class="lead">Registrá sueño, fatiga y molestias: ajustamos las recomendaciones de entrenamiento según cómo llegás.</p>
      <section class="panel rform"><div class="datenav"><button class="btn sm" id="rd-prev" data-act="rd-prev" aria-label="Día anterior">‹</button><h2>${esc(cap(L.fdate(date)))}${date === t ? " · hoy" : ""}</h2><button class="btn sm" id="rd-next" data-act="rd-next" aria-label="Día siguiente"${date >= t ? " disabled" : ""}>›</button>${date !== t ? `<button class="btn sm ghost" data-act="rd-today">Hoy</button>` : ""}</div>
      <p class="muted">${saved ? (ui.rdirty ? "Tenés cambios sin guardar." : "Check-in guardado. Podés cambiarlo y volver a guardar.") : "Todavía no hiciste el check-in de este día."}</p>
      <div class="g2"><div class="fld"><span id="rs-sleep-l">Horas de sueño</span><div class="stepper" role="group" aria-labelledby="rs-sleep-l"><button class="btn sm" id="rs-sleep-m" data-act="rs-sleep" data-d="-0.5" aria-label="Menos horas">−</button><output id="rs-sleep" aria-live="polite">${esc(L.fnum(r.sleep))} h</output><button class="btn sm" id="rs-sleep-p" data-act="rs-sleep" data-d="0.5" aria-label="Más horas">+</button></div></div>
        <div class="fld"><label for="rs-fat">Fatiga percibida: <b id="rs-fat-v">${r.fatigue} · ${fatN(r.fatigue)}</b></label><input type="range" id="rs-fat" min="1" max="10" step="1" value="${r.fatigue}"><span class="rlab" aria-hidden="true"><span>Fresco</span><span>Agotado</span></span></div></div>
      <fieldset class="fs"><legend>Calidad del sueño</legend><div class="seg">${Q_N.map((n, i) => radioChip("rs-q", i + 1, n, r.quality === i + 1)).join("")}</div></fieldset>
      <fieldset class="fs"><legend>Estrés</legend><div class="seg">${STRESS_N.map((n, i) => radioChip("rs-st", i + 1, n, r.stress === i + 1)).join("")}</div></fieldset>
      <h3>Molestias musculares</h3><p class="muted">Tocá el músculo en el cuerpo o en la lista: cada toque sube el nivel (leve, media, fuerte) y el cuarto la borra.</p>
      <div class="sore"><canvas id="rs-body" class="body big" role="img" aria-label="Mapa de molestias musculares"></canvas>
        <div class="chips">${MUSCLES.map(m => { const v = r.sore[m.id] || 0; return `<button class="chipb${v ? " on" : ""}" id="rs-sore-${m.id}" data-act="rs-sore" data-m="${m.id}" aria-label="${esc(m.n)}: ${SORE_N[v].toLowerCase()}">${v ? `<i class="sw" style="background:${RAMP[v - 1]}"></i>` : ""}${esc(m.n)}${v ? ` · ${SORE_N[v]}` : ""}</button>`; }).join("")}</div></div>
      <ul class="legend">${[1, 2, 3].map(v => `<li><i class="sw" style="background:${RAMP[v - 1]}"></i>${SORE_N[v]}</li>`).join("")}</ul>
      <h3>Dolor articular</h3><div class="chips">${AREAS.map(a => { const v = r.pain[a.id] || 0; return `<button class="chipb${v ? " on" : ""}" id="rs-pain-${a.id}" data-act="rs-pain" data-a="${a.id}" aria-label="${esc(a.n)}: ${PAIN_N[v].toLowerCase()}">${v ? `<i class="sw" style="background:${RAMP[v - 1]}"></i>` : ""}${esc(a.n)}${v ? ` · ${PAIN_N[v]}` : ""}</button>`; }).join("")}</div>
      <label class="fld"><span>Nota (opcional)</span><textarea id="rs-note" rows="2" maxlength="300">${esc(r.note || "")}</textarea></label>
      <div class="readyout" id="rs-out">${readyOut(r)}</div>
      <div class="row wrap"><button class="btn primary big" data-act="rs-save">${saved ? "Guardar cambios" : "Guardar check-in"}</button>${saved && ui.rdirty ? `<button class="btn ghost" data-act="rs-reset">Descartar cambios</button>` : ""}${saved ? `<button class="btn ghost" data-act="rs-del">Borrar check-in</button>` : ""}</div></section>`;
    const from = L.addDays(t, -27), recs = d.recList.filter(x => x.date >= from && x.date <= t);
    const pts = recs.map(x => { const v = L.readiness(x); return { x: L.diffDays(x.date, from), y: v, xl: L.fshort(x.date), tip: [cap(L.fdate(x.date)), `Preparación ${v}`, L.readyInfo(v).t] }; });
    const bars = Array.from({ length: 28 }, (_, i) => { const dt = L.addDays(from, i), x = d.rec[dt]; return { xl: L.fshort(dt), v: x ? x.sleep : 0, tip: [cap(L.fdate(dt)), x ? `${L.fnum(x.sleep)} h de sueño` : "Sin check-in", x ? `Calidad: ${Q_N[(x.quality || 3) - 1].toLowerCase()}` : ""] }; });
    after.push(() => {
      lineChart($("#ch-ready"), pts, { aria: "Preparación de los últimos 28 días", yMin: 0, yMax: 100, empty: "Hacé check-ins para ver tu preparación día a día." });
      colChart($("#ch-sleep"), bars, { aria: "Horas de sueño de los últimos 28 días", fmt: v => L.fnum(v) + " h", fmtAxis: v => L.fnum(v), empty: "Todavía no registraste horas de sueño." });
    });
    const soreCount = {};
    for (const x of recs) for (const [m, v] of Object.entries(x.sore || {})) if (v) soreCount[m] = (soreCount[m] || 0) + 1;
    const top = Object.entries(soreCount).sort((a, b) => b[1] - a[1]).slice(0, 6), maxC = Math.max(1, ...top.map(x => x[1]));
    h += `<div class="g2"><section class="panel"><h2>Preparación · 28 días</h2><div class="chart" id="ch-ready"></div>${tableTwin(["Fecha", "Preparación", "Sueño (h)", "Fatiga"], recs.map(x => [L.fdate(x.date), String(L.readiness(x)), L.fnum(x.sleep), String(x.fatigue)]))}</section>
      <section class="panel"><h2>Sueño · 28 días</h2><div class="chart" id="ch-sleep"></div>${tableTwin(["Fecha", "Horas", "Calidad"], recs.map(x => [L.fdate(x.date), L.fnum(x.sleep), Q_N[(x.quality || 3) - 1]]))}</section></div>
      <section class="panel"><h2>Molestias más frecuentes · 28 días</h2>${top.length ? `<div class="hbars">${top.map(([m, c]) => `<div class="hbar simple" tabindex="0" data-tip="${esc(`${MN[m]}|${plural(c, "día", "días")} con molestias`)}"><span class="hl">${esc(MN[m])}</span><span class="trk"><span class="fill" style="width:${Math.round((c / maxC) * 100)}%"></span></span><span class="hv">${c}</span></div>`).join("")}</div>` : `<p class="muted">Sin molestias registradas en las últimas 4 semanas.</p>`}</section>`;
    return h;
  };
  function readyOut(r) {
    const v = L.readiness(r), info = L.readyInfo(v);
    return `<span class="lab">Preparación estimada</span>${hpBlock(v)}<p>${esc(info.d)}</p>`;
  }
  function touchRec() { ui.rdirty = true; const o = $("#rs-out"); if (o) o.innerHTML = readyOut(ui.rdraft); }

  // ---------- AYUNO ----------
  const HOUR = 3600e3;
  const NF0 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
  const fastOf = d => d.fast || F.emptyFast(d.profile);
  const fcfgOf = d => F.withBody(fastOf(d).cfg, d.profile);
  const hhmm = t => { const x = new Date(t); return `${L.pad2(x.getHours())}:${L.pad2(x.getMinutes())}`; };
  const durTxt = h => { const m = Math.max(0, Math.round(h * 60)); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${L.pad2(m % 60)} min` : ""}` : `${m} min`; };
  const hTxt = h => L.fnum(Math.round(h * 10) / 10) + " h";
  const clockH = h => { const s = Math.max(0, Math.floor(h * 3600)); return `${Math.floor(s / 3600)}:${L.pad2(Math.floor(s / 60) % 60)}:${L.pad2(s % 60)}`; };
  const clockHM = h => { const m = Math.max(0, Math.floor(h * 60)); return `${Math.floor(m / 60)}:${L.pad2(m % 60)}`; };
  const dayWord = t => { const day = L.dstr(new Date(t)), td = L.today(); return day === td ? "hoy" : day === L.addDays(td, -1) ? "ayer" : day === L.addDays(td, 1) ? "mañana" : L.fdate(day); };
  const whenTxt = t => dayWord(t) + " a las " + hhmm(t);
  const whenShort = t => dayWord(t) + " " + hhmm(t);
  const minLabel = m => `${L.pad2(Math.floor(m / 60) % 24)}:${L.pad2(m % 60)}`;
  const dayMin = t => { const x = new Date(t); return x.getHours() * 60 + x.getMinutes(); };
  // Próxima vez (desde ahora) que el reloj marca el minuto m del día.
  const nextAt = m => { const x = new Date(); x.setHours(Math.floor(m / 60) % 24, m % 60, 0, 0); if (x.getTime() <= Date.now()) x.setDate(x.getDate() + 1); return x.getTime(); };
  const idleNext = cfg => { const s = F.schedule(cfg); return { open: nextAt(s.open), close: nextAt(s.close), s }; };
  const fastKey = st => (st.mode === "fast" ? `fast|${st.start}|${st.pi}|${st.done}|${st.auto ? 1 : 0}` : st.mode === "eat" ? `eat|${st.start}` : `idle|${idleNext(st.cfg).close}`);
  const localDT = t => { const x = new Date(t); return `${L.dstr(x)}T${L.pad2(x.getHours())}:${L.pad2(x.getMinutes())}`; };
  // Colores del reloj del día y de la línea de tiempo (uno por fase).
  const PH_COL = ["#8fb0ab", "#5fd4c4", "#ff6b4a", "#ffd23f", "#ff9a7e"];
  const DIM_FAST = "#2b5956", DIM_WIN = "#305c3b", WIN_COL = "#7ee081";
  let dialIt = null;

  VIEW.ayuno = d => {
    const f = fastOf(d), st = F.status(f);
    const h = `<h1 class="vt">Ayuno intermitente</h1>`;
    if (!f.cfg.ok) return h + `<p class="lead">Registrá cuándo dejás de comer y cuándo volvés a comer: seguimos en vivo las fases del ayuno, las calorías que vas gastando y te avisamos en cada momento clave.</p>` + fastIntro();
    after.push(() => { const c = $("#fa-dial"); dialIt = c ? mountDial(c, dialState) : null; });
    return h + fastMain(d, f, st) + fastHistory(f) + fastPlan(d, f);
  };
  // Qué pinta el reloj del día: lo que ya ayunaste (color de cada fase), lo que falta y la ventana de comida.
  function dialState() {
    const f = ST.data().fast;
    if (!f?.cfg) return null;
    const st = F.status(f), now = Date.now(), DAY = 24 * HOUR;
    const lap = a0 => m => a0 + ((((m - dayMin(a0)) % 1440) + 1440) % 1440) * 60e3; // el minuto m dentro de las 24 h que arrancan en a0
    let ring, marks, level = 0;
    if (st.mode === "fast") {
      const T = lap(st.start);
      ring = m => { let t = T(m); while (t + DAY <= now) t += DAY; return t <= now ? PH_COL[F.phaseIdx((t - st.start) / HOUR)] : t <= st.goalAt ? DIM_FAST : DIM_WIN; };
      marks = [{ m: dayMin(st.start), c: "#f6f1e4" }, { m: dayMin(st.goalAt), c: "#ffd23f" }];
      level = st.pi + Math.min(1, (st.h - F.PHASES[st.pi].h) / 6) * 0.6;
    } else if (st.mode === "eat") {
      const T = lap(st.start);
      ring = m => { const t = T(m); return t <= now ? WIN_COL : t <= st.closeAt ? DIM_WIN : DIM_FAST; };
      marks = [{ m: dayMin(st.start), c: "#f6f1e4" }, { m: dayMin(st.closeAt), c: "#ff6b4a" }];
      level = 0.3;
    } else {
      const s = F.schedule(f.cfg), inWin = m => (s.close > s.open ? m >= s.open && m < s.close : m >= s.open || m < s.close);
      ring = m => (inWin(m) ? DIM_WIN : DIM_FAST);
      marks = [{ m: s.open, c: WIN_COL }, { m: s.close, c: "#ff6b4a" }];
    }
    return { key: fastKey(st) + "|" + Math.floor(now / 60e3), ring, marks, level, now: dayMin(now) + new Date(now).getSeconds() / 60 };
  }
  function fastIntro() {
    return `<section class="panel"><h2>Antes de empezar</h2>
      <p>El ayuno intermitente no es para todo el mundo. No lo hagas, o hablalo antes con un profesional de la salud, si:</p>
      <ul class="safe">
        <li>Estás embarazada o dando de mamar.</li>
        <li>Tenés o tuviste un trastorno de la conducta alimentaria.</li>
        <li>Tenés diabetes, o tomás medicación que baja el azúcar o que hay que tomar con comida.</li>
        <li>Tenés menos de 18 años o estás por debajo de tu peso saludable.</li>
        <li>Tenés una enfermedad del corazón, del riñón o del hígado, o cálculos en la vesícula.</li>
      </ul>
      <p>Cortá el ayuno y comé algo si sentís mareos, palpitaciones, mucha debilidad o confusión. Durante el ayuno tomá agua; café o té sin azúcar también están permitidos.</p>
      <label class="chk"><input type="checkbox" id="fa-ack"><span>Leí esto: ninguna de estas situaciones me aplica, o ya lo hablé con un profesional.</span></label>
      <p class="ferr" id="fa-err" role="alert"></p>
      <div class="row wrap"><button class="btn primary big" data-act="fa-ok">Empezar con el ayuno</button></div></section>`;
  }
  // Tarjeta principal: el reloj del día, dónde estás, la última comida, la ventana y un solo botón grande.
  function fastMain(d, f, st) {
    const cfg = fcfgOf(d), sch = F.schedule(f.cfg);
    let state, tag = "", clock, ends, btn, more, note = "", side = "";
    if (st.mode === "fast") {
      const ph = F.PHASES[st.pi];
      state = st.done ? "¡Meta cumplida!" : "Ayunando";
      tag = `<span class="ph" style="--c:${PH_COL[st.pi]}">${esc(ph.n)}</span>`;
      clock = clockH(st.h);
      ends = [["Última comida", whenShort(st.start)], [st.done ? "Podés comer desde" : "Podés comer", whenShort(st.goalAt)]];
      btn = `<button class="btn primary big" data-act="fa-eat">Terminar ayuno</button>`;
      more = `<button class="link" data-act="fa-edit">Cambiar hora de inicio</button><button class="link" data-act="fa-cancel">Descartar ayuno</button>`;
      if (st.auto) note = `Arrancó solo cuando se cerró tu ventana de comida, ${esc(whenTxt(st.start))}. Si comiste después, tocá «Cambiar hora de inicio».`;
      const b = fastBurn(d, st), bxk = b.box, dp = d.plan ? dayPlan(d, L.today()) : null;
      side = `<h3>Hasta ahora</h3><div class="fa-tiles">
          <div class="kpi"><b id="fa-kcal">${NF0.format(b.kcal)}</b><span>kcal gastadas</span></div>
          <div class="kpi"><b id="fa-fat">${NF0.format(b.fatG)} g</b><span>de grasa usada</span></div>
          <div class="kpi fa-water"><b>${ic("gota", "ico", "", 2)} <span id="fa-wv">${st.water}</span></b><span>Vasos de agua</span><div class="row"><button class="btn sm" data-act="fa-water" data-d="-1" aria-label="Un vaso menos">−</button><button class="btn sm" data-act="fa-water" data-d="1" aria-label="Un vaso más">+</button></div></div></div>
        ${bxk >= 1 ? `<p class="bxadd">${ic("boxeo", "ico", "")}<span>Incluye <b>${NF0.format(bxk)} kcal</b> extra de tus actividades.</span></p>` : ""}
        <p class="hint">Estimación: ${F.bodyComplete(cfg) ? `tu metabolismo basal × actividad (${NF0.format(F.kcalPerHour(cfg, d.profile))} kcal por hora)` : d.profile ? `completá sexo, edad y altura en <a href="#perfil">tu perfil</a> para afinar el cálculo` : "completá sexo, edad, altura y peso en «Tu plan» para afinar el cálculo"}. La grasa es la parte de esa energía que, en promedio, sale de tus reservas.</p>
        ${dp?.pending.length ? `<p class="tipline">${ic("entrenamiento")}<span>Hoy entrenás. Si lo hacés en ayunas, tomá agua, bajá un poco la intensidad si te sentís flojo/a y comé proteína después de la sesión.</span></p>` : ""}`;
    } else if (st.mode === "eat") {
      state = "Ventana de comida";
      clock = clockH(st.left);
      ends = [["Empezaste a comer", whenShort(st.start)], ["Cerrá la ventana", whenShort(st.closeAt)]];
      btn = `<button class="btn primary big" data-act="fa-start">Empezar ayuno</button>`;
      more = `<button class="link" data-act="fa-past">Dejé de comer antes…</button><button class="link" data-act="fa-edit">Cambiar hora de inicio</button>`;
      const last = (f.log || []).slice().sort((a, b) => b.end - a.end)[0];
      if (last && Math.abs(last.end - st.start) < 60e3) {
        const hh = F.fastHours(last), ok = hh >= (last.goal || 16) - 0.25;
        side = `<h3>Tu último ayuno</h3><div class="fa-tiles"><div class="kpi"><b>${esc(hTxt(hh))}</b><span>${ok ? "Meta cumplida" : `Meta de ${last.goal || 16} h`}</span></div><div class="kpi"><b>${NF0.format(F.burned(hh, cfg, d.profile).kcal + boxExtra(d, last.start, last.end).kcal)}</b><span>kcal gastadas</span></div></div>`;
      }
    } else {
      state = "Sin ayuno en curso";
      clock = esc(f.cfg.proto);
      ends = [["Tu ventana de comida", `${minLabel(sch.open)} a ${minLabel(sch.close)}`], ["Ayunás", `${sch.h} h`]];
      btn = `<button class="btn primary big" data-act="fa-start">Empezar ayuno</button>`;
      more = `<button class="link" data-act="fa-past">Ya venía ayunando…</button><button class="link" data-act="fa-eat-now">Estoy comiendo</button>`;
      if (st.stale) note = "Tu última ventana de comida quedó abierta hace más de un día: empezá de nuevo cuando quieras.";
    }
    return `<section class="panel fa-main ${st.mode}" id="fa-main" data-k="${fastKey(st)}" aria-label="Tu ayuno">
      <div class="fa-top">
        <div class="dialw" role="img" aria-label="${esc(dialLabel(st))}"><canvas id="fa-dial" class="dial"></canvas><span class="dl t">00</span><span class="dl r">06</span><span class="dl b">12</span><span class="dl l">18</span></div>
        <div class="fa-head">
          <p class="fa-state"><span>${esc(state)}</span>${tag}</p>
          <p class="fa-clock" id="fa-clock" role="timer" aria-live="off">${clock}</p>
          <p class="fa-sub" id="fa-sub">${fastSub(st)}</p>
          <dl class="fa-ends">${ends.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        </div>
      </div>
      ${note ? `<p class="fa-note">${note}</p>` : ""}
      <div class="fa-act">${btn}<div class="fa-more">${more}</div></div>
      <div class="fa-body${side ? "" : " solo"}"><div><h3>Tu día</h3>${fastLine(d, f, st)}</div>${side ? `<div>${side}</div>` : ""}</div>
    </section>`;
  }
  const dialLabel = st => (st.mode === "fast" ? `Reloj del día: ayunás desde las ${hhmm(st.start)} y podés comer desde las ${hhmm(st.goalAt)}.` : st.mode === "eat" ? `Reloj del día: ventana de comida de ${hhmm(st.start)} a ${hhmm(st.closeAt)}.` : "Reloj del día con tu ventana de comida.");
  function fastSub(st) {
    if (st.mode === "fast") {
      if (!st.done) return `de ${st.goal} h · faltan <b>${esc(durTxt(st.left))}</b>`;
      const extra = st.h - st.goal;
      return `<b class="okt">${ic("check")} ${st.goal} h cumplidas</b> · ya podés comer${extra >= 1 / 12 ? ` · ${esc(durTxt(extra))} de más` : ""}`;
    }
    if (st.mode === "eat") return `quedan para comer · ventana de ${st.win} h`;
    return `Tu plan: comés ${F.windowH(st.cfg)} h y ayunás ${st.cfg.hours} h.`;
  }
  // Línea de tiempo con horas reales: lo que ya pasó, dónde estás y lo que viene.
  function fastLine(d, f, st) {
    const rows = [], now = Date.now();
    const add = (t, c, title, sub, cls = "") => rows.push({ t, c, title, sub, cls: cls || (t <= now ? "past" : "") });
    if (st.mode === "fast") {
      F.PHASES.forEach((p, i) => {
        if (p.h > 0 && p.h >= st.goal && p.h > st.h) return;
        const cur = i === st.pi;
        add(st.start + p.h * HOUR, PH_COL[i], i === 0 ? "Última comida" : p.n, i === 0 ? (cur ? `Digestión: ${p.d.charAt(0).toLowerCase()}${p.d.slice(1)}` : "Empieza la digestión") : cur ? p.d : "", cur ? "past cur" : "");
      });
      add(st.goalAt, "#ffd23f", `Meta de ${st.goal} h`, "Se abre tu ventana de comida");
      add(st.winEnd, WIN_COL, "Cierra la ventana", "Empieza el próximo ayuno");
    } else if (st.mode === "eat") {
      const last = (f.log || []).slice().sort((a, b) => b.end - a.end)[0];
      add(st.start, WIN_COL, "Empezaste a comer", last && Math.abs(last.end - st.start) < 60e3 ? `Después de ${durTxt(F.fastHours(last))} de ayuno` : "Se abrió tu ventana de comida", "past cur");
      add(st.closeAt, "#ff6b4a", "Cierra la ventana", `Empieza tu ayuno de ${st.cfg.hours} h`);
      if (st.cfg.hours > F.BURN_H) add(st.closeAt + F.BURN_H * HOUR, PH_COL[2], "Quema de grasa", "");
      add(st.nextGoalAt, "#ffd23f", "Meta", "Podés volver a comer");
    } else {
      const x = idleNext(st.cfg);
      add(x.open, WIN_COL, "Abre tu ventana de comida", `Comés durante ${x.s.win} h`);
      add(x.close, "#ff6b4a", "Cierra la ventana", "Empieza el ayuno");
      if (x.s.burn != null) add(x.close + F.BURN_H * HOUR, PH_COL[2], "Quema de grasa", "Si dejaste de comer a tiempo");
    }
    rows.sort((a, b) => a.t - b.t);
    const at = rows.findIndex(r => r.t > now);
    rows.splice(at < 0 ? rows.length : at, 0, { now: true });
    return `<ol class="fa-tl">${rows.map(r => r.now
      ? `<li class="nowr" aria-current="time"><i class="dot"></i><span class="tt" id="fa-now">${hhmm(now)}</span><div class="tx"><b>Ahora</b></div></li>`
      : `<li class="${r.cls}"><i class="dot" style="--c:${r.c}"></i><span class="tt">${hhmm(r.t)}${dayWord(r.t) !== "hoy" ? `<small>${esc(dayWord(r.t))}</small>` : ""}</span><div class="tx"><b>${esc(r.title)}</b>${r.sub ? `<span>${esc(r.sub)}</span>` : ""}</div></li>`).join("")}</ol>
      ${st.mode === "fast" ? `<p class="hint">Las horas de cada fase son aproximadas: cambian según la persona, lo que comiste antes y la costumbre de ayunar.</p>` : ""}`;
  }
  function fastPlan(d, f) {
    if (!ui.fdraft) ui.fdraft = clone(f.cfg);
    const c = ui.fdraft, p = d.profile, sch = F.schedule(c), body = F.withBody(c, p), warn = F.warnings(body, p);
    let opens = "";
    for (let m = 0; m < 1440; m += 30) opens += `<option value="${m}"${m === c.open ? " selected" : ""}>${minLabel(m)}</option>`;
    const s = PU.settings();
    const act = `<label class="fld"><span>Actividad</span><select id="fa-act">${F.ACTIVITY.map(a => `<option value="${a.v}"${a.v === c.act ? " selected" : ""}>${esc(a.n)} · ${esc(a.d)}</option>`).join("")}</select></label>`;
    // Con perfil, sexo, edad, altura y peso salen de ahí (un solo lugar para cargarlos).
    const bodyTxt = [body.sex === "f" ? "Mujer" : body.sex === "m" ? "Hombre" : "", body.age ? `${body.age} años` : "", body.height ? `${body.height} cm` : "", body.weight ? L.fkg(body.weight) : ""].filter(Boolean).join(" · ");
    const bodyFs = p
      ? `<p class="readyout">${bodyTxt ? `Tus datos del perfil: <b>${esc(bodyTxt)}</b>.` : "Todavía no cargaste tus datos del cuerpo."}${F.bodyComplete(body) ? "" : " Completá sexo, edad, altura y peso para afinar el cálculo."} <a href="#perfil">Editar en Perfil</a></p><div class="g2">${act}</div>`
      : `<div class="fld"><span id="fa-sex-l">Sexo biológico</span><div class="seg" role="radiogroup" aria-labelledby="fa-sex-l">${radioChip("fa-sex", "f", "Mujer", c.sex === "f")}${radioChip("fa-sex", "m", "Hombre", c.sex === "m")}</div></div>
        <div class="g2"><label class="fld"><span>Edad</span><input id="fa-age" inputmode="numeric" autocomplete="off" value="${c.age ?? ""}"></label>
          <label class="fld"><span>Altura en cm</span><input id="fa-height" inputmode="numeric" autocomplete="off" value="${c.height ?? ""}"></label>
          <label class="fld"><span>Peso en kg</span><input id="fa-weight" inputmode="decimal" autocomplete="off" value="${c.weight ?? ""}"></label>
          ${act}</div>`;
    return `<form class="panel" id="fa-plan" novalidate><h2>Tu plan</h2>
      <fieldset class="fs"><legend>Protocolo</legend><div class="cards3">${F.PROTOCOLS.map(p => radioCard("fa-proto", p.id, p.n, p.d, c.proto === p.id)).join("")}</div></fieldset>
      <label class="fld sm"><span>Primera comida del día</span><select id="fa-open">${opens}</select></label>
      <p class="readyout" id="fa-sched">${fastSchedTxt(sch)}</p>
      <fieldset class="fs"><legend>Para calcular calorías</legend>${bodyFs}</fieldset>
      ${warn.length ? `<ul class="advice">${warn.map(w => `<li>${ic("down")}<span>${esc(w)}</span></li>`).join("")}</ul>` : ""}
      <p class="ferr" id="fa-perr" role="alert"></p>
      <div class="row wrap"><button class="btn primary" data-act="fa-save">Guardar plan</button></div>
      <p class="hint">Con la app abierta te avisamos al entrar en quema de grasa, al cumplir la meta y antes de que se cierre la ventana de comida. ${s.fastOn && s.code ? "Los avisos con la app cerrada están activados." : d.profile ? `Para recibirlos también con la app cerrada, activá «Avisos de ayuno» en <a href="#perfil">Perfil → Notificaciones</a>.` : "Para recibirlos con la app cerrada, creá tu perfil y activá los avisos en Perfil → Notificaciones."}</p>
    </form>`;
  }
  const fastSchedTxt = sch => `Comés de <b>${minLabel(sch.open)}</b> a <b>${minLabel(sch.close)}</b> (${sch.win} h) y ayunás ${sch.h} h${sch.burn != null ? `. Entrás en quema de grasa cerca de las <b>${minLabel(sch.burn)}</b>` : ""}.`;
  function readFastForm() {
    const v = id => $("#" + id)?.value, n = id => L.parseNum(v(id)), dr = ui.fdraft;
    const proto = $(`input[name="fa-proto"]:checked`)?.value || dr.proto, P = F.PROTOCOLS.find(x => x.id === proto) || F.PROTOCOLS[2];
    const out = { ...dr, proto: P.id, hours: P.h, open: +(v("fa-open") ?? dr.open), act: +(v("fa-act") || dr.act || 1.375) };
    if ($("#fa-age")) Object.assign(out, { sex: $(`input[name="fa-sex"]:checked`)?.value || "", age: n("fa-age"), height: n("fa-height"), weight: n("fa-weight") });
    return out;
  }
  function fastHistory(f) {
    const t = L.today(), s = F.stats(f, t), log = (f.log || []).slice().sort((a, b) => b.end - a.end);
    const from = L.addDays(t, -13), byDay = {};
    for (const x of log) { const k = F.endDate(x); if (k >= from) byDay[k] = Math.max(byDay[k] || 0, F.fastHours(x)); }
    const bars = Array.from({ length: 14 }, (_, i) => { const dt = L.addDays(from, i), v = byDay[dt] || 0; return { xl: L.fshort(dt), v: Math.round(v * 10) / 10, tip: [cap(L.fdate(dt)), v ? `Ayuno de ${durTxt(v)}` : "Sin ayuno terminado"] }; });
    const ws = (f.weights || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1)), w0 = ws[0]?.date;
    const pts = ws.map(w => ({ x: L.diffDays(w.date, w0), y: w.kg, xl: L.fshort(w.date), tip: [cap(L.fdate(w.date)), L.fkg(w.kg)] }));
    after.push(() => {
      colChart($("#ch-fast"), bars, { aria: "Horas de ayuno de los últimos 14 días", fmt: v => L.fnum(v) + " h", fmtAxis: v => L.fnum(v), empty: "Cuando termines tu primer ayuno lo vas a ver acá." });
      lineChart($("#ch-weight"), pts, { aria: "Peso registrado", fmt: v => L.fnum(v) + " kg", fmtAxis: v => L.fnum(v), empty: "Registrá tu peso una vez por semana, siempre a la misma hora, para ver la tendencia." });
    });
    return `<div class="kpis"><div class="kpi"><b>${s.streak}</b><span>Días de racha</span></div><div class="kpi"><b>${s.done}/${s.n}</b><span>Ayunos con meta cumplida</span></div><div class="kpi"><b>${s.avg7 == null ? "—" : esc(hTxt(s.avg7))}</b><span>Promedio 7 días</span></div><div class="kpi"><b>${s.longest ? esc(hTxt(s.longest)) : "—"}</b><span>Ayuno más largo</span></div></div>
      <div class="g2"><section class="panel"><h2>Historial · 14 días</h2><div class="chart" id="ch-fast"></div>
        ${log.length ? `<ul class="prs fa-log">${log.slice(0, ui.fastN).map(x => { const hh = F.fastHours(x), ok = hh >= (x.goal || 16) - 0.25; return `<li><span><b>${esc(durTxt(hh))}</b> ${ok ? ic("check", "ico", "Meta cumplida") : `<small>(meta ${x.goal || 16} h)</small>`}<br><small>${esc(cap(whenTxt(x.start)))} → ${esc(whenTxt(x.end))}${x.water ? ` · ${plural(x.water, "vaso", "vasos")} de agua` : ""}</small></span><button class="btn sm ghost" data-act="fa-del" data-id="${esc(x.id)}" aria-label="Borrar este ayuno">Borrar</button></li>`; }).join("")}</ul>${log.length > ui.fastN ? `<button class="btn sm" data-act="fa-more">Ver más</button>` : ""}` : ""}</section>
      <section class="panel"><h2>Peso</h2><div class="chart" id="ch-weight"></div>
        <div class="row end wrap"><label class="fld sm"><span>Peso de hoy en kg</span><input id="fa-wkg" inputmode="decimal" autocomplete="off" value=""></label><button class="btn" data-act="fa-w-add">Registrar peso</button></div>
        <p class="hint">El peso cambia de un día a otro por el agua y la comida: mirá la tendencia de varias semanas.</p></section></div>`;
  }
  // Actualización en vivo (cada 250 ms) y avisos del ayuno
  const FNK = "pixelgym.fastnote";
  let tickMin = -1;
  function fastTick() {
    if (!S.ready) return;
    const d = ST.data(), f = d.fast;
    if (!f?.cfg?.ok) return;
    const st = F.status(f), k = fastKey(st);
    if (!S.demoOn) fastAlerts(st);
    const set = (id, v) => { const el = $("#" + id); if (el && el.textContent !== v) el.textContent = v; };
    // Botón rápido del HUD (visible en todas las secciones)
    const hf = $("#hud-fast");
    if (hf) { if (hf.dataset.k !== k) { schedule(); return; } if (st.mode === "fast") set("hf-clock", clockHM(st.h)); else if (st.mode === "eat") set("hf-clock", clockHM(st.left)); }
    const m = $("#fa-main");
    if (!m || ui.view !== "ayuno") return;
    if (m.dataset.k !== k) { schedule(); return; }
    if (st.mode === "fast") {
      set("fa-clock", clockH(st.h));
      const b = fastBurn(d, st);
      set("fa-kcal", NF0.format(b.kcal)); set("fa-fat", NF0.format(b.fatG) + " g");
    } else if (st.mode === "eat") set("fa-clock", clockH(st.left));
    set("fa-now", hhmm(Date.now()));
    const sub = $("#fa-sub"), html = fastSub(st);
    if (sub && sub.dataset.h !== html) { sub.dataset.h = html; sub.innerHTML = html; }
    // Sin animaciones (movimiento reducido) el reloj del día se redibuja una vez por minuto.
    const mn = Math.floor(Date.now() / 60e3);
    if (reduced && dialIt && mn !== tickMin) { tickMin = mn; try { dialIt.draw(performance.now() / 1000); } catch { /* nada */ } }
  }
  function fastAlerts(st) {
    if (st.mode === "idle") return;
    let n;
    try { n = JSON.parse(localStorage.getItem(FNK)) || {}; } catch { n = {}; }
    // La ventana y el ayuno que arranca solo al cerrarse comparten la clave: así el aviso del cierre sale una sola vez.
    const key = st.cycle, ev = [], now = Date.now();
    if (st.mode === "fast") {
      if (st.auto) ev.push(["cierre", st.start, "Se cerró tu ventana de comida", `Empieza tu ayuno de ${st.goal} h. Si seguiste comiendo, cambiá la hora de inicio en Pixel Gym.`, "pg-ayuno"]);
      if (st.goal > F.BURN_H) ev.push(["quema", st.burnAt, "¡Entraste en quema de grasa!", `Llevás ${F.BURN_H} h de ayuno: tu cuerpo usa cada vez más grasa como energía. Seguí tomando agua.`, "pg-quema"]);
      ev.push(["meta", st.goalAt, "¡Meta cumplida: ya podés comer!", `Completaste ${st.goal} h de ayuno. Cuando empieces a comer, tocá «Terminar ayuno» en Pixel Gym.`, "pg-ayuno"]);
    } else if (st.win > 1) ev.push(["cierre30", st.closeAt - 30 * 60e3, "Quedan 30 minutos de ventana", "Aprovechá para tu última comida antes de empezar el ayuno.", "pg-ayuno"]);
    const fresh = n.key !== key;
    if (fresh) n = { key, sent: {} };
    let dirty = fresh;
    for (const [id, at, title, body, tag] of ev) {
      if (now < at || n.sent[id]) continue;
      n.sent[id] = 1; dirty = true;
      if (fresh || now - at > 30 * 60e3) continue; // ya había pasado hace rato: no avisamos tarde
      toast(title, "gold"); beep();
      try { navigator.vibrate?.([160, 80, 160]); } catch { /* nada */ }
      $("#sr").textContent = title + ". " + body;
      if (document.visibilityState === "hidden") PU.localNotify(title, body, tag, "./#ayuno").catch(() => {});
      if (id === "meta") cheer();
    }
    if (dirty) try { localStorage.setItem(FNK, JSON.stringify(n)); } catch { /* nada */ }
  }
  function fastSave(mut) {
    const d = ST.data(), f = clone(fastOf(d));
    f.log = f.log || []; f.weights = f.weights || [];
    mut(f);
    if (f.log.length > 400) f.log = f.log.sort((a, b) => a.end - b.end).slice(-400);
    ST.saveFast(f);
    return f;
  }
  function askNotify() {
    try { if (PU.supported() && PU.permission() === "default" && (!PU.isIOS() || PU.standalone())) Notification.requestPermission().catch?.(() => {}); } catch { /* nada */ }
  }
  function startFast(t) {
    ensureAudio(); askNotify();
    const f = fastSave(f => { f.cur = { k: "fast", start: t, goal: f.cfg.hours, water: 0 }; });
    toast(`Empezó tu ayuno de ${f.cfg.hours} h: podés comer ${whenTxt(t + f.cfg.hours * HOUR)}.`);
  }
  function eatNow(t) {
    ensureAudio();
    let msg = "";
    const p = ST.data().profile;
    const f = fastSave(f => {
      const st = F.status(f), c = st.mode === "fast" ? F.realCur(f, st) : null;
      if (c && t > c.start) {
        const hh = (t - c.start) / HOUR;
        if (hh >= 1) { f.log.push({ id: "f" + L.uid(), start: c.start, end: t, goal: c.goal || f.cfg.hours, water: c.water || 0 }); msg = `Ayuno de ${durTxt(hh)} registrado: ≈ ${NF0.format(F.burned(hh, F.withBody(f.cfg, p), p).kcal)} kcal gastadas. `; }
        if (hh >= (c.goal || f.cfg.hours)) cheer();
      }
      f.cur = { k: "eat", start: t, win: F.windowH(f.cfg) };
    });
    toast(`${msg}Tu ventana de comida cierra ${whenTxt(t + F.windowH(f.cfg) * HOUR)}.`);
  }
  // Elegir una hora: atajos de un toque (quick: [[texto, hora], ...]) o día y hora exactos.
  function timeModal(title, text, act, value, quick = []) {
    const q = quick.filter(([, t]) => t <= Date.now() + 60e3 && t >= Date.now() - F.MAX_H * HOUR);
    openModal({ title, body: `<p>${esc(text)}</p>${q.length ? `<div class="qtimes">${q.map(([n, t]) => `<button class="btn" data-act="${act}" data-t="${Math.round(t)}">${esc(n)}</button>`).join("")}</div><p class="muted">O elegí el día y la hora exactos:</p>` : ""}<label class="fld"><span>Día y hora</span><input type="datetime-local" id="fa-dt" value="${localDT(value)}" max="${localDT(Date.now())}"></label><p class="ferr" id="fa-dterr" role="alert"></p>`, actions: [{ t: "Guardar", act, primary: true }, { t: "Cancelar", act: "modal-close" }] });
  }
  const ago = mins => [mins < 60 ? `Hace ${mins} min` : `Hace ${plural(mins / 60, "hora", "horas")}`, Date.now() - mins * 60e3];
  const pickT = (b, min) => (b?.dataset?.t ? +b.dataset.t : readDT(min));
  function readDT(min) {
    const v = $("#fa-dt")?.value, err = $("#fa-dterr"), t = v ? new Date(v).getTime() : NaN;
    if (!Number.isFinite(t)) { err.textContent = "Elegí el día y la hora."; return null; }
    if (t > Date.now() + 60e3) { err.textContent = "No puede ser una hora futura."; return null; }
    if (min != null && t <= min) { err.textContent = `Tiene que ser después de ${whenTxt(min)}.`; return null; }
    if (t < Date.now() - F.MAX_H * HOUR) { err.textContent = `Como máximo ${F.MAX_H} horas atrás.`; return null; }
    return t;
  }
  function cycleSore(m) { const r = ui.rdraft; r.sore = { ...r.sore }; const v = ((r.sore[m] || 0) + 1) % 4; if (v) r.sore[m] = v; else delete r.sore[m]; ui.rdirty = true; render(); }

  // ---------- BOXEO ----------
  // El timer guarda marcas de tiempo (no cuenta ticks): si la app queda en segundo plano o se recarga, sigue donde iba.
  const BXK = "pixelgym.box", BXR = "pixelgym.boxrun";
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio */ } };
  let bxCfg = BX.normCfg(lsGet(BXK));
  let bxRun = (() => { const r = lsGet(BXR); return r && r.cfg && r.t0 ? { ...r, cfg: BX.normCfg(r.cfg) } : null; })();
  let bxTimer = 0, bxEv = null;
  const bxSave = () => lsSet(BXR, bxRun);
  const bxRunning = () => !!(bxRun && !bxRun.paused && !bxRun.fin);
  const bxKg = d => d.profile?.bw || d.fast?.cfg?.weight || 70;
  // Segundos desde «Empezar», sin las pausas. skew suma lo que saltaste de la preparación o de los descansos.
  const bxEl = (r = bxRun, now = Date.now()) => Math.max(0, ((r.paused || now) - r.t0 - (r.pauseMs || 0)) / 1000 + (r.skew || 0));
  function bxState(now = Date.now()) {
    const r = bxRun, c = r.cfg, s = Math.min(bxEl(r, now), BX.total(c));
    const ph = r.fin ? { k: "done", i: c.rounds, len: 0, left: 0 } : BX.phaseAt(c, s);
    return { s, ph, key: [ph.k, ph.i, r.paused ? 1 : 0, r.fin ? 1 : 0].join("|") };
  }
  const bxLabel = (ph, c) => (ph.k === "prep" ? "Preparate" : ph.k === "round" ? `Round ${ph.i}\u00a0de\u00a0${c.rounds}` : ph.k === "rest" ? "Descanso" : "Terminado");
  const bxNext = (ph, c) => (ph.k === "prep" ? `Ponete los guantes: arranca el round 1 de ${c.rounds}` : ph.k === "rest" ? `Después, round ${ph.i + 1} de ${c.rounds}`
    : ph.i === c.rounds ? "¡Último round!" : `Después, ${c.rest ? `descanso de ${BX.mmss(c.rest)}` : `round ${ph.i + 1}`}`);
  const bxEstimate = d => `${NF0.format(BX.kcal(bxCfg, BX.total(bxCfg), bxKg(d)))} kcal`;
  const boxLine = s => { const b = s.box || {}; return `Boxeo: ${b.done ?? 0}/${b.rounds ?? 0} rounds · ${NF0.format(b.kcal || 0)} kcal`; };
  const actMeta = a => `${a.min || 0} min${a.km ? ` · ${L.fnum(a.km)} km` : ""} · ${NF0.format(a.kcal || 0)} kcal`;
  const actLine = s => `${L.actOf(s.act?.type).n}: ${actMeta(s.act || {})}`;
  const actPace = a => { const v = L.actSpeed(a); return v == null ? "" : a.type === "bici" ? `a ${L.fnum(Math.round(v * 0.6) / 10)} km/h` : `ritmo de ${L.ftime(60000 / v)} por km`; };
  // Calorías de más que sumaron el boxeo y las actividades entre from y to: lo que gastaste por encima de tu gasto de base,
  // que el ayuno ya cuenta. Si el boxeo quedó a caballo del rango, se toma la parte que cae adentro.
  function boxExtra(d, from, to) {
    const base = F.kcalPerHour(fcfgOf(d), d.profile) / 3600e3;
    let kcal = 0, fatK = 0;
    for (const s of d.sessions) {
      const k = s.kind === "box" ? s.box?.kcal : s.kind === "act" ? s.act?.kcal : s.kind === "abs" ? s.abs?.kcal : 0;
      if (s.status !== "done" || !k || !(s.end > s.start)) continue;
      const a = Math.max(from, s.start), b = Math.min(to, s.end);
      if (b <= a) continue;
      const net = Math.max(0, k - base * (s.end - s.start)) * ((b - a) / (s.end - s.start));
      kcal += net; fatK += net * F.fatAt(((a + b) / 2 - from) / 3600e3);
    }
    return { kcal, fatG: fatK / 9 };
  }
  // Lo gastado en el ayuno en curso, con lo extra del boxeo y las actividades que hiciste mientras ayunabas.
  function fastBurn(d, st) {
    const b = F.burned(st.h, fcfgOf(d), d.profile), x = boxExtra(d, st.start, Date.now());
    return { kcal: b.kcal + x.kcal, fatG: b.fatG + x.fatG, box: x.kcal };
  }
  function bxSound(k) {
    ensureAudio();
    if (actx) try { BX.play(actx, k); } catch { /* sin sonido */ }
  }

  // Modo «Pantalla apagada»: los sonidos salen de una sola pista con todo el boxeo (BX.trackBlob), que iOS
  // deja sonar con el celular bloqueado. Mientras suena, el reloj de la app la sigue a ella; si se corta,
  // vuelven los sonidos de Web Audio (solo con la app abierta) y aparece «Activar sonido».
  let bxClips = null, bxClipsP = null, bxClipsFail = false, silentUrl = "";
  const trk = { el: null, url: "", gen: 0, from: 0, cover: 0, len: 0, live: false, pending: false, at: 0, test: false };
  const trkOn = () => !!trk.url && !trk.test && (trk.pending || (trk.live && !trk.el.paused && !trk.el.ended));
  const trkHas = t => trkOn() && t >= trk.from - 0.05 && t <= trk.cover + 0.05;
  function bxPrepClips() {
    if (!bxClipsP) bxClipsP = BX.renderClips().then(c => { bxClips = c; bxClipsFail = !c; return c; }).catch(() => { bxClipsFail = true; return null; });
    return bxClipsP;
  }
  function trkEl() {
    if (trk.el) return trk.el;
    const el = (trk.el = new Audio());
    el.preload = "auto";
    el.addEventListener("playing", () => { trk.live = true; trk.pending = false; bxAlign(); bxSndSync(); });
    el.addEventListener("waiting", () => { if (trk.url) { trk.live = false; trk.pending = true; trk.at = Date.now(); } });
    el.addEventListener("pause", () => { if (el.paused) { trk.live = trk.pending = false; bxSndSync(); } });
    el.addEventListener("error", () => { if (trk.url && el.error) { trk.live = trk.pending = false; bxSndSync(); } });
    el.addEventListener("ended", () => { if (el.ended) { trk.live = false; trkStop(); bxSndSync(); } });
    return el;
  }
  function trkPlayEl() {
    const g = trk.gen;
    trk.pending = true; trk.at = Date.now();
    const p = trk.el.play();
    if (p?.catch) p.catch(() => { if (g === trk.gen) { trk.live = trk.pending = false; bxSndSync(); } });
  }
  function trkLoad(tr, from, test) {
    const el = trkEl(), old = trk.url;
    trk.gen++;
    Object.assign(trk, { url: URL.createObjectURL(tr.blob), from, cover: from + tr.cover, len: tr.len, test, live: false });
    el.src = trk.url;
    if (old) URL.revokeObjectURL(old);
    trkPlayEl(); trkMeta(test); bxSndSync();
  }
  function trkStop() {
    trk.gen++;
    const el = trk.el;
    if (el && trk.url) { el.pause(); el.removeAttribute("src"); el.load(); }
    if (trk.url) URL.revokeObjectURL(trk.url);
    Object.assign(trk, { url: "", live: false, pending: false, test: false });
    const ms = navigator.mediaSession;
    if (ms) try { ms.metadata = null; } catch { /* nada */ }
  }
  // Si queda poco (las tres campanas del final), la pista termina sola.
  const trkStopSoon = () => { if (trk.url && !trk.test && trk.len - trk.el.currentTime > 8) trkStop(); };
  // Dentro de un toque, iOS deja arrancar el reproductor: si la pista todavía no está lista, lo destraba con un audio mudo.
  function trkUnlock() {
    const el = trkEl();
    if (trk.url) return;
    try { if (!silentUrl) silentUrl = URL.createObjectURL(BX.silentBlob()); el.src = silentUrl; el.play()?.catch?.(() => {}); } catch { /* nada */ }
  }
  // Pista del boxeo desde el segundo s. Conviene llamarla en un toque: es cuando iOS deja empezar un audio.
  function trkStart(s = bxEl()) {
    const r = bxRun;
    if (!r || r.fin || r.paused || !r.cfg.bg) return;
    if (!bxClips) {
      if (bxClipsFail) { toast("Este navegador no deja sonar la campana con la pantalla apagada: dejá Pixel Gym abierta."); return; }
      trkUnlock();
      bxPrepClips().then(c => { if (c && bxRunning() && bxRun.cfg.bg && !trkOn()) trkStart(); });
      return;
    }
    const evs = BX.events(r.cfg).filter(e => e.t >= s - 0.05).map(e => ({ t: Math.max(0, e.t - s), k: e.k }));
    if (evs.length) trkLoad(BX.trackBlob(evs, bxClips), s, false);
  }
  // Controles de la pantalla bloqueada: pausar ahí pausa también el timer.
  function trkMeta(test) {
    const ms = navigator.mediaSession;
    if (!ms || typeof MediaMetadata === "undefined") return;
    try {
      const c = bxRun?.cfg || bxCfg;
      ms.metadata = new MediaMetadata({ title: test ? "Prueba de sonido" : `Boxeo: ${c.rounds} rounds de ${BX.mmss(c.round)}`, artist: "Pixel Gym", artwork: [{ src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
      ms.setActionHandler("pause", () => { if (bxRunning() && !trk.test) ACT["bx-pause"](); else trk.el?.pause(); });
      ms.setActionHandler("play", () => { if (bxRun?.paused && !bxRun.fin && !trk.test) ACT["bx-pause"](); else if (trk.url) trkPlayEl(); });
      for (const a of ["seekbackward", "seekforward", "seekto", "previoustrack", "nexttrack"]) try { ms.setActionHandler(a, null); } catch { /* no la tiene */ }
    } catch { /* sin controles en la pantalla bloqueada */ }
  }
  // Con la pista sonando, el timer se acomoda a ella (lo que importa es lo que escuchás).
  function bxAlign() {
    const r = bxRun;
    if (!r || r.fin || r.paused || !trk.live || trk.test || !trk.url || trk.el.paused) return;
    const d = trk.from + trk.el.currentTime - bxEl(r);
    if (Math.abs(d) > 0.15) { r.skew = (r.skew || 0) + d; bxSave(); }
  }
  // Muestra «Podés bloquear el celular» o «Activar sonido» según cómo está el audio, y ajusta el bloqueo de pantalla.
  function bxSndPaint() {
    const r = bxRun, on = !!r && !r.fin && !r.paused, ok = r?.cfg.bg ? trkOn() : !!actx && actx.state === "running";
    const sn = $("#bx-snd"), bg = $("#bx-bg");
    if (sn) sn.hidden = !on || ok;
    if (bg) bg.hidden = !on || !ok;
  }
  function bxSndSync() { bxSndPaint(); wakeSync(); }

  function bxStartTick() { if (!bxTimer) bxTimer = setInterval(bxTick, 200); }
  function bxStopTick() { if (bxTimer) { clearInterval(bxTimer); bxTimer = 0; } }
  function bxTick() {
    if (!bxRunning()) { bxStopTick(); return; }
    if (trk.pending && Date.now() - trk.at > 4000) { trk.pending = false; bxSndSync(); } // no arrancó: queda Web Audio
    bxAlign();
    const r = bxRun, c = r.cfg, { s, ph, key } = bxState();
    // Los sonidos atrasados más de 1,5 s (la app estuvo en segundo plano) se saltean en silencio.
    // Si la pista está sonando, el sonido ya viene en ella.
    if (!bxEv || bxEv.c !== c) bxEv = { c, list: BX.events(c) };
    let rang = false;
    for (const e of bxEv.list) if (e.t > (r.fired ?? -1) && e.t <= s) { if (s - e.t < 1.5 && !trkHas(e.t)) bxSound(e.k); rang = true; }
    r.fired = s;
    if (rang) bxSave();
    if (s >= BX.total(c)) { bxEnd(true); return; }
    const set = (id, v) => { const el = $("#" + id); if (el && el.textContent !== v) el.textContent = v; };
    const left = BX.mmss(Math.ceil(ph.left));
    const hb = $("#hud-box");
    if (hb) { if (hb.dataset.k !== key) schedule(); else set("hb-clock", left); }
    const m = $("#bx-run");
    if (!m) return;
    if (m.dataset.k !== key) { schedule(); return; }
    set("bx-clock", left);
    $("#bx-clock")?.classList.toggle("warn", ph.k === "round" && ph.left <= BX.WARN_S);
    const fill = $("#bx-fill");
    if (fill) fill.style.width = (ph.len ? 100 * (1 - ph.left / ph.len) : 100).toFixed(1) + "%";
    set("bx-kcal", NF0.format(BX.kcal(c, s, bxKg(ST.data()))));
    set("bx-el", BX.mmss(s - BX.PREP_S));
    bxSndPaint();
  }
  function bxEnd(natural) {
    if (!bxRun || bxRun.fin) return;
    if (!bxRun.paused) bxRun.paused = Date.now();
    bxRun.fin = true; bxSave(); bxStopTick(); wakeSync();
    if (!natural || !trkOn()) trkStop(); // si terminó solo, la pista sigue hasta que suenen las tres campanas
    if (natural) cheer();
    render();
  }
  // iOS pausa el audio cuando la app pasa a segundo plano: al volver (o con cualquier toque) lo retomamos.
  document.addEventListener("pointerdown", () => { if (bxRun && !bxRun.fin && (!actx || actx.state !== "running")) ensureAudio(); }, true);
  // Si la pista se cortó, el primer toque (o volver a la app) la arranca de nuevo, como mucho una vez cada 3 s.
  let trkRetry = 0;
  const trkCut = () => bxRunning() && bxRun.cfg.bg && !trkOn() && !bxClipsFail;
  for (const ev of ["touchend", "click"]) document.addEventListener(ev, () => { if (trkCut() && Date.now() - trkRetry > 3000) { trkRetry = Date.now(); trkStart(); } }, true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !bxRunning()) return;
    ensureAudio();
    if (trkCut()) trkStart(); // sin un toque puede no arrancar: entonces queda «Activar sonido»
    bxTick();
  });

  VIEW.boxeo = d => {
    if (bxCfg.bg || bxRun?.cfg.bg) bxPrepClips();
    const lead = `<p class="lead">Timer de rounds con campana, como en el gimnasio. Lo que hacés se guarda en tu historial de entrenamiento${d.fast?.cfg?.ok ? " y, si estás ayunando, suma sus calorías a tu ayuno" : ""}.</p>`;
    const own = `<button type="button" class="modecard bx-own" data-act="act-log" data-type="${bxCfg.int === "combate" ? "sparring" : esc(bxCfg.int)}"><canvas class="fig mc" data-fig="shadow" data-tool="none" width="64" height="56" aria-hidden="true"></canvas><span><b>¿Boxeaste por tu cuenta?</b><small>Registrá sombra, bolsa o sparring que hiciste sin el timer</small></span><span class="go" aria-hidden="true">›</span></button>`;
    return `<h1 class="vt">Boxeo</h1>${bxRun ? (bxRun.fin ? bxDone(d) : bxLive(d)) : lead + bxSetup(d) + own}${bxHistory(d)}`;
  };
  function bxSetup(d) {
    const c = bxCfg, kg = bxKg(d);
    const step = (k, label, val, lo, hi) => `<div class="fld"><span id="bx-${k}-l">${label}</span><div class="stepper" role="group" aria-labelledby="bx-${k}-l"><button class="btn sm" id="bx-${k}-m" data-act="bx-n" data-k="${k}" data-d="-1" aria-label="Menos"${c[k] > lo ? "" : " disabled"}>−</button><output aria-live="polite">${val}</output><button class="btn sm" id="bx-${k}-p" data-act="bx-n" data-k="${k}" data-d="1" aria-label="Más"${c[k] < hi ? "" : " disabled"}>+</button></div></div>`;
    return `<section class="panel bx-cfg"><h2>Tu entrenamiento</h2>
      <div class="bx-steps">${step("rounds", "Rounds", c.rounds, ...BX.LIM.rounds)}${step("round", "Duración del round", BX.mmss(c.round), ...BX.LIM.round)}${step("rest", "Descanso", c.rest ? BX.mmss(c.rest) : "Sin descanso", ...BX.LIM.rest)}</div>
      <fieldset class="fs"><legend>Qué vas a hacer</legend><div class="seg">${BX.INT.map(x => radioChip("bx-int", x.id, x.n, c.int === x.id)).join("")}</div>
        <div class="bx-pick">${bxFig(c.int)}<p id="bx-int-d">${esc(BX.intOf(c.int).d)}</p></div></fieldset>
      <fieldset class="fs"><legend>Sonido</legend><div class="seg">${radioChip("bx-mode", "bg", "Pantalla apagada", c.bg)}${radioChip("bx-mode", "fg", "Con tu música", !c.bg)}</div><p class="hint bx-mh" id="bx-mode-h">${esc(bxModeHint(c.bg))}</p></fieldset>
      <dl class="bx-sum"><div><dt>Tiempo total</dt><dd>${BX.mmss(BX.total(c) - BX.PREP_S)}</dd></div><div><dt>Calorías estimadas</dt><dd id="bx-kc">${bxEstimate(d)}</dd></div></dl>
      <p class="hint">Calculadas con ${esc(L.fnum(kg))} kg${d.profile?.bw ? "" : " (cargá tu peso en Perfil para afinarlas)"} y el gasto típico de cada actividad.</p>
      <h3>Cómo suena</h3>
      <ul class="bx-sounds"><li><b>Una campana</b><span>Empieza el round.</span></li><li><b>Tabla × 3</b><span>Faltan 10 segundos.</span></li><li><b>Tres campanas</b><span>Terminó el round.</span></li></ul>
      <div class="acts"><button class="btn primary big" data-act="bx-start">Empezar</button><button class="btn" data-act="bx-test">Probar sonidos</button></div>
      <p class="hint" id="bx-hint">${esc(bxHint(c.bg))}</p></section>`;
  }
  const bxFig = id => `<canvas class="fig" id="bx-fig" data-fig="${BX.intOf(id).a}" data-tool="none" width="64" height="56" aria-hidden="true"></canvas>`;
  const bxModeHint = bg => (bg ? "Suena aunque bloquees el celular o cambies de app, y también en modo silencio. Mientras corre, iOS pausa la música de otras apps."
    : "Se mezcla con tu música de Spotify u otra app, pero solo suena con Pixel Gym abierta: la pantalla queda prendida mientras corre el timer.");
  const bxHint = bg => (bg ? `Conectá los auriculares. Antes del primer round tenés ${BX.PREP_S} segundos para ponerte los guantes. Para comprobar que tu iPhone la deja sonar con la pantalla apagada, tocá «Probar sonidos» y bloquealo enseguida.`
    : `Conectá los auriculares y sacá el iPhone del modo silencio. Antes del primer round tenés ${BX.PREP_S} segundos para ponerte los guantes.`);
  function bxLive(d) {
    const r = bxRun, c = r.cfg, { s, ph, key } = bxState(), warn = ph.k === "round" && ph.left <= BX.WARN_S;
    const pct = ph.len ? 100 * (1 - ph.left / ph.len) : 100, w = BX.work(c, s);
    const pips = Array.from({ length: c.rounds }, (_, i) => `<li class="${i + 1 < ph.i || (ph.k === "rest" && i + 1 === ph.i) ? "ok" : ph.k === "round" && i + 1 === ph.i ? "now" : ""}"></li>`).join("");
    const skip = !r.paused && (ph.k === "prep" || ph.k === "rest") ? `<button class="btn" data-act="bx-skip">${ph.k === "prep" ? "Empezar ya" : "Saltar descanso"}</button>` : "";
    return `<section class="panel bx-run ${ph.k}${r.paused ? " paused" : ""}" id="bx-run" data-k="${key}" aria-label="Timer de boxeo">
      ${r.paused ? `<p class="bx-ptag"><span class="tag">En pausa</span></p>` : ""}<p class="bx-state">${esc(bxLabel(ph, c))}</p><p class="bx-sub">${esc(bxNext(ph, c))}</p>
      <p class="bx-clock${warn ? " warn" : ""}" id="bx-clock" role="timer" aria-live="off">${BX.mmss(Math.ceil(ph.left))}</p>
      <div class="bx-bar" aria-hidden="true"><span id="bx-fill" style="width:${pct.toFixed(1)}%"></span>${ph.k === "round" && c.round > BX.WARN_S + 5 ? `<i style="left:${(100 * (1 - BX.WARN_S / c.round)).toFixed(1)}%"></i>` : ""}</div>
      <ol class="bx-pips" aria-label="${esc(`Rounds hechos: ${w.done} de ${c.rounds}`)}">${pips}</ol>
      <dl class="bx-stats"><div><dt>Calorías</dt><dd id="bx-kcal">${NF0.format(BX.kcal(c, s, bxKg(d)))}</dd></div><div><dt>Tiempo</dt><dd id="bx-el">${BX.mmss(s - BX.PREP_S)}</dd></div><div><dt>Total</dt><dd>${BX.mmss(BX.total(c) - BX.PREP_S)}</dd></div></dl>
      ${c.bg ? `<p class="bx-bg" id="bx-bg"${!r.paused && trkOn() ? "" : " hidden"}>Podés bloquear el celular: la campana sigue sonando.</p>` : ""}
      <p class="bx-snd" id="bx-snd"${r.paused || (c.bg ? trkOn() : actx && actx.state === "running") ? " hidden" : ""}><button class="btn sm" data-act="bx-sound">Activar sonido</button><span>${c.bg ? "La campana se cortó: tocá el botón para que vuelva a sonar, también con la pantalla apagada." : "El sonido está en pausa: tocá el botón para que vuelva la campana."}</span></p>
      <div class="acts"><button class="btn primary big" data-act="bx-pause">${r.paused ? "Seguir" : "Pausa"}</button>${skip}<button class="btn ghost" data-act="bx-stop">Terminar</button></div>
    </section>`;
  }
  function bxDone(d) {
    const r = bxRun, c = r.cfg, s = Math.min(bxEl(r), BX.total(c)), w = BX.work(c, s), kc = BX.kcal(c, s, bxKg(d)), act = Math.max(0, s - BX.PREP_S);
    const gain = L.XP.session + L.XP.round * w.done, fs = d.fast?.cfg?.ok ? F.status(d.fast) : null;
    const net = Math.max(0, kc - (F.kcalPerHour(fcfgOf(d), d.profile) * act) / 3600);
    return `<section class="panel bx-done"><h2>${w.done >= c.rounds ? "¡Terminaste!" : "Boxeo terminado"}</h2>
      <div class="finsum"><div><b>${w.done}/${c.rounds}</b><span>rounds</span></div><div><b>${BX.mmss(act)}</b><span>de entrenamiento</span></div><div><b>${NF0.format(kc)}</b><span>kcal</span></div><div><b>+${gain}</b><span>XP</span></div></div>
      <p>Al guardarlo queda en tu historial de entrenamiento${fs?.mode === "fast" ? ` y suma <b>${NF0.format(net)} kcal</b> a tu ayuno en curso (lo que gastaste por encima de tu gasto de base)` : ""}.</p>
      <div class="acts"><button class="btn primary big" data-act="bx-save">Guardar</button><button class="btn ghost" data-act="bx-drop">Descartar</button></div></section>`;
  }
  function bxHistory(d) {
    const list = d.sessions.filter(s => s.status === "done" && (s.kind === "box" || (s.kind === "act" && L.actOf(s.act?.type).box))).slice(-5).reverse();
    if (!list.length) return "";
    return `<section class="panel"><h2>Tus últimos boxeos</h2><ul class="prs">${list.map(s => { const b = s.box || {}; if (s.kind === "act") return `<li><span><b>${esc(cap(L.fdate(s.date)))}</b> · ${esc(L.actOf(s.act.type).n)} por tu cuenta<br><small>${esc(actMeta(s.act))}</small></span></li>`; return `<li><span><b>${esc(cap(L.fdate(s.date)))}</b> · ${b.done ?? 0}/${b.rounds ?? 0} rounds de ${esc(BX.mmss(b.round || 0))}<br><small>${esc(BX.intOf(b.int).n)} · ${NF0.format(b.kcal || 0)} kcal</small></span></li>`; }).join("")}</ul></section>`;
  }
  // Franja del HUD: el timer sigue a la vista si te vas a otra sección.
  function hudBox() {
    if (!bxRun) return "";
    const { ph, key } = bxState(), c = bxRun.cfg;
    let txt, btn;
    if (bxRun.fin) { txt = `<b>Boxeo</b><span>terminado</span><small>guardalo en tu historial</small>`; btn = `<a class="btn sm primary" href="#boxeo">Ver</a>`; }
    else {
      txt = `<b id="hb-clock">${BX.mmss(Math.ceil(ph.left))}</b><span>${ph.k === "prep" ? "preparate" : ph.k === "round" ? `round ${ph.i} de ${c.rounds}` : "descanso"}</span><small>${bxRun.paused ? "boxeo en pausa" : "boxeo"}</small>`;
      btn = `<button class="btn sm${bxRun.paused ? " primary" : ""}" data-act="bx-pause">${bxRun.paused ? "Seguir" : "Pausa"}</button>`;
    }
    return `<div class="hud-fast box ${ph.k}" id="hud-box" data-k="${key}"><a class="hf-t" href="#boxeo" aria-label="Ver el timer de boxeo">${ic("boxeo")}<span>${txt}</span></a>${btn}</div>`;
  }

  // ---------- ESTADÍSTICAS ----------
  VIEW.estadisticas = d => {
    if (!d.profile) return needProfile("Estadísticas");
    const st = stats(d), t = st.t, p = d.profile;
    const first = st.done[0]?.date || t;
    const from = ui.range === "4s" ? L.addDays(t, -27) : ui.range === "6m" ? L.addDays(t, -181) : ui.range === "todo" ? (first < t ? first : L.addDays(t, -27)) : L.addDays(t, -83);
    const done = st.done.filter(s => s.date >= from && s.date <= t && !s.of);
    let vol = 0, eff = 0;
    for (const s of done) { const x = L.sessionStats(s); vol += x.vol; eff += x.eff; }
    const prs = st.prs.filter(x => x.date >= from && x.date <= t);
    const weeks = Math.max(1, Math.round((L.diffDays(t, L.mondayOf(from)) + 1) / 7));
    let h = `<h1 class="vt">Estadísticas</h1><p class="lead">Evolución de fuerza, volumen, frecuencia y rendimiento por grupo muscular.</p>
      <div class="seg range" role="group" aria-label="Período">${RANGES.map(([k, n]) => `<button class="chipb" id="rg-${k}" data-act="range" data-v="${k}" aria-pressed="${ui.range === k}">${n}</button>`).join("")}</div>
      <div class="kpis"><div class="kpi"><b>${done.length}</b><span>Sesiones</span></div><div class="kpi"><b>${esc(L.fnum(vol / 1000))} t</b><span>Volumen levantado</span></div><div class="kpi"><b>${eff}</b><span>Series efectivas</span></div><div class="kpi"><b>${prs.length}</b><span>Récords</span></div><div class="kpi"><b>${esc(L.fnum(done.length / weeks))}</b><span>Sesiones por semana</span></div><div class="kpi"><b>${st.streak}</b><span>Semanas de racha</span></div></div>`;
    if (!done.length) return h + `<section class="panel"><p class="muted">Todavía no hay sesiones en este período. Cuando registres entrenamientos, acá vas a ver tu evolución.</p></section>`;
    // Fuerza
    const cnt = {};
    for (const s of done) for (const ex of s.ex || []) if (L.doneSets(ex).length) cnt[ex.ex] = (cnt[ex.ex] || 0) + 1;
    const exIds = Object.keys(cnt).filter(id => EX[id]).sort((a, b) => cnt[b] - cnt[a] || EX[a].n.localeCompare(EX[b].n));
    const pickEx = exIds.includes(ui.statEx) ? ui.statEx : exIds.find(id => EX[id].k === "c" && EX[id].inc > 0) || exIds[0];
    const series = L.e1Series(d.sessions, pickEx, from, t), bw = series.some(x => x.bw), un = bw ? (EX[pickEx]?.unit === "s" ? " s" : " reps") : " kg";
    const pts = series.map(x => ({ x: L.diffDays(x.date, from), y: Math.round(x.v * 10) / 10, xl: L.fshort(x.date), tip: [cap(L.fdate(x.date)), (bw ? "Máximo: " : "1RM estimado: ") + L.fnum(x.v) + un] }));
    // Volumen semanal
    const wk = L.weeklySeries(d.sessions, from, t);
    const bars = wk.map(w => ({ xl: L.fshort(w.wk), v: Math.round(w.vol), tip: ["Semana del " + L.fshort(w.wk), L.fnum(Math.round(w.vol)) + " kg", plural(w.n, "sesión", "sesiones") + " · " + plural(w.sets, "serie", "series")] }));
    after.push(() => {
      lineChart($("#ch-e1"), pts, { aria: (bw ? "Máximo de repeticiones de " : "1RM estimado de ") + (EX[pickEx]?.n || ""), fmt: v => L.fnum(Math.round(v * 10) / 10) + un, fmtAxis: v => L.fnum(v), empty: "Este ejercicio no tiene datos en el período." });
      colChart($("#ch-vol"), bars, { aria: "Volumen semanal en kilos", fmt: v => L.fnum(v) + " kg", fmtAxis: v => (v >= 1000 ? L.fnum(v / 1000) + " t" : L.fnum(v)) });
    });
    h += `<section class="panel"><div class="ph"><h2>Fuerza estimada</h2><label class="fld inline"><span class="vh">Ejercicio</span><select id="st-ex">${exIds.map(id => `<option value="${id}"${id === pickEx ? " selected" : ""}>${esc(EX[id].n)}</option>`).join("")}</select></label></div>
      <p class="muted">${bw ? "Máximo de repeticiones por sesión." : "1RM estimado por sesión (Epley ajustado por RIR)."}</p><div class="chart" id="ch-e1"></div>${tableTwin(["Fecha", bw ? "Máximo" : "1RM estimado"], series.map(x => [L.fdate(x.date), L.fnum(x.v) + un]))}</section>
      <section class="panel"><h2>Volumen semanal</h2><p class="muted">Kilos totales levantados por semana (peso × repeticiones).</p><div class="chart" id="ch-vol"></div>${tableTwin(["Semana", "Volumen (kg)", "Sesiones", "Series"], wk.map(w => [L.fshort(w.wk), L.fnum(Math.round(w.vol)), String(w.n), String(w.sets)]))}</section>`;
    // Frecuencia
    const counts = L.dayCounts(d.sessions, from, t), cols = [];
    for (let w = L.mondayOf(from); w <= t; w = L.addDays(w, 7)) cols.push(w);
    const lvl = n => (n <= 0 ? 0 : n <= 12 ? 1 : n <= 24 ? 2 : 3);
    h += `<section class="panel"><h2>Frecuencia</h2><p class="muted">Cada cuadro es un día; el color indica cuántas series hiciste.</p>
      <div class="heatwrap scroll"><div class="heat" style="grid-template-columns:auto repeat(${cols.length}, 18px)"><span class="hrl"></span>${cols.map((w, i) => `<span class="hcl">${i % 4 === 0 ? esc(L.fshort(w)) : ""}</span>`).join("")}
      ${WD.map((wdn, r) => `<span class="hrl">${wdn}</span>${cols.map(w => { const dt = L.addDays(w, r), c = counts[dt]; if (dt > t || dt < from) return `<span class="hc fut"></span>`; return `<span class="hc lv${c ? lvl(c.sets) : 0}" data-tip="${esc(cap(L.fdate(dt)) + "|" + (c ? c.names.join(", ") + "|" + plural(c.sets, "serie", "series") : "Sin entrenamiento"))}"></span>`; }).join("")}`).join("")}</div></div>
      <ul class="legend"><li><i class="sw lv0"></i>Sin entreno</li><li><i class="sw" style="background:${RAMP[0]}"></i>1–12 series</li><li><i class="sw" style="background:${RAMP[1]}"></i>13–24</li><li><i class="sw" style="background:${RAMP[2]}"></i>25 o más</li></ul>
      ${tableTwin(["Semana", "Sesiones", "Series"], wk.map(w => [L.fshort(w.wk), String(w.n), String(w.sets)]))}</section>`;
    // Por músculo
    const ms = L.muscleSets(d.sessions, from, t), perf = L.musclePerf(d.sessions, from, t);
    const rowsM = MUSCLES.map(m => ({ m, v: Math.round((ms[m.id] / weeks) * 10) / 10, tg: L.volTarget(p, m.id), adv: L.volumeAdvice(ms[m.id] / weeks, L.volTarget(p, m.id)) }));
    h += `<section class="panel"><h2>Rendimiento por grupo muscular</h2><p class="muted">Series efectivas promedio por semana y cambio de fuerza estimada en el período (primera contra última sesión de cada ejercicio).</p>${volBars(rowsM, perf)}
      ${tableTwin(["Músculo", "Series por semana", "Objetivo", "Cambio de fuerza"], rowsM.map(r => [r.m.n, L.fnum(r.v), `${r.tg[0]}–${r.tg[1]}`, perf[r.m.id] != null ? sign(perf[r.m.id]) + "%" : "—"]))}</section>`;
    h += `<section class="panel"><h2>Récords personales</h2>${prs.length ? `<ol class="prs">${prs.slice().reverse().slice(0, 20).map(x => `<li>${ic("star", "ico", "")}<span><b>${esc(L.exName(x.ex))}</b> · ${x.kind === "e1" ? `1RM estimado ${esc(L.fkg(Math.round(x.v * 2) / 2))} (${esc(L.fnum(x.w))} kg × ${x.r})` : esc(`${x.v} ${EX[x.ex]?.unit === "s" ? "s" : "reps"}`)}</span><small>${esc(L.fdate(x.date))}</small></li>`).join("")}</ol>` : `<p class="muted">Sin récords en este período. ¡A buscarlos!</p>`}</section>`;
    return h;
  };

  // ---------- acciones ----------
  const ACT = {};
  function go(v) { if (location.hash.slice(1) === v) { ui.view = v; render(); } else location.hash = v; }
  ACT["nav-more"] = () => {
    const order = noProfile(ST.data()) ? NAV0 : NAV;
    openModal({ title: "Todas las secciones", cls: "sheet", body: `<ul class="navsheet">${order.map(v => `<li><a href="#${v}" data-act="nav-go" data-v="${v}"${S.ready && v === ui.view ? ` aria-current="page" autofocus` : ""}><img src="${iconURL(v, 2)}" alt=""><span><b>${VN[v]}</b><small>${VD[v]}</small></span></a></li>`).join("")}</ul>` });
  };
  ACT["nav-go"] = b => { closeModal(); go(b.dataset.v); };
  function scrollToMain() { const h = $("#hud"); if (!h) return; const y = h.getBoundingClientRect().bottom + scrollY; if (scrollY > y) scrollTo(0, y); }
  ACT["modal-close"] = () => closeModal();
  ACT["skip"] = () => { main.focus(); main.scrollIntoView({ block: "start" }); };
  ACT["skip-local"] = () => ST.skipToLocal();
  ACT["status-info"] = () => {
    const txt = S.demoOn ? "Estás viendo la demo: los cambios no se guardan. Salí de la demo para usar tus datos." : S.mode === "db" ? "Tus datos se guardan en tu cuenta de Claude, en un espacio privado: solo vos podés verlos." : S.mode === "local" ? "Tus datos se guardan solo en este dispositivo, dentro de la app: no se suben a ningún lado. Si borrás la app de la pantalla de inicio o los datos del navegador, se pierden: hacé una copia de seguridad desde Perfil de vez en cuando." : "Estamos conectando con tu cuenta.";
    openModal({ title: "Dónde se guardan tus datos", body: `<p>${esc(txt)}</p>`, actions: [{ t: "Entendido", act: "modal-close", primary: true }] });
  };
  ACT["demo-on"] = () => { ST.enterDemo(); ui.pdraft = null; ui.rdraft = null; ui.fdraft = null; ui.editId = null; toast("Demo activada: explorá con datos de ejemplo."); go("entrenamiento"); };
  ACT["demo-off"] = () => { ST.exitDemo(); ui.pdraft = null; ui.rdraft = null; ui.fdraft = null; ui.editId = null; stopRest(); go(ST.data().profile ? ui.view : "perfil"); };
  ACT["import"] = () => ST.importLocal();
  ACT["import-no"] = () => ST.dismissImport();

  // Perfil
  ACT["eq-preset"] = b => { ui.pdraft = readProfileForm(); ui.pdraft.equip = (EQ_PRESETS.find(x => x.id === b.dataset.id)?.eq || []).slice(); render(); };
  ACT["pf-reset"] = () => { ui.pdraft = null; render(); };
  ACT["pf-save"] = () => {
    const p = readProfileForm(), d = ST.data(), err = $("#pf-err");
    p.name = p.name.trim();
    if (!p.name) { err.textContent = "Poné un nombre para tu personaje."; $("#pf-name").focus(); return; }
    if (p.bw != null && (p.bw < 25 || p.bw > 300)) { err.textContent = "Revisá el peso corporal: tiene que estar entre 25 y 300 kg."; $("#pf-bw").focus(); return; }
    if (p.height != null && (p.height < 120 || p.height > 230)) { err.textContent = "Revisá la altura: va en centímetros, entre 120 y 230."; $("#pf-height").focus(); return; }
    if (p.age != null && (p.age < 12 || p.age > 100)) { err.textContent = "Revisá la edad: tiene que estar entre 12 y 100 años."; $("#pf-age").focus(); return; }
    err.textContent = "";
    const prev = d.profile, first = !prev;
    const keys = ["days", "goal", "level", "equip", "limits", "prefDays", "minutes"];
    const changed = !first && keys.some(k => JSON.stringify(prev[k]) !== JSON.stringify(p[k]));
    ST.saveProfile({ ...p, created: prev?.created || L.today() });
    ui.pdraft = null;
    if (first || !d.plan) { ST.savePlan(newPlan(p)); toast("¡Personaje creado! Tu rutina ya está lista."); cheer(); go("planificacion"); }
    else if (changed) openModal({ title: "¿Regenerar la rutina?", body: `<p>Cambiaste datos que afectan la rutina (días, objetivo, equipamiento o limitaciones). Podés regenerarla ahora: se reemplazan los días y los ejercicios, pero tu historial no se toca.</p>`, actions: [{ t: "Regenerar rutina", act: "plan-regen-yes", primary: true }, { t: "Más tarde", act: "modal-close" }] });
    else toast("Perfil guardado.");
  };
  // Datos
  ACT["data-copy"] = () => {
    const txt = ST.exportJSON();
    if (!navigator.clipboard?.writeText) { toast("Tu navegador no permite copiar desde acá: probá con la descarga."); return; }
    navigator.clipboard.writeText(txt).then(() => toast("Copia de seguridad copiada al portapapeles."), () => toast("No se pudo copiar: probá con la descarga."));
  };
  ACT["data-dl"] = () => {
    try {
      const url = URL.createObjectURL(new Blob([ST.exportJSON()], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = `pixel-gym-${L.today()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch { toast("No se pudo descargar: probá con copiar."); }
  };
  ACT["data-wipe"] = () => openModal({ title: "¿Borrar todos tus datos?", body: `<p>Se borran tu perfil, la rutina, el historial de entrenamientos y los check-ins${S.mode === "db" ? " de tu cuenta" : " de este dispositivo"}. No se puede deshacer.</p>`, actions: [{ t: "Borrar todo", act: "data-wipe-yes", danger: true }, { t: "Cancelar", act: "modal-close", primary: true }] });
  ACT["data-wipe-yes"] = () => { closeModal(); stopRest(); ST.wipe(); ui.pdraft = null; ui.rdraft = null; ui.fdraft = null; ui.editId = null; toast("Datos borrados."); go("perfil"); };

  ACT["data-import"] = () => openModal({ title: "Importar copia de seguridad", body: `<p>Pegá el texto de una copia (por ejemplo, la que copiaste en la versión de Claude con «Copiar copia de seguridad») o elegí el archivo JSON. Se mezcla con lo que ya tenés: si algo está en los dos lados, queda lo más nuevo.</p><label class="fld"><span>Texto de la copia</span><textarea id="imp-text" rows="5" autocomplete="off"></textarea></label><label class="fld"><span>O elegí el archivo</span><input type="file" id="imp-file" accept="application/json,.json,text/plain"></label><p class="ferr" id="imp-err" role="alert"></p>`, actions: [{ t: "Importar", act: "data-import-yes", primary: true }, { t: "Cancelar", act: "modal-close" }] });
  ACT["data-import-yes"] = async () => {
    const err = $("#imp-err"), file = $("#imp-file")?.files?.[0];
    let txt = ($("#imp-text")?.value || "").trim();
    if (!txt && file) { try { txt = (await file.text()).trim(); } catch { txt = ""; } }
    if (!txt) { err.textContent = "Pegá el texto de la copia o elegí el archivo."; return; }
    let r;
    try { r = ST.importBackup(txt); } catch { err.textContent = "No reconocemos ese texto como una copia de Pixel Gym: revisá que esté completo."; return; }
    closeModal(); stopRest(); ui.pdraft = null; ui.rdraft = null; ui.fdraft = null; ui.editId = null;
    toast(`Copia importada: ${plural(r.ses, "sesión", "sesiones")} y ${plural(r.rec, "check-in", "check-ins")}.`);
    go(ST.data().profile ? "entrenamiento" : "perfil");
  };

  // Avisos
  ACT["install-help"] = () => installHelp();
  ACT["install-no"] = () => { try { localStorage.setItem("pixelgym.noinstall", "1"); } catch { /* nada */ } render(); };
  ACT["push-on"] = b => {
    const d = ST.data();
    b.disabled = true;
    PU.subscribe(d.plan, planFrom(d.plan), d.fast).then(() => {
      toast("Código listo: copialo y pegalo en GitHub como PUSH_CONFIG.");
      render();
      requestAnimationFrame(() => $("#ps-code")?.scrollIntoView({ block: "center" }));
    }, e => {
      console.error(e);
      b.disabled = false;
      toast(e.message === "denied" ? "Bloqueaste las notificaciones: activalas en Ajustes → Notificaciones → Pixel Gym." : e.message === "dismissed" ? "Sin permiso no podemos mandarte avisos." : "No pudimos activar los avisos. Probá de nuevo en un rato.");
      render();
    });
  };
  ACT["push-copy"] = () => {
    const s = PU.settings(), ta = $("#ps-code");
    const fallback = () => { if (ta) { ta.focus(); ta.select(); } toast("Seleccionamos el código: copialo con Copiar."); };
    if (!navigator.clipboard?.writeText) return fallback();
    navigator.clipboard.writeText(s.code).then(() => toast("Código copiado. Ahora pegalo en GitHub."), fallback);
  };
  ACT["push-test"] = () => PU.testNotify().then(() => toast("Listo: deberías ver un aviso de prueba."), () => toast("No pudimos mostrar el aviso: revisá los permisos de notificaciones."));
  ACT["push-off"] = () => openModal({ title: "¿Desactivar los avisos?", body: `<p>Este celular deja de recibir avisos y el código actual deja de servir. Podés borrar también el secreto PUSH_CONFIG en GitHub.</p>`, actions: [{ t: "Desactivar", act: "push-off-yes", danger: true }, { t: "Cancelar", act: "modal-close", primary: true }] });
  ACT["push-off-yes"] = () => { closeModal(); PU.unsubscribe().then(() => { toast("Avisos desactivados en este celular."); render(); }); };

  // Rutina
  ACT["plan-gen"] = () => { const p = ST.data().profile; if (p) { ST.savePlan(newPlan(p)); toast("Rutina generada."); } };
  ACT["plan-regen"] = () => openModal({ title: "¿Regenerar la rutina?", body: `<p>Armamos de nuevo los días y ejercicios según tu perfil. Se mantienen el modelo de periodización y el inicio del ciclo; tu historial no se toca.</p>`, actions: [{ t: "Regenerar", act: "plan-regen-yes", primary: true }, { t: "Cancelar", act: "modal-close" }] });
  ACT["plan-regen-yes"] = () => { const d = ST.data(); closeModal(); if (!d.profile) return; ST.savePlan(newPlan(d.profile, d.plan)); ui.openItem = null; toast("Rutina regenerada."); if (ui.view !== "planificacion") go("planificacion"); };
  ACT["day-add"] = () => {
    const plan = planCopy(), used = new Set(plan.days.map(x => x.wd));
    plan.days.push({ id: "d" + L.uid(), n: "Día " + (plan.days.length + 1), wd: [0, 1, 2, 3, 4, 5, 6].find(i => !used.has(i)) ?? 0, items: [] });
    ST.savePlan(plan);
  };
  ACT["day-del"] = b => {
    const day = ST.data().plan.days.find(x => x.id === b.dataset.day);
    if (!day) return;
    openModal({ title: `¿Quitar ${day.n}?`, body: `<p>Se quita el día de la rutina con sus ${plural(day.items.length, "ejercicio", "ejercicios")}. Tu historial no se toca.</p>`, actions: [{ t: "Quitar día", act: "day-del-yes", danger: true, data: { day: day.id } }, { t: "Cancelar", act: "modal-close", primary: true }] });
  };
  ACT["day-del-yes"] = b => { const plan = planCopy(); plan.days = plan.days.filter(x => x.id !== b.dataset.day); closeModal(); ST.savePlan(plan); };
  const moveItem = (id, dir) => {
    const plan = planCopy(), f = findItem(plan, id);
    if (!f) return;
    const j = f.i + dir;
    if (j < 0 || j >= f.day.items.length) return;
    [f.day.items[f.i], f.day.items[j]] = [f.day.items[j], f.day.items[f.i]];
    ui.openItem = id;
    ST.savePlan(plan);
  };
  ACT["it-up"] = b => moveItem(b.dataset.item, -1);
  ACT["it-down"] = b => moveItem(b.dataset.item, 1);
  ACT["it-del"] = b => { const plan = planCopy(), f = findItem(plan, b.dataset.item); if (!f) return; f.day.items.splice(f.i, 1); ST.savePlan(plan); toast(`Quitaste ${L.exName(f.it.ex)}.`); };
  ACT["it-swap"] = b => {
    const f = findItem(ST.data().plan, b.dataset.item);
    if (!f) return;
    const itemId = f.it.id;
    openPicker(`Cambiar ${EX[f.it.ex]?.n || "ejercicio"}`, altIds(f.it.ex), exId => {
      const plan = planCopy(), g = findItem(plan, itemId);
      if (!g) return;
      g.day.items[g.i] = { ...L.newItem(exId, ST.data().profile, g.i < 2), id: itemId };
      ui.openItem = itemId;
      closeModal(); ST.savePlan(plan); toast(`Ahora: ${EX[exId].n}.`);
    });
  };
  ACT["it-add"] = b => {
    const dayId = b.dataset.day;
    openPicker("Agregar ejercicio", null, exId => {
      const plan = planCopy(), day = plan.days.find(x => x.id === dayId);
      if (!day) return;
      const it = L.newItem(exId, ST.data().profile, day.items.length < 2);
      day.items.push(it); ui.openItem = it.id;
      closeModal(); ST.savePlan(plan); toast(`Agregaste ${EX[exId].n} a ${day.n}.`);
    });
  };
  ACT["pick"] = b => ui.pick?.onPick(b.dataset.ex);
  ACT["pick-all"] = () => { if (!ui.pick) return; ui.pick.all = true; const mb = $("#modal .mbody"); mb.innerHTML = pickerBody(); mountFigs(mb); $("#pk-q")?.focus(); };
  // Calendario
  const shiftMonth = n => { const [y, m] = (ui.calM || L.today().slice(0, 7)).split("-").map(Number); const dt = new Date(y, m - 1 + n, 1); ui.calM = `${dt.getFullYear()}-${L.pad2(dt.getMonth() + 1)}`; render(); };
  ACT["cal-prev"] = () => shiftMonth(-1);
  ACT["cal-next"] = () => shiftMonth(1);
  ACT["cal-today"] = () => { ui.calM = null; ui.calSel = L.today(); render(); };
  ACT["cal-sel"] = b => { ui.calSel = b.dataset.d; render(); };

  // Sesión
  function startSession(dayId, date) {
    const d = ST.data(), st = stats(d);
    if (st.active) { openModal({ title: "Ya tenés una sesión en curso", body: `<p>Terminá o descartá «${esc(st.active.name)}» antes de empezar otra.</p>`, actions: [{ t: "Ir a la sesión", act: "go-active", primary: true }] }); return; }
    const day = dayId ? d.plan?.days.find(x => x.id === dayId) : null;
    ensureAudio();
    const s = L.buildSession(d, day, date || st.t), w = warmOf(d);
    if (day && w.k !== "no") s.warm = { ...w, done: false };
    ST.saveSession(s);
    ui.editId = null; closeModal();
    go("entrenamiento"); scrollToMain();
  }
  const warmSet = f => { const s = ST.data().sessions.find(x => x.status === "active"); if (s?.warm) { f(s.warm); ST.saveSession(s); } };
  ACT["warm-go"] = () => warmSet(w => { startRest(w.min * 60, ["Calentamiento", "¡Listo el calentamiento!"]); });
  ACT["warm-ok"] = () => { if (timer.on && timer.lab) stopRest(); warmSet(w => { w.done = true; }); };
  ACT["warm-skip"] = () => { if (timer.on && timer.lab) stopRest(); warmSet(w => { w.done = "skip"; }); };
  ACT["go-active"] = () => { closeModal(); ui.editId = null; go("entrenamiento"); };
  ACT["start"] = b => startSession(b.dataset.day, b.dataset.date);
  ACT["start-free"] = () => startSession(null, L.today());
  // Cambios del día: pasar, saltear o adelantar una sesión. Los días fijos de la rutina no cambian.
  function saveMove(dayId, from, to) {
    const plan = planCopy(), keep = L.addDays(L.today(), -60);
    plan.moves = (plan.moves || []).filter(m => m.from >= keep || (m.to && m.to >= keep));
    const prev = plan.moves.find(m => m.id === dayId && m.to === from); // ya la habías movido a esa fecha
    if (prev) { if (to === prev.from) plan.moves = plan.moves.filter(m => m !== prev); else prev.to = to; }
    else plan.moves.push({ id: dayId, from, to });
    ST.savePlan(plan);
  }
  // Días sin nada planificado ni registrado en los próximos n días.
  const freeDays = (d, from, n = 6) => Array.from({ length: n }, (_, i) => L.addDays(from, i + 1)).filter(dt => !plannedOn(d.plan, dt).length && !d.sessions.some(s => s.date === dt));
  ACT["tr-skip"] = b => {
    const d = ST.data(), day = d.plan?.days.find(x => x.id === b.dataset.day);
    if (!day) return;
    const free = freeDays(d, L.today()).slice(0, 3);
    openModal({ title: "Hoy no podés entrenar", body: `<p>¿Qué hacemos con <b>${esc(day.n)}</b>? El resto de tu semana queda igual.</p>
      <div class="choices">${free.map((dt, i) => `<button class="btn${i ? "" : " primary"}" data-act="tr-move" data-day="${esc(day.id)}" data-to="${dt}">Pasarla ${esc(toDay(dt))}</button>`).join("")}
        <button class="btn" data-act="tr-move" data-day="${esc(day.id)}" data-to="">Saltearla esta vez</button></div>
      ${free.length ? "" : `<p class="muted">No hay días libres en la próxima semana para pasarla.</p>`}`, actions: [{ t: "Cancelar", act: "modal-close" }] });
  };
  ACT["tr-move"] = b => {
    const day = ST.data().plan?.days.find(x => x.id === b.dataset.day), to = b.dataset.to || null;
    if (!day) return;
    closeModal(); saveMove(day.id, L.today(), to);
    toast(to ? `Listo: ${day.n} pasa ${toDay(to)}.` : `Salteaste ${day.n}. Seguís con el resto de tu semana.`);
  };
  ACT["tr-want"] = () => {
    const d = ST.data(), t = L.today(), list = [];
    for (let i = 1; i <= 7; i++) { const dt = L.addDays(t, i); for (const day of dayPlan(d, dt).pending) if (!list.some(x => x.day.id === day.id)) list.push({ day, date: dt }); }
    openModal({ title: "Hoy querés entrenar", body: `<p>${list.length ? "Elegí qué sesión hacer hoy: la adelantamos y ese día te queda libre." : "No hay sesiones planificadas en los próximos días."}</p>
      <div class="choices">${list.map((x, i) => `<button class="btn${i ? "" : " primary"}" data-act="tr-pull" data-day="${esc(x.day.id)}" data-from="${x.date}">${esc(x.day.n)} · era ${esc(dayLabel(x.date))}</button>`).join("")}
        <button class="btn ghost" data-act="start-free">Sesión libre, sin tocar el plan</button></div>`, actions: [{ t: "Cancelar", act: "modal-close" }] });
  };
  ACT["tr-pull"] = b => {
    const day = ST.data().plan?.days.find(x => x.id === b.dataset.day), from = b.dataset.from;
    if (!day || !from) return;
    closeModal(); saveMove(day.id, from, L.today());
    toast(`Listo: hoy toca ${day.n} y ${dayLabel(from)} te queda libre.`);
  };
  ACT["tr-undo"] = b => {
    const plan = planCopy();
    plan.moves = (plan.moves || []).filter(m => !(m.id === b.dataset.day && m.from === b.dataset.from));
    ST.savePlan(plan); toast("Listo: volvió a como estaba.");
  };
  ACT["set-ok"] = b => {
    ensureAudio();
    const o = sessFor(b.dataset.u);
    if (!o?.ex) return;
    const { d, s, ex } = o, j = +b.dataset.j, st = ex.sets[j];
    if (!st) return;
    const wIn = $(`#w-${ex.uid}-${j}`), rIn = $(`#r-${ex.uid}-${j}`);
    if (wIn) st.w = L.parseNum(wIn.value);
    if (rIn) st.r = L.parseNum(rIn.value);
    if (st.done) { st.done = false; st.t = null; st.rest = null; ST.saveSession(s); return; }
    if (st.w == null) {
      let pw = null;
      for (let k = j - 1; k >= 0; k--) if (ex.sets[k].w != null) { pw = ex.sets[k].w; break; }
      st.w = pw ?? (ex.target?.w > 0 ? ex.target.w : isBW(EX[ex.ex]) ? (ex.target?.w ?? 0) : null);
    }
    if (st.w == null) { toast("Anotá el peso de la serie."); wIn?.focus(); return; }
    if (st.r == null) st.r = ex.target?.reps ?? ex.target?.lo ?? null;
    if (!(st.r > 0)) { toast("Anotá las repeticiones de la serie."); rIn?.focus(); return; }
    st.done = true;
    const live = s.status === "active";
    if (live) {
      st.t = Date.now();
      const prevT = Math.max(0, ...s.ex.flatMap(x => x.sets).filter(z => z !== st && z.done && z.t).map(z => z.t));
      if (prevT) st.rest = Math.max(0, Math.round((st.t - prevT) / 1000 - (EX[ex.ex]?.unit === "s" ? st.r : st.r * 3)));
    }
    const pr = prFlags(d, s, ex)[j];
    ST.saveSession(s);
    if (pr) {
      const w = L.num(st.w) || 0;
      toast(`¡Récord en ${L.exName(ex.ex)}! ${w > 0 ? "1RM estimado " + L.fkg(Math.round(L.setE1(st) * 2) / 2) : st.r + (EX[ex.ex]?.unit === "s" ? " s" : " reps")}`, "gold");
      cheer();
    }
    if (live && s.ex.some(x => x.sets.some(z => !z.done))) startRest(ex.target?.rest || 90);
    else if (live) stopRest();
  };
  ACT["set-add"] = b => {
    const o = sessFor(b.dataset.u);
    if (!o?.ex) return;
    const last = o.ex.sets[o.ex.sets.length - 1];
    o.ex.sets.push({ w: last?.w ?? o.ex.target?.w ?? null, r: null, rpe: null, rir: null, done: false });
    ST.saveSession(o.s);
  };
  ACT["set-del"] = b => {
    const o = sessFor(b.dataset.u);
    if (!o?.ex || !o.ex.sets.length) return;
    let i = -1;
    for (let k = o.ex.sets.length - 1; k >= 0; k--) if (!o.ex.sets[k].done) { i = k; break; }
    o.ex.sets.splice(i >= 0 ? i : o.ex.sets.length - 1, 1);
    ST.saveSession(o.s);
  };
  ACT["ex-del"] = b => {
    const o = sessFor(b.dataset.u);
    if (!o?.ex) return;
    if (o.ex.sets.some(z => z.done)) { openModal({ title: `¿Quitar ${L.exName(o.ex.ex)}?`, body: `<p>Ya registraste series de este ejercicio: se van a borrar de la sesión.</p>`, actions: [{ t: "Quitar", act: "ex-del-yes", danger: true, data: { u: o.ex.uid } }, { t: "Cancelar", act: "modal-close", primary: true }] }); return; }
    o.s.ex = o.s.ex.filter(x => x.uid !== o.ex.uid);
    ST.saveSession(o.s);
  };
  ACT["ex-del-yes"] = b => { const o = sessFor(null); closeModal(); if (!o) return; o.s.ex = o.s.ex.filter(x => x.uid !== b.dataset.u); ST.saveSession(o.s); };
  function exForSession(d, s, exId) {
    const wi = s.week ? L.weekInfo(d.plan, s.date) : null, ctx = L.ctxFor(d, s.date);
    return L.makeEx(d, { ex: exId, ...L.cfgFor(exId, d.profile, false) }, wi, 0, ctx, s.date, s.id);
  }
  ACT["ex-add"] = () => openPicker("Agregar ejercicio", null, exId => {
    const o = sessFor(null);
    if (!o) return;
    const nex = exForSession(o.d, o.s, exId);
    o.s.ex.push(nex);
    closeModal(); ST.saveSession(o.s);
    setTimeout(() => $("#ex-" + nex.uid)?.scrollIntoView({ block: "center" }), 60);
  });
  // Alternativas en plena sesión (máquina ocupada, no la tenés o te resulta incómodo). Si lo cambiás en tu rutina,
  // también se cambia en los días que lo tienen y las próximas sesiones ya vienen con el ejercicio nuevo.
  ACT["ex-swap"] = b => {
    const o = sessFor(b.dataset.u);
    if (!o?.ex) return;
    const uidEx = o.ex.uid, oldId = o.ex.ex;
    openPicker(`Alternativas a ${L.exName(oldId)}`, altIds(oldId), exId => {
      const d = ST.data(), s = currentSession(d), n = planUses(d.plan, oldId);
      if (!s || s.status === "done" || !n) { closeModal(); swapInSession(uidEx, exId, false); return; }
      const data = { u: uidEx, ex: exId };
      openModal({ title: `Cambiar a ${EX[exId].n}`, body: `<p>¿Es solo por hoy, por ejemplo porque la máquina está ocupada? ¿O lo querés cambiar en tu rutina porque no tenés la máquina o te resulta incómodo?</p>
        <p class="muted">En tu rutina, ${esc(L.exName(oldId))} está en ${plural(n, "día", "días")}: se cambia en ${n === 1 ? "ese día" : "todos"} y las próximas sesiones ya vienen con ${esc(EX[exId].n)}, con cargas calculadas según tu historial con ese ejercicio.</p>`,
        actions: [{ t: "Cambiar en mi rutina", act: "swap-plan", primary: true, data }, { t: "Solo hoy", act: "swap-today", data }] });
    });
  };
  ACT["swap-today"] = b => { closeModal(); swapInSession(b.dataset.u, b.dataset.ex, false); };
  ACT["swap-plan"] = b => { closeModal(); swapInSession(b.dataset.u, b.dataset.ex, true); };
  function swapInSession(uidEx, exId, inPlan) {
    const q = sessFor(uidEx);
    if (!q?.ex || !EX[exId]) return;
    const d = q.d, s = q.s, oldId = q.ex.ex, i = s.ex.findIndex(x => x.uid === uidEx);
    let plan = null, days = 0;
    if (inPlan && d.plan) {
      plan = clone(d.plan);
      for (const day of plan.days) {
        let hit = false;
        day.items = day.items.map((it, j) => (it.ex === oldId && !day.items.some(o => o.ex === exId) ? ((hit = true), swapItem(oldId, exId, it, j < 2)) : it));
        if (hit) days++;
      }
    }
    // Con la prescripción del día (series, reps y RIR de esta semana) y la carga según tu historial con el ejercicio nuevo.
    const pd = (plan || d.plan)?.days.find(x => x.id === s.dayId), di = Math.max(0, (plan || d.plan)?.days.indexOf(pd) ?? 0);
    const base = d.plan?.days.find(x => x.id === s.dayId)?.items.find(it => it.ex === oldId);
    const item = swapItem(oldId, exId, base || null, i < 2);
    const wi = s.week ? L.weekInfo(d.plan, s.date) : null, ctx = L.ctxFor(d, s.date);
    const nex = L.makeEx(d, item, wi, di, ctx, s.date, s.id);
    if (q.ex.sets.some(z => z.done)) { q.ex.sets = q.ex.sets.filter(z => z.done); s.ex.splice(i + 1, 0, nex); }
    else s.ex.splice(i, 1, nex);
    ST.saveSession(s);
    if (plan && days) { ST.savePlan(plan); toast(`Listo: en tu rutina ahora hacés ${EX[exId].n} en lugar de ${L.exName(oldId)}${days > 1 ? ` (${days} días)` : ""}.`); }
    else toast(`Hoy: ${EX[exId].n}.`);
  }
  ACT["sess-finish"] = () => {
    const d = ST.data(), s = currentSession(d);
    if (!s) return;
    const ss = L.sessionStats(s);
    if (!ss.sets) { openModal({ title: "Terminar sesión", body: `<p>Todavía no registraste ninguna serie.</p>`, actions: [{ t: "Descartar sesión", act: "sess-discard-yes", danger: true }, { t: "Seguir entrenando", act: "modal-close", primary: true }] }); return; }
    const total = s.ex.reduce((a, ex) => a + ex.sets.length, 0);
    const sim = L.sortSessions(d.sessions.map(x => (x.id === s.id ? { ...s, status: "done" } : x)));
    const prs = L.allPRs(sim).filter(x => x.sid === s.id);
    const gain = L.XP.session + L.XP.set * ss.sets + L.XP.pr * prs.length;
    ui.fin = { srpe: s.srpe || 7, gain };
    openModal({ title: "Terminar sesión", body: `<div class="finsum"><div><b>${ss.sets}/${total}</b><span>series</span></div><div><b>${esc(L.fnum(Math.round(ss.vol)))}</b><span>kg de volumen</span></div><div><b>${Math.max(1, Math.round((Date.now() - s.start) / 60000))}</b><span>minutos</span></div><div><b>+${gain}</b><span>XP</span></div></div>
      ${prs.length ? `<p class="best">${ic("star")} ${prs.length === 1 ? "1 récord" : prs.length + " récords"}: ${esc(prs.map(x => L.exName(x.ex)).join(", "))}</p>` : ""}
      <fieldset class="fs"><legend>¿Qué tan dura fue la sesión? (RPE de 1 a 10)</legend><div class="seg">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => radioChip("fin-srpe", n, String(n), ui.fin.srpe === n)).join("")}</div></fieldset>
      <label class="fld"><span>Notas (opcional)</span><textarea id="fin-notes" rows="3" maxlength="500">${esc(s.notes || "")}</textarea></label>${closesDay(s) ? `<p class="muted">Al guardar siguen los ${L.POST.abs} abdominales y el boxeo (${POST_BOX}).</p>` : ""}`,
      actions: [{ t: "Guardar y terminar", act: "sess-finish-yes", primary: true }, { t: "Seguir entrenando", act: "modal-close" }] });
  };
  ACT["sess-finish-yes"] = () => {
    const d = ST.data(), s0 = currentSession(d);
    if (!s0) return;
    const before = stats(d).lvl.n, s = clone(s0);
    s.srpe = +($("#modal input[name=fin-srpe]:checked")?.value || ui.fin?.srpe || 7);
    s.notes = ($("#fin-notes")?.value || "").slice(0, 500);
    s.status = "done"; s.end = Date.now();
    if (closesDay(s)) s.post = { n: 0, skip: {} };
    s.ex = s.ex.map(ex => ({ ...ex, sets: ex.sets.filter(z => z.done), target: compactTarget(ex.target) })).filter(ex => ex.sets.length);
    const gain = ui.fin?.gain || 0;
    closeModal(); stopRest();
    ST.saveSession(s); scrollToMain();
    const after2 = stats(ST.data()).lvl;
    cheer();
    if (after2.n > before) openModal({ title: `¡Subiste a nivel ${after2.n}!`, body: `<p>Ahora sos ${esc(after2.title.toLowerCase())}. Ganaste ${gain} XP en esta sesión.</p>`, actions: [{ t: "¡Vamos!", act: "modal-close", primary: true }] });
    else toast(`Sesión guardada: +${gain} XP.`, "gold");
  };
  // Cierre de la rutina
  function absSave(reps) {
    const d = ST.data(), s = postOf(d);
    if (!s || !(reps > 0) || postDone(d, s, "abs")) return;
    const end = Date.now(), abs = { reps, kcal: L.absKcal(reps, bxKg(d)) }, before = stats(d).lvl.n, gain = L.XP.session + L.absXP(abs);
    postSet(p => { p.n = 0; });
    ST.saveSession({ id: L.uid(), kind: "abs", of: s.id, date: s.date, name: "Abdominales", status: "done", start: end - reps * L.ABS.sec * 1000, end, ex: [], srpe: L.ABS.rpe, abs });
    const lv = stats(ST.data()).lvl;
    cheer();
    if (lv.n > before) openModal({ title: `¡Subiste a nivel ${lv.n}!`, body: `<p>Ahora sos ${esc(lv.title.toLowerCase())}. Ganaste ${gain} XP con los abdominales.</p>`, actions: [{ t: "¡Vamos!", act: "modal-close", primary: true }] });
    else toast(`${plural(reps, "abdominal", "abdominales")}: +${gain} XP.`, "gold");
  }
  ACT["abs-n"] = b => {
    const n = Math.max(0, (postOf(ST.data())?.post.n || 0) + +b.dataset.n);
    if (n >= L.POST.abs) absSave(L.POST.abs); else postSet(p => { p.n = n; });
  };
  ACT["abs-all"] = () => absSave(L.POST.abs);
  ACT["abs-stop"] = () => absSave(postOf(ST.data())?.post.n || 0);
  ACT["post-skip"] = b => postSet(p => { p.skip = { ...p.skip, [b.dataset.k]: true }; });
  ACT["post-undo"] = b => postSet(p => { p.skip = { ...p.skip, [b.dataset.k]: false }; });
  ACT["post-box"] = () => { if (!bxRun) bxStart({ ...bxCfg, ...L.POST.box }); go("boxeo"); };
  ACT["sess-discard"] = () => openModal({ title: "¿Descartar la sesión?", body: `<p>Se borran las series que registraste en esta sesión.</p>`, actions: [{ t: "Descartar", act: "sess-discard-yes", danger: true }, { t: "Cancelar", act: "modal-close", primary: true }] });
  ACT["sess-discard-yes"] = () => { const s = currentSession(ST.data()); closeModal(); stopRest(); if (s) ST.deleteSession(s.id); toast("Sesión descartada."); };
  ACT["sess-edit"] = b => { if (stats(ST.data()).active) { toast("Terminá la sesión en curso antes de editar otra."); return; } ui.editId = b.dataset.id; go("entrenamiento"); render(); scrollToMain(); };
  ACT["sess-done-edit"] = () => { ui.editId = null; toast("Cambios guardados."); render(); };
  ACT["sess-del"] = b => openModal({ title: "¿Borrar esta sesión?", body: `<p>Se borra del historial y de las estadísticas. No se puede deshacer.</p>`, actions: [{ t: "Borrar", act: "sess-del-yes", danger: true, data: { id: b.dataset.id } }, { t: "Cancelar", act: "modal-close", primary: true }] });
  ACT["sess-del-yes"] = b => { closeModal(); if (ui.editId === b.dataset.id) ui.editId = null; ST.deleteSession(b.dataset.id); toast("Sesión borrada."); };
  ACT["hist-more"] = () => { ui.histN += 15; render(); };
  ACT["qc-save"] = () => {
    const t = L.today(), q = ui.qc || {};
    const r = { date: t, sleep: +($("#qc-sleep")?.value || q.sleep || 7.5), quality: +($("#qc-q")?.value || q.quality || 3), fatigue: +($("#qc-fat")?.value || q.fatigue || 4), stress: 2, sore: {}, pain: {}, note: "" };
    ST.saveRec(r); ui.qc = null;
    toast(`Check-in guardado: preparación ${L.readiness(r)}.`);
  };
  // Timer
  ACT["t-minus"] = () => { timer.end -= 15000; timer.total = Math.max(1, timer.total - 15); paintTimer(); };
  ACT["t-plus"] = () => { if (timer.done) { timer.done = false; timer.end = Date.now() + 15000; timer.total = 15; } else { timer.end += 15000; timer.total += 15; } paintTimer(); };
  ACT["t-skip"] = () => stopRest();
  const soundLabel = () => { const b = $("#t-sound"); if (b) b.textContent = ui.sound ? "Sonido: sí" : "Sonido: no"; };
  ACT["t-sound"] = () => { ui.sound = !ui.sound; soundLabel(); ensureAudio(); };

  // Ejercicios
  ACT["ex-m"] = b => { ui.exM = b.dataset.m; for (const x of $$("[data-act=ex-m]")) x.setAttribute("aria-pressed", String(x.dataset.m === ui.exM)); renderExGrid(); };
  ACT["ex-open"] = b => openExercise(b.dataset.ex);
  ACT["exd-play"] = b => { if (!exdCtl) return; exdCtl.paused = !exdCtl.paused; b.textContent = exdCtl.paused ? "Reproducir" : "Pausa"; b.setAttribute("aria-pressed", String(exdCtl.paused)); };
  ACT["exd-speed"] = b => { if (!exdCtl) return; exdCtl.speed = +b.dataset.v; for (const x of $$("#modal [data-act=exd-speed]")) x.setAttribute("aria-pressed", String(x === b)); };
  ACT["exd-add"] = b => {
    const d = ST.data(), plan = planCopy(), day = plan?.days.find(x => x.id === $("#exd-day")?.value);
    if (!day) return;
    if (day.items.some(x => x.ex === b.dataset.ex)) { toast(`${EX[b.dataset.ex].n} ya está en ${day.n}.`); return; }
    day.items.push(L.newItem(b.dataset.ex, d.profile, day.items.length < 2));
    ST.savePlan(plan); toast(`Agregaste ${EX[b.dataset.ex].n} a ${day.n}.`);
  };

  // Recuperación
  function recNav(date) {
    if (ui.rdirty) { openModal({ title: "Tenés cambios sin guardar", body: `<p>¿Querés guardar el check-in de ${esc(L.fdate(ui.rdraft.date))} antes de cambiar de día?</p>`, actions: [{ t: "Guardar y seguir", act: "rd-save-go", primary: true, data: { d: date } }, { t: "Descartar", act: "rd-drop-go", data: { d: date } }] }); return; }
    ui.recDate = date; ui.rdraft = null; render();
  }
  ACT["rd-prev"] = () => recNav(L.addDays(ui.recDate || L.today(), -1));
  ACT["rd-next"] = () => { const n = L.addDays(ui.recDate || L.today(), 1); if (n <= L.today()) recNav(n); };
  ACT["rd-today"] = () => recNav(L.today());
  ACT["rd-save-go"] = b => { closeModal(); ACT["rs-save"](); ui.recDate = b.dataset.d; ui.rdraft = null; render(); };
  ACT["rd-drop-go"] = b => { closeModal(); ui.rdirty = false; ui.recDate = b.dataset.d; ui.rdraft = null; render(); };
  ACT["rs-sleep"] = b => { const r = ui.rdraft; r.sleep = L.clamp(Math.round((r.sleep + +b.dataset.d) * 2) / 2, 3, 12); $("#rs-sleep").textContent = L.fnum(r.sleep) + " h"; touchRec(); };
  ACT["rs-sore"] = b => cycleSore(b.dataset.m);
  ACT["rs-pain"] = b => { const r = ui.rdraft; r.pain = { ...r.pain }; const v = ((r.pain[b.dataset.a] || 0) + 1) % 4; if (v) r.pain[b.dataset.a] = v; else delete r.pain[b.dataset.a]; ui.rdirty = true; render(); };
  ACT["rs-save"] = () => {
    const r = ui.rdraft;
    if (!r) return;
    const nt = $("#rs-note");
    if (nt) r.note = nt.value.slice(0, 300);
    ST.saveRec({ date: r.date, sleep: r.sleep, quality: r.quality, fatigue: r.fatigue, stress: r.stress, sore: r.sore, pain: r.pain, note: r.note || "" });
    ui.rdirty = false; ui.rdraft = null;
    toast(`Check-in guardado: preparación ${L.readiness(r)}.`);
  };
  ACT["rs-reset"] = () => { ui.rdirty = false; ui.rdraft = null; render(); };
  ACT["rs-del"] = () => openModal({ title: "¿Borrar el check-in?", body: `<p>Se borra el check-in del ${esc(L.fdate(ui.recDate))}.</p>`, actions: [{ t: "Borrar", act: "rs-del-yes", danger: true }, { t: "Cancelar", act: "modal-close", primary: true }] });
  ACT["rs-del-yes"] = () => { closeModal(); ST.deleteRec(ui.recDate); ui.rdirty = false; ui.rdraft = null; toast("Check-in borrado."); };
  // Ayuno
  ACT["fa-ok"] = () => {
    if (!$("#fa-ack")?.checked) { $("#fa-err").textContent = "Marcá la casilla para confirmar que lo leíste."; return; }
    ui.fdraft = null;
    fastSave(f => { f.cfg.ok = true; });
    toast("¡Listo! Elegí tu protocolo y la hora de tu primera comida en «Tu plan».");
    setTimeout(() => $("#fa-plan")?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }), 80);
  };
  ACT["fa-start"] = b => startFast(b.dataset.t ? +b.dataset.t : Date.now());
  ACT["fa-eat-now"] = () => eatNow(Date.now());
  ACT["fa-eat"] = () => {
    const st = F.status(ST.data().fast);
    if (st.mode !== "fast") { eatNow(Date.now()); return; }
    if (!st.done) openModal({ title: "¿Terminar el ayuno?", body: `<p>Llevás ${esc(durTxt(st.h))} y tu meta es de ${st.goal} h (faltan ${esc(durTxt(st.left))}). Si tenés hambre de verdad o te sentís mal, comer está perfecto: lo importante es la constancia.</p>`, actions: [{ t: "Sí, terminar ayuno", act: "fa-eat-yes", primary: true }, { t: "Sigo ayunando", act: "modal-close" }] });
    // Si la meta se cumplió hace rato, quizás ya comiste antes de tocar el botón: preguntamos cuándo.
    else if (Date.now() - st.goalAt > HOUR) timeModal("¿Cuándo empezaste a comer?", `Tu meta se cumplió ${whenTxt(st.goalAt)}. El ayuno termina cuando comiste por primera vez.`, "fa-eat-at", Date.now(), [["Recién", Date.now()], [`A las ${hhmm(st.goalAt)} (tu meta)`, st.goalAt], ...[30, 60].map(ago).filter(([, t]) => t > st.goalAt)]);
    else eatNow(Date.now());
  };
  ACT["fa-eat-yes"] = () => { closeModal(); eatNow(Date.now()); };
  ACT["fa-eat-at"] = b => { const st = F.status(ST.data().fast), t = pickT(b, st.mode === "fast" ? st.start : null); if (t == null) return; closeModal(); eatNow(Math.min(t, Date.now())); };
  ACT["fa-cancel"] = () => openModal({ title: "¿Descartar este ayuno?", body: "<p>Se borra el ayuno en curso y no queda en el historial.</p>", actions: [{ t: "Descartar", act: "fa-cancel-yes", danger: true }, { t: "Cancelar", act: "modal-close", primary: true }] });
  ACT["fa-cancel-yes"] = () => { closeModal(); fastSave(f => { f.cur = null; }); toast("Ayuno descartado."); };
  ACT["fa-edit"] = () => {
    const st = F.status(ST.data().fast);
    if (st.mode === "idle") return;
    const near = [-60, -30, 30, 60].map(m => st.start + m * 60e3).map(t => [hhmm(t), t]);
    if (st.mode === "fast") timeModal("Inicio del ayuno", "¿A qué hora comiste por última vez?", "fa-edit-yes", st.start, near);
    else timeModal("Inicio de la ventana de comida", "¿A qué hora empezaste a comer?", "fa-edit-yes", st.start, near);
  };
  ACT["fa-edit-yes"] = b => {
    const t = pickT(b);
    if (t == null) return;
    closeModal();
    fastSave(f => { const st = F.status(f); if (st.mode === "fast") f.cur = { ...F.realCur(f, st), start: t }; else if (f.cur) f.cur.start = t; });
    toast(`Hora actualizada: ${whenTxt(t)}.`);
  };
  ACT["fa-past"] = () => timeModal("¿Cuándo dejaste de comer?", "Elegí la hora de tu última comida: el ayuno cuenta desde ahí.", "fa-past-yes", Date.now() - HOUR, [30, 60, 120, 180].map(ago));
  ACT["fa-past-yes"] = b => { const t = pickT(b); if (t == null) return; closeModal(); startFast(Math.min(t, Date.now())); };
  ACT["fa-water"] = b => fastSave(f => { const st = F.status(f); if (st.mode !== "fast") return; f.cur = F.realCur(f, st); f.cur.water = L.clamp((f.cur.water || 0) + +b.dataset.d, 0, 30); });
  ACT["fa-save"] = () => {
    const c = readFastForm(), err = $("#fa-perr"), form = !!$("#fa-age");
    if (form && c.age != null && (c.age < 12 || c.age > 100)) { err.textContent = "Revisá la edad."; $("#fa-age").focus(); return; }
    if (form && c.height != null && (c.height < 120 || c.height > 230)) { err.textContent = "Revisá la altura: va en centímetros, entre 120 y 230."; $("#fa-height").focus(); return; }
    if (form && c.weight != null && (c.weight < 30 || c.weight > 300)) { err.textContent = "Revisá el peso: tiene que estar entre 30 y 300 kg."; $("#fa-weight").focus(); return; }
    err.textContent = "";
    ui.fdraft = null;
    fastSave(f => { f.cfg = { ...f.cfg, ...c, ok: true }; if (f.cur?.k === "fast") f.cur.goal = c.hours; });
    const s = PU.settings();
    toast(s.fastOn && s.code ? "Plan guardado. Generá un código de avisos nuevo en Perfil → Notificaciones." : "Plan de ayuno guardado.");
  };
  ACT["fa-del"] = b => fastSave(f => { f.log = f.log.filter(x => x.id !== b.dataset.id); });
  ACT["fa-more"] = () => { ui.fastN += 20; render(); };
  // boxeo
  ACT["bx-n"] = b => {
    const k = b.dataset.k, id = b.id;
    bxCfg = BX.normCfg({ ...bxCfg, [k]: bxCfg[k] + (k === "rounds" ? 1 : 15) * +b.dataset.d });
    lsSet(BXK, bxCfg); render();
    const nb = $("#" + id);
    if (nb && !nb.disabled) nb.focus({ preventScroll: true });
  };
  ACT["bx-test"] = () => {
    ensureAudio();
    if (bxCfg.bg && !bxRun) {
      // Con la pista de verdad: si la campana suena con el celular bloqueado, el modo funciona en este iPhone.
      if (!bxClips) {
        if (bxClipsFail) { toast("Este navegador no deja sonar la campana con la pantalla apagada: elegí «Con tu música»."); return; }
        trkUnlock(); bxPrepClips().then(c => { if (c) ACT["bx-test"](); });
        return;
      }
      trkLoad(BX.trackBlob(BX.TEST_EVS, bxClips), 0, true);
      toast("Bloqueá el celular: en 5 segundos suena la campana, después la tabla y las tres campanas.");
      return;
    }
    if (!actx) { toast("Este navegador no deja reproducir sonidos."); return; }
    BX.unlock(actx);
    const t = actx.currentTime + 0.1;
    BX.play(actx, "bell", t); BX.play(actx, "clap", t + 2.4); BX.play(actx, "end", t + 3.8);
    toast("Campana, tabla y tres campanas.");
  };
  ACT["bx-start"] = () => bxStart(bxCfg);
  function bxStart(cfg) {
    ensureAudio();
    if (actx) BX.unlock(actx);
    bxRun = { cfg: { ...cfg }, t0: Date.now(), paused: 0, pauseMs: 0, skew: 0, fired: -1, fin: false };
    trkStart(0);
    bxSave(); bxStartTick(); wakeSync(); render(); scrollToMain();
  }
  ACT["bx-pause"] = () => {
    if (!bxRun || bxRun.fin) return;
    if (bxRun.paused) {
      bxRun.pauseMs += Date.now() - bxRun.paused; bxRun.paused = 0; ensureAudio(); bxStartTick();
      // La pista quedó donde la pausaste: sigue desde ahí. Si no coincide con el timer, se arma de nuevo.
      if (bxRun.cfg.bg) { const s = bxEl(); if (trk.url && !trk.test && Math.abs(trk.from + trk.el.currentTime - s) < 0.5) trkPlayEl(); else trkStart(s); }
    } else { bxRun.paused = Date.now(); bxStopTick(); if (trk.url) trk.el.pause(); }
    bxSave(); wakeSync(); render();
  };
  ACT["bx-skip"] = () => {
    if (!bxRunning()) return;
    const { s, ph } = bxState();
    if (ph.k !== "prep" && ph.k !== "rest") return;
    bxRun.skew += ph.left; bxRun.fired = s + ph.left - 0.001;
    trkStart(); // la pista nueva arranca con la campana del round
    bxSave(); bxTick(); render();
  };
  ACT["bx-sound"] = () => {
    ensureAudio();
    if (actx) BX.unlock(actx);
    if (bxRunning() && bxRun.cfg.bg && !trkOn()) trkStart();
    setTimeout(bxSndPaint, 300);
  };
  ACT["bx-stop"] = () => {
    if (!bxRun || bxRun.fin) return;
    const w = BX.work(bxRun.cfg, bxState().s);
    if (w.roundS < 5) { bxRun = null; bxSave(); bxStopTick(); trkStop(); wakeSync(); render(); toast("Boxeo cancelado."); return; }
    openModal({ title: "¿Terminar el boxeo?", body: `<p>Llevás ${esc(BX.mmss(w.roundS))} de rounds. Podés guardar lo que hiciste hasta ahora.</p>`, actions: [{ t: "Terminar", act: "bx-stop-yes", primary: true }, { t: "Seguir boxeando", act: "modal-close" }] });
  };
  ACT["bx-stop-yes"] = () => { closeModal(); bxEnd(false); };
  ACT["bx-save"] = () => {
    if (!bxRun?.fin) return;
    const d = ST.data(), r = bxRun, c = r.cfg, s = Math.min(bxEl(r), BX.total(c)), w = BX.work(c, s), it = BX.intOf(c.int);
    const end = r.paused || Date.now(), act = Math.max(1, s - BX.PREP_S);
    const sess = { id: L.uid(), kind: "box", date: L.dstr(new Date(r.t0)), name: "Boxeo", status: "done", start: Math.round(end - act * 1000), end, ex: [], srpe: it.rpe,
      box: { rounds: c.rounds, done: w.done, round: c.round, rest: c.rest, int: c.int, kcal: Math.round(BX.kcal(c, s, bxKg(d))), fight: Math.round(w.roundS) } };
    // Si falta el boxeo del cierre de la rutina, este cuenta como tal.
    const ps = postOf(d), closes = !!ps && w.done > 0 && end > ps.end && !postDone(d, ps, "box");
    if (closes) sess.of = ps.id;
    const before = stats(d).lvl.n, gain = L.XP.session + L.XP.round * w.done;
    bxRun = null; bxSave(); trkStopSoon();
    ST.saveSession(sess);
    const lv = stats(ST.data()).lvl;
    if (lv.n > before) openModal({ title: `¡Subiste a nivel ${lv.n}!`, body: `<p>Ahora sos ${esc(lv.title.toLowerCase())}. Ganaste ${gain} XP con este boxeo.</p>`, actions: [{ t: "¡Vamos!", act: "modal-close", primary: true }] });
    else { toast(`Boxeo guardado: +${gain} XP.`, "gold"); if (closes) go("entrenamiento"); }
    render();
  };
  ACT["bx-drop"] = () => openModal({ title: "¿Descartar este boxeo?", body: `<p>No se guarda en tu historial ni suma calorías.</p>`, actions: [{ t: "Descartar", act: "bx-drop-yes", danger: true }, { t: "Cancelar", act: "modal-close", primary: true }] });
  ACT["bx-drop-yes"] = () => { closeModal(); bxRun = null; bxSave(); trkStopSoon(); render(); toast("Boxeo descartado."); };
  // Actividad por tu cuenta (correr, bici, sombra…): queda como sesión { kind: "act", act: { type, min, km, int, kcal } }
  // y suma calorías, XP y, si cae durante un ayuno, gasto al ayuno.
  const alogFigH = type => `<canvas class="fig" id="al-fig" data-fig="${L.actOf(type).a}" data-tool="none" width="64" height="56" aria-hidden="true"></canvas>`;
  function alogBody(a) {
    const t = L.actOf(a.type), days = Array.from({ length: 8 }, (_, i) => L.addDays(L.today(), -i));
    return `<div class="alog" id="alog">
      <div class="alog-top">${alogFigH(a.type)}<p class="alog-kc"><b id="al-kc"></b><span id="al-x"></span></p></div>
      <fieldset class="fs"><legend>Qué hiciste</legend><div class="seg">${L.ACTS.map(x => radioChip("al-type", x.id, x.n, a.type === x.id)).join("")}</div></fieldset>
      <div class="g2"><label class="fld"><span>Minutos</span><input id="al-min" inputmode="numeric" autocomplete="off" value="${a.min}"></label>
        <label class="fld" id="al-km-f"${t.km ? "" : " hidden"}><span>Km (opcional)</span><input id="al-km" inputmode="decimal" autocomplete="off" placeholder="—"></label></div>
      <fieldset class="fs"><legend>Intensidad</legend><div class="seg">${L.ACT_INT.map(x => radioChip("al-int", x.id, x.n, a.int === x.id)).join("")}</div></fieldset>
      <div class="g2"><label class="fld"><span>Día</span><select id="al-date">${days.map((x, i) => `<option value="${x}"${x === a.date ? " selected" : ""}>${i === 0 ? "Hoy" : i === 1 ? "Ayer" : esc(cap(L.fdate(x)))}</option>`).join("")}</select></label>
        <label class="fld"><span>Terminaste a las</span><input id="al-end" type="time" value="${a.end}"></label></div></div>`;
  }
  function alogRead() {
    const a = ui.alog, m = $("#alog");
    if (!a || !m) return;
    a.type = m.querySelector('input[name="al-type"]:checked')?.value || a.type;
    a.int = m.querySelector('input[name="al-int"]:checked')?.value || a.int;
    a.min = L.parseNum($("#al-min").value); a.km = L.actOf(a.type).km ? L.parseNum($("#al-km").value) : null;
    a.date = $("#al-date").value; a.end = $("#al-end").value;
  }
  function alogFig() {
    const f = $("#al-fig"), a = ui.alog;
    if (!f || !a) return;
    f.outerHTML = alogFigH(a.type); mountFigs($("#alog"));
    $("#al-km-f").hidden = !L.actOf(a.type).km;
  }
  function alogPaint() {
    const a = ui.alog, k = $("#al-kc");
    if (!a || !k) return;
    const ok = a.min > 0 && a.min <= L.ACT_LIM.min[1], pace = actPace(a);
    k.textContent = ok ? `${NF0.format(L.actKcal(a, bxKg(ST.data())))} kcal` : "— kcal";
    $("#al-x").textContent = ok ? `+${L.XP.session + L.actXP(a)} XP${pace ? ` · ${pace}` : ""}` : "Escribí los minutos";
  }
  ACT["act-log"] = b => {
    const now = new Date();
    ui.alog = { type: L.actOf(b.dataset.type).id, min: 30, km: null, int: "media", date: L.today(), end: `${L.pad2(now.getHours())}:${L.pad2(now.getMinutes())}` };
    openModal({ title: "Registrar actividad", body: alogBody(ui.alog), actions: [{ t: "Guardar", act: "act-log-save", primary: true }, { t: "Cancelar", act: "modal-close" }], onClose: () => { ui.alog = null; } });
    mountFigs($("#alog")); alogPaint();
  };
  ACT["act-log-save"] = () => {
    alogRead();
    const a = ui.alog, d = ST.data();
    if (!a) return;
    const [lo, hi] = L.ACT_LIM.min, kl = L.ACT_LIM.km;
    if (!(a.min >= lo && a.min <= hi)) { toast(`Escribí cuántos minutos (entre ${lo} y ${hi}).`); $("#al-min")?.focus(); return; }
    if (a.km != null && !(a.km >= kl[0] && a.km <= kl[1])) { toast("Revisá los kilómetros, o dejalos vacíos."); $("#al-km")?.focus(); return; }
    const hm = /^(\d{1,2}):(\d{2})/.exec(a.end || "");
    if (!hm) { toast("Elegí a qué hora terminaste."); $("#al-end")?.focus(); return; }
    const [y, mo, da] = a.date.split("-").map(Number), end = new Date(y, mo - 1, da, +hm[1], +hm[2]).getTime();
    if (end > Date.now() + 60000) { toast("Esa hora todavía no llegó: revisá el día o la hora."); $("#al-end")?.focus(); return; }
    const min = Math.round(a.min), t = L.actOf(a.type);
    const act = { type: t.id, min, km: a.km ? Math.round(a.km * 100) / 100 : null, int: L.actIntOf(a.int).id };
    act.kcal = L.actKcal(act, bxKg(d));
    const sess = { id: L.uid(), kind: "act", date: a.date, name: t.n, status: "done", start: end - min * 60000, end, ex: [], srpe: L.actIntOf(act.int).rpe, act };
    const before = stats(d).lvl.n, gain = L.XP.session + L.actXP(act);
    ui.alog = null; closeModal();
    ST.saveSession(sess);
    const lv = stats(ST.data()).lvl;
    if (lv.n > before) openModal({ title: `¡Subiste a nivel ${lv.n}!`, body: `<p>Ahora sos ${esc(lv.title.toLowerCase())}. Ganaste ${gain} XP con esta actividad.</p>`, actions: [{ t: "¡Vamos!", act: "modal-close", primary: true }] });
    else toast(`Actividad registrada: ${t.n.toLowerCase()}, ${NF0.format(act.kcal)} kcal, +${gain} XP.`, "gold");
  };
  ACT["fa-w-add"] = () => {
    const kg = L.parseNum($("#fa-wkg")?.value);
    if (kg == null || kg < 30 || kg > 300) { toast("Escribí tu peso en kg (entre 30 y 300)."); $("#fa-wkg")?.focus(); return; }
    const t = L.today();
    fastSave(f => { f.weights = f.weights.filter(w => w.date !== t).concat({ date: t, kg }); f.cfg.weight = kg; });
    // El peso es uno solo: también queda en el perfil.
    const p = ST.data().profile;
    if (p && p.bw !== kg) { ST.saveProfile({ ...p, bw: kg }); if (ui.pdraft) ui.pdraft.bw = kg; }
    ui.fdraft = null;
    toast(`Peso registrado: ${L.fkg(kg)}.`);
  };
  // Estadísticas
  ACT["range"] = b => { ui.range = b.dataset.v; render(); };

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-act]");
    if (!b || b.disabled) return;
    const f = ACT[b.dataset.act];
    if (!f) return;
    e.preventDefault();
    try { f(b, e); } catch (err) { console.error(err); toast("Algo salió mal con esa acción."); }
  });

  // ---------- campos ----------
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.closest("#alog")) { alogRead(); alogPaint(); return; }
    if (el.closest("#pf")) { ui.pdraft = readProfileForm(); return; }
    if (el.closest("#fa-plan")) { ui.fdraft = readFastForm(); return; }
    if (el.dataset.set === "w" || el.dataset.set === "r") {
      const o = sessFor(el.dataset.u), st = o?.ex?.sets[+el.dataset.j];
      if (!st) return;
      st[el.dataset.set] = L.parseNum(el.value);
      ST.saveSession(o.s);
      return;
    }
    switch (el.id) {
      case "ex-q": ui.exQ = el.value; renderExGrid(); return;
      case "pk-q": if (ui.pick) { ui.pick.q = el.value; const l = $("#pk-list"); l.innerHTML = pickerList(); mountFigs(l); } return;
      case "rs-fat": ui.rdraft.fatigue = +el.value; $("#rs-fat-v").textContent = `${el.value} · ${fatN(+el.value)}`; touchRec(); return;
      case "rs-note": ui.rdraft.note = el.value.slice(0, 300); ui.rdirty = true; return;
      case "qc-fat": (ui.qc = ui.qc || {}).fatigue = +el.value; $("#qc-fat-v").textContent = `${el.value} · ${fatN(+el.value)}`; return;
    }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.name === "warm-k") { warmSet(w => { w.k = el.value; }); return; }
    if (el.name === "pw-k" || el.id === "pw-min") {
      const plan = planCopy(), w = warmOf(ST.data());
      plan.warm = el.id === "pw-min" ? { ...w, min: +el.value } : { ...w, k: el.value };
      ST.savePlan(plan); return;
    }
    if (el.closest("#alog")) { alogRead(); if (el.name === "al-type") alogFig(); alogPaint(); return; }
    if (el.name === "bx-int") {
      bxCfg = BX.normCfg({ ...bxCfg, int: el.value }); lsSet(BXK, bxCfg);
      const k = $("#bx-kc"), f = $("#bx-fig"), t = $("#bx-int-d");
      if (k) k.textContent = bxEstimate(ST.data());
      if (t) t.textContent = BX.intOf(bxCfg.int).d;
      if (f) { f.outerHTML = bxFig(bxCfg.int); mountFigs($(".bx-pick")); }
      const o = $(".bx-own"); if (o) o.dataset.type = bxCfg.int === "combate" ? "sparring" : bxCfg.int;
      paintHero(); return;
    }
    if (el.name === "bx-mode") {
      bxCfg = BX.normCfg({ ...bxCfg, bg: el.value === "bg" }); lsSet(BXK, bxCfg);
      const h = $("#bx-mode-h"), h2 = $("#bx-hint");
      if (h) h.textContent = bxModeHint(bxCfg.bg);
      if (h2) h2.textContent = bxHint(bxCfg.bg);
      if (bxCfg.bg) bxPrepClips(); else if (trk.test) trkStop();
      return;
    }
    if (el.closest("#pf")) {
      ui.pdraft = readProfileForm();
      if (el.type === "radio" || el.type === "checkbox") { const f = ui.pdraft, pd = f.prefDays, hint = $("#pf-hint"); if (hint) hint.textContent = !pd.length ? "Si no elegís, repartimos los días en la semana." : pd.length === f.days ? "Perfecto: usamos esos días." : `Elegiste ${plural(pd.length, "día", "días")} y entrenás ${f.days}: si no coinciden, usamos los días sugeridos.`; }
      return;
    }
    if (el.dataset.set === "rpe" || el.dataset.set === "rir") {
      const o = sessFor(el.dataset.u), st = o?.ex?.sets[+el.dataset.j];
      if (!st) return;
      const v = el.value === "" ? null : +el.value;
      const other = $(`#${el.dataset.set === "rpe" ? "i" : "p"}-${el.dataset.u}-${el.dataset.j}`);
      if (el.dataset.set === "rpe") { st.rpe = v; st.rir = v == null ? null : L.clamp(Math.floor(10 - v), 0, 5); if (other) other.value = st.rir == null ? "" : String(st.rir); }
      else { st.rir = v; st.rpe = v == null ? null : L.clamp(10 - v, 6, 10); if (other) other.value = st.rpe == null ? "" : String(st.rpe); }
      ST.saveSession(o.s);
      return;
    }
    if (el.dataset.pi) {
      const plan = planCopy(), f = findItem(plan, el.dataset.pi), k = el.dataset.k;
      if (!f) return;
      let v = parseInt(el.value, 10);
      if (!Number.isFinite(v)) { el.value = f.it[k]; return; }
      v = L.clamp(v, k === "rir" ? 0 : k === "rest" ? 15 : 1, k === "rest" ? 600 : +(el.dataset.max || 300));
      f.it[k] = v;
      if (k === "lo" && f.it.hi < v) f.it.hi = v;
      if (k === "hi" && f.it.lo > v) f.it.lo = v;
      ui.openItem = f.it.id;
      ST.savePlan(plan);
      return;
    }
    if (el.classList.contains("dname") || el.classList.contains("dwd")) {
      const plan = planCopy(), day = plan.days.find(x => x.id === el.dataset.day);
      if (!day) return;
      if (el.classList.contains("dname")) day.n = el.value.trim().slice(0, 30) || day.n; else day.wd = +el.value;
      ST.savePlan(plan);
      return;
    }
    if (el.name === "pl-model" || el.id === "pl-weeks" || el.id === "pl-start") {
      const plan = planCopy();
      if (el.name === "pl-model") plan.model = el.value;
      else if (el.id === "pl-weeks") plan.weeks = +el.value;
      else if (/^\d{4}-\d{2}-\d{2}$/.test(el.value)) plan.start = el.value;
      else return;
      ST.savePlan(plan);
      return;
    }
    if (el.closest("#fa-plan")) { ui.fdraft = readFastForm(); const o = $("#fa-sched"); if (o) o.innerHTML = fastSchedTxt(F.schedule(ui.fdraft)); return; }
    if (el.id === "ps-train" || el.id === "ps-rect" || el.id === "ps-rec-on" || el.id === "ps-fast-on") {
      const s = PU.settings();
      if (el.id === "ps-train") s.train = +el.value; else if (el.id === "ps-rect") s.rec = +el.value; else if (el.id === "ps-fast-on") s.fastOn = el.checked; else s.recOn = el.checked;
      PU.saveSettings(s);
      const sel = $("#ps-rect"); if (sel) sel.disabled = !s.recOn;
      schedule();
      return;
    }
    if (el.name === "rs-q" || el.name === "rs-st") { ui.rdraft[el.name === "rs-q" ? "quality" : "stress"] = +el.value; touchRec(); return; }
    if (el.name === "fin-srpe") { if (ui.fin) ui.fin.srpe = +el.value; return; }
    switch (el.id) {
      case "ex-own": ui.exOwn = el.checked; renderExGrid(); return;
      case "st-ex": ui.statEx = el.value; render(); return;
      case "qc-sleep": (ui.qc = ui.qc || {}).sleep = +el.value; return;
      case "qc-q": (ui.qc = ui.qc || {}).quality = +el.value; return;
    }
  });
  document.addEventListener("submit", e => { e.preventDefault(); if (e.target.id === "pf") ACT["pf-save"](); else if (e.target.id === "fa-plan") ACT["fa-save"](); });
  document.addEventListener("toggle", e => {
    const el = e.target;
    if (el.dataset?.item) { if (el.open) ui.openItem = el.dataset.item; else if (ui.openItem === el.dataset.item) ui.openItem = null; }
    if (el.dataset?.hist) { if (el.open) ui.histOpen = el.dataset.hist; else if (ui.histOpen === el.dataset.hist) ui.histOpen = null; }
  }, true);

  // ---------- exportar listas a Claude ----------
  addEventListener("claude:export", e => {
    try {
      const rows = ST.data().sessions.filter(s => s.status === "done").slice().reverse().map(s => { const x = L.sessionStats(s); return { Fecha: s.date, Sesión: s.name, Series: x.sets, "Volumen (kg)": Math.round(x.vol), "Duración (min)": x.dur ?? "", "RPE de la sesión": s.srpe ?? "" }; });
      e.detail?.setRows?.("#hist", rows);
    } catch (err) { console.error(err); }
  });

  // ---------- arranque ----------
  function route() {
    const v = location.hash.slice(1);
    const d = ST.data();
    ui.view = VIEWS.includes(v) ? v : S.ready && !d.profile ? "perfil" : "entrenamiento";
    closeModal(); hideTip();
    render();
    scrollToMain();
  }
  function start(saved) {
    const sv = saved && typeof saved === "object" ? saved.ui : null;
    if (sv && typeof sv === "object") for (const k of ["exQ", "exM", "exOwn", "range", "statEx", "calM", "calSel", "recDate", "histN", "sound", "pdraft", "rdraft", "rdirty", "openItem", "fdraft"]) if (k in sv) ui[k] = sv[k];
    if (saved?.demo) ST.enterDemo();
    window.claude?.hot?.snapshot?.(() => ({ ui: { exQ: ui.exQ, exM: ui.exM, exOwn: ui.exOwn, range: ui.range, statEx: ui.statEx, calM: ui.calM, calSel: ui.calSel, recDate: ui.recDate, histN: ui.histN, sound: ui.sound, pdraft: ui.pdraft, rdraft: ui.rdraft, rdirty: ui.rdirty, openItem: ui.openItem, fdraft: ui.fdraft }, demo: S.demoOn }));
    setupModal();
    soundLabel();
    $("#logo").src = iconURL("entrenamiento", 2);
    const sc = $("#scene");
    hero = makeHero(sc);
    hero.layout();
    animate(sc, t => hero.draw(t));
    const heroRO = new ResizeObserver(() => { hero.layout(); paintHero(); });
    heroRO.observe($("#hero"));
    S.onChange = kind => (kind === "status" ? paintStatus() : schedule());
    S.onToast = m => toast(m);
    addEventListener("hashchange", route);
    route();
    if (bxRunning()) { bxStartTick(); if (bxRun.cfg.bg) bxPrepClips(); } // la pista vuelve con el primer toque
    ST.init();
    setupApp();
  }

  // ---------- app instalable ----------
  let wake = null, wakeBusy = false, updateReady = false;
  async function wakeSync() {
    if (!navigator.wakeLock || wakeBusy) return;
    // En el boxeo con la pista sonando, la pantalla se puede apagar sola: la campana sigue igual.
    const want = document.visibilityState === "visible" && ((S.ready && !S.demoOn && ST.data().sessions.some(s => s.status === "active")) || (bxRunning() && !(bxRun.cfg.bg && trkOn())));
    wakeBusy = true;
    try {
      if (want && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); }
      else if (!want && wake) { const w = wake; wake = null; await w.release(); }
    } catch { wake = null; } finally { wakeBusy = false; }
  }
  function setupApp() {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    if ("serviceWorker" in navigator && (location.protocol === "https:" || local)) {
      const had = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register("sw.js").catch(e => console.error(e));
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!had || updateReady) return;
        updateReady = true;
        if (document.visibilityState === "hidden") location.reload();
        else toast("Hay una versión nueva de Pixel Gym: se aplica la próxima vez que la abras.");
      });
    }
    navigator.storage?.persist?.().catch(() => {});
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && updateReady) { location.reload(); return; }
      wakeSync();
    });
    S.onChange = kind => { if (kind === "status") paintStatus(); else { schedule(); wakeSync(); } };
  }
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
