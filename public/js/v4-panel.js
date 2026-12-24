/* Ventana 4 · panel Mi cuerpo y mi vida (GSAP, Lenis, shader) */
(() => {
'use strict';
const J = window.JARVIS_V4; if (!J) return;
const $ = (i) => document.getElementById(i), K = 'jarvis_v4_', pane = $('vent-4');
const L = (k, d) => { try { const v = JSON.parse(localStorage.getItem(K + k)); return v == null ? d : v; } catch (_) { return d; } };
const S = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (_) {} };
const hud = () => { try { return JSON.parse(localStorage.getItem('jarvis_hud_state_v1')) || {}; } catch (_) { return {}; } };
const p2 = (n) => String(n).padStart(2, '0'), dk = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mm = (s) => `${Math.floor(s / 60)}:${p2(s % 60)}`, nf = (n) => Math.round(n).toLocaleString('en-US');
const money = (u) => `${nf(u)} dólares`;
const notify = (t) => { try { if ('Notification' in window && Notification.permission === 'granted') new Notification('J.A.R.V.I.S.', { body: window.conSenor ? window.conSenor(t) : t }); } catch (_) {} };

/* ---------- 3 tareas del día ---------- */
function getT() { const t = L('tareas', null); return t && t.day === dk() ? t : { day: dk(), items: [{ t: '', d: 0 }, { t: '', d: 0 }, { t: '', d: 0 }] }; }
function tRender() {
  const T = getT(); $('t-list').innerHTML = T.items.map((x, i) => `<div style="display:grid;grid-template-columns:1fr 84px;gap:10px;align-items:center"><input class="v4-in" data-ti="${i}" value="${esc(x.t)}" placeholder="Tarea ${i + 1}" aria-label="Tarea ${i + 1}" style="min-height:76px;font-size:clamp(22px,6.4vw,30px);font-weight:800;${x.d ? 'text-decoration:line-through;opacity:.55' : ''}"><button class="v4-btn ${x.d ? '' : 'ghost'}" data-td="${i}" type="button" style="min-height:76px;font-size:34px" aria-label="Marcar tarea ${i + 1}">${x.d ? '✓' : '○'}</button></div>`).join('');
  $('t-list').querySelectorAll('[data-ti]').forEach((e) => { e.onchange = () => { const T2 = getT(); T2.items[e.dataset.ti].t = e.value.trim(); S('tareas', T2); hRender(); }; });
  $('t-list').querySelectorAll('[data-td]').forEach((b) => { b.onclick = () => { const T2 = getT(), it = T2.items[b.dataset.td]; if (!it.t) return J.toast('Escriba primero la tarea.', 'warn'); it.d = it.d ? 0 : 1; S('tareas', T2); tRender(); if (T2.items.every((z) => z.d)) { J.speak('Las 3 tareas están listas. Misión cumplida.'); J.toast('<strong>3 De 3 tareas</strong><br>Misión cumplida.', 'money'); } }; });
}

/* ---------- Temporizadores ---------- */
const TM = {};
function timer(key, secs, clk, onEnd) { clearInterval(TM[key]); const end = Date.now() + secs * 1000; const tick = () => { const l = Math.max(0, Math.ceil((end - Date.now()) / 1000)); $(clk).textContent = mm(l); if (l <= 0) { clearInterval(TM[key]); onEnd(); } }; tick(); TM[key] = setInterval(tick, 500); }
const fo = () => { const f = L('foco', null); return f && f.day === dk() ? f : { day: dk(), n: 0 }; };
function fRender() { $('f-info').textContent = `Sesiones de enfoque hoy: ${fo().n}. Sin celular, sin chats.`; }
$('f-go').onclick = () => { J.speak('Enfoque de 25 minutos. Una sola tarea. Empiece.'); timer('f', 1500, 'f-clock', () => { const f = fo(); f.n++; S('foco', f); fRender(); J.speak('Enfoque completo. Descanse 5 minutos.'); J.toast('<strong>Enfoque completo</strong><br>Descanse 5 minutos.', 'money'); notify('Enfoque completo. Descanse 5 minutos.'); }); };
$('f-stop').onclick = () => { clearInterval(TM.f); $('f-clock').textContent = '25:00'; };
$('c5-go').onclick = () => { $('c5-info').textContent = 'Solo 5 minutos. Empiece ya.'; J.speak('Solo cinco minutos. Empiece ahora.'); timer('c5', 300, 'c5-clock', () => { $('c5-info').textContent = 'Ya empezó. Siga con ENFOQUE 25 MIN.'; J.speak('Cinco minutos cumplidos. Lo difícil ya pasó. Siga.'); J.toast('<strong>5 Minutos listos</strong><br>Siga con el enfoque de 25.', 'money'); }); };
$('r2-go').onclick = () => { J.speak('Dos minutos. Hágalo ya.'); timer('r2', 120, 'r2-clock', () => { J.speak('Tiempo. ¿La terminó? Si no, hágala más pequeña.'); J.toast('<strong>2 Minutos</strong><br>¿Terminó? Si no, divídala.', 'money'); }); };

/* ---------- Detector de excusas ---------- */
const EX = [
  [/no tengo tiempo|sin tiempo|no me da el tiempo/, 'Todos tienen 24 horas. No es falta de tiempo, es prioridad.', 'Dele solo 5 minutos ahora.'],
  [/cansad|agotad|sin energia|sueno|flojera/, 'El cansancio baja cuando empieza a moverse. Párese y tome agua.', 'Haga 5 minutos y decida después.', /\b(estoy|ando|toy|me siento)\s+(muy |bien |bastante |super |tan |re |demasiado |un poco )?(cansad|agotad)[oa]s?\b(?! de\b)|\bsin energia\b|\b(tengo|me da|me esta dando) (mucho |bastante )?(sueno|flojera)\b/],
  [/manana lo|despues lo|luego lo|mas tarde|lo dejo para/, 'Mañana será igual que hoy. Lo que se pospone casi nunca se hace.', 'Haga ahora el primer paso de 2 minutos.'],
  [/no se (por donde|como|que) (empezar|hacer)|no se empezar/, 'No empiece por todo. Empiece por el paso más pequeño.', 'Escriba el primer paso y hágalo en 2 minutos.'],
  [/miedo|verguenza|me da pena|y si me dicen que no/, 'El miedo baja actuando. Un no no le cuesta nada.', 'Envíe ahora el mensaje más corto posible.', /\b(tengo|siento|me da|me dio|me esta dando) (mucho |bastante |un poco de )?(miedo|verguenza|pena)\b|\by si me dicen que no\b/],
  [/no hay clientes|nadie compra|no hay ventas/, 'Los clientes no aparecen solos: búsquelos, Señor.', 'Escriba ahora a 5 negocios por WhatsApp.'],
  [/no tengo (plata|dinero)|sin plata|no hay plata/, 'Prospectar por WhatsApp no cuesta nada.', 'Escriba a 3 negocios ahora, es gratis.'],
  [/ya es tarde|es muy tarde/, 'Todavía quedan horas. 25 minutos bastan para avanzar.', 'Active ENFOQUE 25 MIN.'],
];
function excuse(raw, quiet) {
  const strict = !!quiet; // quiet = viene de la barra de comandos: solo frases personales y nunca preguntas
  if (strict && J.isQuestion(raw)) return false;
  const q = String(raw || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), m = EX.find((e) => (strict && e[3] ? e[3] : e[0]).test(q));
  if (!m) return false;
  const t = `${m[1]} ${m[2]}`; $('x-out').innerHTML = `<strong style="color:var(--g1)">Excusa detectada.</strong> ${esc(m[1])}<br><span class="v4-mu">${esc(m[2])}</span>`;
  J.speak(t, { rate: 1.02, pitch: 0.75 }); if (quiet) J.toast('<strong>Excusa detectada</strong><br>' + esc(m[1] + ' ' + m[2]), 'warn'); return true;
}
$('x-go').onclick = () => { const v = $('x-in').value; if (!v.trim()) return; if (!excuse(v)) { $('x-out').textContent = '¿Es una excusa o un obstáculo real? Si es real, escriba el primer paso. Si es excusa, haga 5 minutos.'; J.speak($('x-out').textContent); } };
$('x-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('x-go').click(); });
$('x-mic').onclick = (e) => J.dictate((t) => { $('x-in').value = t; $('x-go').click(); }, e.currentTarget);

/* ---------- Recuérdame ---------- */
let rem = L('rem', []);
function parseRem(raw) {
  let s = String(raw || '').replace(/^\s*(jarvis[, ]*)?/i, ''); if (!/recu[eé]rd[ae]me/i.test(s)) return null;
  s = s.replace(/.*?recu[eé]rd[ae]me/i, '').trim(); const now = new Date(); let at = new Date(now), tomorrow = /ma[nñ]ana/i.test(s), timeSet = false, m;
  if ((m = s.match(/en (\d+) (minutos?|horas?)/i))) { at = new Date(now.getTime() + Number(m[1]) * (/hora/i.test(m[2]) ? 3600000 : 60000)); timeSet = true; s = s.replace(m[0], ''); }
  else if ((m = s.match(/a las? (\d{1,2})(?::(\d{2}))?\s*(am|pm|de la ma[nñ]ana|de la tarde|de la noche)?/i))) {
    let h = Number(m[1]); const pm = /pm|tarde|noche/i.test(m[3] || ''); if (pm && h < 12) h += 12; if (/am|ma[nñ]ana/i.test(m[3] || '') && h === 12) h = 0;
    at.setHours(h, Number(m[2] || 0), 0, 0); timeSet = true; s = s.replace(m[0], '');
    if (tomorrow) at.setDate(at.getDate() + 1); else if (at <= now) at.setDate(at.getDate() + 1);
  } else { at.setHours(8, 0, 0, 0); at.setDate(at.getDate() + 1); }
  if (timeSet && !m[0].startsWith('a la') && tomorrow && at.getDate() === now.getDate()) at.setDate(at.getDate() + 1);
  s = s.replace(/\b(ma[nñ]ana|hoy)\b/gi, '').replace(/^[\s,:]*(que|de)\s+/i, '').replace(/\s+/g, ' ').trim();
  return s ? { id: Date.now(), at: at.getTime(), t: s } : null;
}
function addRem(raw) { const r = parseRem(raw); if (!r) return false; rem.push(r); S('rem', rem); eRender(); const w = new Date(r.at); J.speak(`Listo. Le recuerdo ${r.t}, el ${w.getDate()}/${w.getMonth() + 1} a las ${w.getHours()}:${p2(w.getMinutes())}.`); J.toast(`<strong>Recordatorio</strong><br>${esc(r.t)}<br>${w.toLocaleString('es-NI')}`, 'money'); return true; }
function eRender() {
  const list = rem.slice().sort((a, b) => a.at - b.at);
  $('e-list').innerHTML = list.map((r) => `<div class="v4-li"><span>${esc(r.t)}<br><small class="v4-mu">${new Date(r.at).toLocaleString('es-NI')}${r.f ? ' · avisado' : ''}</small></span><button data-r="${r.id}" aria-label="Borrar">✕</button></div>`).join('') || '<div class="v4-mu">Sin recordatorios.</div>';
  $('e-list').querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { rem = rem.filter((r) => String(r.id) !== b.dataset.r); S('rem', rem); eRender(); }; });
}
function checkRem() { let ch = false; rem.forEach((r) => { if (!r.f && r.at <= Date.now()) { r.f = 1; ch = true; J.speak(`Le recuerdo: ${r.t}.`); J.toast(`<strong>Recordatorio</strong><br>${esc(r.t)}`, 'warn'); notify(r.t); } }); if (ch) { S('rem', rem); eRender(); } }
$('e-add').onclick = () => { if (window.JARVIS_SUS && !window.JARVIS_SUS.puede('recordatorios')) { $('e-in').value = ''; $('e-in').placeholder = 'Su plan no incluye recordatorios'; return; } const v = $('e-in').value; if (addRem(/recu[eé]rd/i.test(v) ? v : 'recuérdame ' + v)) $('e-in').value = ''; else J.toast('Escriba qué recordar. Ej: mañana a las 8 llamar a Pedro.', 'warn'); };
$('e-mic').onclick = (e) => J.dictate((t) => { $('e-in').value = t; $('e-add').click(); }, e.currentTarget);

