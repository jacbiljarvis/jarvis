/* Diseño ARC: capa sobre la app. Solo datos guardados en el teléfono. El micrófono solo se enciende con un toque. */
(function () {
'use strict';
const C = '#00E5FF';
const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
const fuentes = document.createElement('style');
fuentes.textContent = [200, 300].map(w => `@font-face{font-family:ArcInter;font-weight:${w};src:url(/fonts/inter-${w}.woff)}`).join('') +
  `html.arc-on #jv-ayuda-boton,html.arc-on #mic-big,html.arc-on #btn-tema{display:none!important}
  html{--bg-space:#000;--bg-panel:rgba(255,255,255,.05);--cyan:${C};--jv-cyan:${C};--jv-bg0:#000;--jv-bg1:#000;--alert-orange:${C}}
  .vent-pane,.vent-tabs,.vent-tab{font-family:ArcInter,sans-serif!important}`;
fuentes.textContent += `
  html.claro{filter:none}
  #btn-tema,#vent-tabs,.in-hola,#reto-card,#esp,#lv-reto,#mod-reto,section[aria-label="Reto de hoy"]{display:none!important}
  #vent-1,#vent-2,#vent-4,#aca,#larga,#inicio,#reto-card,#vent-2 *,#vent-4 *,#vent-4 #esp h2,#vent-4 #esp h3,#vent-4 #reto-card h2,#vent-2 .vd-card h3,#aca *:not(pre):not(textarea),#larga *:not(pre){font-family:ArcInter,sans-serif!important;font-weight:300}
  .in-card,.vd-card,.v4-card,#esp{background:linear-gradient(145deg,rgba(255,255,255,.11),rgba(255,255,255,.03))!important;border:1px solid rgba(0,229,255,.45)!important;border-radius:24px!important;box-shadow:0 0 18px rgba(0,229,255,.16),inset 0 1px 0 rgba(255,255,255,.18)!important;color:#fff!important}
  #inicio h1,#reto-card h2,.in-card h3,.vd-card h3,.v4-card h3,#esp h2,#esp h3,#aca h2,#larga h2,#larga h3{color:${C}!important;font-weight:200!important}
  .in-btn,#vent-2 button,#vent-4 button,#esp button,#esp a,#aca button,#larga button:not(.bien):not(.mal){border:1px solid ${C}!important;border-radius:30px!important}
  #esp button,#esp a{background:rgba(0,229,255,.12)!important;color:#fff!important}
  #esp .red,#esp .ej{border-color:rgba(0,229,255,.3)!important}`;
fuentes.textContent += `
  #larga{background:radial-gradient(circle at 50% 38%,#00222b,#000 65%)!important}
  #larga h2.ac-marca{text-align:center;letter-spacing:.35em;font-size:32px;color:#fff!important}
  #larga p.ac-sec{text-align:center;letter-spacing:.3em;font-size:13px;color:${C};margin-bottom:24px}
  #larga button:not(.bien):not(.mal){background:linear-gradient(145deg,rgba(255,255,255,.11),rgba(255,255,255,.03))!important;box-shadow:0 0 18px rgba(0,229,255,.16),inset 0 1px 0 rgba(255,255,255,.18)!important}`;
fuentes.textContent += `
  html:not(.arc-on),html:not(.arc-on) body{background:#000!important}
  html:not(.arc-on) body{padding-bottom:96px!important}
  html:not(.arc-on) body *:not(pre):not(code):not(svg):not(path){font-family:ArcInter,sans-serif!important}
  html:not(.arc-on) :is([role=dialog],[id*=modal],[id*=panel],[class*=panel],[class*=card]){background-color:rgba(3,19,26,.92)!important;border-color:rgba(0,229,255,.45)!important;border-radius:24px!important;backdrop-filter:blur(18px)}
  html:not(.arc-on) :is(button,input,select,textarea){border:1px solid ${C}!important;border-radius:24px!important;background-color:rgba(0,229,255,.1)!important;color:#fff!important;font-size:max(14px,1em)}
  html:not(.arc-on) :is(h1,h2,h3){color:${C}!important;font-weight:200!important}
  html:not(.arc-on) small{font-size:12px!important}`;
document.head.appendChild(fuentes);
const host = document.createElement('div'); host.id = 'arc-host'; host.style.cssText = 'position:fixed;inset:0;z-index:90';
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = `<style>
*{box-sizing:border-box;margin:0;padding:0}
.w{height:100%;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 38%,#00222b,#000 65%);color:#fff;font:300 14px/1.4 ArcInter,sans-serif;padding-top:env(safe-area-inset-top,0px)}
h1{font-weight:200;font-size:32px;letter-spacing:.25em;text-align:center;padding:16px 0 4px;white-space:nowrap}
h2{font-weight:200;font-size:13px;letter-spacing:.3em;text-align:center;color:${C};margin-bottom:8px}
main{flex:1;overflow-y:auto;padding:4px 16px 12px;display:flex;flex-direction:column;gap:12px}
button{font:inherit;color:#fff;cursor:pointer;text-align:left}button:focus-visible{outline:2px solid ${C}}
.g{background:linear-gradient(145deg,rgba(255,255,255,.11),rgba(255,255,255,.03));border:1px solid rgba(0,229,255,.45);border-radius:24px;box-shadow:0 0 18px rgba(0,229,255,.16),inset 0 1px 0 rgba(255,255,255,.18);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);padding:14px 16px}
.g.act{border-color:${C};box-shadow:0 0 28px rgba(0,229,255,.65),inset 0 0 24px rgba(0,229,255,.2)}
.g small{display:block;font-size:12px;color:${C}}.g b{display:block;font-weight:300;font-size:18px}
.abajo{margin:auto 0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:auto 0}
svg.i{width:30px;height:30px;fill:none;stroke:${C};stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round;margin-bottom:8px}
#r{width:min(85vw,44vh);aspect-ratio:1;margin:auto}
.arc{text-align:center;letter-spacing:.35em}.arc span{display:block;font-size:12px;color:${C}}
.bar{height:3px;background:#ffffff1f;margin-top:10px}.bar i{display:block;height:100%;background:${C};position:relative;box-shadow:0 0 8px ${C}}
nav{position:relative;height:calc(84px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:repeat(5,1fr);padding:22px 4px env(safe-area-inset-bottom,0px)}
nav>svg{position:absolute;left:0;top:0;width:100%;height:84px}
nav button{position:relative;background:none;border:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12px;opacity:.65}
nav button.on{opacity:1;color:${C}}nav svg.i{width:24px;height:24px;margin:0}
#m{width:68px;height:68px;margin-top:-40px}
.t3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.t3 .g{padding:12px 8px;text-align:center}.t3 b{font-size:15px;overflow-wrap:anywhere}
.f{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid rgba(0,229,255,.2)}.f span{min-width:0;overflow-wrap:anywhere}
.x{background:none;border:1px solid rgba(0,229,255,.5);border-radius:20px;padding:8px 12px;font-size:12px}
input{width:100%;font:300 18px ArcInter,sans-serif;color:#fff;background:rgba(255,255,255,.08);border:1px solid ${C};border-radius:16px;padding:12px;margin-top:8px}
.p{text-align:center;background:${C};color:#000;border:0;border-radius:30px;padding:15px;font-weight:300;font-size:16px;flex:none}
.op{display:block;width:100%;text-align:left;margin-top:8px;font-size:14px}.g p{margin-top:8px}pre{white-space:pre-wrap;font-size:13px;margin-top:8px}
input.kk{display:block;margin-top:8px}.aj{display:block;width:100%;margin-top:8px;font:300 16px ArcInter,sans-serif;accent-color:#00E5FF}select.aj,input.aj[type=text]{color:#fff;background:#03131a;border:1px solid #00E5FF;border-radius:16px;padding:12px}input.aj[type=checkbox]{width:28px;height:28px}textarea,input.kk{width:100%;font:300 16px ArcInter,sans-serif;color:#fff;background:rgba(255,255,255,.08);border:1px solid ${C};border-radius:16px;padding:12px;margin-top:8px}
main>*{flex-shrink:0}
.acc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.acc .x{text-align:center;padding:12px;font-size:14px}
.x,.p,.op{min-height:48px}button:active{transform:scale(.97)}.t3 b{font-size:20px;font-weight:200}
.ok{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);background:#00E5FF;color:#000;border-radius:30px;padding:10px 18px;font-size:14px;z-index:99}
.boot{position:fixed;inset:0;background:#000;color:#00E5FF;display:grid;place-items:center;letter-spacing:.4em;z-index:100;pointer-events:none}
.vacio::before{content:'';display:block;width:56px;height:56px;margin:0 auto 8px;border-radius:50%;border:1px solid #00E5FF;box-shadow:0 0 0 8px rgba(0,229,255,.1),0 0 18px #00E5FF}
@keyframes habla{50%{transform:scale(1.06);filter:drop-shadow(0 0 22px #00E5FF)}}.habla{animation:habla .6s infinite}
.hoy{text-align:center;font-size:12px;color:#00E5FF}.cuatro{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cuatro .x{text-align:center;letter-spacing:.15em}#r{cursor:pointer}
.lite .g{backdrop-filter:none;box-shadow:none}

.w.home,.w{background:#000}
h1{position:relative;font:300 26px/1.2 Georgia,'Times New Roman',serif;letter-spacing:.3em;padding:52px 0 16px}
h1::after{content:'';position:absolute;left:24%;right:24%;bottom:4px;height:1px;background:linear-gradient(90deg,transparent,#8fc8ff,transparent)}
h1 i{position:absolute;left:50%;bottom:1px;width:7px;height:7px;margin-left:-3.5px;background:#35b8ff;transform:rotate(45deg);box-shadow:0 0 10px 3px #128cff}
.top{position:absolute;z-index:2;width:44px;height:44px;border-radius:50%;border:1px solid #16466f;background:#030a14;display:grid;place-items:center;text-align:center;top:calc(env(safe-area-inset-top,0px) + 10px)}
.top svg{width:22px;height:22px;stroke:#5aa9e6;stroke-width:1.5;fill:none;stroke-linecap:round}.top.off{opacity:.35}
#r{width:min(96vw,48vh);flex-shrink:1;min-height:200px;object-fit:contain}
.arc{color:#eaf4ff;font-size:17px;letter-spacing:.38em}.arc span{font-size:12px;color:#4ea8ff;margin-top:2px}.arc span+span{color:#cfd8e3;letter-spacing:.12em}.arc b{font-weight:300;color:#4ea8ff}
.voz{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:78px;padding:10px 24px 10px 12px;border-radius:40px;border:1px solid transparent;background:linear-gradient(180deg,#071a33,#01060f) padding-box,linear-gradient(90deg,#7fd4ff,#0d4f96 30%,#0a2c55 70%,#35b8ff) border-box;box-shadow:0 0 22px #0a6bd055,inset 0 1px 0 #ffffff26,inset 0 0 18px #0b4a9066}
.voz::after{content:'';position:absolute;right:11px;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;background:#e8f7ff;box-shadow:0 0 10px 3px #1ea0ff}
.voz.viva{box-shadow:0 0 34px #128cffaa,inset 0 0 26px #128cff66}.voz.viva .mic{animation:pulso 1s infinite}
@keyframes pulso{50%{box-shadow:0 0 0 7px #35b8ff22,0 0 26px #35b8ff,inset 0 0 16px #35b8ff}}
.voz .mic{flex:none;width:56px;height:56px;border-radius:50%;border:2px solid #35b8ff;outline:1px dashed #2b86d988;outline-offset:3px;background:radial-gradient(circle,#0f4f8f,#031025 70%);box-shadow:0 0 14px #1ea0ff88,inset 0 0 12px #1ea0ff66;display:grid;place-items:center}.voz .mic svg{width:24px;height:24px;margin:0;stroke:#9fd4ff}
.voz .txt{flex:0 1 auto;min-width:0}.voz b{display:block;font-weight:300;font-size:15px}.voz small{display:block;font-size:11px;color:#9fb6cc}
.voz canvas{flex:1;min-width:70px;height:40px}
.sheet{position:absolute;z-index:5;left:12px;right:12px;bottom:calc(100px + env(safe-area-inset-bottom,0px));background:#030b16;border:1px solid #1d6fc4;border-radius:24px;padding:12px;display:grid;gap:8px}.sheet .x{text-align:center;font-size:14px;letter-spacing:.15em}
nav button{opacity:1;color:#5d93c4;font-size:11px;letter-spacing:.06em}nav button.on{color:#d6ecff}nav button.on::after{content:'';position:absolute;bottom:6px;width:34px;height:2px;background:#35b8ff;box-shadow:0 0 8px #35b8ff}
nav svg.i{stroke:#4ea8ff}#m{width:78px;height:78px;margin-top:-52px}
nav button{transition:color .3s,filter .3s}nav button.on{filter:drop-shadow(0 0 6px #35b8ff)}
nav button.punto::before{content:'';position:absolute;top:8px;left:calc(50% + 7px);width:8px;height:8px;border-radius:50%;background:#2fe0ff;box-shadow:0 0 8px #2fe0ff}
.arc span:first-of-type::before,.arc span:first-of-type::after{content:'';display:inline-block;width:19vw;max-width:90px;height:1px;margin:0 10px;vertical-align:middle;background:linear-gradient(90deg,#0000,#2b86d9,#0000)}
@media (max-width:360px){h1{font-size:19px!important}.top{width:38px;height:38px}}
@media (max-height:700px){h1{font-size:22px;padding:30px 0 12px}.arc{font-size:14px}.voz{min-height:64px}.voz .mic{width:46px;height:46px}#r{min-height:170px}}
</style><div class="w"><button class="top" id="bson" type="button" aria-label="Sonido" style="left:14px"><svg viewBox="0 0 24 24"><path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/></svg></button><button class="top" id="bmas" type="button" aria-label="Más opciones" style="right:14px"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/></svg></button><h1>J. A. R. V. I. S.<i></i></h1><main></main><nav>
<svg viewBox="0 0 400 84" preserveAspectRatio="none"><path d="M0 30Q70 14 142 16C170 16 165 0 200 0S230 16 258 16Q330 14 400 30V84H0Z" fill="#02050b" stroke="#1d7fd6" stroke-opacity=".9"/></svg></nav></div>`;
document.body.appendChild(host);
const q = s => root.querySelector(s), main = q('main'), nav = q('nav');
const ico = d => `<svg class="i" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const I = { casa: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', apps: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', alerta: 'M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4', yo: 'M8 8a4 4 0 108 0 4 4 0 10-8 0M4 21c0-9 16-9 16 0',
  dinero: 'M12 3v18M16 7H10a2.5 2.5 0 000 5h4a2.5 2.5 0 010 5H8', vida: 'M12 20S3 14 3 8.500A4.500 4.500 0 0112 6a4.500 4.500 0 019 2.500C21 14 12 20 12 20z', reto: 'M13 2L5 14h6l-1 8 9-13h-6z', libro: 'M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1zM12 6v14', voz: 'M9 6a3 3 0 016 0v6a3 3 0 01-6 0zM5 11a7 7 0 0014 0M12 18v3', son: 'M4 9v6h4l5 4V5L8 9zM17 8a6 6 0 010 8' };
let lite = localStorage.getItem('jarvis_arc_ahorro') === '1', actual = 'inicio', oyendo = false, bat = null;
if (navigator.getBattery) navigator.getBattery().then(b => { bat = b; if (actual === 'inicio') pintar('inicio'); }).catch(() => {});
function datos() {
  const h = leer('jarvis_hud_state_v1', {}), rt = window.JARVIS_RETO.actual(), d = new Date();
  const hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tareas = tareasVida();
  return { dinero: Number(h.dinero) || 0, ventas: (h.proSales || []).length, tareas, pend: tareas.filter(x => !x.d).length,
    hayReto: !rt.vacio, retoHoy: rt.hecho, rt,
    lec: leer('jarvis_largas', []).length, total: (window.JARVIS_LARGAS_DATOS || []).length };
}
I.pulso = 'M3 12h4l2-6 4 12 2-6h6';
const nombre = () => { const n = (localStorage.getItem('jarvis_nombre') || '').trim(); return n ? ' ' + n : ''; };
const carta = (acc, icono, titulo, sub, p) => `<button class="g" data-a="${acc}">${icono ? ico(I[icono]) : ''}<b>${titulo}</b><small>${sub}</small>${p == null ? '' : `<div class="bar"><i style="width:${p}%"></i></div>`}</button>`;
const VACIO = 'Sin datos aún, Señor';
const tasa = () => 1; // todo se muestra en dólares
const gastos = () => window.JARVIS_RESUMEN(window.JARVIS_GASTOS ? window.JARVIS_GASTOS.list() : [], tasa(), Date.now());
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cs = n => '$' + n.toLocaleString('es-NI', { maximumFractionDigits: 2 });
let vista = 'resumen', borrar = null;
function dinero() {
  const r = gastos(), fila = (x, del) => `<div class="f"><span>${esc(x.k || 'Gasto')}<small>${new Date(x.t).toLocaleDateString('es-NI', { day: 'numeric', month: 'short' })}</small></span><span>${window.jvPlata(x.usd, x.nio)}</span>${del ? `<button class="x" data-del="${esc(x.id)}">${String(x.id) === borrar ? '¿Seguro?' : 'Borrar'}</button>` : ''}</div>`;
  const cats = n => r.categorias.slice(0, n).map(c => `<div class="f" style="display:block"><div style="display:flex;justify-content:space-between"><span>${esc(c.k)}</span><span>${window.jvPlata(c.c, c.n)}</span></div><div class="bar" style="margin-top:4px"><i style="width:${Math.round((c.c + c.n / 36.5) / (r.mes + r.mesN / 36.5) * 100)}%"></i></div></div>`).join('') || '<small>Sin gastos este mes, Señor.</small>';
  const boton = '<button class="p" data-a="nuevo">Registrar gasto</button>';
  const volver = '<button class="x" data-v="resumen" style="text-align:center">Volver al resumen</button>';
  if (vista === 'nuevo') return `<h2>NUEVO GASTO</h2><div class="g abajo"><small>Monto en dólares (o escriba «córdobas»)</small><input id="monto" inputmode="text" placeholder="0"><small style="margin-top:12px">Categoría</small><input id="cat" maxlength="40" placeholder="Comida"><div class="acc" style="margin-top:10px">${['Comida', 'Transporte', 'Casa', 'Otros'].map(c => `<button class="x" data-cat="${c}">${c}</button>`).join('')}</div><small id="error" role="alert"></small></div><button class="p" data-a="guardar">Guardar gasto</button>${volver}`;
  if (vista === 'historial') return `<h2>HISTORIAL</h2><div class="g abajo">${r.historial.map(x => fila(x, true)).join('') || '<b>Sin gastos aún, Señor</b>'}</div>${boton}${volver}`;
  if (vista === 'categorias') return `<h2>ESTE MES POR CATEGORÍA</h2><div class="g abajo">${cats(99)}</div>${boton}${volver}`;
  const cuerpo = r.total ? `<div class="g"><small>Por categoría, este mes</small>${cats(3)}</div><div class="g"><small>Últimos gastos</small>${r.historial.slice(0, 3).map(x => fila(x)).join('')}</div>`
    : '<div class="g abajo" style="text-align:center;padding:40px 16px"><b>Sin gastos aún, Señor</b><small>Registre el primero para ver su resumen.</small></div>';
  return `<h2>DINERO</h2><div class="t3">${[['Hoy', r.hoy, r.hoyN], ['7 días', r.semana, r.semanaN], ['Este mes', r.mes, r.mesN]].map(([t, n, c]) => `<div class="g"><small>${t}</small><b>${r.total ? window.jvPlata(n, c) : '—'}</b></div>`).join('')}</div>${cuerpo}
    <div class="abajo" style="display:grid;gap:8px">${boton}<div class="acc"><button class="x" data-v="historial">Ver historial</button><button class="x" data-v="categorias">Ver por categoría</button></div><button class="x" data-a="masdinero" style="text-align:center">Cobros, deudas y más</button></div>`;
}
function guardar() {
  const r = window.jvMontoForm(q('#monto').value, tasa());
  if (r.error !== undefined) { q('#error').textContent = r.error || 'Escriba un monto mayor que cero, Señor.'; return; }
  const monto = r.nio;
  const t = Date.now();
  if (!window.JARVIS_GASTOS || !window.JARVIS_GASTOS.add({ id: t, t, usd: r.cord ? 0 : monto, nio: r.cord ? monto : 0, k: q('#cat').value.trim() || 'Gasto' })) { q('#error').textContent = 'No se pudo guardar, Señor.'; return; }
  vista = 'resumen'; pintar('dinero');
}
/* ---------- Vida ---------- */
let vVista = 'resumen', vPer = 'dia', vTipo = 'tarea', vBorrar = null;
const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
const lista = k => { const v = leer(k, []); return Array.isArray(v) ? v : []; };
const tres = () => { const T = leer('jarvis_v4_tareas', null); return T && T.day === window.JARVIS_VIDA.dia(new Date()) && Array.isArray(T.items) ? T : null; };
/* Junta los pendientes guardados con las 3 tareas de hoy. ref = dónde vive cada una. */
function tareasVida() {
  const T = tres();
  return lista('jv_vd_pend').map((x, i) => ({ ...x, ref: 'p' + i }))
    .concat(T ? T.items.map((x, i) => ({ t: x.t, d: x.d, f: x.d ? Date.now() : 0, c: Date.now(), ref: 'v' + i })).filter(x => x.t) : []);
}
const resVida = () => window.JARVIS_VIDA.resumen(tareasVida(), lista('jv_vd_hab'), Date.now());
const fecha = f => f ? new Date(f + 'T12:00:00').toLocaleDateString('es-NI', { day: 'numeric', month: 'short' }) : 'Sin fecha';
const PER = { dia: 'Hoy', semana: '7 días', mes: 'Este mes' };
function vida() {
  const r = resVida(), T = tareasVida();
  const bot = '<button class="p" data-a="vnuevo">Registrar en Vida</button>';
  const volver = '<button class="x" data-vv="resumen" style="text-align:center">Volver al resumen</button>';
  const del = ref => `<button class="x" data-vdel="${ref}">${vBorrar === ref ? '¿Seguro?' : 'Borrar'}</button>`;
  const fila = (titulo, sub, botones) => `<div class="f"><span>${esc(titulo)}<small>${sub}</small></span><span style="display:flex;gap:6px">${botones}</span></div>`;
  if (vVista === 'nuevo') return `<h2>NUEVO REGISTRO</h2><div class="g abajo"><div class="acc">${[['tarea', 'Tarea'], ['habito', 'Hábito']].map(([k, n]) => `<button class="x" data-tipo="${k}" aria-pressed="${vTipo === k}"${vTipo === k ? ` style="background:${C};color:#000"` : ''}>${n}</button>`).join('')}</div><small style="margin-top:12px">Nombre</small><input id="vnom" maxlength="80"><small id="error" role="alert"></small></div><button class="p" data-a="vguardar">Guardar</button>${volver}`;
  if (vVista === 'historial') return `<h2>HISTORIAL</h2><div class="g abajo">${r.eventos.map(e => fila(e.t, `${e.tipo === 'tarea' ? 'Tarea' : 'Hábito'} · ${e.estado} · ${fecha(e.fecha)}`, '')).join('') || '<b>' + VACIO + '</b>'}</div>${bot}${volver}`;
  if (r.vacio) return `<h2>VIDA</h2><div class="g abajo" style="text-align:center;padding:40px 16px"><b>${VACIO}</b><small>Registre una tarea o un hábito.</small></div>${bot}<button class="x" data-a="masvida" style="text-align:center">Herramientas de Vida</button>`;
  const P = r.periodo[vPer];
  const tareas = T.map(x => fila(x.t, x.d ? 'Hecha' : 'Pendiente', `<button class="x" data-vok="${x.ref}">${x.d ? 'Deshacer' : 'Hecha'}</button>${del(x.ref)}`)).join('') || '<small>Sin tareas registradas.</small>';
  const hab = r.habitos.map((h, i) => fila(h.t, h.hoy ? 'Cumplido hoy' : 'Pendiente hoy', `<button class="x" data-vok="h${i}">${h.hoy ? 'Deshacer' : 'Cumplí'}</button>${del('h' + i)}`)).join('') || '<small>Sin hábitos registrados.</small>';
  const logro = P.hechas.map(x => fila(x.t, 'Tarea hecha', '')).join('') + P.marcas.map(h => fila(h.t, `Hábito · ${h.n} ${h.n === 1 ? 'vez' : 'veces'}`, '')).join('') || '<small>Nada cumplido en este periodo.</small>';
  return `<h2>VIDA</h2><div class="t3">${Object.keys(PER).map(k => `<button class="g${vPer === k ? ' act' : ''}" data-per="${k}" style="text-align:center"><small>${PER[k]}</small><b>${r.periodo[k].total}</b><small>cumplidos</small></button>`).join('')}</div>
    <div class="g"><small>Cumplido: ${PER[vPer]}</small>${logro}</div><div class="g"><small>Tareas</small>${tareas}</div><div class="g"><small>Hábitos</small>${hab}</div>
    <div class="abajo" style="display:grid;gap:8px">${bot}<div class="acc"><button class="x" data-vv="historial">Ver historial</button><button class="x" data-a="masvida">Herramientas de Vida</button></div></div>`;
}
/* accion: 'ok' marca o desmarca, 'del' borra */
function cambiarVida(ref, accion) {
  const tipo = ref[0], i = Number(ref.slice(1));
  if (tipo === 'v') {
    const T = tres(); if (!T || !T.items[i]) return;
    if (accion === 'ok') T.items[i].d = T.items[i].d ? 0 : 1; else T.items[i] = { t: '', d: 0 };
    escribir('jarvis_v4_tareas', T); return;
  }
  const k = tipo === 'h' ? 'jv_vd_hab' : 'jv_vd_pend';
  const L = lista(k).filter(x => tipo !== 'h' || (x && x.t)), x = L[i]; if (!x) return;
  if (accion === 'del') L.splice(i, 1);
  else if (tipo === 'h') { const d = window.JARVIS_VIDA.dia(new Date()); x.days = x.days || []; x.days = x.days.includes(d) ? x.days.filter(v => v !== d) : x.days.concat(d); }
  else { x.d = x.d ? 0 : 1; x.f = x.d ? Date.now() : 0; }
  escribir(k, L);
}
function guardarVida() {
  const t = q('#vnom').value.trim();
  if (!t) { q('#error').textContent = 'Escriba un nombre, Señor.'; return; }
  const k = vTipo === 'habito' ? 'jv_vd_hab' : 'jv_vd_pend';
  if (!escribir(k, lista(k).concat(vTipo === 'habito' ? { t, days: [] } : { t, d: 0, c: Date.now() }))) { q('#error').textContent = 'No se pudo guardar, Señor.'; return; }
  vVista = 'resumen'; pintar('vida');
}
function verVida(v) { vVista = v; vBorrar = null; if (actual === 'vida') pintar('vida'); else ir('vida'); }
/* ---------- Reto ---------- */
let rVista = 'resumen', rPer = 'semana', rBorrar = null;
const NOM = { dia: 'Hoy', semana: '7 días', mes: 'Mes' };
function retoVista() {
  const r = window.JARVIS_RETO.actual();
  const del = f => `<button class="x" data-rdel="${f}">${rBorrar === f ? '¿Seguro?' : 'Borrar'}</button>`;
  const filas = L => L.map(f => `<div class="f"><span>${fecha(f)}<small>10 minutos cumplidos</small></span>${del(f)}</div>`).join('') || '<small>Sin días marcados.</small>';
  const volver = '<button class="x" data-a="reto" style="text-align:center">Volver al resumen</button>';
  if (r.vacio) return `<h2>RETO</h2><div class="g" style="text-align:center;flex:1;display:flex;flex-direction:column;justify-content:center"><b>${VACIO}</b><small>Un solo reto: 10 minutos diarios.</small></div><button class="p" data-a="rempezar">Empezar reto</button>`;
  if (rVista === 'historial') return `<h2>HISTORIAL</h2><div class="g abajo">${filas(r.dias)}</div>${volver}`;
  return `<h2>RETO</h2><div class="g" style="text-align:center"><small>10 minutos diarios</small><b>Racha: ${r.racha} ${r.racha === 1 ? 'día' : 'días'}</b><small>${r.hecho ? 'Hoy ya cumplió, Señor.' : 'Hoy está pendiente.'}</small></div>
    <div class="t3">${Object.keys(NOM).map(k => `<button class="g${rPer === k ? ' act' : ''}" data-rper="${k}" style="text-align:center"><small>${NOM[k]}</small><b>${r.periodo[k].length}</b><small>cumplidos</small></button>`).join('')}</div>
    <div class="g"><small>Ver: ${NOM[rPer]}</small>${filas(r.periodo[rPer])}</div>
    <div class="g"><small>Registrar otro día</small><input id="rfecha" type="date" max="${r.hoy}"><small id="error" role="alert"></small><button class="x" data-a="rotro">Registrar fecha</button></div>
    <div class="abajo" style="display:grid;gap:8px">${r.hecho ? '' : '<button class="p" data-a="rhoy">Marcar hoy como hecho</button>'}<button class="x" data-rv="historial" style="text-align:center">Ver historial</button></div>`;
}
function verReto() { rVista = 'resumen'; rBorrar = null; if (actual === 'reto') pintar('reto'); else ir('reto'); }
function rotro() { if (window.JARVIS_RETO.marcar(q('#rfecha').value)) pintar('reto'); else q('#error').textContent = 'Elija una fecha válida.'; }
/* ---------- Aprender ---------- */
const KL = 'jarvis_largas', KF = 'jarvis_largas_fechas', KE = 'jarvis_ejercicios';
let lVista = 'resumen', lCur = null, lI = 0, lBien = new Set(), lOrden = [];
const lecc = () => window.JARVIS_LARGAS_DATOS || [];
function resApr() {
  const L = lecc(), h = lista(KL), f = leer(KF, {}), hechas = L.filter(l => h.includes(l.t));
  const dia = d => window.JARVIS_VIDA.dia(d), dias = new Set(hechas.map(l => f[l.t]).filter(Boolean));
  const d = new Date(); if (!dias.has(dia(d))) d.setDate(d.getDate() - 1);
  let racha = 0; while (dias.has(dia(d))) { racha++; d.setDate(d.getDate() - 1); }
  const hist = hechas.map(l => ({ t: l.t, c: l.c, f: f[l.t] || '' })).sort((a, b) => b.f.localeCompare(a.f));
  return { n: hechas.length, total: L.length, racha, hist, sig: L.findIndex(l => !h.includes(l.t)), h };
}
const callar = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };
function decir(partes) {
  if (!window.speechSynthesis) { q('#voz').textContent = 'Este teléfono no tiene voz. La lección está en pantalla.'; return; }
  callar(); for (const x of partes) { const u = new SpeechSynthesisUtterance(x.en || x); u.lang = x.en ? 'en-US' : 'es-US'; speechSynthesis.speak(u); }
}
function abrirLec(i) { if (!lecc()[i]) return; callar(); lI = i; lVista = 'leccion'; lBien = new Set(); lOrden = lecc()[i].quiz.map(([, ...o]) => o.map((x, k) => ({ x, k, r: Math.random() })).sort((a, b) => a.r - b.r)); pintar('aprender'); main.scrollTop = 0; }
const bloque = (t, c) => `<div class="g"><small>${t}</small>${c}</div>`;
const parr = L => L.map(x => `<p>${esc(x)}</p>`).join('');
function aprender() {
  const r = resApr(), L = lecc();
  const volver = '<button class="x" data-lv="resumen" style="text-align:center">Volver a Aprender</button>';
  const empezar = r.sig < 0 ? '' : `<button class="p" data-lec="${r.sig}">${r.n ? 'Continuar' : 'Empezar'} lección</button>`;
  if (lVista === 'leccion') {
    const l = L[lI], hecha = r.h.includes(l.t);
    return `<h2>${esc((l.c === 'Vibe Coding' ? 'Programar con IA' : l.c).toUpperCase())}</h2><div class="g"><b>${esc(l.t)}</b><small id="lest">${hecha ? 'Lección hecha' : 'Responda bien el cuestionario para completarla'}</small></div>
    <div class="acc"><button class="x" data-a="lescuchar">Escuchar lección</button><button class="x" data-a="lpausa">Detener voz</button></div><small id="voz" role="status"></small>
    ${bloque('Teoría', parr(l.teoria))}${l.ej.length ? bloque(l.c === 'Programación' ? 'Ejemplos' : 'Situaciones de ejemplo (no son casos reales)', parr(l.ej)) : ''}
    ${l.err.length ? bloque(l.mental || l.ahorro ? 'Errores mentales' : 'Errores comunes', parr(l.err)) : ''}${l.ahorro ? bloque('Ahorro de empresario', parr([l.ahorro])) : ''}
    ${bloque('Ejercicio', parr([l.practica]) + `<textarea id="lnota" rows="4" aria-label="Su respuesta" placeholder="Su respuesta se guarda sola">${esc(leer(KE, {})[l.t] || '')}</textarea>`)}
    ${l.en ? bloque('Inglés de este tema', l.en.palabras.map(([w, p, m], n) => `<button class="x op" data-oir="${n}">${esc(w)} · «${esc(p)}» · ${esc(m)}</button>`).join('') + `<pre>${esc(l.en.codigo)}</pre><button class="x op" data-oir="f">${esc(l.en.frase[0])} = ${esc(l.en.frase[1])}</button>`) : ''}
    ${l.quiz.map(([p], n) => bloque(`Pregunta ${n + 1} de ${l.quiz.length}`, `<p>${esc(p)}</p>` + lOrden[n].map(o => `<button class="x op" data-q="${n}" data-k="${o.k}">${esc(o.x)}</button>`).join(''))).join('')}${volver}`;
  }
  if (lVista === 'historial') return `<h2>HISTORIAL</h2><div class="g">${r.hist.map(e => `<div class="f"><span>${esc(e.t)}<small>${esc(e.c)} · ${fecha(e.f)}</small></span></div>`).join('') || '<b>' + VACIO + '</b>'}</div>${volver}`;
  const cursos = [...new Set(L.map(l => l.c))], cur = cursos.includes(lCur) ? lCur : (L[r.sig] || L[0] || {}).c;
  const top = r.n ? `<div class="t3"><div class="g"><small>Hechas</small><b>${r.n} de ${r.total}</b></div><div class="g"><small>Racha</small><b>${r.racha} ${r.racha === 1 ? 'día' : 'días'}</b></div><button class="g" data-lv="historial"><small>Ver</small><b>Historial</b></button></div>`
    : `<div class="g" style="text-align:center"><b>${VACIO}</b></div>`;
  return `<h2>APRENDER</h2>${top}${empezar}<div style="display:flex;flex-wrap:wrap;gap:8px">${cursos.map(c => `<button class="x" data-cur="${esc(c)}" aria-pressed="${c === cur}"${c === cur ? ` style="background:${C};color:#000"` : ''}>${esc(c === 'Vibe Coding' ? 'Programar con IA' : c)}</button>`).join('')}</div>
  <div class="g">${L.map((l, i) => l.c !== cur ? '' : `<button class="x op" data-lec="${i}">${r.h.includes(l.t) ? '✓ ' : ''}${esc(l.t)}</button>`).join('')}</div>`;
}
function responder(b) {
  const n = Number(b.dataset.q), l = lecc()[lI], ok = b.dataset.k === '0';
  b.style.background = ok ? C : 'transparent'; b.style.color = ok ? '#000' : '#fff';
  b.textContent = lOrden[n].find(o => String(o.k) === b.dataset.k).x + (ok ? ' · Correcta' : ' · Incorrecta');
  if (!ok) return; lBien.add(n);
  if (lBien.size < l.quiz.length) return;
  const h = lista(KL);
  if (!h.includes(l.t)) { const f = leer(KF, {}); f[l.t] = window.JARVIS_VIDA.dia(new Date()); if (!escribir(KF, f) || !escribir(KL, h.concat(l.t))) { q('#lest').textContent = 'No se pudo guardar, Señor.'; return; } }
  q('#lest').textContent = 'Lección hecha';
}
function cartaApr() {
  const r = resApr();
  return r.n ? carta('aprender', null, `Aprender: ${r.n} de ${r.total} lecciones`, `Racha ${r.racha} · Última: ${esc(r.hist[0].t)}`)
    : `<div class="g"><b>Aprender</b><small>${VACIO}</small><button class="x" data-a="lempezar">Empezar lección</button></div>`;
}
/* ---------- Asistente ---------- */
let aChat = [], aAviso = '';
window.addEventListener('jarvis-cliente', () => { if (actual === 'inicio' || actual === 'perfil') pintar(actual); });
window.addEventListener('jarvis-cerebro', e => { const c = q('#cerebro-uso'); if (c) c.textContent = e.detail; });
window.addEventListener('jarvis-respuesta', e => { aChat = aChat.concat({ yo: false, t: e.detail }).slice(-20); if (actual === 'asistente') pintar('asistente'); });
function asistente() {
  return `<h2>ASISTENTE</h2><div class="g">${aChat.map(m => `<p><small>${m.yo ? 'Señor' : 'Jarvis'}</small>${esc(m.t)}</p>`).join('') || '<b>Escriba o hable, Señor</b>'}</div>
  <textarea id="atxt" rows="2" aria-label="Su mensaje" placeholder="Su mensaje"></textarea><div class="acc"><button class="x" data-a="aenviar">Enviar</button><button class="x" data-a="ahablar">Hablar</button></div>
  <div class="g"><small>Llaves de Gemini (hasta 5). Se agregan a las ya guardadas. Señor, en navegador no está cifrado, use el APK.</small>${[1, 2, 3, 4, 5].map(n => `<input class="kk" type="password" autocomplete="off" aria-label="Llave ${n}" placeholder="Llave ${n}">`).join('')}<button class="x op" data-a="aguardar">Guardar llaves</button><small role="status">${esc(aAviso)}</small></div>
  <button class="x" data-a="aajustes">Ajustes de voz</button>`;
}
function verAsis() { aAviso = ''; if (actual === 'asistente') pintar('asistente'); else ir('asistente'); }
async function enviar() {
  const t = q('#atxt').value.trim(), c = window.JARVIS_CORE; if (!t) { q('#atxt').placeholder = 'Escriba su pregunta primero, Señor'; q('#atxt').focus(); return; } if (!c) return;
  aChat = aChat.concat({ yo: true, t }).slice(-20); pintar('asistente'); await c.dispatch(t);
}
async function guardarLlaves() {
  const k = [...main.querySelectorAll('.kk')].map(i => i.value.trim()).filter(Boolean);
  if (!k.length) aAviso = 'Escriba al menos una llave, Señor.';
  else try { if (window.JARVIS_LLAVES) await window.JARVIS_LLAVES.guardar(k); else localStorage.setItem('jarvis_gemini_keys_v1', JSON.stringify(k)); aAviso = `Llaves guardadas: ${k.length}`; } catch (e) { aAviso = 'No se pudo guardar: , Señor' + e.message; }
  pintar('asistente');
}
/* ---------- Ajustes de voz: manejan los controles reales del asistente ---------- */
const AJ = [['name', 'Cómo lo llamo'], ['voice', 'Voz del teléfono'], ['voz', 'Voz de Gemini'], ['rate', 'Velocidad'], ['pitch', 'Tono'], ['lang', 'Idioma de escucha'], ['wake', 'Escuchar al abrir']];
const viejo = k => document.getElementById('jv-s-' + k);
function ajustes() {
  return `<h2>AJUSTES DE VOZ</h2>${AJ.map(([k, n]) => { const o = viejo(k); if (!o) return '';
    const c = o.tagName === 'SELECT' ? `<select class="aj" data-aj="${k}">${[...o.options].map(x => `<option value="${esc(x.value)}"${x.value === o.value ? ' selected' : ''}>${esc(x.textContent)}</option>`).join('')}</select>`
      : `<input class="aj" data-aj="${k}" type="${o.type}" ${o.type === 'range' ? `min="${o.min}" max="${o.max}" step="${o.step}"` : ''} ${o.type === 'checkbox' ? (o.checked ? 'checked' : '') : `value="${esc(o.value)}"`}>`;
    return `<label class="g" style="display:block"><small>${n}</small>${c}</label>`; }).join('')}
  <div class="acc"><button class="x" data-a="aprobar">Probar voz</button><button class="x" data-a="aolvidar">Borrar memoria</button></div><button class="x" data-a="asistente">Volver al Asistente</button>`;
}
let olvido = 0;
let previa = '';
function pintar(s) {
  actual = s; const x = datos(), pct = x.total ? Math.round(x.lec / x.total * 100) : 0;
  const foco = carta('aprender', null, x.total && x.lec >= x.total ? 'Lecciones completas' : 'Continuar lecciones', `Enfoque del día: ${x.lec} de ${x.total} completadas`);
  const V = {
    dinero: s === 'dinero' ? dinero() : '',
    vida: s === 'vida' ? vida() : '',
    reto: s === 'reto' ? retoVista() : '',
    ajustes: s === 'ajustes' ? ajustes() : '',
    asistente: s === 'asistente' ? asistente() : '',
    aprender: s === 'aprender' ? aprender() : '',
    inicio: `<canvas id="r" role="button" aria-label="Reactor: tocar para hablar"></canvas><div class="arc" data-sin-trato>ARC REACTOR<span>MARK VII</span><span>PWR <b>${bat ? Math.round(bat.level * 100) : 100}%</b></span></div>
      <button class="voz" type="button" data-a="voz" data-sin-trato><span class="mic">${ico(I.voz)}</span><span class="txt">${textoBarra()}</span><canvas id="onda" aria-hidden="true"></canvas></button>
      <div class="hoy" id="parte" role="status">${esc(parte)}</div><div class="hoy" id="cerebro-uso">${esc(window.JARVIS_CEREBROS?.ultimo || '')}</div>`,
    apps: `<h2>HERRAMIENTAS</h2><div class="grid">${carta('dinero', 'dinero', 'Dinero', 'Registrar y revisar')}${carta('vida', 'vida', 'Vida', 'Hábitos y tareas')}${carta('reto', 'reto', 'Reto', '10 minutos diarios')}${carta('salud', 'pulso', 'Salud', 'Agua, ánimo y ejercicio')}${carta('aprender', 'libro', 'Aprender', 'Lecciones')}${carta('asistente', 'voz', 'Asistente', 'Abrir JARVIS')}${carta('sonido', 'son', 'Sonido', (leer('jarvis_hud_state_v1', {}).sound === false ? 'Silenciado' : 'Activado'))}</div>
      <div class="grid"><button class="g" data-a="boveda"><b>🔒 Bóveda</b><small>Con PIN</small></button><button class="g" data-a="verdiario"><b>📓 Diario</b><small>Con PIN</small></button></div><button class="g" data-a="config"><b>⚙️ Configuración</b><small>Diagnóstico y respaldo</small></button>
      <button class="g" data-a="asistente"><small>SUGERENCIA</small>Pida a JARVIS que organice su día.</button>`,
    modos: `<h2>MODOS</h2><div class="grid">${[[false, 'Completo', 'Animación y vidrio'], [true, 'Ahorro', 'Reactor quieto, menos batería']].map(([v, t, s]) => `<button class="g${lite === v ? ' act' : ''}" data-a="${v ? 'ahorro' : 'completo'}"><b>${t}</b><small>${s}</small><small>${lite === v ? '✓ ACTIVO' : 'Toque para activar'}</small></button>`).join('')}</div>`,
    alertas: `<h2>ALERTAS</h2><div class="abajo" style="display:grid;gap:12px">${(x.pend ? carta('vida', null, `${x.pend} tareas pendientes`, 'De hoy') : '') + (x.hayReto && !x.retoHoy ? carta('reto', null, 'Reto de hoy sin completar', 'Toque para marcarlo') : '') || '<div class="g"><b>Sin alertas, Señor.</b><small>Todo en orden.</small></div>'}</div>`,
    perfil: `<h2>SU PROGRESO</h2><div class="abajo" style="display:grid;gap:10px">${puede('apps') ? '' : '<button class="x" data-a="volver">Volver</button>'}${window.JARVIS_SUS && window.JARVIS_SUS.nombre() === 'mensual' ? `<div class="g"><small>Su nombre y su foto</small><input id="mnom" maxlength="30" aria-label="Su nombre" value="${esc(nombre().trim())}"><input id="mfoto" type="file" accept="image/*" aria-label="Su foto"><button class="x" data-a="perfilguardar">Guardar</button><small id="mok" role="status"></small></div>` : ''}${window.JARVIS_ESCUCHA ? `<button class="x" data-a="escucha">Escucha con pantalla apagada: ${window.JARVIS_ESCUCHA.activa() ? 'ENCENDIDA' : 'APAGADA'}</button><small>Encendida gasta más batería.</small>` : ''}${(gastos().total ? carta('dinero', null, 'Gastos de este mes', window.jvPlata(gastos().mes, gastos().mesN)) : '<div class="g"><b>Sin gastos aún, Señor</b><button class="x" data-a="nuevo" style="margin-top:6px">Registrar gasto</button></div>')}${carta('vida', null, 'Vida', resVida().vacio ? VACIO : `${x.tareas.length - x.pend} de ${x.tareas.length} tareas hechas · ${resVida().habitos.filter(h => h.hoy).length} de ${resVida().habitos.length} hábitos hoy`)}${carta('reto', null, 'Reto de 10 minutos', x.hayReto ? `Racha ${x.rt.racha} · ${x.rt.periodo.semana.length} en 7 días · ${x.rt.periodo.mes.length} este mes` : VACIO)}${cartaApr()}</div>`
  };
  nav.style.display = ''; hoja(false);
  main.innerHTML = V[s]; if (s !== previa) { previa = s; main.animate([{ opacity: 0, transform: 'translateY(18px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }); } q('.w').classList.toggle('lite', lite);
  for (const b of nav.querySelectorAll('button')) b.classList.toggle('on', b.dataset.s === s);
  const al = nav.querySelector('[data-s=alertas]'); if (al) al.classList.toggle('punto', completoAcceso() && !!(x.pend || (x.hayReto && !x.retoHoy)));
}
const marca = document.createElement('button'); marca.type = 'button'; marca.textContent = '‹ Volver';
marca.style.cssText = `position:fixed;left:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 90px);z-index:90;padding:10px 16px;border-radius:30px;border:1px solid ${C};background:#000;color:${C};font:300 14px ArcInter,sans-serif;display:none`;
document.body.appendChild(marca);
function mostrar(v) { host.style.top = v ? '0' : 'auto'; host.style.zIndex = v ? '90' : '2147483000'; for (const e of [q('h1'), main]) e.style.display = v ? '' : 'none'; marca.style.display = v ? 'none' : ''; document.documentElement.classList.toggle('arc-on', v); }
function clasica(fn) { history.pushState({ arc: 'clasica' }, ''); mostrar(false); fn(); window.scrollTo(0, 0); }
const tab = n => () => { const t = document.querySelector(`[data-vent-tab="${n}"]`); if (t) t.click(); };
let parte = '';
const puede = (f) => !window.JARVIS_SUS || window.JARVIS_SUS.puede(f);
function botones() {
  const foto = window.JARVIS_SUS && window.JARVIS_SUS.nombre() === 'mensual' ? localStorage.getItem('jarvis_foto') : '';
  return `${foto ? `<img src="${esc(foto)}" alt="Su foto" style="width:64px;height:64px;border-radius:50%;object-fit:cover;margin:auto;flex:none">` : ''}<div class="cuatro" data-sin-trato>${[['armadura', 'armadura', 'ARMADURA'], ['hora', 'hora', 'HORA']].filter(([f]) => puede(f)).map(([, a, t]) => `<button class="x" data-a="${a}">${t}</button>`).join('')}</div>${!puede('apps') && localStorage.getItem('jarvis_perfil') === '1' ? '<button class="x" data-a="perfil" data-sin-trato style="text-align:center;letter-spacing:.15em">PERFIL</button>' : ''}`;
}
function cambiarPerfil() {
  const n = q('#mnom').value.trim(), f = q('#mfoto').files[0];
  const listo = () => { q('#mok').textContent = 'Guardado, Señor'; };
  if (n) localStorage.setItem('jarvis_nombre', n);
  if (!f) return listo();
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => { const c = document.createElement('canvas'), l = Math.min(img.width, img.height); c.width = c.height = 200; c.getContext('2d').drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 0, 0, 200, 200); URL.revokeObjectURL(url); try { localStorage.setItem('jarvis_foto', c.toDataURL('image/jpeg', 0.8)); listo(); } catch (_) { q('#mok').textContent = 'No se pudo guardar la foto, Señor'; } };
  img.onerror = () => { q('#mok').textContent = 'Esa foto no se pudo leer, Señor'; };
  img.src = url;
}
function informar(t) { parte = t; const p = q('#parte'); if (p) p.textContent = t; decir([t]); }
const A = { perfil: () => ir('perfil'), volver: () => history.back(), perfilguardar: cambiarPerfil, hora: () => informar(`Son las ${new Date().toLocaleTimeString('es-NI', { hour: 'numeric', minute: '2-digit' })}.`),
  armadura: () => informar(`Armadura en línea. ${bat ? 'Energía al ' + Math.round(bat.level * 100) + ' por ciento. ' : ''}${navigator.onLine ? 'Con conexión.' : 'Sin conexión, respondo con mi cerebro interno.'}`),
  dinero: () => { vista = 'resumen'; verDinero(); }, nuevo: () => { vista = 'nuevo'; verDinero(); }, guardar, masdinero: () => document.getElementById('in-mas-d').click(), vida: () => verVida('resumen'), vnuevo: () => verVida('nuevo'), vguardar: guardarVida, masvida: () => document.querySelector('#vent-2 .in-mas').click(), salud: () => window.jvExtras('Salud', [...document.querySelectorAll('#vent-4 article.v4-card')].concat([...document.querySelectorAll('#ex-salud article.v4-card')]).filter((c) => !c.matches('#mod-reto, #mod-gasto, .dup-gasto'))), reto: verReto, rempezar: () => { window.JARVIS_RETO.empezar(); pintar('reto'); }, rhoy: () => { window.JARVIS_RETO.marcar(window.JARVIS_RETO.dia(new Date())); pintar('reto'); }, rotro,
  aprender: () => verApr(), lempezar: () => { verApr(); abrirLec(resApr().sig); },
  lescuchar: () => { const l = lecc()[lI]; decir([l.t, ...l.teoria, ...l.ej, ...l.err, l.practica]); }, lpausa: callar,
  escucha: async () => { try { await window.JARVIS_ESCUCHA.cambiar(); } catch (e) { console.warn('escucha:', e); } pintar('perfil'); },
  asistente: () => verAsis(), aenviar: enviar, aguardar: guardarLlaves,
  ahablar: async () => { const c = window.JARVIS_CORE, b = q('[data-a=ahablar]'); if (!c || !c.listenOnce) return; if (!(window.Capacitor && window.Capacitor.isNativePlatform())) { b.textContent = 'Solo en el teléfono, Señor'; return; } b.textContent = 'Escuchando…'; let ok = false; try { ok = await c.listenOnce(); } catch (e) { console.warn(e); } const n = q('[data-a=ahablar]'); if (n) n.textContent = ok ? 'Hablar' : 'No le escuché, Señor. Toque otra vez'; },
  aajustes: () => ir('ajustes'), aprobar: () => viejo('test') && viejo('test').click(),
  aolvidar: () => { const b = q('[data-a=aolvidar]'); if (Date.now() - olvido > 5000) { olvido = Date.now(); b.textContent = 'Toque otra vez para borrar, Señor'; return; } olvido = 0; viejo('forget').click(); aChat = []; b.textContent = 'Memoria borrada'; },
  sonido: () => { const b = document.getElementById('btn-sound'); if (b) b.click(); setTimeout(() => pintar('apps'), 100); },
  completo: () => modo(false), ahorro: () => modo(true),
  mserio: () => modoUI('serio'), mdivertido: () => modoUI('divertido'), mentrenador: () => modoUI('entrenador'),
  boveda: () => window.JARVIS_COFRE.ver('boveda'), verdiario: () => window.JARVIS_COFRE.ver('diario'), config: () => window.JARVIS_COFRE.ver('config'),
  camara: () => clasica(() => window.JARVIS_CORE && window.JARVIS_CORE.dispatch('mira esto')),
  diario: () => { if (!window.JARVIS_COFRE.abierto()) { window.JARVIS_COFRE.ver('diario'); return; } const i = q('#diario'); if (!i.value.trim()) return; const T = window.JARVIS_TOTAL, s = T.secreto(i.value), ok = T.anotar(i.value.trim()); i.value = ''; i.placeholder = ok ? 'Guardado, Señor' : 'No se guardó, Señor'; if (s) window.alert(T.AVISO); },
  voz: async () => { const c = window.JARVIS_CORE; if (oyendo) { seguir = false; callar(); return; } if (!c || !c.listenOnce) return; oyendo = seguir = true; pintar(actual); try { while (seguir && await c.listenOnce()); } catch (e) { console.warn('arc voz:', e); } finally { oyendo = seguir = false; pintar(actual); } } };
