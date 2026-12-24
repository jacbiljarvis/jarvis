/* Ventana 4 · motor de datos y voz (JARVIS_V4) */
(() => {
'use strict';
const $ = (i) => document.getElementById(i), K = 'jarvis_v4_';
const L = (k, d) => { try { const v = JSON.parse(localStorage.getItem(K + k)); return v == null ? d : v; } catch (_) { return d; } };
const S = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (_) {} };
const hud = () => { try { return JSON.parse(localStorage.getItem('jarvis_hud_state_v1')) || {}; } catch (_) { return {}; } };
const rate = () => Number(hud().exchangeRate) || 36.5, p2 = (n) => String(n).padStart(2, '0');
const dk = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day0 = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const diffD = (a, b) => Math.round((day0(b) - day0(a)) / 864e5);
const mm = (s) => `${Math.floor(s / 60)}:${p2(Math.max(0, Math.floor(s % 60)))}`;
const usdTxt = (u) => `$${u.toFixed(2)}`;
const pane = $('vent-4'), reduce = true; // sin animaciones: ahorra batería
const lite = () => document.body.classList.contains('lite-mode');

function toast(h, kind) { const s = $('toast-stack'); if (!s) return; const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.innerHTML = window.conSenor ? window.conSenor(h) : h; t.onclick = () => t.remove(); s.appendChild(t); setTimeout(() => t.remove(), 7000); while (s.children.length > 3) s.firstChild.remove(); }
let gestured = false;
['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => addEventListener(ev, () => { gestured = true; }, { capture: true, passive: true }));
const activated = () => gestured || !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
// Devuelve true si logró encolar la voz. o.onstart se llama cuando de verdad empieza a sonar;
// o.onfail(motivo) cuando no sonó ('off', 'unsupported', 'not-allowed', 'timeout', ...).
function speak(text, o) {
  o = o || {};
  if (window.conSenor) text = window.conSenor(text);
  if (hud().sound === false) { if (o.onfail) o.onfail('off'); return false; }
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') { if (o.onfail) o.onfail('unsupported'); return false; }
  try {
    speechSynthesis.cancel(); const vs = speechSynthesis.getVoices() || [];
    const v = (window.JARVIS_CORE && window.JARVIS_CORE.voice()) || vs.find((x) => /^es[-_](ni|mx|us|419)/i.test(x.lang)) || vs.find((x) => /^es/i.test(x.lang));
    const u = new SpeechSynthesisUtterance(text); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-MX';
    u.rate = o.rate || (window.JARVIS_CORE ? window.JARVIS_CORE.rate() : 0.95); u.pitch = o.pitch || (window.JARVIS_CORE ? window.JARVIS_CORE.pitch() : 0.85); u.volume = 1;
    let started = false, failed = false;
    const fail = (why) => { if (started || failed) return; failed = true; if (o.onfail) o.onfail(why); };
    u.onstart = () => { started = true; if (o.onstart) o.onstart(); };
    u.onerror = (e) => { const why = e && e.error; if (why === 'canceled' || why === 'interrupted') { failed = true; return; } fail(why || 'error'); };
    speechSynthesis.speak(u);
    if (o.onstart || o.onfail) setTimeout(() => { if (!started) fail('timeout'); }, 4000);
    return true;
  } catch (_) { if (o.onfail) o.onfail('error'); return false; }
}
function dictate(cb, btn) {
  const R = null;
  if (!R) return toast('Su navegador no dicta por voz. Escriba el texto.', 'warn');
  try { const r = new R(); r.lang = 'es-NI'; btn.classList.add('on'); r.onresult = (e) => cb(e.results[0][0].transcript); r.onend = () => btn.classList.remove('on'); r.onerror = () => btn.classList.remove('on'); r.start(); } catch (_) {}
}
function press(e) { const b = e.target.closest && e.target.closest('.v4-btn'); if (b && window.gsap && !reduce && !lite()) gsap.fromTo(b, { scale: 0.95 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1,0.5)' }); }
pane.addEventListener('pointerdown', press);

/* ---------- Reto 30 días ---------- */
let reto = L('reto', null);
function retoIdx() { return reto ? diffD(reto.start, dk()) + 1 : 1; }
function markToday() {
  if (!reto) reto = { start: dk(), done: {} };
  if (retoIdx() > 30) { toast('<strong>Reto de 30 días completo</strong><br>Toque REINICIAR para empezar otra vuelta.', 'money'); return; }
  reto.done[dk()] = 1; S('reto', reto); renderReto();
}
function renderReto() {
  if (!reto) { reto = { start: dk(), done: {} }; S('reto', reto); }
  const idx = retoIdx(); let n = 0, h = '';
  for (let i = 1; i <= 30; i++) {
    const d = new Date(day0(reto.start) + (i - 1) * 864e5), k = dk(d), ok = reto.done[k];
    if (ok) n++;
    h += `<div class="v4-d ${ok ? 'ok' : i === idx ? 'now' : i < idx ? 'miss' : ''}">${i}</div>`;
  }
  $('c-grid').innerHTML = h;
  const fin = idx > 30;
  $('c-day').textContent = fin ? 'Reto completo' : `DÍA ${idx}/30`;
  $('c-status').textContent = reto.done[dk()] ? 'Hoy ya cumplió.' : 'Hoy falta su ejercicio de 10 minutos.';
  $('c-info').textContent = `${n} de 30 días cumplidos.` + (fin ? ' Reinicia para otra vuelta.' : '');
}
$('c-mark').onclick = markToday;
$('c-reset').onclick = () => { if (confirm('¿Reiniciar el reto de 30 días desde hoy?')) { reto = { start: dk(), done: {} }; S('reto', reto); renderReto(); } };

/* ---------- Ejercicio 10 min ---------- */
const STEPS = ['20 Sentadillas', '10 Flexiones', '30 Segundos de plancha'];
let W = null;
function wRender() {
  if (!W) return;
  const left = Math.max(0, W.end - Date.now()) / 1000; $('w-clock').textContent = mm(left);
  let t = `Ronda ${W.round} · ${STEPS[W.step]}`;
  if (W.step === 2) { const pl = Math.ceil(Math.max(0, W.plank - Date.now()) / 1000); t += ` · ${pl}s`; if (pl <= 0) wNext(); }
  $('w-step').textContent = t; if (left <= 0) wFinish();
}
function wNext() {
  W.step = (W.step + 1) % 3; if (W.step === 0) { W.round++; W.full++; }
  if (W.step === 2) W.plank = Date.now() + 30000;
  speak(STEPS[W.step].toLowerCase()); wRender();
}
function wStart() { clearInterval(W && W.tm); W = { end: Date.now() + 600000, step: 0, round: 1, full: 0, plank: 0 }; W.tm = setInterval(wRender, 250); speak('Empezamos. Veinte sentadillas.'); wRender(); pane.querySelector('#mod-ejercicio').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
function wFinish() {
  if (!W) return; clearInterval(W.tm); const ok = W.full >= 1; W = null; $('w-step').textContent = ok ? 'Ejercicio completo.' : 'Sesión terminada.';
  if (ok) { markToday(); speak('Ejercicio completo. Día cumplido.'); toast('<strong>Ejercicio completo</strong><br>Día marcado en su reto.', 'money'); sparks(); }
}
$('w-start').onclick = wStart; $('w-done').onclick = () => { if (!W) return wStart(); if (W.step !== 2) wNext(); };
$('w-stop').onclick = wFinish;

/* ---------- Agua cada hora ---------- */
let agua = L('agua', { on: false, n: {}, last: -1 });
// una sola vez: apaga el aviso de agua heredado (se puede volver a encender)
if (!localStorage.getItem('jarvis_agua_v2')) { agua.on = false; S('agua', agua); localStorage.setItem('jarvis_agua_v2', '1'); }
function aRender() { const n = agua.n[dk()] || 0; $('a-info').textContent = `Vasos hoy: ${n}. Aviso ${agua.on ? 'encendido' : 'apagado'}.`; $('a-toggle').textContent = agua.on ? 'Aviso on' : 'Aviso off'; }
function remind() {
  speak('Levántese y tome agua.'); toast('<strong>Levántese y tome agua</strong><br>Estírese un minuto.', 'money');
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification('J.A.R.V.I.S.', { body: 'Levántese y tome agua, Señor.' }); } catch (_) {}
}
setInterval(() => {
  const d = new Date(), h = d.getHours(), key = dk() + h;
  if (agua.on && d.getMinutes() === 0 && h >= 6 && h <= 22 && agua.last !== key) { agua.last = key; S('agua', agua); remind(); }
}, 20000);
$('a-drink').onclick = () => { agua.n[dk()] = (agua.n[dk()] || 0) + 1; S('agua', agua); aRender(); };
$('a-toggle').onclick = () => { agua.on = !agua.on; S('agua', agua); aRender(); window.dispatchEvent(new Event('jarvis-agenda')); if (agua.on && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {}); };

/* ---------- Calma en 5 min + "no tengo ganas" ---------- */
const CALM = {
  estres: { n: 'Respira', s: ['Siéntese derecho. Suelte los hombros.', 'Inhale 4 segundos por la nariz y exhale 6 por la boca.', 'Nombre en voz baja 3 cosas que puede ver ahora.', 'Escriba lo único que sí puede resolver hoy.', 'Una última respiración larga. Ya pasó lo peor.'] },
  triste: { n: 'Aquí estoy', s: ['Respire lento. No tiene que arreglar nada ahora.', 'Ponga nombre a lo que siente: está triste, y es válido.', 'Tome agua y apoye los pies en el piso.', 'Piense en una persona que lo quiere. Escríbale un mensaje corto.', 'Si esta tristeza dura varios días, hable con alguien de confianza o un profesional.'] },
  enojo: { n: 'Enfríe', s: ['No responda nada todavía. Apriete los puños 5 segundos y suelte.', 'Exhale largo, el doble de lo que inhala.', 'Camine un poco o échese agua fresca en la cara.', 'Pregúntese: ¿esto importará en una semana?', 'Decida con calma. Si es necesario, responda mañana.'] },
};
let ov = null;
function ovOpen(t, x, a, fa, cls) { $('o-t').textContent = t; $('o-x').textContent = x; $('o-a').textContent = a; $('o-a').onclick = fa; $('v4-ov').classList.add('open'); $('v4-ov').dataset.k = cls || ''; if (window.gsap && !reduce && !lite()) gsap.from('#v4-ov > *', { autoAlpha: 0, y: 20, stagger: 0.08, duration: 0.5 }); }
function ovClose() { clearInterval(ov); ov = null; $('v4-ov').classList.remove('open'); $('o-orb').className = 'v4-orb'; try { speechSynthesis.cancel(); } catch (_) {} }
$('o-b').onclick = ovClose;
function calm(type) {
  const c = CALM[type]; if (!c) return; let sec = 0; $('o-orb').style.display = '';
  ovOpen(c.n, c.s[0], 'Otra vez 5 min', () => { ovClose(); calm(type); }, 'calm'); speak(c.s[0], { rate: 0.85, pitch: 0.8 });
  clearInterval(ov);
  ov = setInterval(() => {
    sec++; const ph = sec % 10; $('o-orb').className = 'v4-orb ' + (ph < 4 ? 'in' : 'out');
    const i = Math.min(4, Math.floor(sec / 60)); if (sec % 60 === 0 && sec < 300) { $('o-x').textContent = c.s[i]; speak(c.s[i], { rate: 0.85, pitch: 0.8 }); }
    $('o-t').textContent = ph < 4 ? 'INHALE' : 'EXHALE'; if (sec >= 300) { clearInterval(ov); $('o-t').textContent = 'LISTO'; $('o-x').textContent = 'Cinco minutos cumplidos. ¿Se siente mejor?'; speak('Cinco minutos cumplidos.'); }
  }, 1000);
}
function fuerte() {
  $('o-orb').style.display = 'none';
  ovOpen('¡Levantate!', 'Va para millonario. Los millonarios no esperan ganas: se mueven. 20 sentadillas, ya.', '20 Sentadillas ya', () => { ovClose(); wStart(); }, 'strong');
  speak('Levántese. Va para millonario.', { rate: 1.08, pitch: 0.55 }); setTimeout(() => speak('¡Levántese ya!', { rate: 1.1, pitch: 0.5 }), 3200);
  if (window.gsap && !reduce && !lite()) gsap.fromTo('#o-t', { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' });
  try { navigator.vibrate && navigator.vibrate([200, 80, 200]); } catch (_) {}
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Preguntas y pedidos de información NUNCA deben activar la calma ni el detector: van a Gemini.
function isQuestion(raw) {
  const q = norm(raw).trim();
  return /[?¿]/.test(String(raw || '')) ||
    /^(que|como|cual|cuales|cuanto|cuantos|por que|porque|para que|cuando|donde|quien|dime|explica|explicame|define|hablame|cuentame|describe|resume|ensename|investiga|busca|escribe|haz|hazme|crea|genera|dame|ayudame|sabes|puedes)\b/.test(q) ||
    /\b(significa|que es|que son|que quiere decir)\b/.test(q);
}
const FEEL_LOOSE = [
  ['gana', /no tengo ganas|sin ganas|no quiero hacer nada|pereza/],
  ['estres', /estres|agobiad|ansios|nervios/],
  ['triste', /triste|tristeza|bajoneado|desanimad/],
  ['enojo', /enojad|enojo|molest|rabia|furios/],
];
const FEEL_STRICT = [
  ['gana', /\b(no tengo ganas|sin ganas|no quiero hacer nada|me da pereza|tengo pereza|que pereza)\b/],
  ['estres', /\b(estoy|ando|toy|me siento)\s+(muy |bien |bastante |super |tan |re |demasiado |un poco )?(estresad|agobiad|ansios|nervios)\w*|\b(tengo|siento) (mucho |bastante )?(estres|ansiedad|nervios)\b|\bme (estresa|agobia)\b/],
  ['triste', /\b(estoy|ando|toy|me siento)\s+(muy |bien |bastante |super |tan |re |demasiado |un poco )?(triste|bajoneado|desanimad|decaid)\w*|\btengo (mucha )?tristeza\b/],
  ['enojo', /\b(estoy|ando|toy|me siento)\s+(muy |bien |bastante |super |tan |re |demasiado |un poco )?(enojad|molest|furios|enfadad)\w*|\b(tengo|siento|me da) (mucha |mucho )?(rabia|coraje|ira)\b/],
];
// strict = viene de la barra de comandos: solo frases en primera persona ("estoy triste"), nunca la palabra suelta.
// Sin strict = el usuario escribió en el cuadro de "¿Cómo se siente?", ahí sí se acepta la palabra suelta.
function feel(raw, strict) {
  if (strict && isQuestion(raw)) return false;
  const q = norm(raw);
  const hit = (strict ? FEEL_STRICT : FEEL_LOOSE).find((f) => f[1].test(q));
  if (!hit) return false;
  if (hit[0] === 'gana') fuerte(); else calm(hit[0]);
  return true;
}
pane.querySelectorAll('[data-calm]').forEach((b) => { b.onclick = () => calm(b.dataset.calm); });
$('m-nogana').onclick = fuerte;
$('m-in').addEventListener('keydown', (e) => { if (e.key === 'Enter' && feel(e.target.value)) e.target.value = ''; });
$('m-mic').onclick = (e) => dictate((t) => { $('m-in').value = t; if (feel(t)) $('m-in').value = ''; }, e.currentTarget);
window.JARVIS_V4 = { handle: (raw) => feel(raw, true), speak, toast, dictate, isQuestion, activated };

/* ---------- Cumpleaños ---------- */
let bd = L('bd', []);
function bRender() {
  const now = new Date(), t0 = day0(dk()), list = bd.map((b) => { let n = new Date(now.getFullYear(), b.m - 1, b.d).getTime(); if (n < t0) n = new Date(now.getFullYear() + 1, b.m - 1, b.d).getTime(); return { ...b, left: Math.round((n - t0) / 864e5) }; }).sort((a, c) => a.left - c.left);
  $('b-list').innerHTML = list.map((b) => `<div class="v4-li"><span>${b.left === 0 ? '🎂 Hoy · ' : ''}${esc(b.n)} · ${p2(b.d)}/${p2(b.m)}<br><small class="v4-mu">${b.left === 0 ? '¡Felicítelo hoy!' : 'en ' + b.left + ' día(s)'}</small></span><span>${b.ph ? `<a class="v4-btn ghost" style="min-height:44px;width:auto;padding:0 10px" href="https://wa.me/${b.ph.replace(/\D/g, '')}?text=${encodeURIComponent('¡Feliz cumpleaños ' + b.n + '! Que Dios le bendiga.')}" target="_blank" rel="noopener">WA</a>` : ''}<button data-bd="${b.id}" aria-label="Borrar">✕</button></span></div>`).join('') || '<div class="v4-mu">Aún no hay cumpleaños guardados.</div>';
  $('b-list').querySelectorAll('[data-bd]').forEach((x) => { x.onclick = () => { bd = bd.filter((y) => String(y.id) !== x.dataset.bd); S('bd', bd); bRender(); }; });
  return list.filter((b) => b.left === 0);
}
$('b-add').onclick = () => { const n = $('b-n').value.trim(), d = $('b-d').value; if (!n || !d) return toast('Escriba el nombre y la fecha.', 'warn'); const [, m, dd] = d.split('-').map(Number); bd.push({ id: Date.now(), n, m, d: dd, ph: $('b-ph').value.trim() }); S('bd', bd); $('b-n').value = $('b-d').value = $('b-ph').value = ''; bRender(); };

/* ---------- Mamá ---------- */
let mom = L('mom', { ph: '', ev: 2, last: null });
function maRender() {
  $('ma-ph').value = mom.ph; $('ma-ev').value = String(mom.ev); const dd = mom.last ? diffD(mom.last, dk()) : null;
  $('ma-info').textContent = dd === null ? 'Aún no has marcado ninguna llamada.' : dd === 0 ? 'Hoy ya la llamó. Muy bien.' : `Última llamada hace ${dd} día(s).` + (dd >= mom.ev ? ' Toque para llamarla.' : '');
  $('ma-call').href = mom.ph ? 'tel:' + mom.ph.replace(/[^\d+]/g, '') : '#';
}
$('ma-ph').onchange = (e) => { mom.ph = e.target.value.trim(); S('mom', mom); maRender(); };
$('ma-ev').onchange = (e) => { mom.ev = Number(e.target.value); S('mom', mom); maRender(); };
$('ma-call').onclick = (e) => { if (!mom.ph) { e.preventDefault(); toast('Guarde primero su número.', 'warn'); } };
$('ma-done').onclick = () => { mom.last = dk(); S('mom', mom); maRender(); speak('Excelente. Su mamá se pone feliz.'); };

/* ---------- Dinero personal ---------- */
let gas = L('gas', []);
// una sola lista de gastos: el cerebro escribe aquí para que se vea en la ventana 4
function montoOk(usd) {
  if (!Number.isFinite(usd) || usd <= 0 || usd >= 1e6) return false;
  let ing = 0; const fx = 1; try { ing = Number(JSON.parse(localStorage.getItem('jarvis_ingreso'))) || Number(JSON.parse(localStorage.getItem('jarvis_ingreso_nio'))) / 36.5 || 0; } catch (_) {}
  if (ing ? usd * fx <= ing * 10 : usd <= 10000) return true;
  return window.confirm(ing ? 'Señor, ¿está seguro? Eso es más de 10 veces su ingreso.' : 'Señor, ¿está seguro? Es un monto muy grande.');
}
window.jvPlata = (usd, nio) => [usd > 0 || !(nio > 0) ? '$' + (Math.round((usd || 0) * 100) / 100).toLocaleString('en-US') : '', nio > 0 ? (Math.round(nio * 100) / 100).toLocaleString('en-US') + ' córdobas' : ''].filter(Boolean).join(' + ');
window.JARVIS_GASTOS = {
  list: () => gas.slice(),
  add: (g) => { if (!montoOk(g && (g.usd || g.nio / 36.5))) return false; gas.push(g); S('gas', gas); gRender(); return true; },
  update: (id, d) => { if (d && 'usd' in d && !montoOk(d.usd || d.nio / 36.5)) return false; const g = gas.find((y) => y.id === id); if (!g) return false; Object.assign(g, d); S('gas', gas); gRender(); return true; },
  remove: (id) => { gas = gas.filter((y) => y.id !== id); S('gas', gas); gRender(); return true; },
};
function gRender() {
  const t0 = day0(dk()), sum = (from, m) => gas.filter((g) => g.t >= from).reduce((a, g) => a + (g[m] || 0), 0);
  $('g-tot').innerHTML = [['HOY', t0], ['SEMANA', t0 - 6 * 864e5], ['MES', t0 - 29 * 864e5]].map(([l, f]) => `<div class="v4-li" style="flex-direction:column;align-items:flex-start"><span class="v4-mu">${l}</span><b style="font-size:15px">${window.jvPlata(sum(f, 'usd'), sum(f, 'nio'))}</b></div>`).join('');
  $('g-list').innerHTML = gas.slice(-8).reverse().map((g) => `<div class="v4-li"><span>${esc(g.k)}<br><small class="v4-mu">${window.jvPlata(g.usd, g.nio)}</small></span><button data-g="${g.id}" aria-label="Borrar">✕</button></div>`).join('') || '<div class="v4-mu">Anota su primer gasto.</div>';
  $('g-list').querySelectorAll('[data-g]').forEach((x) => { x.onclick = () => { gas = gas.filter((y) => String(y.id) !== x.dataset.g); S('gas', gas); gRender(); }; });
}
$('g-add').onclick = () => { const a = Number($('g-a').value); if (!(a > 0)) return toast('Escriba cuánto gastó.', 'warn'); const usd = a; if (!montoOk(usd)) return toast('Señor, no guardé ese monto.', 'warn'); gas.push({ id: Date.now(), t: Date.now(), usd, k: $('g-k').value }); S('gas', gas); $('g-a').value = ''; gRender(); };

/* ---------- 1 cosa nueva ---------- */
const NEW = [
  ['La regla de los 2 minutos', 'Si una tarea toma menos de 2 minutos, hágala ya en vez de anotarla.', 'Haga ahora una tarea pequeña que tenga pendiente.'],
  ['Pregunta que cierra ventas', 'Pregunte «¿lo quiere con entrega hoy o mañana?» en vez de «¿lo quiere?».', 'Escriba su versión para su producto.'],
  ['Páguese primero', 'Al cobrar, aparte su ahorro antes de gastar en cualquier otra cosa.', 'Defina qué porcentaje apartará de cada cobro.'],
  ['Respiración 4-6', 'Inhalar 4 segundos y exhalar 6 baja las pulsaciones y calma el cuerpo.', 'Haga 5 respiraciones así ahora mismo.'],
  ['Regla del 80/20', 'Pocos clientes suelen traer la mayor parte de sus ingresos.', 'Anote qué 3 clientes le dejan más dinero.'],
  ['Seguimiento en 24 horas', 'Escribir al cliente al día siguiente de la demo sube mucho las probabilidades de cerrar.', 'Escriba un seguimiento a un cliente pendiente.'],
  ['Una frase en inglés', '«Let\'s get started» significa «empecemos».', 'Dígala en voz alta 3 veces y úsela hoy.'],
  ['Ley de Parkinson', 'El trabajo se expande hasta llenar el tiempo que le damos.', 'Ponga 25 minutos límite a su tarea más importante.'],
  ['Interés compuesto', 'Ahorrar poco cada mes y no tocarlo hace que el dinero crezca sobre sí mismo.', 'Calcule cuánto ahorraría en un año con 10 dólares por semana.'],
  ['Escucha activa', 'Repetir con sus palabras lo que dijo el cliente le hace sentir escuchado.', 'Hoy repita una frase de su cliente antes de responder.'],
  ['Agua y energía', 'Un cuerpo con poca agua se cansa antes y rinde menos.', 'Tome un vaso de agua ahora.'],
  ['Prueba social', 'Un testimonio real convence más que mil promesas.', 'Pida a un cliente contento un mensaje de recomendación.'],
  ['Precio ancla', 'Mostrar primero la opción cara hace que la intermedia parezca razonable.', 'Ordene sus planes del más caro al más barato.'],
  ['Revisión de 5 minutos', 'Cerrar el día revisando qué salió bien y qué mejorar acelera el aprendizaje.', 'Anote 1 logro y 1 mejora de hoy.'],
];
let nl = L('nueva', { done: {}, tm: null });
const nIdx = () => Math.floor(day0(dk()) / 864e5) % NEW.length;
function nRender() { const n = NEW[nIdx()]; $('n-t').textContent = n[0]; $('n-x').textContent = n[1]; $('n-a').textContent = 'Hágalo ahora: ' + n[2]; $('n-ok').textContent = nl.done[dk()] ? 'Aprendida ✓' : 'Ya la aprendí'; }
let nt = null;
$('n-go').onclick = () => { clearInterval(nt); let s = 120; $('n-clock').textContent = mm(s); nt = setInterval(() => { s--; $('n-clock').textContent = mm(s); if (s <= 0) { clearInterval(nt); speak('Dos minutos cumplidos.'); toast('<strong>2 Minutos listos</strong><br>Marque «ya la aprendí».', 'money'); } }, 1000); };
$('n-ok').onclick = () => { nl.done[dk()] = 1; S('nueva', nl); nRender(); toast(`<strong>Cosa nueva aprendida</strong><br>Lleva ${Object.keys(nl.done).length} día(s).`, 'money'); };

/* ---------- Ideas ---------- */
let ideas = L('ideas', []);
function iRender() {
  $('i-list').innerHTML = ideas.slice().sort((a, b) => (b.s || 0) - (a.s || 0) || b.id - a.id).map((i) => `<div class="v4-li"><span>${esc(i.t)}</span><span><button data-s="${i.id}" aria-label="Favorita">${i.s ? '★' : '☆'}</button><button data-x="${i.id}" aria-label="Borrar">✕</button></span></div>`).join('') || '<div class="v4-mu">Guarde aquí sus ideas antes de que se le olviden.</div>';
  $('i-list').querySelectorAll('[data-s]').forEach((x) => { x.onclick = () => { const i = ideas.find((y) => String(y.id) === x.dataset.s); i.s = i.s ? 0 : 1; S('ideas', ideas); iRender(); }; });
  $('i-list').querySelectorAll('[data-x]').forEach((x) => { x.onclick = () => { ideas = ideas.filter((y) => String(y.id) !== x.dataset.x); S('ideas', ideas); iRender(); }; });
}
$('i-add').onclick = () => { const t = $('i-in').value.trim(); if (!t) return; ideas.push({ id: Date.now(), t, s: 0 }); S('ideas', ideas); $('i-in').value = ''; iRender(); };
$('i-mic').onclick = (e) => dictate((t) => { $('i-in').value = t; }, e.currentTarget);

/* ---------- Premio por las 3 tareas (lee Herramientas */
let pr = L('premio', { text: 'Un helado', claimed: '' });
function tasksDone() { try { const s = JSON.parse(localStorage.getItem('jarvis_disc_tasks_v1')); return s && s.day === dk() && Array.isArray(s.done) ? s.done.filter(Boolean).length : 0; } catch (_) { return 0; } }
function prRender() {
  const n = tasksDone(), got = pr.claimed === dk(); $('p-n').textContent = `${n}/3`; $('p-in').value = document.activeElement === $('p-in') ? $('p-in').value : pr.text;
  $('p-info').textContent = got ? `Premio reclamado hoy: ${pr.text}. Disfrútelo.` : n >= 3 ? `¡Terminó sus 3 tareas! Su premio: ${pr.text}.` : `Termine sus 3 tareas para ganar: ${pr.text}.`;
  $('p-claim').disabled = n < 3 || got; $('p-claim').style.opacity = n < 3 || got ? 0.45 : 1;
}
$('p-in').onchange = (e) => { pr.text = e.target.value.trim() || 'Un helado'; S('premio', pr); prRender(); };
$('p-claim').onclick = () => { if (tasksDone() < 3 || pr.claimed === dk()) return; pr.claimed = dk(); S('premio', pr); prRender(); sparks(); speak(`Premio desbloqueado. ${pr.text}. Se lo ganó.`); };
$('p-go').onclick = () => { const t = document.querySelector('[data-vent-tab="2"]'); if (t) t.click(); setTimeout(() => { const c = $('mod-disciplina'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120); };
setInterval(() => { if (pane.classList.contains('active')) prRender(); }, 2000);

function sparks() {
  if (!window.gsap || reduce || lite()) return;
  for (let i = 0; i < 36; i++) { const e = document.createElement('div'); e.className = 'v4-spark'; document.body.appendChild(e); gsap.set(e, { x: innerWidth / 2, y: innerHeight / 2 }); gsap.to(e, { x: innerWidth / 2 + (Math.random() - 0.5) * innerWidth, y: innerHeight / 2 + (Math.random() - 0.7) * innerHeight * 0.8, autoAlpha: 0, duration: 1.4 + Math.random(), ease: 'power3.out', onComplete: () => e.remove() }); }
}

/* ---------- Diseño: GSAP + LENIS (CDN, solo al abrir Ventana 4) + fondo shader dorado ---------- */
let libs = null, lenis = null, raf = 0, gl = null, t0 = performance.now(), entered = false;
function loadLibs() {
  if (libs) return libs;
  // Se cargan solo al abrir la Ventana 4; los archivos viven en /js/vendor y el PWA los guarda para uso sin internet.
  const load = (src) => new Promise((res) => { const sc = document.createElement('script'); sc.src = src; sc.onload = () => res(); sc.onerror = () => res(); document.head.appendChild(sc); });
  libs = load('/js/vendor/gsap.min.js').then(() => load('/js/vendor/lenis.min.js'));
  return libs;
}
const FS = `precision mediump float;uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}
void main(){vec2 u=gl_FragCoord.xy/r.y*2.2;float k=t*.06;vec2 q=vec2(fb(u+k),fb(u+vec2(5.2,1.3)-k));vec2 w=vec2(fb(u+3.*q+vec2(1.7,9.2)+k),fb(u+3.*q+vec2(8.3,2.8)-k));float v=fb(u+3.5*w);
float m=smoothstep(.2,.95,v)*(.55+.45*sin(v*18.+t*.4));vec3 c=mix(vec3(0.,.012,.02),vec3(0.,.35,.54),m);c=mix(c,vec3(.3,.8,1.),pow(m,3.));c+=vec3(.7,.95,1.)*pow(max(0.,m-.82),2.)*3.;
gl_FragColor=vec4(c*.42,1.);}`;
function glInit() {
  const cv = $('v4-cv'); if (!cv) return null;
  const g = cv.getContext('webgl'); if (!g) return null;
  const mk = (ty, src) => { const s = g.createShader(ty); g.shaderSource(s, src); g.compileShader(s); return s; };
  const pg = g.createProgram(); g.attachShader(pg, mk(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}')); g.attachShader(pg, mk(g.FRAGMENT_SHADER, FS)); g.linkProgram(pg);
  if (!g.getProgramParameter(pg, g.LINK_STATUS)) return null;
  g.useProgram(pg); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const loc = g.getAttribLocation(pg, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  return { g, ur: g.getUniformLocation(pg, 'r'), ut: g.getUniformLocation(pg, 't'), cv };
}
function frame(now) {
  if (!document.body.classList.contains('v4-on')) { raf = 0; return; }
  const _sc = document.body.classList.contains('is-scrolling') || document.hidden || (now - (frame._l || 0) < 33);
  if (!_sc) frame._l = now;
  if (gl && !_sc) { const w = Math.max(2, Math.floor(innerWidth * 0.25)), h = Math.max(2, Math.floor(innerHeight * 0.25)); if (gl.cv.width !== w) { gl.cv.width = w; gl.cv.height = h; } gl.g.viewport(0, 0, w, h); gl.g.uniform2f(gl.ur, w, h); gl.g.uniform1f(gl.ut, (now - t0) / 1000); gl.g.drawArrays(gl.g.TRIANGLES, 0, 3); }
  if (lenis) lenis.raf(now);
  raf = (reduce || lite()) ? 0 : requestAnimationFrame(frame);
}
function enter() {
  document.body.classList.add('v4-on'); try { gl = gl || glInit(); } catch (_) { gl = null; }
  if (!gl) $('v4-bg').style.background = 'radial-gradient(circle at 50% 20%,#06303a,#000 70%)';
  bRender().forEach((b) => { speak(`Hoy cumple años ${b.n}. Felicítelo.`); toast(`<strong>🎂 HOY CUMPLE ${esc(b.n)}</strong>`, 'money'); });
  maRender(); prRender();
  loadLibs().then(() => {
    if (!document.body.classList.contains('v4-on')) return;
    if (window.gsap && !entered && !reduce && !lite()) { entered = true; gsap.from('#vent-4 .v4-card', { autoAlpha: 0, y: 26, duration: 0.8, stagger: 0.06, ease: 'power3.out' }); gsap.from('#vent-4 .v4-head', { autoAlpha: 0, x: -24, duration: 0.8, ease: 'power3.out' }); }
    if (!raf) raf = requestAnimationFrame(frame);
  });
  if (!raf) raf = requestAnimationFrame(frame);
}
function leave() { document.body.classList.remove('v4-on'); if (lenis) { try { lenis.destroy(); } catch (_) {} lenis = null; document.documentElement.classList.remove('lenis', 'lenis-smooth'); } }
new MutationObserver(() => (pane.classList.contains('active') ? enter() : leave())).observe(pane, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('visibilitychange', () => { if (!document.hidden && pane.classList.contains('active') && !raf) raf = requestAnimationFrame(frame); });

renderReto(); aRender(); bRender(); maRender(); gRender(); nRender(); iRender(); prRender();
$('g-c').value = 'USD';
if (pane.classList.contains('active')) enter();
})();
