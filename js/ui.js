// Pixel Gym: utilidades de interfaz (escape, avisos, modal, tooltip y gráficos SVG)
import { fnum } from "./logic.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ---------- avisos ----------
export function toast(msg, kind = "") {
  const box = $("#toasts");
  if (!box) return;
  const el = document.createElement("div");
  el.className = "toast " + kind;
  el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 4200);
}

// ---------- tooltip ----------
export function showTip(lines, x, y) {
  const t = $("#tip");
  if (!t) return;
  t.replaceChildren(...lines.filter(Boolean).map((l, i) => { const d = document.createElement(i ? "span" : "b"); d.textContent = l; return d; }));
  t.hidden = false;
  const r = t.getBoundingClientRect();
  let left = x + 14, top = y - r.height - 12;
  if (left + r.width > innerWidth - 8) left = x - r.width - 14;
  if (left < 8) left = 8;
  if (top < 8) top = y + 18;
  t.style.left = Math.round(left) + "px";
  t.style.top = Math.round(top) + "px";
}
export function hideTip() { const t = $("#tip"); if (t) t.hidden = true; }
// Cualquier elemento con data-tip="Título|línea|línea" muestra un tooltip
function tipFor(el) { return el.getAttribute("data-tip").split("|"); }
document.addEventListener("pointerover", e => { const el = e.target.closest?.("[data-tip]"); if (el) { const r = el.getBoundingClientRect(); showTip(tipFor(el), e.clientX || r.left + r.width / 2, e.clientY || r.top); } });
document.addEventListener("pointermove", e => { const el = e.target.closest?.("[data-tip]"); if (el) showTip(tipFor(el), e.clientX, e.clientY); });
document.addEventListener("pointerout", e => { if (e.target.closest?.("[data-tip]")) hideTip(); });
document.addEventListener("focusin", e => { const el = e.target.closest?.("[data-tip]"); if (el) { const r = el.getBoundingClientRect(); showTip(tipFor(el), r.left + r.width / 2, r.top); } });
document.addEventListener("focusout", e => { if (e.target.closest?.("[data-tip]")) hideTip(); });
addEventListener("scroll", hideTip, { passive: true });