let seguir = false, climaTxt = '';
function modoUI(m) { if (window.JARVIS_V9) { window.JARVIS_V9.cambiar(m); pintar('inicio'); } }
function extrasV9() { const V = window.JARVIS_V9; if (!V) return ''; const t = V.tarjeta(); return `<div style="display:flex;gap:8px">${['serio', 'divertido', 'entrenador'].map(m => `<button class="x" data-a="m${m}" style="flex:1;text-align:center" aria-pressed="${V.modo() === m}">${V.modo() === m ? '● ' : ''}${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div>${t ? `<div class="g"><p>${esc(t)}</p></div>` : ''}`; }
function proactivo() {
  const T = window.JARVIS_TOTAL; if (!T) return '';
  const h = new Date().getHours(), a = T.avisos();
  if (h >= 7 && h < 11) { if (!climaTxt) { climaTxt = ' '; T.clima().then(t => { climaTxt = t; if (actual === 'inicio') pintar('inicio'); }); } a.unshift(T.manana(climaTxt.trim())); }
  return (a.length ? `<div class="g">${a.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : '') + (h >= 19 ? '<div class="g"><small>Señor, ¿qué hizo hoy?</small><input id="diario" aria-label="Qué hizo hoy"><button class="x" data-a="diario">Guardar en el diario</button></div>' : '');
}
function verApr() { callar(); lVista = 'resumen'; if (actual === 'aprender') pintar('aprender'); else ir('aprender'); }
function modo(v) { lite = v; localStorage.setItem('jarvis_arc_ahorro', v ? '1' : '0'); pintar('modos'); }
function verDinero() { borrar = null; if (actual === 'dinero') pintar('dinero'); else ir('dinero'); }
// Un toque activa el micrófono. Varios toques seguidos son del acceso oculto y no lo encienden.
let toquesR = 0, relojR = 0;
function tocarReactor() {
  toquesR++; clearTimeout(relojR);
  relojR = setTimeout(() => { const uno = toquesR === 1; toquesR = 0; if (uno && !document.getElementById('jf')) A.voz(); }, 450);
}
main.onclick = e => {
  if (e.target.id === 'r') return tocarReactor();
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.a) A[d.a]();
  else if (d.lec) abrirLec(Number(d.lec));
  else if (d.lv) { callar(); lVista = d.lv; pintar('aprender'); }
  else if (d.cur) { lCur = d.cur; pintar('aprender'); }
  else if (d.q) responder(b);
  else if (d.oir) { const e = lecc()[lI].en; decir([{ en: d.oir === 'f' ? e.frase[0] : e.palabras[d.oir][0] }]); }
  else if (d.v) { vista = d.v; borrar = null; pintar('dinero'); }
  else if (d.vv) verVida(d.vv);
  else if (d.per) { vPer = d.per; pintar('vida'); }
  else if (d.tipo) { vTipo = d.tipo; const n = q('#vnom').value; pintar('vida'); q('#vnom').value = n; }
  else if (d.vok) { cambiarVida(d.vok, 'ok'); vBorrar = null; pintar('vida'); }
  else if (d.vdel) { if (vBorrar !== d.vdel) vBorrar = d.vdel; else { cambiarVida(d.vdel, 'del'); vBorrar = null; } pintar('vida'); }
  else if (d.rper) { rPer = d.rper; rBorrar = null; pintar('reto'); }
  else if (d.rv) { rVista = d.rv; rBorrar = null; pintar('reto'); }
  else if (d.rdel) { if (rBorrar !== d.rdel) rBorrar = d.rdel; else { window.JARVIS_RETO.borrar(d.rdel); rBorrar = null; } pintar('reto'); }
  else if (d.cat) q('#cat').value = d.cat;
  else if (d.del) {
    if (borrar !== d.del) borrar = d.del;
    else { const x = window.JARVIS_GASTOS.list().find(g => String(g.id) === d.del); if (x) window.JARVIS_GASTOS.remove(x.id); borrar = null; }
    pintar('dinero');
  }
};
main.addEventListener('change', e => { const k = e.target.dataset.aj, o = k && viejo(k); if (!o) return; if (o.type === 'checkbox') o.checked = e.target.checked; else o.value = e.target.value; o.dispatchEvent(new Event('input')); o.dispatchEvent(new Event('change')); });
main.addEventListener('input', e => { if (e.target.id !== 'lnota') return; const o = leer(KE, {}); o[lecc()[lI].t] = e.target.value.slice(0, 4000); escribir(KE, o); });
function ir(s) { if (s === actual) return; callar(); if (actual === 'inicio') history.pushState({ arc: s }, ''); else if (s === 'inicio') { history.back(); return; } else history.replaceState({ arc: s }, ''); pintar(s); }
[['inicio', 'HOME', 'casa'], ['apps', 'APPS', 'apps'], ['modos', 'JARVIS'], ['alertas', 'ALERTS', 'alerta'], ['perfil', 'PROFILE', 'yo']].forEach(([s, n, i]) => {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.s = s; b.innerHTML = (i ? ico(I[i]) : '<canvas id="m"></canvas>') + n; b.setAttribute('data-sin-trato', ''); b.onclick = () => { if (s === 'modos') { if (!document.documentElement.classList.contains('arc-on')) { mostrar(true); pintar('inicio'); } else if (actual !== 'inicio') ir('inicio'); else hoja(!q('.sheet')); return; } if (s !== 'inicio' && !permitido(s)) { informarPlan(); return; } if (!document.documentElement.classList.contains('arc-on')) { if (window.JARVIS_CORE) window.JARVIS_CORE.close(); history.replaceState({ arc: s }, ''); mostrar(true); pintar(s); } else ir(s); }; nav.appendChild(b);
});
if (window.JARVIS_LARGAS) window.JARVIS_LARGAS.abrir = () => { mostrar(true); verApr(); };
window.JARVIS_ARC = { asistente: () => { mostrar(true); verAsis(); }, pendientes: () => resVida().pendientes,
  abrir: (s) => { const f = { vida: A.vida, reto: A.reto, aprender: A.aprender }[s]; if (f) { mostrar(true); f(); } } };
