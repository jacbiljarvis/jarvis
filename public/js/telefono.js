/* J.A.R.V.I.S. · ACCESO AL TELÉFONO (JARVIS_TEL)
   - Notificaciones (Gmail, WhatsApp, SMS, Calendario…): «¿tengo correos nuevos?», «¿qué mensajes tengo?»
   - Calendario del teléfono (el de Google si la cuenta está sincronizada): se mezcla con la Agenda de Jarvis.
   - Panel con el estado real de cada permiso y una prueba guiada de la escucha con la pantalla apagada.
   Todo lo lee el APK (Capacitor); en el navegador solo explica qué falta. Nada de esto se envía a internet. */
(function () {
  'use strict';
  const T = window.JARVIS_TELCORE; if (!T) return;
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const P = native ? ((cap.Plugins && cap.Plugins.JarvisPhone) || (cap.registerPlugin && cap.registerPlugin('JarvisPhone'))) : null;
  const AG_KEY = 'jarvis_agenda_v1', VOICE_KEY = 'jarvis_tel_voice', CAL_KEY = 'jarvis_tel_cal', LAST_KEY = 'jarvis_tel_last';
  const $ = (i) => document.getElementById(i);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const core = () => window.JARVIS_CORE || {};
  const NM = () => { try { return (core().config().name || '').replace(/^Señor$/i, '').trim(); } catch (_) { return ''; } };
  const day0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (_) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const ERR = { 1: 'sin red (tiempo agotado)', 2: 'sin red', 3: 'error de audio', 4: 'error del servidor de voz', 5: 'error del cliente', 6: 'sin voz (normal)', 7: 'sin coincidencia (normal)', 8: 'reconocedor ocupado', 9: 'FALTA permiso de micrófono', 10: 'demasiadas peticiones', 11: 'servidor de voz desconectado', 12: 'idioma no soportado', 13: 'idioma no disponible' };
  const NO_APK = 'Eso solo funciona en la app instalada, el APK. En el navegador de Android no se pueden leer notificaciones ni el calendario.';

  const safe = async (fn, d) => { try { return await fn(); } catch (_) { return d; } };
  const status = () => (P ? safe(() => P.status(), null) : Promise.resolve(null));
  const notifs = (o) => (P ? safe(async () => (await P.getNotifications(o)).items || [], []) : Promise.resolve([]));

  /* ----------------------------------------------------------- calendario → agenda */
  let syncing = false;
  async function syncCal() {
    if (!P) return { ok: false, reason: 'apk' };
    if (syncing) return { ok: false, reason: 'busy' };
    syncing = true;
    try {
      const st = await status(); if (!st || !st.calendar) return { ok: false, reason: 'perm' };
      const from = day0(Date.now()), to = from + 30 * 864e5;
      const r = await P.getCalendarEvents({ from, to, limit: 300 });
      let cur = []; try { cur = JSON.parse(localStorage.getItem(AG_KEY)) || []; } catch (_) {}
      const res = T.mergeAgenda(cur, (r && r.items) || [], from, to, Date.now());
      set(AG_KEY, JSON.stringify(res.list));
      try { const A = window.JARVIS_AGENDA; if (A && A.reload) A.reload(); } catch (_) {}
      try { window.dispatchEvent(new StorageEvent('storage', { key: AG_KEY })); } catch (_) {}
      try { window.dispatchEvent(new Event('jarvis-data')); } catch (_) {}
      set(LAST_KEY, JSON.stringify({ at: Date.now(), total: res.total, added: res.added }));
      return { ok: true, total: res.total, added: res.added };
    } catch (e) { return { ok: false, reason: 'err', msg: String((e && e.message) || e) }; }
    finally { syncing = false; }
  }
  async function askCalendar() { if (!P) return false; const r = await safe(() => P.requestCalendar(), null); if (r && r.granted) { set(CAL_KEY, '1'); return true; } return false; }

  /* ----------------------------------------------------------- voz */
  function later(fn) {
    Promise.resolve().then(fn).then((t) => { if (t) core().say(t, { keepConvo: true }); }).catch(() => { try { core().say('No logré revisarlo ahora, ' + NM() + '.', { keepConvo: true }); } catch (_) {} });
    return { say: 'Revisando, ' + NM() + '.' };
  }
  function voice(q, raw, N) {
    const it = T.intent(q || raw); if (!it) return null;
    N = N || NM();
    if (it.t === 'panel') { open(); return { say: 'Aquí está el acceso al teléfono, ' + N + '.' }; }
    if (!P) return { say: NO_APK.replace('.', ', ' + N + '.') };
    if (it.t === 'clear') return later(async () => { await P.clearNotifications(); return 'Listo, ' + N + '. Borré el historial de notificaciones que guardaba.'; });
    if (it.t === 'sync') return later(async () => {
      let st = await status();
      if (st && !st.calendar) { await askCalendar(); st = await status(); }
      if (!st || !st.calendar) { open(); return 'Necesito el permiso de calendario, ' + N + '. Ya abro el panel.'; }
      const r = await syncCal();
      if (!r.ok) return 'No pude leer el calendario del teléfono, ' + N + '.';
      return 'Listo, ' + N + '. Traje ' + r.total + (r.total === 1 ? ' evento' : ' eventos') + ' de los próximos 30 días' + (r.added ? ', ' + r.added + ' nuevos' : '') + '.';
    });
    return later(async () => {
      const st = await status();
      if (!st || !st.notifAccess) { open(); return 'Todavía no me dio acceso a las notificaciones, ' + N + '. Ya abro el panel para activarlo.'; }
      if (!st.capture) return 'Tengo apagada la lectura de notificaciones, ' + N + '. Se enciende en el panel del teléfono.';
      const kind = it.t === 'notif' ? '' : it.t;
      const items = await notifs({ kind, pending: true, sinceMs: 24 * 3600 * 1000, limit: 30 });
      let say = T.summarize(items, it.t, N);
      if (!items.length && !st.notifConnected) say += ' Ojo: el servicio de notificaciones no está conectado. Apague y active el acceso en el panel.';
      else if (!items.length && st.scope === 'msg' && it.t === 'notif') say = 'No tiene correos, mensajes ni avisos de calendario pendientes, ' + N + '.';
      return say;
    });
  }

  /* Con la app abierta, avisa por voz los correos y mensajes nuevos (si lo activas en el panel). */
  let lastSpoken = 0;
  function onNotif(n) {
    try {
      if (get(VOICE_KEY, '0') !== '1' || document.hidden || window.JARVIS_LOCKED) return;
      if (!n || (n.kind !== 'correo' && n.kind !== 'mensaje')) return;
      const now = Date.now(); if (now - lastSpoken < 8000) return; lastSpoken = now;
      const who = T.clip(n.title || n.app, 40), what = T.clip(n.text, 100);
      core().say((n.kind === 'correo' ? 'Correo nuevo de ' : 'Mensaje de ') + who + (what ? ': ' + what : '') + '.', { keepConvo: true });
    } catch (_) {}
  }
  if (P) { try { P.addListener('notif', onNotif); } catch (_) {} }

  /* ----------------------------------------------------------- panel */
  const root = document.createElement('div'); root.id = 'tl-panel'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Acceso al teléfono'); document.body.appendChild(root);
  let timer = 0, busy = false;
  const ago = (t) => (t ? T.ago(t) : 'nunca');
  const row = (k, v, cls) => '<dt>' + esc(k) + '</dt><dd' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(v) + '</dd>';
  const btn = (a, label, cls) => '<button type="button" class="tl-b' + (cls ? ' ' + cls : '') + '" data-a="' + a + '">' + esc(label) + '</button>';

  async function render() {
    if (busy) return; busy = true;
    try {
      let h = '<div class="tl-card"><header><h2>Acceso al teléfono</h2>' + btn('close', '✕', 'ghost') + '</header>';
      h += '<p class="tl-note">Todo se queda en este teléfono: nada de esto se envía a internet. Puede apagarlo cuando quieras.</p>';
      if (!native) {
        h += '<section><h3>Necesita el APK</h3><p class="tl-hint">Está en el navegador. Android no deja a una página web leer sus notificaciones, su calendario ni escuchar con la pantalla apagada. Instale el APK (README: «Generar el APK») y vuelva a abrir esta pantalla.</p></section></div>';
        root.innerHTML = h; return;
      }
      const [st, ls, nat, list] = await Promise.all([status(), safe(() => P.listenStats(), null), safe(() => (window.JARVIS_NATIVE ? window.JARVIS_NATIVE.status() : null), null), notifs({ pending: false, sinceMs: 48 * 3600 * 1000, limit: 8 })]);
      const last = (() => { try { return JSON.parse(get(LAST_KEY, 'null')); } catch (_) { return null; } })();
      const s = st || {};
      // 1) notificaciones
      h += '<section><h3>NOTIFICACIONES · correo y mensajes</h3><dl>' +
        row('Acceso', s.notifAccess ? (s.notifConnected ? 'ACTIVO · conectado' : 'ACTIVO · esperando conexión') : 'Falta permiso', s.notifAccess ? 'ok' : 'bad') +
        row('Guardadas ahora', String(s.stored || 0)) + row('Última recibida', ago(s.lastNotifAt)) + '</dl>';
      if (!s.notifAccess) h += '<p class="tl-hint">1) Pulse ABRIR AJUSTES y active «J.A.R.V.I.S.».<br>Si Android dice «Ajuste restringido» (Android 13 o más, APK instalado a mano): pulse PERMITIR AJUSTES RESTRINGIDOS → menú ⋮ arriba a la derecha → «Permitir ajustes restringidos», y repite el paso 1.</p>';
      h += '<div class="tl-btns">' + btn('notif', s.notifAccess ? 'Revisar ajustes' : 'Abrir ajustes') + (s.notifAccess ? '' : btn('app', 'Permitir ajustes restringidos', 'ghost')) + '</div></section>';
      // 2) calendario
      h += '<section><h3>CALENDARIO DEL TELÉFONO (Google)</h3><dl>' + row('Permiso', s.calendar ? 'CONCEDIDO' : 'Falta permiso', s.calendar ? 'ok' : 'bad') +
        row('Última sincronización', last ? ago(last.at) + ' · ' + last.total + ' eventos' : 'nunca') + '</dl>' +
        '<p class="tl-hint">Trae los eventos de los próximos 30 días a su Agenda (se actualiza sola cada 20 minutos). Si usa Google Calendar, la cuenta debe estar sincronizada en el teléfono.</p>' +
        '<div class="tl-btns">' + (s.calendar ? btn('sync', 'Sincronizar ahora') : btn('cal', 'Permitir calendario')) + '</div><p id="tl-msg" class="tl-msg" role="status"></p></section>';
      // 3) escucha con pantalla apagada
      const L = ls || {}, N = nat || {};
      h += '<section><h3>Escucha con pantalla apagada</h3><dl>' +
        row('Servicio de escucha', L.running ? 'ACTIVO' : 'DETENIDO', L.running ? 'ok' : 'bad') +
        row('Permiso de micrófono', N.mic === false ? 'FALTA' : N.mic ? 'concedido' : '—', N.mic === false ? 'bad' : '') +
        row('Reconocedor de Google', N.recognizer === false ? 'No disponible' : N.recognizer ? 'disponible' : '—', N.recognizer === false ? 'bad' : '') +
        row('Sin límite de batería', N.battery === false ? 'NO (Android lo puede dormir)' : N.battery ? 'sí' : '—', N.battery === false ? 'bad' : '') +
        row('Activaciones con la app cerrada', String(L.bgWakes || 0) + (L.lastBgWake ? ' · última ' + ago(L.lastBgWake) : '')) +
        row('Última frase oída', ago(L.lastResultAt)) + row('Reinicios automáticos', String(L.restarts || 0)) +
        row('Último error', L.lastErrorCode ? (ERR[L.lastErrorCode] || 'código ' + L.lastErrorCode) + ' · ' + ago(L.lastErrorAt) : 'ninguno') + '</dl>' +
        '<p class="tl-hint"><b>Prueba guiada:</b> 1) Pulse PREPARAR PRUEBA. 2) Apague la pantalla y espere 20 segundos. 3) Diga «Jarvis, hola» a un metro del teléfono. 4) Encienda la pantalla y vuelva aquí: «Activaciones con la app cerrada» debe subir a 1. Si no sube, mira «Último error» y «Sin límite de batería».</p>' +
        '<div class="tl-btns">' + btn('prep', 'Preparar prueba') + btn('restart', 'Reiniciar escucha', 'ghost') + (N.battery === false ? btn('bat', 'Quitar límite de batería') : '') + '</div></section>';
      // 4) opciones
      h += '<section><h3>Opciones</h3><div class="tl-btns">' +
        btn('scope', 'Leer: ' + (s.scope === 'all' ? 'Todas las apps' : 'Solo correo, mensajes y calendario'), 'ghost') +
        btn('capture', 'Guardar notificaciones: ' + (s.capture === false ? 'OFF' : 'ON'), 'ghost') +
        btn('voice', 'Avisar por voz lo nuevo: ' + (get(VOICE_KEY, '0') === '1' ? 'ON' : 'OFF'), 'ghost') + btn('clear', 'Borrar historial', 'ghost danger') + '</div>' +
        '<p class="tl-hint">Nunca se guardan las notificaciones que marcó como privadas en el bloqueo, y se borran solas a las 48 horas. Con «Solo correo, mensajes y calendario» no se lee nada de bancos, juegos ni otras apps.</p></section>';
      // 5) recientes
      h += '<section><h3>Recientes</h3>' + (list.length ? '<ul class="tl-list">' + list.map((n) => '<li class="' + (n.gone ? 'gone' : '') + '"><b>' + esc(n.app) + '</b> · ' + esc(ago(n.t)) + '<br>' + esc(T.clip((n.title ? n.title + ': ' : '') + n.text, 110)) + '</li>').join('') + '</ul>' : '<p class="tl-hint">Aún no ha llegado nada. Cuando recibas un correo o mensaje, aparecerá aquí.</p>') + '</section></div>';
      root.innerHTML = h;
    } finally { busy = false; }
  }
  const say = (t) => { const m = $('tl-msg'); if (m) m.textContent = t; };
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.a; if (a === 'close') { close(); return; } if (!P) return;
    try {
      if (a === 'notif') await P.openNotifSettings();
      else if (a === 'app') await P.openAppSettings();
      else if (a === 'cal') { const ok = await askCalendar(); if (ok) { say('Permiso concedido. Sincronizando…'); const r = await syncCal(); say(r.ok ? 'Listo: ' + r.total + ' eventos.' : 'No pude leer el calendario.'); } else say('Android no concedió el permiso.'); await render(); }
      else if (a === 'sync') { say('Sincronizando…'); const r = await syncCal(); say(r.ok ? 'Listo: ' + r.total + ' eventos (' + r.added + ' nuevos).' : 'No pude leer el calendario.'); await render(); }
      else if (a === 'prep') { await P.clearListenStats(); await render(); }
      else if (a === 'restart') { if (window.JARVIS_NATIVE) await window.JARVIS_NATIVE.restart(); await render(); }
      else if (a === 'bat') { if (window.JARVIS_NATIVE) await window.JARVIS_NATIVE.battery(); }
      else if (a === 'scope') { const s = await status(); await P.setCapture({ scope: s && s.scope === 'all' ? 'msg' : 'all' }); await render(); }
      else if (a === 'capture') { const s = await status(), on = !(s && s.capture === false); await P.setCapture({ enabled: !on }); await render(); }
      else if (a === 'voice') { set(VOICE_KEY, get(VOICE_KEY, '0') === '1' ? '0' : '1'); await render(); }
      else if (a === 'clear') { await P.clearNotifications(); await render(); }
    } catch (err) { say('Error: ' + String((err && err.message) || err)); }
  });
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  function open() { root.classList.add('open'); document.body.classList.add('tl-on'); render(); clearInterval(timer); timer = setInterval(() => { if (root.classList.contains('open') && !document.hidden) render(); }, 4000); }
  function close() { root.classList.remove('open'); document.body.classList.remove('tl-on'); clearInterval(timer); }

  /* ----------------------------------------------------------- arranque */
  window.JARVIS_TEL = { voice, open, close, sync: syncCal, notifs, status, native };

  function mountButton() {
    if ($('jv-s-tel')) return true;
    const a = $('jv-s-bg') || $('jv-s-rs'); if (!a) return false;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'jv-btn ghost'; b.id = 'jv-s-tel'; b.textContent = 'Acceso al teléfono';
    b.addEventListener('click', open); a.insertAdjacentElement('afterend', b); return true;
  }
  let tries = 0; const mt = setInterval(() => { if (mountButton() || ++tries > 40) clearInterval(mt); }, 250);

  if (P) {
    // Si ya diste el permiso del calendario, se mantiene al día solo (al abrir, al volver a la app y cada 20 minutos).
    const auto = async () => { const s = await status(); if (s && s.calendar) syncCal(); };
    setTimeout(auto, 5000); setInterval(() => { if (!document.hidden) auto(); }, 20 * 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(auto, 1500); });
  }
})();