/* ---------- MI DÍA: voz a las 6, 9, 12, 18 y 21 ---------- */
const cobros = () => { try { return (JSON.parse(localStorage.getItem('jarvis_memory_v1')) || []).filter((m) => !m.done).length; } catch (_) { return 0; } };
const dineroHoy = () => Number(hud().dineroHoy) || 0;
const SL = [
  [6, 'Buenos días', () => { const t = getT().items.filter((x) => x.t).map((x, i) => `${i + 1}, ${x.t}`); return `Buenos días. ` + (t.length ? `Sus 3 tareas son: ${t.join('. ')}.` : 'Todavía no definió sus 3 tareas. Defínalas ahora.'); }],
  [9, 'Libre', () => 'Son las nueve. Escriba ya a sus 5 clientes.'],
  [12, 'Resumen de medio día', () => { const d = getT().items.filter((x) => x.d).length, u = dineroHoy(); return `Resumen de medio día. Lleva ${d} de 3 tareas` + (u > 0 ? ` y ${money(u)} ganados hoy. ` : '. Todavía no registra ventas hoy. ') + (d < 3 ? 'Todavía puede cumplir.' : 'Va muy bien.'); }],
  [18, 'Cierre del día', () => { const u = dineroHoy(); if (u <= 0) return 'Cierre del día. Hoy no registró ingresos, así que no hay nada que repartir. Mañana empiece temprano.'; return `Cierre del día. De ${money(u)}: guarde 40% para invertir, ${money(u * 0.4)}. 30% para vivir, ${money(u * 0.3)}. 30% para anuncios, ${money(u * 0.3)}.`; }],
  [21, '3 cosas buenas', () => 'Dígame 3 cosas buenas que hizo hoy. Anótelas ahora.'],
];
let dia = L('dia', { day: dk(), off: false, fired: {}, seen: {} });
if (dia.day !== dk()) dia = { day: dk(), off: dia.off, fired: {}, seen: {} };
dia.fired = dia.fired || {}; dia.seen = dia.seen || {}; Object.keys(dia.fired).forEach((k) => { dia.seen[k] = 1; });
// seen = el aviso ya se mostró en pantalla · fired = Jarvis de verdad lo dijo con voz
let pendingSlot = null; const hinted = {};
const slotState = (h) => (dia.fired[h] ? 'Ya avisado hoy' : dia.seen[h] ? 'Mostrado · falta la voz (toque ESCUCHAR)' : 'Pendiente');
function dRender() {
  $('d-slots').innerHTML = SL.map((s) => `<div class="v4-li"><span><b style="font-family:Orbitron">${s[0] > 12 ? s[0] - 12 : s[0]} ${s[0] >= 12 ? 'PM' : 'AM'}</b> · ${s[1]}<br><small class="v4-mu">${slotState(s[0])}</small></span><button data-sl="${s[0]}" style="width:auto;padding:0 12px;font-size:14px" aria-label="Escuchar ${s[1]}">Escuchar</button></div>`).join('');
  $('d-slots').querySelectorAll('[data-sl]').forEach((b) => { b.onclick = () => fire(Number(b.dataset.sl), true); });
  $('d-toggle').textContent = dia.off ? 'Avisos off' : 'Avisos on';
  const g = L('buenas', null); if (g && g.day === dk()) g.v.forEach((v, i) => { $('d-g' + (i + 1)).value = v; });
}
function hintTap(h) { if (hinted[h]) return; hinted[h] = 1; J.toast('<strong>Toque la pantalla</strong><br>El navegador no dejó hablar a Jarvis todavía. Toque cualquier botón y se lo dice.', 'warn'); }
function speakSlot(h, t) {
  J.speak(t, {
    onstart: () => { dia.fired[h] = 1; dia.seen[h] = 1; S('dia', dia); if (pendingSlot && pendingSlot.h === h) pendingSlot = null; dRender(); },
    onfail: (why) => {
      if (why === 'off' || why === 'unsupported') { dia.fired[h] = 1; S('dia', dia); dRender(); return; } // la voz está apagada a propósito o no existe: no insistir
      pendingSlot = { h, t }; hintTap(h); dRender();
    },
  });
}
function flushPending() {
  if (!pendingSlot) return; const p = pendingSlot;
  if (dia.fired[p.h] || new Date().getHours() !== p.h) { pendingSlot = null; dRender(); return; }
  if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) return;
  pendingSlot = null; speakSlot(p.h, p.t);
}
['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => addEventListener(ev, () => { if (pendingSlot) setTimeout(flushPending, 300); }, { capture: true, passive: true }));
function fire(h, manual) {
  const s = SL.find((x) => x[0] === h); if (!s) return; const t = s[2]();
  if (manual) {
    J.speak(t, { onfail: (why) => J.toast('<strong>La voz no sonó</strong><br>' + (why === 'off' ? 'AUDIO está apagado arriba.' : 'Revisa el volumen y el modo silencio del celular.'), 'warn') });
    J.toast(`<strong>${esc(s[1].toUpperCase())}</strong><br>${esc(t)}`, 'money'); notify(t); dRender();
  } else {
    dia.seen[h] = 1; S('dia', dia);
    J.toast(`<strong>${esc(s[1].toUpperCase())}</strong><br>${esc(t)}`, 'money'); notify(t);
    if (J.activated()) speakSlot(h, t); else { pendingSlot = { h, t }; hintTap(h); }
    dRender();
  }
  if (h === 21) { const c = $('mod-buenas'); if (c && pane.classList.contains('active')) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}
function tickDia() { if (dia.day !== dk()) { dia = { day: dk(), off: dia.off, fired: {}, seen: {} }; pendingSlot = null; dRender(); } if (dia.off) return; const n = new Date(), h = n.getHours(); SL.forEach((s) => { if (h === s[0] && !dia.seen[s[0]]) fire(s[0], false); }); }
$('d-toggle').onclick = () => { dia.off = !dia.off; S('dia', dia); dRender(); if (!dia.off && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {}); };
$('d-test').onclick = () => {
  J.speak('Prueba de voz. Si me escucha, los avisos funcionarán.', {
    onstart: () => J.toast('<strong>Voz OK</strong><br>Jarvis sí puede hablar en este dispositivo.', 'money'),
    onfail: (why) => J.toast('<strong>La voz no sonó</strong><br>' + (why === 'off' ? 'AUDIO está apagado arriba (AUDIO OFF).' : why === 'unsupported' ? 'Este navegador no tiene voz.' : 'Sube el volumen, quita el modo silencio y revise que el celular tenga una voz en español instalada.'), 'warn'),
  });
};
$('d-gsave').onclick = () => { const v = [1, 2, 3].map((i) => $('d-g' + i).value.trim()); if (v.some((x) => !x)) return J.toast('Escriba las 3 cosas buenas.', 'warn'); S('buenas', { day: dk(), v }); J.speak('Excelente. Tres cosas buenas guardadas. Descanse.'); J.toast('<strong>3 Cosas buenas guardadas</strong><br>Buen trabajo hoy.', 'money'); };

/* ---------- Horario por bloques (editable) ---------- */
const BL0 = [[6, 'Ejercicio y 3 tareas'], [7, 'Desayuno y preparar el día'], [8, 'Libre'], [9, 'Libre'], [10, 'Libre'], [12, 'Almuerzo y resumen'], [13, 'Libre'], [15, 'Libre'], [17, 'Libre'], [18, 'Libre'], [19, 'Familia y mamá'], [20, 'Aprender y planear mañana'], [21, '3 cosas buenas y descanso']];
let BL = L('horario', null);
if (!Array.isArray(BL) || !BL.length) BL = BL0.map((b) => b.slice());
BL.forEach((b) => { if (/Prospectar|5 clientes|Demos y cierres|Trabajo en tiendas|Contenido y videos|Cobros y seg|40\/30\/30/.test(b[1])) b[1] = 'Libre'; });
let hEdit = false;
const hFmt = (h) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
function hSave() { S('horario', BL); }
function hRender() {
  if (hEdit) return; // mientras editas no se redibuja para no quitarte el cursor
  const h = new Date().getHours(); let cur = -1; BL.forEach((b, i) => { if (h >= b[0]) cur = i; });
  $('h-list').innerHTML = BL.map((b, i) => `<div class="v4-li" style="${i === cur && h < 22 ? 'border-color:#98fbff;box-shadow:0 0 14px #00f0ff;background:rgba(0,240,255,.16)' : ''}"><span><b style="font-family:Orbitron">${hFmt(b[0])}</b> · ${esc(b[1])}</span>${i === cur && h < 22 ? '<b>Ahora</b>' : ''}</div>`).join('');
}
function hEditDraw() {
  const opts = (sel) => { let o = ''; for (let h = 5; h <= 23; h++) o += `<option value="${h}"${h === sel ? ' selected' : ''}>${hFmt(h)}</option>`; return o; };
  $('h-list').innerHTML = BL.map((b, i) => `<div class="v4-li" style="gap:6px"><select class="v4-in" data-hh="${i}" style="min-height:52px;width:104px;flex:none" aria-label="Hora del bloque ${i + 1}">${opts(b[0])}</select><input class="v4-in" data-ht="${i}" value="${esc(b[1])}" style="min-height:52px" aria-label="Texto del bloque ${i + 1}"><button data-hx="${i}" type="button" aria-label="Borrar bloque ${i + 1}">✕</button></div>`).join('') + '<button class="v4-btn" id="h-add" type="button">Agregar bloque</button>';
  $('h-list').querySelectorAll('[data-hh]').forEach((e) => { e.onchange = () => { BL[Number(e.dataset.hh)][0] = Number(e.value); hSave(); }; });
  $('h-list').querySelectorAll('[data-ht]').forEach((e) => { e.onchange = () => { const b = BL[Number(e.dataset.ht)]; b[1] = e.value.trim() || b[1]; e.value = b[1]; hSave(); }; });
  $('h-list').querySelectorAll('[data-hx]').forEach((e) => { e.onclick = () => { BL.splice(Number(e.dataset.hx), 1); if (!BL.length) BL = BL0.map((b) => b.slice()); hSave(); hEditDraw(); }; });
  $('h-add').onclick = () => { const last = BL.length ? BL[BL.length - 1][0] : 6; BL.push([Math.min(23, last + 1), 'Nuevo bloque']); hSave(); hEditDraw(); };
}
$('h-edit').onclick = () => {
  hEdit = !hEdit;
  if (hEdit) { $('h-edit').textContent = 'LISTO'; hEditDraw(); }
  else { BL.sort((a, b) => a[0] - b[0]); hSave(); $('h-edit').textContent = 'Editar horario'; hRender(); }
};
$('h-reset').onclick = () => { if (!confirm('¿Restaurar el horario original de 6 AM a 9 PM?')) return; BL = BL0.map((b) => b.slice()); hSave(); hEdit = false; $('h-edit').textContent = 'Editar horario'; hRender(); };

/* ---------- Comandos por voz/texto desde cualquier ventana ---------- */
const old = J.handle; J.handle = (raw) => addRem(raw) || excuse(raw, true) || old(raw);

tRender(); fRender(); eRender(); dRender(); hRender(); checkRem(); tickDia();
setInterval(() => { checkRem(); tickDia(); hRender(); }, 20000);
})();