marca.onclick = () => history.back();
window.addEventListener('popstate', e => {
  const st = e.state || {};
  if (st.jv || st.arc === 'clasica') return;
  const l = [...document.querySelectorAll('#larga button')].find(b => b.textContent === 'Cerrar'); if (l) l.click();
  const ac = document.getElementById('aca'); if (ac) ac.classList.remove('on');
  mostrar(true); pintar(st.arc || 'inicio');
});
let hablando = false;
let estado = 'standby', nivel = 0, ultimoToque = performance.now(), golpe = -9e9;
const modoR = () => (!navigator.onLine ? 'off' : hablando ? 'speak' : estado === 'think' ? 'think' : oyendo || estado === 'listen' ? 'listen' : 'idle');
function textoBarra() {
  const m = modoR();
  return m === 'off' ? '<b>Sin conexión, señor</b>' : m === 'speak' ? '<b>JARVIS</b><small>hablando…</small>' : m === 'think' ? '<b>Pensando…</b>' : m === 'listen' ? `<b>Listening...</b><small>speak now, sir, ${esc(quien())}.</small>` : '<b>Toca el centro para hablar</b>';
}
function barra() { const t = q('.voz .txt'); if (!t) return; t.innerHTML = textoBarra(); q('.voz').classList.toggle('viva', !['idle', 'off'].includes(modoR())); }
window.addEventListener('jarvis-voz', (e) => { hablando = e.detail; barra(); });
window.addEventListener('jarvis-estado', (e) => { estado = e.detail; barra(); });
window.addEventListener('online', barra); window.addEventListener('offline', barra);
const oir = (v) => { nivel = Math.max(nivel, Math.min(1, Math.max(0, v))); };
window.addEventListener('jarvis-nivel', (e) => oir(e.detail));
try { const P = window.JARVIS_LISTENER; if (P && P.addListener) P.addListener('rms', (d) => oir((d.v + 2) / 12)); } catch (_) {}
host.addEventListener('pointerdown', (e) => {
  ultimoToque = performance.now();
  if (e.composedPath()[0].id === 'r') { golpe = ultimoToque; if (navigator.vibrate) navigator.vibrate(25); }
}, true);
const esJefe = () => !!localStorage.getItem('jarvis_jefe_pin');
const quien = () => (esJefe() ? 'Jacbil' : nombre().trim().split(' ')[0] || 'cliente');
const completoAcceso = () => puede('apps') || window.JARVIS_SUS.nombre() === 'mensual';
const permitido = (s) => completoAcceso() || (s === 'perfil' && localStorage.getItem('jarvis_perfil') === '1');
function informarPlan() { if (!document.documentElement.classList.contains('arc-on')) mostrar(true); if (actual !== 'inicio') ir('inicio'); setTimeout(() => informar('Señor, esa función es del plan MENSUAL.'), 60); }
function hoja(abrir) {
  const v = q('.sheet'); if (v) v.remove(); if (!abrir) return;
  const d = document.createElement('div'); d.className = 'sheet'; d.setAttribute('data-sin-trato', '');
  const ops = [['armadura', 'ARMADURA'], ['hora', 'HORA']].filter(([f]) => puede(f));
  if (completoAcceso()) ops.push(['modos', 'MODOS']);
  d.innerHTML = ops.map(([a, t]) => `<button class="x" type="button" data-h="${a}">${t}</button>`).join('');
  d.onclick = (e) => { const a = e.target.dataset.h; if (!a) return; d.remove(); if (a === 'modos') ir('modos'); else { if (actual !== 'inicio') ir('inicio'); setTimeout(() => A[a](), 60); } };
  q('.w').appendChild(d);
}
const sonando = () => leer('jarvis_hud_state_v1', {}).sound !== false;
q('#bson').onclick = () => { const b = document.getElementById('btn-sound'); if (b) b.click(); setTimeout(() => q('#bson').classList.toggle('off', !sonando()), 100); };
q('#bson').classList.toggle('off', !sonando());
q('#bmas').onclick = () => {
  if (q('.sheet')) return hoja(false);
  const d = document.createElement('div'); d.className = 'sheet'; d.setAttribute('data-sin-trato', '');
  d.innerHTML = '<button class="x" type="button" data-m="ayuda">AYUDA</button><button class="x" type="button" data-m="config">AJUSTES Y RESPALDO</button>';
  d.onclick = (e) => { const m = e.target.dataset.m; if (!m) return; d.remove(); if (m === 'config') window.JARVIS_COFRE.ver('config'); else { const b = document.getElementById('jv-ayuda-boton'); if (b) b.click(); } };
  q('.w').appendChild(d);
};