// ---------- modal propio (alert/confirm están bloqueados) ----------
let onCloseFn = null, opener = null;
export function openModal({ title, body, actions = [], wide = false, cls = "", onClose = null }) {
  const dlg = $("#modal");
  if (onCloseFn) { const f = onCloseFn; onCloseFn = null; try { f(); } catch (e) { console.error(e); } }
  if (!dlg.open) opener = document.activeElement;
  dlg.className = [wide ? "wide" : "", cls].filter(Boolean).join(" ");
  const btns = actions.map(a => `<button type="button" class="btn ${a.primary ? "primary" : a.danger ? "danger" : ""}" data-act="${esc(a.act)}"${Object.entries(a.data || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("")}>${esc(a.t)}</button>`).join("");
  dlg.innerHTML = `<div class="mbox"><header class="mh"><h2 id="mtitle">${esc(title)}</h2><button type="button" class="iconbtn" data-act="modal-close" aria-label="Cerrar">×</button></header><div class="mbody">${body}</div>${btns ? `<footer class="mf">${btns}</footer>` : ""}</div>`;
  dlg.setAttribute("aria-labelledby", "mtitle");
  onCloseFn = onClose;
  if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute("open", ""); } }
  const f = dlg.querySelector("[autofocus]") || dlg.querySelector(".mf .primary") || dlg.querySelector(".mbody button, .mbody input, .mbody select") || dlg.querySelector(".mh .iconbtn");
  if (f) f.focus({ preventScroll: true });
  dlg.querySelector(".mbody").scrollTop = 0;
}
export function closeModal() { const dlg = $("#modal"); if (dlg?.open) dlg.close(); }
export function modalOpen() { return !!$("#modal")?.open; }
export function setupModal() {
  const dlg = $("#modal");
  dlg.addEventListener("close", () => {
    // El evento llega después: si mientras tanto se abrió otro modal (cerrar uno y abrir el de «Subiste de nivel»), no lo vaciamos.
    if (dlg.open) return;
    if (onCloseFn) { const f = onCloseFn; onCloseFn = null; try { f(); } catch (e) { console.error(e); } }
    dlg.innerHTML = "";
    hideTip();
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
}

// ---------- gráficos ----------
const charts = new Set();
const chartRO = new ResizeObserver(entries => {
  for (const e of entries) {
    const el = e.target;
    if (!el.isConnected) { chartRO.unobserve(el); charts.delete(el); continue; }
    const w = Math.round(el.clientWidth);
    if (w && w !== el._w) el._draw?.();
  }
});
export function sweepCharts() { for (const el of charts) if (!el.isConnected) { chartRO.unobserve(el); charts.delete(el); } }
function attach(el, draw) {
  el._draw = () => { el._w = Math.round(el.clientWidth); draw(); };
  el._draw();
  if (!charts.has(el)) { charts.add(el); chartRO.observe(el); }
}
function niceStep(range, n) {
  const raw = range / n, p = Math.pow(10, Math.floor(Math.log10(raw || 1))), f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}
function scaleY(lo, hi, min0) {
  if (min0) lo = 0;
  if (hi - lo < 1e-9) { hi += 1; if (!min0) lo -= 1; }
  const step = niceStep(hi - lo, 4);
  return { y0: Math.floor(lo / step) * step, y1: Math.ceil(hi / step) * step, step };
}
const empty = (el, msg) => { el.innerHTML = `<p class="empty">${esc(msg || "Todavía no hay datos para este gráfico.")}</p>`; };

// Línea: pts [{x: número, y, xl: etiqueta del eje, tip: [líneas]}]
export function lineChart(el, pts, o = {}) {
  attach(el, () => {
    if (!pts.length) return empty(el, o.empty);
    const W = Math.max(240, el.clientWidth), H = o.h || 220;
    const m = { l: 46, r: 58, t: 22, b: 32 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const { y0, y1, step } = scaleY(o.yMin ?? Math.min(...ys), o.yMax ?? Math.max(...ys), o.min0);
    const X = v => m.l + (x1 === x0 ? pw / 2 : ((v - x0) / (x1 - x0)) * pw);
    const Y = v => m.t + ph - ((v - y0) / (y1 - y0)) * ph;
    const fmt = o.fmt || fnum, fmtA = o.fmtAxis || fmt;
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="chart-svg" tabindex="0" role="img" aria-label="${esc(o.aria || "Gráfico de línea")}. Usá las flechas para recorrer los puntos.">`;
    for (let v = y0; v <= y1 + step / 2; v += step) {
      const y = Math.round(Y(v)) + 0.5;
      s += `<line x1="${m.l}" x2="${W - m.r + 8}" y1="${y}" y2="${y}" class="grid"/><text x="${m.l - 8}" y="${y + 5}" class="axl" text-anchor="end">${esc(fmtA(v))}</text>`;
    }
    const lab = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i);
    for (const i of lab) {
      const x = X(pts[i].x), anchor = pts.length === 1 ? "middle" : i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle";
      s += `<text x="${x.toFixed(1)}" y="${H - 8}" class="axl" text-anchor="${anchor}">${esc(pts[i].xl)}</text>`;
    }
    s += `<path d="${pts.map((p, i) => (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(p.y).toFixed(1)).join(" ")}" class="ln"/>`;
    const iMax = ys.indexOf(Math.max(...ys)), iLast = pts.length - 1, all = pts.length <= 36;
    pts.forEach((p, i) => { if (all || i === iMax || i === iLast) s += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="4" class="mk"/>`; });
    s += `<text x="${(X(pts[iLast].x) + 9).toFixed(1)}" y="${(Y(pts[iLast].y) + 5).toFixed(1)}" class="dl">${esc(fmt(pts[iLast].y))}</text>`;
    if (iMax !== iLast) s += `<text x="${X(pts[iMax].x).toFixed(1)}" y="${(Y(pts[iMax].y) - 11).toFixed(1)}" class="dl" text-anchor="middle">${esc(fmt(pts[iMax].y))}</text>`;
    s += `<line class="xh" y1="${m.t}" y2="${m.t + ph}" x1="0" x2="0" style="display:none"/><circle class="hl" r="6" cx="0" cy="0" style="display:none"/>`;
    s += `<rect class="hit" x="${m.l - 10}" y="${m.t - 10}" width="${pw + 20}" height="${ph + 20}" fill="transparent"/></svg>`;
    el.innerHTML = s;
    const svg = el.firstChild, xh = svg.querySelector(".xh"), hl = svg.querySelector(".hl"), hit = svg.querySelector(".hit");
    let cur = iLast;
    const show = (i, cx, cy) => {
      cur = i;
      const p = pts[i], px = X(p.x), py = Y(p.y);
      xh.setAttribute("x1", px); xh.setAttribute("x2", px); xh.style.display = "";
      hl.setAttribute("cx", px); hl.setAttribute("cy", py); hl.style.display = "";
      if (cx == null) { const r = svg.getBoundingClientRect(); cx = r.left + px; cy = r.top + py; }
      showTip(p.tip || [p.xl, fmt(p.y)], cx, cy);
    };
    const hide = () => { xh.style.display = "none"; hl.style.display = "none"; hideTip(); };
    const near = cx => { const r = svg.getBoundingClientRect(), x = cx - r.left; let b = 0, bd = Infinity; pts.forEach((p, i) => { const d = Math.abs(X(p.x) - x); if (d < bd) { bd = d; b = i; } }); return b; };
    hit.addEventListener("pointermove", e => show(near(e.clientX), e.clientX, e.clientY));
    hit.addEventListener("pointerdown", e => show(near(e.clientX), e.clientX, e.clientY));
    hit.addEventListener("pointerleave", hide);
    svg.addEventListener("focus", () => show(cur));
    svg.addEventListener("blur", hide);
    svg.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); show(Math.max(0, Math.min(pts.length - 1, cur + (e.key === "ArrowLeft" ? -1 : 1)))); }
      else if (e.key === "Escape") hide();
    });
  });
}

