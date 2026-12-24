/* Montos: «1,500», «1.500», «1 500» y «$ 1,500.00» son 1500. Devuelve null si no es un número mayor que 0. */
function montoCifras(texto) {
  const s = String(texto).replace(/c\$|\$|\s/gi, '');
  const m = s.match(/^(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*|\d+)(?:([.,])(\d{1,2}))?$/);
  if (!m || (m[2] && m[3] === m[2])) return null;
  const v = Number(m[1].replace(/[.,]/g, '') + (m[4] ? '.' + m[4] : ''));
  return v > 0 ? v : null;
}
/* Montos en letras («quince mil», «10 millones») y control de cifras exageradas. */
const NUMS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
const MULTS = { mil: 1e3, millon: 1e6, millones: 1e6, billon: 1e12, billones: 1e12 };
window.jvFrase = function (texto, desde = 0) {
  const toks = [...String(texto).matchAll(/us\$|c\$|\$|\d(?:[\d.,]*\d)?|\p{L}+/giu)].map((m) => ({ w: m[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), a: m.index, b: m.index + m[0].length }));
  const w = (i) => (toks[i] ? toks[i].w : ''), esNum = (i) => /^\d/.test(w(i)) || w(i) in NUMS || w(i) in MULTS;
  let i = toks.findIndex((t, j) => t.a >= desde && esNum(j) && (!/^(un|uno|una)$/.test(t.w) || w(j + 1) in MULTS));
  if (i < 0) return null;
  let ini = toks[i].a, total = 0, n = 0, j = i;
  for (; j < toks.length; j++) {
    const x = w(j);
    if (/^\d/.test(x)) n += montoCifras(x) || Number(x.replace(',', '.')) || 0;
    else if (x in NUMS) n += NUMS[x];
    else if (x === 'mil') n = (n || 1) * 1e3;
    else if (x in MULTS) { total += (n || 1) * MULTS[x]; n = 0; }
    else if (x === 'y' && w(j + 1) === 'medio' && w(j - 1) in MULTS) { total += MULTS[w(j - 1)] / 2; n = 0; j++; }
    else if (!(x === 'y' && esNum(j + 1))) break;
  }
  let fin = toks[j - 1].b, usd = false;
  if (['us$', '$', 'c$'].includes(w(i - 1))) { usd = w(i - 1) !== 'c$'; ini = toks[i - 1].a; }
  const k = w(j) === 'de' ? j + 1 : j;
  if (/^(dolar|dolares|usd)$/.test(w(k))) { usd = true; fin = toks[k].b; } else if (/^(cordoba|cordobas|pesos)$/.test(w(k))) fin = toks[k].b;
  return { v: total + n, usd, ini, fin };
};
window.limpiarMonto = function (texto) {
  const directo = montoCifras(texto); if (directo) return directo;
  const s = String(texto).trim(), f = /\p{L}/u.test(s) && window.jvFrase(s);
  return f && f.ini === 0 && f.fin === s.length && f.v > 0 ? f.v : null;
};
const ABSURDO = 'Señor, ese monto es absurdo';
const nivelMonto = (usd) => (usd >= 1e9 ? 2 : usd >= 1e7 - 0.01 ? 1 : 0);
const enDolares = (usd) => 'US$ ' + Math.round(usd).toLocaleString('en-US');
/* Para los formularios: devuelve la cifra y su moneda, o { error } si no se debe guardar. */
window.jvMontoForm = function (texto, tasa) {
  const v = window.limpiarMonto(texto); if (!v) return { error: '' };
  const cord = /c\$|c[oó]rdoba|peso/i.test(texto), usd = cord ? v / 36.5 : v, n = nivelMonto(usd); // la tasa solo sirve para avisar de cifras exageradas
  if (n === 2) return { error: ABSURDO };
  if (n === 1 && !window.confirm(`Señor, son ${enDolares(usd)}. ¿Confirma que desea guardarlo?`)) return { error: 'No lo guardé, Señor.' };
  return { nio: v, cord };  // v es la cifra tal como la escribió
};
// El ingreso guardado antes estaba en córdobas: se convierte a dólares una sola vez.
try { if (!localStorage.getItem('jarvis_usd')) { const i = Number(JSON.parse(localStorage.getItem('jarvis_ingreso'))); if (i > 0) localStorage.setItem('jarvis_ingreso', String(Math.round(i / 36.5 * 100) / 100)); localStorage.setItem('jarvis_usd', '1'); } } catch (_) {}
/* Error visible: borde rojo, texto debajo, vibración y desplazamiento al campo. */
window.jvError = function (campo, msg) {
  const p = campo.parentElement; p.querySelectorAll('.jv-err').forEach((e) => e.remove());
  p.querySelectorAll('.jv-mal').forEach((e) => e.classList.remove('jv-mal'));
  if (!msg) return;
  const e = document.createElement('div'); e.className = 'jv-err'; e.setAttribute('role', 'alert'); e.textContent = /Señor/.test(msg) ? msg : msg.replace(/\.?$/, ', Señor.');
  campo.classList.add('jv-mal'); campo.after(e); campo.scrollIntoView({ block: 'center' });
  if (navigator.vibrate) navigator.vibrate(50);
};
window.jvOk = function () {
  const d = document.createElement('div'); d.className = 'jv-ok'; d.setAttribute('role', 'status'); d.textContent = 'Guardado, Señor ✅';
  document.body.appendChild(d); if (navigator.vibrate) navigator.vibrate(30); setTimeout(() => d.remove(), 2000);
};
/* Confirmación antes de borrar. */
window.jvConfirm = function (si) {
  const o = document.createElement('div'); o.className = 'jv-conf';
  o.innerHTML = '<div role="alertdialog" aria-label="Confirmar borrado"><p>¿Borrar, Señor? Esta acción no se puede deshacer.</p><button type="button">Cancelar</button><button type="button" class="rojo">Borrar</button></div>';
  const [no, ok] = o.querySelectorAll('button'); no.onclick = () => o.remove(); ok.onclick = () => { o.remove(); si(); };
  document.body.appendChild(o);
};
/* «Guardado ✅» en cualquier botón de guardar o agregar, solo si de verdad se guardó algo. */
if (typeof document !== 'undefined') {
  let escrituras = 0; const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('jarvis')) escrituras++; return set.call(this, k, v); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || !/guardar|agregar|añadir|anotar|sumar|registrar|programar|ya lo hice|marcar/i.test(b.textContent)) return;
    const antes = escrituras;
    setTimeout(() => { if (escrituras > antes && !document.querySelector('.jv-ok,.jv-err')) window.jvOk(); }, 250);
  }, true);
  /* Teclas de código pegadas encima del teclado mientras se escribe. */
  const vv = window.visualViewport;
  const ubicar = () => {
    const a = document.activeElement, t = document.querySelector('.aca-teclas'); if (!t) return;
    const on = !!a && a.tagName === 'TEXTAREA' && !!a.closest('#aca');
    t.classList.toggle('flota', on);
    t.style.bottom = on && vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + 'px' : '';
  };
  ['focusin', 'focusout'].forEach((n) => document.addEventListener(n, () => setTimeout(ubicar, 50)));
  if (vv) ['resize', 'scroll'].forEach((n) => vv.addEventListener(n, ubicar));
}