/* reactor: las capas se dibujan una sola vez; en cada cuadro solo se giran y se agregan las luces */
const TAU = 6.2832, capasR = {};
function azar(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }
function lienzo(px, pintarEn) {
  const cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'), k = px / 200;
  g.setTransform(k, 0, 0, k, px / 2, px / 2); pintarEn(g, k); return cv;
}
const arco = (g, r, w, col, a = 0, l = TAU) => { g.beginPath(); g.arc(0, 0, r, a, a + l); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
function capas(px) {
  if (capasR[px]) return capasR[px];
  const az = azar(11);
  const fondo = lienzo(px, (g) => {
    const n = g.createRadialGradient(0, 0, 10, 0, 0, 98); n.addColorStop(0, '#0d5fc055'); n.addColorStop(.6, '#04224d33'); n.addColorStop(1, '#0000');
    g.fillStyle = n; g.fillRect(-100, -100, 200, 200);
    for (let r = 17; r < 92; r += 2.3) arco(g, r, r % 3 < 1 ? .45 : .18, r % 3 < 1 ? '#2a86d980' : '#1a5f9f55');
    [27, 36, 52, 68, 84].forEach((r, i) => { arco(g, r, i < 2 ? 1.6 : .8, i < 2 ? '#2fb2ffcc' : '#2f8fe0aa'); for (let j = 0; j < 150; j++) if (az() < .55) arco(g, r - 3, 1.1 + az() * 1.4, az() < .18 ? '#c8924488' : '#6cc4ff77', j * .0419, .012 + az() * .014); });
  });
  const giran = [0, 1, 2, 3].map((c) => lienzo(px, (g, k) => {
    const base = [88, 73, 56, 40][c];
    for (let i = 0; i < 9; i++) arco(g, base + az() * 7 - 3.5, .25 + az() * .7, ['#2aa8ffaa', '#7fd8ffbb', '#1464b0cc', '#c8924477'][Math.floor(az() * 4)], az() * TAU, .25 + az() * 1.3);
    for (let i = 0; i < 130; i++) { const a = az() * TAU, r = base + az() * 9 - 4.5; g.fillStyle = az() < .2 ? '#e0a552bb' : '#a8e0ffbb'; g.fillRect(Math.cos(a) * r, Math.sin(a) * r, .55, .55); }
    g.shadowColor = '#1ea0ff'; g.shadowBlur = 7 * k;
    for (let i = 0; i < 2; i++) arco(g, base, [2.6, 1.7, 2.1, 1.3][c], i ? '#35b8ff' : '#d8f3ff', az() * TAU, .2 + az() * .45);
    if (c === 0) { arco(g, 96, .35, '#4aa8e099', 3.5, 1.3); arco(g, 96, .35, '#4aa8e099', .35, 1.1); arco(g, 97.5, 1.8, '#4aa8e055', 4.3, .3); }
  }));
  return (capasR[px] = { fondo, giran });
}
const motas = (() => { const az = azar(99); return Array.from({ length: 34 }, () => ({ a: az() * TAU, r: 30 + az() * 68, v: (az() - .5) * .25, f: az() * TAU, s: .5 + az() * .9 })); })();
let fase = 0, velo = 1, energia = 0;
function reactor(cv, ms, mini) {
  const s = Math.min(cv.clientWidth, cv.clientHeight), dpr = Math.min(window.devicePixelRatio || 1, 2); if (!s) return;
  const px = Math.round(s * dpr); if (cv.width !== px) cv.width = cv.height = px;
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.translate(px / 2, px / 2);
  const m = modoR(), t = lite ? 0 : ms / 1000, c = capas(px), u = fase;
  g.drawImage(c.fondo, -px / 2, -px / 2);
  c.giran.forEach((im, i) => { g.save(); g.rotate(u * [.06, -.1, .15, -.23][i]); g.drawImage(im, -px / 2, -px / 2); g.restore(); });
  g.scale(px / 200, px / 200); g.globalCompositeOperation = 'lighter';
  /* luces que recorren los anillos */
  (mini ? [] : [84, 68, 52, 36]).forEach((r, i) => {
    const d = i % 2 ? -1 : 1, a = d * u * (.45 + i * .14) + i * 1.7;
    for (let j = 0; j < 9; j++) arco(g, r, 1.5, `rgba(90,200,255,${(1 - j / 9) * .7})`, a - d * j * .045, .05);
    g.fillStyle = '#e8f8ff'; g.beginPath(); g.arc(Math.cos(a + .025) * r, Math.sin(a + .025) * r, 1.4, 0, TAU); g.fill();
  });
  if (!mini) {
    motas.forEach((p) => { const a = p.a + t * p.v, r = p.r + Math.sin(t * .7 + p.f) * 3; g.fillStyle = `rgba(100,200,255,${.3 + .3 * Math.sin(t * 2 + p.f)})`; g.fillRect(Math.cos(a) * r, Math.sin(a) * r, p.s, p.s); });
    if (energia > .05) { [92, 96].forEach((r, i) => { for (let j = 0; j < 6; j++) arco(g, r, 1.6 - i * .6, `rgba(80,200,255,${energia * .8})`, j * 1.047 + (i ? -1 : 1) * u * .2, .55); }); }
    g.fillStyle = '#6cc8ff55'; g.fillRect(-97, -.25, 194, .5); g.fillRect(-.25, -97, .5, 194);
    [-97, -68, 68, 97].forEach((x) => { g.fillStyle = '#bfe8ffcc'; g.fillRect(x - 1, -1, 2, 2); });
    const e = (ms - golpe) / 700; if (e >= 0 && e < 1) arco(g, 14 + e * 84, 4 * (1 - e) + .5, `rgba(170,230,255,${1 - e})`);
  }
  /* centro que respira; hablando sigue el volumen real y pensando parpadea */
  const resp = 1 + Math.sin(t * 1.6) * .07, voz = m === 'speak' || m === 'listen' ? nivel : 0, p = resp + voz * .4;
  const luz = m === 'think' ? .65 + .35 * Math.sin(t * 22) : .85 + .15 * Math.sin(t * 1.6) + energia * .15;
  const n = g.createRadialGradient(0, 0, 0, 0, 0, 36 * p);
  n.addColorStop(0, `rgba(255,255,255,${luz})`); n.addColorStop(.24, `rgba(225,245,255,${luz})`); n.addColorStop(.46, `rgba(60,175,255,${.65 * luz})`); n.addColorStop(1, 'rgba(0,90,255,0)');
  g.fillStyle = n; g.beginPath(); g.arc(0, 0, 36 * p, 0, TAU); g.fill();
  [4.5, 8, 12, 17].forEach((r, i) => arco(g, r * p, i < 2 ? 1.3 : .55, i < 2 ? '#ffffffee' : '#bfe8ffaa'));
  g.globalCompositeOperation = 'source-over';
}
const historia = [];
function onda(cv) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== w) { cv.width = w; cv.height = h; }
  const n = Math.floor(w / 3); historia.push(nivel); while (historia.length > n) historia.shift();
  const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); g.fillStyle = '#4fbcff';
  for (let i = 0; i < n; i++) { const a = (historia[historia.length - 1 - i] || 0) * h * (.55 + .45 * Math.abs(Math.sin(i * 1.9))); g.fillRect(w - 3 - i * 3, (h - a) / 2 - .5, 1.5, a + 1); }
}
let ultimo = 0, cuadros = 0, apagado = null;
(function cuadro(ms = 0) {
  requestAnimationFrame(cuadro);
  if (document.hidden || !document.documentElement.classList.contains('arc-on')) return;
  const m = modoR(), activo = !['idle', 'off'].includes(m) || ms - ultimoToque < 2500;
  const espera = activo ? 0 : ms - ultimoToque > 30000 ? 48 : 32; // quieto = menos cuadros, menos batería
  if (ms - ultimo < espera) return;
  const dt = Math.min(.1, (ms - ultimo) / 1000); ultimo = ms;
  velo += (({ idle: 1, off: .4, listen: 3, think: 9, speak: 1.8 })[m] - velo) * Math.min(1, dt * 4);
  energia += ((m === 'listen' || m === 'speak' ? 1 : 0) - energia) * Math.min(1, dt * 5);
  if (!lite) fase += dt * velo;
  nivel = Math.max(0, nivel - dt * 2.5);
  const r = q('#r'); if (r) { if (apagado !== (m === 'off') || !r.style.filter) { apagado = m === 'off'; r.style.filter = apagado ? 'saturate(.35) brightness(.55)' : 'none'; } reactor(r, ms); }
  const mi = q('#m'); if (mi && (cuadros++ % 3 === 0)) reactor(mi, ms, true);
  const o = q('#onda'); if (o) onda(o);
})();
history.replaceState({ arc: 'inicio' }, ''); pintar('inicio'); mostrar(true);
main.addEventListener('click', e => { if (e.target.closest('button') && navigator.vibrate) navigator.vibrate(12); }, true);
nav.addEventListener('click', () => { if (navigator.vibrate) navigator.vibrate(12); }, true);

const capa = (clase, texto, ms) => { const d = document.createElement('div'); d.className = clase; d.setAttribute('role', 'status'); d.textContent = texto; q('.w').appendChild(d); setTimeout(() => d.remove(), ms); };
setTimeout(() => { if (actual === 'inicio') pintar('inicio'); }, 500);
capa('boot', 'J.A.R.V.I.S.', 700);
const foto = () => ['jv_vd_pend', 'jarvis_largas'].map(k => localStorage.getItem(k)).join() + (window.JARVIS_GASTOS ? window.JARVIS_GASTOS.list().length : 0);
let antes = '';
main.addEventListener('click', () => { antes = foto(); }, true);
main.addEventListener('click', () => { if (foto() !== antes) capa('ok', '✓ Guardado, Señor', 1400); });
new MutationObserver(() => { for (const g of main.querySelectorAll('.g')) if (/^(Sin |Todavía no|Aún no)/.test(g.textContent.trim())) g.classList.add('vacio'); }).observe(main, { childList: true });
})();
