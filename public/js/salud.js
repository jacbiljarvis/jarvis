/* J.A.R.V.I.S. · DIAGNÓSTICO DE CONFIABILIDAD (JARVIS_SALUD)
   Un botón que prueba, EN TU TELÉFONO, todo lo que Jarvis necesita para no fallar: servidor despierto, Gemini,
   Drive, avisos programados, alarmas exactas, batería, micrófono, escucha en segundo plano y notificaciones.
   Cada fila dice OK / ATENCIÓN / FALLA y trae el botón que lo arregla. Al final se puede copiar el informe.
   Nada de esto sale del teléfono salvo la prueba de Gemini (1 pregunta mínima) y la salud del servidor. */
(function () {
  'use strict';
  const LAST = 'jarvis_salud_last';
  const $ = (i) => document.getElementById(i);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const plug = (n) => (native ? ((cap.Plugins && cap.Plugins[n]) || (cap.registerPlugin && cap.registerPlugin(n))) : null);
  const ago = (t) => { if (!t) return 'nunca'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'hace un momento' : m < 60 ? 'hace ' + m + ' min' : m < 1440 ? 'hace ' + Math.round(m / 60) + ' h' : 'hace ' + Math.round(m / 1440) + ' d'; };
  const tryP = async (fn, d) => { try { return await fn(); } catch (_) { return d; } };
  const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg || 'tiempo agotado')), ms))]);

  const row = (id, label, s, d, fix) => ({ id, label, s, d, fix: fix || null });   // s: ok | warn | bad | na

  /* Todas las comprobaciones. ctx se inyecta para poder probarlas sin teléfono. */
  async function checks(ctx) {
    const out = [], GW = ctx.gw, L = ctx.listener, PH = ctx.phone, LN = ctx.ln, nav = ctx.nav || {};
    // 1 · internet
    out.push(row('net', 'Internet', nav.onLine === false ? 'bad' : 'ok', nav.onLine === false ? 'sin conexión: Jarvis solo puede usar lo que tiene guardado' : 'conectado'));

    // 2 · servidor
    if (!GW || !GW.on()) out.push(row('srv', 'Servidor', 'warn', 'no conectado: las llaves de Gemini viven en este teléfono (HUD → SERVIDOR SEGURO)'));
    else {
      const t0 = Date.now(); let ok = await tryP(() => GW.health(8000), false), ms = Date.now() - t0, woke = false;
      if (!ok) { woke = true; ok = await tryP(() => GW.wake(), false); ms = Date.now() - t0; }
      out.push(row('srv', 'Servidor', ok ? (woke ? 'warn' : 'ok') : 'bad', ok ? (woke ? 'estaba dormido; despertó en ' + Math.round(ms / 1000) + ' s (activa el anti-sueño, ver README)' : 'despierto · respondió en ' + ms + ' ms') : 'no responde tras 90 s: revise que el servicio siga activo en su hosting'));
      // 3 · Gemini por el servidor
      if (ok) {
        const t1 = Date.now();
        const r = await tryP(() => withTimeout(ctx.ask(), 40000, 'tiempo agotado'), { err: 'sin respuesta' });
        out.push(row('gem', 'Gemini (por el servidor)', r && !r.err ? 'ok' : 'bad', r && !r.err ? 'respondió en ' + (Date.now() - t1) + ' ms' : 'falló: ' + ((r && r.err) || 'sin respuesta') + ' (¿cuota agotada o llave mala?)'));
      }
      // 4 · Drive / respaldo
      const st = GW.status(), c = st.cloud || {};
      out.push(row('bk', 'Respaldo en Drive', c.err ? 'bad' : (c.at && Date.now() - c.at < 36 * 3600e3) ? 'ok' : 'warn', c.err ? 'falló: ' + c.err : c.at ? 'último respaldo ' + ago(c.at) : 'todavía no hay respaldo: toque RESPALDAR AHORA'));
    }

    // 5 · voz
    const voices = tryP(async () => (nav.speech && nav.speech.getVoices ? nav.speech.getVoices() : []), []);
    const vs = await voices, es = vs.filter((v) => /^es/i.test(v.lang || ''));
    out.push(row('tts', 'Voz del teléfono', vs.length ? (es.length ? 'ok' : 'warn') : 'warn', vs.length ? (es.length ? es.length + ' voz(es) en español' : 'hay voces pero ninguna en español: instala una en Ajustes → Texto a voz') : 'sin lista de voces (la voz de Gemini igual funciona con internet)'));

    // 6 · almacenamiento
    if (nav.storage && nav.storage.estimate) {
      const e = await tryP(() => nav.storage.estimate(), null), p = nav.storage.persisted ? await tryP(() => nav.storage.persisted(), null) : null;
      if (e && e.quota) { const pct = Math.round(100 * (e.usage || 0) / e.quota); out.push(row('sto', 'Almacenamiento', pct > 80 ? 'bad' : 'ok', pct + '% usado' + (p === false && !native ? ' · el navegador podría borrarlo (instala la app)' : ''))); }
    }

    if (!native) { out.push(row('apk', 'App instalada (APK)', 'na', 'está en el navegador: avisos con la app cerrada, escucha con pantalla apagada y widget solo existen en el APK')); return out; }

    // 7 · notificaciones y alarmas (APK)
    if (LN) {
      const pm = await tryP(() => LN.checkPermissions(), null), g = pm && pm.display === 'granted';
      out.push(row('not', 'Permiso de notificaciones', g ? 'ok' : 'bad', g ? 'concedido' : 'SIN permiso: ningún aviso va a sonar', g ? null : { l: 'Pedir permiso', do: async () => { await LN.requestPermissions(); } }));
      const ex = await tryP(() => LN.checkExactNotificationSetting(), null);
      if (ex) { const e = ex.exact_alarm === 'granted'; out.push(row('exa', 'Alarmas exactas', e ? 'ok' : 'bad', e ? 'permitidas: los avisos suenan a la hora' : 'NO permitidas: Android puede retrasar los avisos varios minutos', e ? null : { l: 'ACTIVAR', do: async () => { await LN.changeExactNotificationSetting(); } })); }
      const pend = await tryP(() => LN.getPending(), null);
      if (pend) out.push(row('pen', 'Avisos programados', pend.notifications && pend.notifications.length ? 'ok' : 'warn', (pend.notifications ? pend.notifications.length : 0) + ' en cola' + (pend.notifications && pend.notifications.length ? '' : ' (se programan al abrir la app; abra Salud o la Agenda)')));
    }

    // 8 · escucha y batería (APK)
    if (L) {
      const s = await tryP(() => L.status(), null);
      if (s) {
        out.push(row('mic', 'Micrófono', s.mic ? 'ok' : 'bad', s.mic ? 'permiso concedido' : 'SIN permiso de micrófono', s.mic ? null : { l: 'Pedir permiso', do: async () => { await L.start(); } }));
        out.push(row('rec', 'Reconocedor de voz de Google', s.recognizer ? 'ok' : 'bad', s.recognizer ? 'disponible' : 'no está disponible: instala/actualiza «Google» y «Servicios de voz de Google»'));
        out.push(row('bat', 'Batería sin restricciones', s.battery ? 'ok' : 'bad', s.battery ? 'Jarvis no se duerme' : 'Samsung lo va a matar en segundo plano', s.battery ? null : { l: 'Quitar límite', do: async () => { await L.requestBatteryExemption(); } }));
        out.push(row('run', 'Escucha en segundo plano', s.running ? 'ok' : 'warn', s.running ? 'servicio activo' : 'apagado (se activa al despertar a Jarvis)'));
      }
    }
    if (PH) {
      const s = await tryP(() => PH.status(), null);
      if (s) out.push(row('nac', 'Acceso a notificaciones', s.notifAccess && s.notifConnected ? 'ok' : s.notifAccess ? 'warn' : 'warn', s.notifAccess ? (s.notifConnected ? 'activo y conectado' : 'concedido pero desconectado: apágalo y préndelo en el panel') : 'no concedido (opcional: «¿tengo correos nuevos?»)', s.notifAccess ? null : { l: 'Abrir ajustes', do: async () => { await PH.openNotifSettings(); } }));
    }
    return out;
  }

  const rank = { bad: 0, warn: 1, ok: 2, na: 3 };
  function summary(list) {
    const n = (s) => list.filter((r) => r.s === s).length, bad = n('bad'), warn = n('warn'), ok = n('ok');
    const total = list.filter((r) => r.s !== 'na').length;
    return { ok, warn, bad, total, verdict: bad ? 'FALLA' : warn ? 'ATENCIÓN' : 'Todo listo', line: ok + ' de ' + total + ' en orden' + (bad ? ' · ' + bad + ' con falla' : '') + (warn ? ' · ' + warn + ' con aviso' : '') };
  }
  function report(list, meta) {
    const s = summary(list), ic = { ok: '✔', warn: '!', bad: '✖', na: '–' };
    return ['J.A.R.V.I.S. · diagnóstico ' + new Date(meta.at).toLocaleString('es'), 'Equipo: ' + (meta.ua || '?'), 'Modo: ' + (meta.native ? 'APK' : 'navegador'), 'Resultado: ' + s.verdict + ' (' + s.line + ')', ''].concat(list.map((r) => ic[r.s] + ' ' + r.label + ': ' + r.d)).join('\n');
  }

  /* ------------------------------------------------------------ pantalla */
  const ctxReal = () => ({
    gw: window.JARVIS_GW, listener: plug('JarvisListener'), phone: plug('JarvisPhone'), ln: native ? plug('LocalNotifications') : null,
    nav: { onLine: navigator.onLine, storage: navigator.storage, speech: window.speechSynthesis },
    ask: async () => {   // 1 pregunta mínima por el mismo camino que usa Jarvis (el wrapper pone token y quita la llave)
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Responde únicamente: OK' }] }] }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); return { err: (j.error && j.error.message) || 'Http ' + r.status }; }
      return { ok: true };
    },
  });
  let root, running = false, fixes = [];
  const saved = () => { try { return JSON.parse(localStorage.getItem(LAST)); } catch (_) { return null; } };
  function paint(list, meta, busyNote) {
    const s = list ? summary(list) : null; fixes = [];
    let h = '<div class="sl-card"><header><h2>Diagnóstico</h2><button type="button" class="sl-b ghost" data-a="close">✕</button></header>';
    h += '<p class="sl-note">Pruebe en este teléfono lo que hace que Jarvis no falle. Tarda unos segundos.</p>';
    if (s) h += '<div class="sl-sum ' + (s.bad ? 'bad' : s.warn ? 'warn' : 'ok') + '"><b>' + s.verdict + '</b><span>' + esc(s.line) + ' · ' + ago(meta.at) + '</span></div>';
    if (list) h += '<div class="ex-cuenta">' + [['ok', 'Bien'], ['warn', 'Revisar'], ['bad', 'Falla']].map(([k, n]) => '<span><b>' + list.filter((r) => r.s === k).length + '</b>' + n + '</span>').join('') + '</div>';
    h += '<div class="sl-btns"><button type="button" class="sl-b" data-a="run"' + (running ? ' disabled' : '') + '>' + (running ? 'PROBANDO…' : list ? 'Probar otra vez' : 'Probar todo') + '</button>';
    if (list) h += '<button type="button" class="sl-b ghost" data-a="copy">Copiar informe</button>';
    if (native) h += '<button type="button" class="sl-b ghost" data-a="notif">Aviso de prueba en 1 min</button>';
    h += '</div>';
    if (busyNote) h += '<p class="sl-msg" role="status">' + esc(busyNote) + '</p>';
    if (list) {
      h += '<ul class="sl-list">';
      list.slice().sort((a, b) => rank[a.s] - rank[b.s]).forEach((r) => {
        let btn = ''; if (r.fix) { fixes.push(r.fix); btn = '<button type="button" class="sl-b sm" data-a="fix" data-i="' + (fixes.length - 1) + '">' + esc(r.fix.l) + '</button>'; }
        h += '<li class="' + r.s + '"><span class="sl-dot" aria-hidden="true"></span><div><b>' + esc(r.label) + '</b><span>' + esc(r.d) + '</span>' + btn + '</div></li>';
      });
      h += '</ul>';
      if (native) h += '<p class="sl-hint">Prueba del aviso con la app cerrada: toque «Aviso de prueba», cierre Jarvis deslizándolo de Recientes y bloquee el teléfono. En 1 minuto debe sonar la notificación. Si no suena, revise «Alarmas exactas» y «Batería sin restricciones».</p>';
    }
    h += '<p class="sl-msg" id="sl-msg" role="status" aria-live="polite"></p></div>';
    root.innerHTML = h;
  }
  const say = (t) => { const m = $('sl-msg'); if (m) m.textContent = t; };
  async function run() {
    if (running) return; running = true;
    const meta = { at: Date.now(), ua: (navigator.userAgent.match(/\(([^)]+)\)/) || [])[1] || navigator.userAgent, native };
    paint(null, meta, 'Probando servidor, Gemini, avisos y permisos…');
    let list;
    try { list = await checks(ctxReal()); } catch (e) { list = [row('err', 'Diagnóstico', 'bad', 'se interrumpió: ' + ((e && e.message) || e))]; }
    running = false;
    try { localStorage.setItem(LAST, JSON.stringify({ meta, list: list.map((r) => ({ id: r.id, label: r.label, s: r.s, d: r.d })) })); } catch (_) {}
    paint(list, meta);
    return list;
  }
  function build() {
    if ($('sl-panel')) return;
    root = document.createElement('div'); root.id = 'sl-panel'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Diagnóstico de confiabilidad'); document.body.appendChild(root);
    root.addEventListener('click', async (e) => {
      if (e.target === root) return close();
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'close') close();
      else if (a === 'run') run();
      else if (a === 'copy') { const sv = saved(); if (!sv) return; const txt = report(sv.list, sv.meta); try { await navigator.clipboard.writeText(txt); say('Informe copiado. Péguelo donde quiera.'); } catch (_) { say('No pude copiar. Mantenga pulsado y copie desde aquí:\n' + txt); } }
      else if (a === 'fix') { const f = fixes[Number(b.dataset.i)]; if (f) { try { await f.do(); say('Listo. Pulse «Probar otra vez» para comprobarlo.'); } catch (err) { say('No se pudo: ' + ((err && err.message) || err)); } } }
      else if (a === 'notif') {
        try {
          const LN = plug('LocalNotifications'); const pm = await LN.checkPermissions(); if (pm.display !== 'granted') await LN.requestPermissions();
          await LN.schedule({ notifications: [{ id: 990001, title: 'J.A.R.V.I.S. · prueba', body: 'Este aviso llegó con la app cerrada. Todo bien, Señor.', schedule: { at: new Date(Date.now() + 60000), allowWhileIdle: true } }] });
          say('Programado para dentro de 1 minuto. Cierre Jarvis y bloquee el teléfono.');
        } catch (err) { say('No se pudo programar: ' + ((err && err.message) || err)); }
      }
    });
  }
  function open() { build(); document.body.classList.add('sl-on'); root.classList.add('open'); const sv = saved(); if (sv && sv.list) paint(sv.list.map((r) => Object.assign({ fix: null }, r)), sv.meta); else paint(null, null); }
  function close() { if (root) root.classList.remove('open'); document.body.classList.remove('sl-on'); }

  window.JARVIS_SALUD = { open, close, run, _checks: checks, _summary: summary, _report: report };

  function mountButton() {
    if ($('jv-s-salud')) return true;
    const a = $('jv-s-tel') || $('jv-s-bg') || $('jv-s-rs'); if (!a) return false;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'jv-btn ghost'; b.id = 'jv-s-salud'; b.textContent = 'DIAGNÓSTICO';
    b.addEventListener('click', open); a.insertAdjacentElement('afterend', b); return true;
  }
  let tries = 0; const mt = setInterval(() => { if (mountButton() || ++tries > 60) clearInterval(mt); }, 250);
})();
