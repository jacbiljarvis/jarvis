/* Pantalla principal: dinero real, anotar, reto de 30 días y menú claro. */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i);
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p2 = (n) => String(n).padStart(2, '0');
  const dk = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const C = () => window.JARVIS_CEREBRO;
  const tocar = (id) => { const e = $(id); if (e) e.click(); };

  // La escucha continua se quitó: si quedó un servicio de una versión anterior, se detiene.
  const P = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.JarvisListener;
  setTimeout(() => { const p = P(); if (p && p.stop) Promise.resolve(p.stop()).catch(() => {}); }, 3000);

  /* ---------- reto ---------- */
  function reto() {
    const r = leer('jarvis_v4_reto', null);
    if (!r) return { dia: 1, hechos: 0, hoy: false, fin: false, done: {}, start: dk() };
    const d0 = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
    const dia = Math.round((d0(dk()) - d0(r.start)) / 864e5) + 1;
    return { dia: Math.min(30, dia), hechos: Object.keys(r.done || {}).length, hoy: !!(r.done || {})[dk()], fin: dia > 30, done: r.done || {}, start: r.start };
  }
  const horaReto = () => localStorage.getItem('jarvis_reto_hora') || '18:00';
  const textoReto = (r) => (r.fin ? `Terminó la vuelta: ${r.hechos} de 30 días cumplidos.` : r.hoy ? `Hoy ya cumplió. Lleva ${r.hechos} de 30.` : `Hoy falta: 10 minutos de ejercicio. Lleva ${r.hechos} de 30.`);

  /* ---------- pantalla ---------- */
  const vent1 = $('vent-1');
  const inicio = document.createElement('div'); inicio.id = 'inicio';
  inicio.innerHTML = `<h1>Mi dinero</h1>
    <div class="in-card" id="in-aviso" hidden></div>
    <div class="in-card" style="display:none"><h3>Cobré este mes</h3><strong id="in-cob">$0</strong><small id="in-cob-s"></small><ul id="in-cob-l"></ul><button class="in-btn chico" id="in-undo" type="button" hidden>Borrar última venta</button></div>
    <div class="in-card" style="display:none"><h3>Me deben</h3><strong id="in-deb">$0</strong><small id="in-deb-s"></small></div>
    <div class="in-card"><h3>Me falta para mi meta</h3><strong id="in-meta">—</strong><small id="in-meta-s"></small></div>
    <div class="in-card"><h3>Gasté hoy</h3><strong id="in-gas">$0</strong><small id="in-gas-s"></small><ul id="in-gas-l"></ul></div>
    <div class="in-card"><button class="in-btn chico" id="in-ed-ver" type="button" aria-expanded="false">Corregir o borrar gastos y deudas</button><div id="in-ed" hidden></div></div>
    <div class="in-card"><h3>Agregar gasto o deuda</h3>
      <div class="in-tipos"><button type="button" data-tipo="gasto" aria-pressed="true">Gasto</button><button type="button" data-tipo="deuda" aria-pressed="false">Deuda</button><button type="button" data-tipo="cobro" style="display:none" aria-pressed="false">Me deben</button></div>
      <div><input class="in-input" id="in-desc" placeholder="Ej: Almuerzo, Pasaje, Cuaderno" aria-label="Descripción o nombre"></div>
      <div><input class="in-input" id="in-monto" inputmode="text" placeholder="Ej: 15" aria-label="Monto en dólares"></div>
      <button class="in-btn fuerte" id="in-add" type="button">Guardar gasto</button></div>
    <div class="in-card"><h3>Ahorro o meta</h3><div class="in-chips" id="in-chips"></div><input class="in-input" id="in-txt" placeholder="gasté 250 en comida" autocomplete="off" aria-label="Qué quiere anotar"><div style="height:10px"></div><button class="in-btn fuerte" id="in-ok" type="button" style="width:100%">Guardar</button><div id="in-resp" role="status" aria-live="polite"></div></div>
    <div class="in-grid">
      
      <button class="in-btn" data-ir="ag-btn" type="button">Agenda</button><button class="in-btn" data-ir="lv-parte-btn" type="button">Parte del día</button>
      
    </div>`;
  vent1.appendChild(inicio);
  ['lv-resumen', 'lv-bk'].forEach((id) => { const e = $(id); if (e) inicio.appendChild(e); });

  [['Ahorré', 'ahorré '], ['Mi meta', 'mi meta es juntar ']].forEach(([t, v]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'in-btn chico'; b.textContent = t;
    b.onclick = () => { const i = $('in-txt'); i.value = v; i.focus(); }; $('in-chips').appendChild(b);
  });
  function anotar() {
    const i = $('in-txt'), v = i.value.trim(); if (!v) return;
    const r = C() && C().command(v);
    $('in-resp').textContent = r ? r.say : 'No entendí. Pruebe: «gasté 250 en comida», «cobré 500 de Ana», «Pedro me debe 300».';
    if (r) i.value = '';
    pintar();
  }
  $('in-ok').onclick = anotar;
  $('in-txt').addEventListener('keydown', (e) => { if (e.key === 'Enter') anotar(); });
  inicio.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => tocar(b.dataset.ir); });
    const irReto = () => { const t = document.querySelector('[data-vent-tab="4"]'); if (t) t.click(); window.scrollTo(0, 0); };
  let tipo = 'gasto';
  inicio.querySelectorAll('[data-tipo]').forEach((b) => { b.onclick = () => {
    tipo = b.dataset.tipo; inicio.querySelectorAll('[data-tipo]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('in-add').textContent = 'Guardar ' + tipo;
  }; });
  $('in-add').onclick = () => {
    const d = $('in-desc'), m = $('in-monto'), k = d.value.trim(), tc = 1;
    let v = window.limpiarMonto(m.value);
    window.jvError(d, ''); window.jvError(m, '');
    if (!k) return window.jvError(d, tipo === 'gasto' ? 'Escriba en qué gastó. Ej: Almuerzo' : 'Falta la descripción');
    if (!v) return window.jvError(m, m.value.trim() ? 'El monto tiene que ser un número mayor que 0. Ej: 1500' : 'Falta el monto');
    const r = window.jvMontoForm(m.value, tc);
    if (r.error !== undefined) return window.jvError(m, r.error);
    v = r.nio;
    const t = Date.now(), usd = r.cord ? 0 : v, nio = r.cord ? v : 0;
    let ok = false;
    try {
      if (tipo === 'gasto') ok = window.JARVIS_GASTOS.add({ id: t, t, usd, nio, k });
      else if (tipo === 'cobro') ok = C().cobros.add(k, usd, nio);
      else { localStorage.setItem('jarvis_debo_v1', JSON.stringify(leer('jarvis_debo_v1', []).concat({ id: t, t, usd, nio, k }))); ok = true; }
    } catch (_) { ok = false; }
    if (!ok) return window.jvError(m, 'No pude guardar. Revise el monto.');
    d.value = m.value = ''; window.jvOk(); pintar(); if (!$('in-ed').hidden) editor();
  };
  let armado = 0;
  $('in-undo').onclick = () => {
    if (Date.now() - armado > 5000) { armado = Date.now(); $('in-undo').textContent = 'Toque otra vez para borrarla'; return; }
    armado = 0; if (window.JARVIS_HOST && window.JARVIS_HOST.undoSale) window.JARVIS_HOST.undoSale(); pintar();
  };

  /* ---------- reto en Salud y Reto ---------- */
  const card = document.createElement('div'); card.id = 'reto-card';
  card.innerHTML = `<h2>Reto de 30 días</h2><div class="reto-dia" id="rc-dia"></div>
    <div class="in-card"><small>Su reto: <b>10 minutos de ejercicio cada día, durante 30 días</b>.</small><small id="rc-est"></small></div>
    <button class="in-btn fuerte" id="rc-go" type="button">Empezar 10 minutos</button><button class="in-btn" id="rc-ok" type="button">Ya lo hice hoy</button>
    <div class="reto-dias" id="rc-grid"></div>
    <div class="in-card"><small>Verde: cumplido · Borde amarillo: hoy</small><small style="margin-top:8px">Recordarme a las</small><input class="in-input" id="rc-hora" type="time" aria-label="Hora del recordatorio del reto"></div>
    <button class="in-btn chico" id="rc-reset" type="button">Empezar el reto de nuevo</button>`;
  const v4 = $('vent-4'); v4.insertBefore(card, v4.firstChild);
  $('rc-go').onclick = () => tocar('w-start');
  $('rc-ok').onclick = () => { tocar('c-mark'); pintar(); };
  $('rc-reset').onclick = () => { tocar('c-reset'); pintar(); };
  $('rc-hora').value = horaReto();
  $('rc-hora').onchange = () => { if (/^\d\d:\d\d$/.test($('rc-hora').value)) { localStorage.setItem('jarvis_reto_hora', $('rc-hora').value); window.dispatchEvent(new Event('jarvis-agenda')); } };

  /* ---------- tarjetas que se abren al tocar ---------- */
  function plegar() {
    document.querySelectorAll('#vent-2 h3, #vent-4 article h3').forEach((h) => {
      const c = h.parentElement; if (c.classList.contains('plegable') || c.firstElementChild !== h) return;
      if (/gastos del día/i.test(h.textContent)) { c.classList.add('dup-gasto'); return; } // los gastos viven en Dinero
      c.classList.add('plegable'); h.tabIndex = 0; h.setAttribute('role', 'button');
      const abrir = () => h.setAttribute('aria-expanded', String(c.classList.toggle('abierta')));
      h.addEventListener('click', abrir); h.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrir(); });
    });
  }
  // gastos anotados en la lista antigua de «Vida»: se pasan una vez a la lista única
  (function migrar() {
    const v = leer('jv_vd_gas', []); if (!v.length || localStorage.getItem('jarvis_gas_migrado') || !window.JARVIS_GASTOS) return;
    const tasa = 1;
    v.forEach((g, i) => { if (g.m > 0) { const t = new Date(g.d + 'T12:00:00').getTime() || Date.now(); window.JARVIS_GASTOS.add({ id: t + i, t, usd: g.m / tasa, k: g.t || 'Gasto' }); } });
    localStorage.setItem('jarvis_gas_migrado', '1');
  })();

  /* ---------- barra inferior ---------- */
  const tabs = $('vent-tabs');
  const t4 = tabs.querySelector('[data-vent-tab="4"]'); if (t4) t4.textContent = 'RETO';
  [['tab-aprender', 'APRENDER', () => window.JARVIS_LARGAS.abrir()], ['tab-jarvis', 'JARVIS', () => window.JARVIS_CORE && window.JARVIS_CORE.open()]].forEach(([id, t, fn]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vent-tab'; b.id = id; b.textContent = t; b.onclick = fn; tabs.appendChild(b);
  });

  /* ---------- corregir y borrar ---------- */
  const tasa = () => 1;
  const cord = (usd) => Math.round(usd * 100) / 100;
  function editor() {
    const caja = $('in-ed');
    const nodo = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
    const boton = (txt, fn) => { const b = nodo('button', txt, 'in-btn chico'); b.type = 'button'; b.onclick = (ev) => { ev.stopPropagation(); fn(b); pintar(); }; return b; };
    const campo = (v, etiqueta, modo) => { const i = nodo('input', null, 'in-input'); i.value = v; i.setAttribute('aria-label', etiqueta); if (modo) i.inputMode = modo; return i; };
    function grupo(titulo, datos, nombre, borrar, cambiar) {
      caja.appendChild(nodo('h3', titulo));
      if (!datos.length) caja.appendChild(nodo('small', 'No hay nada anotado.'));
      datos.forEach((d) => {
        const fila = nodo('div', null, 'in-fila'), ver = () => {
          let armado = false;
          fila.replaceChildren(nodo('small', `${nombre(d)} · ${window.jvPlata(d.usd, d.nio)}`),
            boton('✏️', () => {
              const n = campo(nombre(d), 'Nombre o concepto'), previo = d.nio > 0 ? d.nio + ' córdobas' : String(cord(d.usd)), m = campo(previo, 'Monto', 'text'), aviso = nodo('small');
              fila.replaceChildren(n, m, boton('Guardar', () => {
                let v = window.limpiarMonto(m.value);
                window.jvError(n, ''); window.jvError(m, '');
                if (!n.value.trim()) return window.jvError(n, 'Falta la descripción');
                if (!v) return window.jvError(m, 'El monto tiene que ser un número mayor que 0. Ej: 1500');
                let usd = d.usd, nio = d.nio || 0;
                if (m.value !== previo) {
                  const r = window.jvMontoForm(m.value, tasa());
                  if (r.error !== undefined) return window.jvError(m, r.error);
                  usd = r.cord ? 0 : r.nio; nio = r.cord ? r.nio : 0;
                }
                if (!cambiar(d, n.value.trim(), usd, nio)) { aviso.textContent = 'No pude guardar.'; return; }
                window.jvOk();
                editor();
              }), boton('Cancelar', ver), aviso);
            }),
            boton('🗑️', () => window.jvConfirm(() => { borrar(d); editor(); pintar(); })));
          fila.querySelectorAll('button')[0].setAttribute('aria-label', 'Editar'); fila.querySelectorAll('button')[1].setAttribute('aria-label', 'Borrar');
        };
        ver(); caja.appendChild(fila);
      });
    }
    caja.replaceChildren();
    const G = window.JARVIS_GASTOS, K = C() && C().cobros;
    const debo = () => leer('jarvis_debo_v1', []), poner = (l) => localStorage.setItem('jarvis_debo_v1', JSON.stringify(l));
    grupo('Deudas (yo debo)', debo(), (d) => d.k, (d) => poner(debo().filter((x) => x.id !== d.id)), (d, k, usd, nio) => { poner(debo().map((x) => (x.id === d.id ? { ...x, k, usd, nio } : x))); return true; });
    if (G) grupo('GASTOS', G.list().sort((a, b) => b.t - a.t).slice(0, 50), (g) => g.k || 'Gasto', (g) => G.remove(g.id), (g, k, usd, nio) => G.update(g.id, { k, usd, nio }));
    if (K) grupo('Cobros (me deben)', K.all().filter((c) => !c.paid), (c) => c.name, (c) => K.remove(c.id), (c, name, usd, nio) => K.update(c.id, { name, usd, nio }));
  }
  $('in-ed-ver').onclick = () => { const c = $('in-ed'); c.hidden = !c.hidden; $('in-ed-ver').setAttribute('aria-expanded', String(!c.hidden)); if (!c.hidden) editor(); };

  /* ---------- menos tarjetas: las de poco uso quedan detrás de «Ver más» (no se borra nada) ---------- */
  function verMas(raiz, sel, esencial) {
    if (!raiz) return;
    const extras = [...raiz.querySelectorAll(sel)].filter((c) => !esencial(c));
    if (!extras.length) return;
    extras.forEach((c) => c.classList.add('in-extra'));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'in-btn in-mas'; b.textContent = 'Ver más herramientas';
    b.onclick = () => window.jvExtras('Vida', extras);
    raiz.appendChild(b);
  }
  verMas($('vent-2'), '.vd-card', (c) => /compras|pendientes|notas|horario/i.test((c.querySelector('h3') || {}).textContent || ''));
  verMas(v4, 'article.v4-card, .v4-head', (c) => ['mod-tareas3', 'mod-recuerda', 'mod-ejercicio', 'mod-agua'].includes(c.id));

  /* ---------- orden de Inicio ---------- */
  {
    const nuevo = (tag, cls, txt) => { const e = document.createElement(tag); e.className = cls || ''; if (txt) e.textContent = txt; return e; };
    const resto = [...inicio.children], caja = nuevo('div'); caja.hidden = true;
    const gas = $('in-gas').closest('.in-card'); gas.querySelector('h3').textContent = 'Hoy gastó';
    const reto = nuevo('div', 'in-card'), txt = nuevo('small'), aviso = $('in-aviso');
    reto.append(nuevo('h3', '', 'Su reto'), txt);
    const poner = () => { txt.textContent = 'Reto de 10 minutos diarios.'; }; window.addEventListener('jarvis-agenda', poner);
    new MutationObserver(poner).observe(aviso, { childList: true, subtree: true, characterData: true }); poner();
    reto.onclick = () => irReto();
    const ap = nuevo('button', 'in-btn fuerte in-grande', 'Aprender'), mas = nuevo('button', 'in-btn in-grande', 'Ver más herramientas');
    ap.type = mas.type = 'button'; mas.id = 'in-mas-d'; ap.onclick = () => window.JARVIS_LARGAS.abrir();
    mas.onclick = () => { caja.hidden = false; window.jvExtras('Dinero', [...caja.children].filter((c) => c.style.display !== 'none' && c.id !== 'in-aviso'), (c) => c.querySelector('#in-ed-ver') ? 'Corregir gastos y deudas' : c.matches('.in-grid') ? 'Accesos' : null); };
    resto.filter((e) => e !== gas).forEach((e) => caja.appendChild(e));
    inicio.append(nuevo('p', 'in-hola', 'Hola, Señor, ¿cómo está hoy?'), gas, reto, ap, mas, caja);
  }

  /* ---------- datos ---------- */
  function pintar() {
    const c = C(); if (!c) return;
    const d = c.resumen();
    $('in-cob').textContent = window.jvPlata(d.cobradoMes, d.cobradoMesNio);
    $('in-cob-s').textContent = 'En total registrado: ' + window.jvPlata(d.cobradoTotal, d.cobradoTotalNio);
    $('in-cob-l').innerHTML = d.ultimos.map((x) => `<li>${esc(x.quien)}: ${window.jvPlata(x.usd, x.nio)}</li>`).join('');
    $('in-undo').hidden = !d.hayVentas;
    if (!armado) $('in-undo').textContent = 'Borrar última venta';
    $('in-deb').textContent = window.jvPlata(d.deben, d.debenNio);
    $('in-deb-s').textContent = d.deudores.length ? d.deudores.slice(0, 4).join(', ') : 'Nadie le debe nada anotado.';
    $('in-meta').textContent = d.meta ? d.meta.falta : '—';
    $('in-meta-s').textContent = d.meta ? `${d.meta.texto}. Ahorrado: ${d.meta.ahorrado} de ${d.meta.total}.` : 'Toque «Mi meta» abajo y diga cuánto quiere juntar.';
    $('in-gas').textContent = window.jvPlata(d.gastoHoy, d.gastoHoyNio);
    $('in-gas-s').textContent = 'Este mes: ' + window.jvPlata(d.gastoMes, d.gastoMesNio);
    $('in-gas-l').innerHTML = d.gastos.map((x) => `<li>${esc(x.k || 'Gasto')}: ${window.jvPlata(x.usd, x.nio)}</li>`).join('');

    const r = reto();
    $('rc-dia').textContent = r.fin ? '30/30' : `DÍA ${r.dia}/30`;
    $('rc-est').textContent = textoReto(r);
    $('rc-ok').hidden = $('rc-go').hidden = r.hoy || r.fin;
    const d0 = (() => { const [y, m, dd] = r.start.split('-').map(Number); return new Date(y, m - 1, dd); })();
    let g = '';
    for (let i = 1; i <= 30; i++) { const f = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i - 1), ok = r.done[dk(f)]; g += `<i class="${ok ? 'ok' : i < r.dia ? 'no' : ''}${i === r.dia && !r.fin ? ' hoy' : ''}">${ok ? '✓' : i}</i>`; }
    $('rc-grid').innerHTML = g;

    const av = $('in-aviso'), falta = !r.hoy && !r.fin;
    av.hidden = !falta;
    if (falta) { av.innerHTML = `<h3>SU RETO</h3><small>10 minutos diarios.</small>`; av.onclick = irReto; }
  }
  ['jarvis-data', 'focus'].forEach((e) => window.addEventListener(e, pintar));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pintar(); });
  document.addEventListener('click', () => setTimeout(pintar, 150));
  setInterval(() => { if (!document.hidden) { plegar(); pintar(); } }, 30000);
  window.addEventListener('load', () => setTimeout(() => { plegar(); pintar(); }, 400));
  plegar(); pintar();
  window.JARVIS_INICIO = { pintar, reto };
})();