// Columnas: bars [{xl, v, tip: [líneas]}]
export function colChart(el, bars, o = {}) {
  attach(el, () => {
    if (!bars.length || bars.every(b => !b.v)) return empty(el, o.empty);
    const W = Math.max(240, el.clientWidth), H = o.h || 220;
    const m = { l: 50, r: 14, t: 24, b: 32 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const { y0, y1, step } = scaleY(0, Math.max(...bars.map(b => b.v)), true);
    const Y = v => m.t + ph - ((v - y0) / (y1 - y0)) * ph;
    const band = pw / bars.length, bw = Math.max(3, Math.min(24, band - 2));
    const fmt = o.fmt || fnum, fmtA = o.fmtAxis || fmt;
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(o.aria || "Gráfico de columnas")}">`;
    for (let v = y0; v <= y1 + step / 2; v += step) {
      const y = Math.round(Y(v)) + 0.5;
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" class="grid"/><text x="${m.l - 8}" y="${y + 5}" class="axl" text-anchor="end">${esc(fmtA(v))}</text>`;
    }
    const every = Math.max(1, Math.ceil(bars.length / Math.max(2, Math.floor(pw / 64))));
    const iMax = bars.reduce((b, x, i) => (x.v > bars[b].v ? i : b), 0), iLast = bars.length - 1;
    bars.forEach((b, i) => {
      const cx = m.l + band * i + band / 2, x = cx - bw / 2, y = Y(b.v), base = Y(0), h = Math.max(0, base - y), r = Math.min(3, bw / 2, h);
      if (h > 0) s += `<path class="bar" d="M${x.toFixed(1)} ${base} V${(y + r).toFixed(1)} Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)} H${(x + bw - r).toFixed(1)} Q${(x + bw).toFixed(1)} ${y.toFixed(1)} ${(x + bw).toFixed(1)} ${(y + r).toFixed(1)} V${base} Z"/>`;
      if ((i % every === 0 && i + every <= iLast + every / 2) || i === iLast) s += `<text x="${cx.toFixed(1)}" y="${H - 8}" class="axl" text-anchor="middle">${esc(b.xl)}</text>`;
      if ((i === iMax || i === iLast) && b.v > 0) s += `<text x="${cx.toFixed(1)}" y="${(y - 7).toFixed(1)}" class="dl" text-anchor="middle">${esc(fmt(b.v))}</text>`;
      s += `<rect class="hitb" x="${(m.l + band * i).toFixed(1)}" y="${m.t}" width="${Math.max(24, band).toFixed(1)}" height="${ph}" fill="transparent" data-i="${i}" tabindex="-1"/>`;
    });
    el.innerHTML = s + "</svg>";
    const svg = el.firstChild;
    const show = (e, i) => showTip(bars[i].tip || [bars[i].xl, fmt(bars[i].v)], e.clientX, e.clientY);
    svg.querySelectorAll(".hitb").forEach(r => {
      const i = +r.dataset.i;
      r.addEventListener("pointermove", e => show(e, i));
      r.addEventListener("pointerdown", e => show(e, i));
      r.addEventListener("pointerleave", hideTip);
    });
  });
}
