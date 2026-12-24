/* Escucha en segundo plano dentro del APK (Capacitor)
 * Regla: este archivo NUNCA arranca el micrófono por su cuenta.
 * Solo el botón «ESCUCHA CON PANTALLA APAGADA» (toque del usuario) llama a P.start().
 * No hay auto-start al cargar ni en visibilitychange. Al pasar a hidden o cerrar, el micrófono se libera. */
(function () {
  'use strict';
  try {
    const cap = window.Capacitor;
    if (!(cap && cap.isNativePlatform && cap.isNativePlatform())) return;           // solo dentro del APK
    const P = window.JARVIS_LISTENER || (cap.Plugins && cap.Plugins.JarvisListener) || (cap.registerPlugin && cap.registerPlugin('JarvisListener'));
    if (!P) return;

    const KEY = 'jarvis_bgwake', LEGACY_KEY = 'bgwake', core = () => window.JARVIS_CORE;
    const ls = {
      get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
      set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} },
    };
    // Limpia instalaciones viejas: el bug dejaba la bandera en «1»/sin definir y reabría el micrófono en bucle.
    ls.set(KEY, '0'); ls.set(LEGACY_KEY, '0');

    let started = false, starting = false, lastTry = 0, btn = null;
    const MIN_GAP = 1500;                                                           // anti-rebote entre intentos
    const label = () => 'Escucha continua (pantalla encendida): ' + (started ? 'ON' : 'OFF');
    const AVISO = 'Con pantalla apagada solo puedo escucharle si me activa.';
    const avisar = () => { try { const c = core(); if (c) c.say(AVISO, { keepConvo: false }); } catch (_) {} };
    const paint = () => { if (btn) btn.textContent = label(); };

    // Solo se llama desde el botón. Nunca desde load ni visibilitychange.
    async function start() {
      if (started || starting) return;
      const now = Date.now(); if (now - lastTry < MIN_GAP) return;
      lastTry = now; starting = true;
      try {
        await P.start();
        await new Promise((r) => setTimeout(r, 1200)); // comprobar que de verdad quedó escuchando
        const real = await P.isRunning();
        if (!real || !real.running) throw new Error('el servicio no quedó escuchando');
        started = true; ls.set(KEY, '1');
        try { await P.setAppVisible({ visible: !document.hidden }); } catch (_) {}
      } catch (e) { started = false; ls.set(KEY, '0'); console.warn('escucha nativa:', e); }
      finally { starting = false; paint(); }
    }
    async function stop() {
      try { await P.stop(); } catch (e) { console.warn('escucha nativa (stop):', e); }
      started = false; ls.set(KEY, '0'); paint();
    }
    // Solo lee una orden guardada por el servicio; no toca el micrófono.
    async function pending() {
      try {
        const r = await P.getPending(); if (!r || !r.has) return;
        const c = core(); if (!c) return;
        c.open();
        const cmd = String(r.text || '').trim();
        if (cmd.length > 1) c.dispatch(cmd); else c.say('Dígame, ' + ((c.config && c.config().name) || '') + '.');
      } catch (_) {}
    }

    // Con la app abierta, cada frase que oye el servicio pasa por el mismo flujo de palabra de activación.
    try {
      P.addListener('heard', (e) => { try { const c = core(); if (c && c._test && e && e.text && !(c._test.heldNow && c._test.heldNow())) c._test.handleHeard(e.text, true); } catch (_) {} });
    } catch (e) { console.warn('listener heard:', e); }

    // Cualquier stream de audio que abra getUserMedia queda registrado para poder soltarlo con track.stop().
    const streams = new Set();
    try {
      const md = navigator.mediaDevices;
      if (md && md.getUserMedia) {
        const orig = md.getUserMedia.bind(md);
        md.getUserMedia = async (c) => { const st = await orig(c); try { if (st && st.getAudioTracks && st.getAudioTracks().length) streams.add(st); } catch (_) {} return st; };
      }
    } catch (_) {}
    function releaseTracks() {
      streams.forEach((st) => { try { st.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} }); } catch (_) {} });
      streams.clear();
    }
    // Nunca dejar el micrófono abierto en segundo plano: al pasar a hidden o cerrar, se detiene el servicio nativo y se sueltan los tracks.
    const OPCION = 'jarvis_escucha_apagada', quiere = () => ls.get(OPCION) === '1';
    function releaseMic() {
      releaseTracks();
      if (quiere()) { try { Promise.resolve(P.setAppVisible({ visible: false })).catch(() => {}); } catch (_) {} return; }
      started = false; starting = false; ls.set(KEY, '0'); paint();
      try { Promise.resolve(P.stop()).catch(() => {}); } catch (_) {}
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) releaseMic(); else { try { Promise.resolve(P.setAppVisible({ visible: true })).catch(() => {}); } catch (_) {} pending(); }
    });
    window.addEventListener('pagehide', releaseMic);
    window.addEventListener('beforeunload', releaseMic);

    window.JARVIS_ESCUCHA = {
      activa: quiere,
      async cambiar() {
        if (quiere()) { ls.set(OPCION, '0'); await stop(); return false; }
        const r = await P.requestMic(); if (!r || !r.granted) return false;
        ls.set(OPCION, '1'); lastTry = 0; await start();
        if (!started) { ls.set(OPCION, '0'); return false; }
        try { await P.requestBatteryExemption(); } catch (_) {}
        return true;
      },
    };
    // «Toque para hablar» apaga el servicio; si el usuario pidió escucha continua, se vuelve a encender.
    setInterval(async () => {
      if (!quiere() || document.hidden || starting) return;
      try { const r = await P.isRunning(); if (r && r.running) return; const s = core() && core().state(); if (s && s !== 'standby') return; started = false; await start(); } catch (_) {}
    }, 6000);

    // Puente para el diagnóstico del micrófono (lo usan core.js, telefono.js e iniciativa.js; siempre por acción del usuario).
    window.JARVIS_NATIVE = {
      requestMic: () => P.requestMic(),
      openSettings: () => P.openAppSettings(),
      status: () => P.status(),
      restart: async () => { try { await P.restart(); started = true; paint(); } catch (e) { console.warn('escucha nativa (restart):', e); throw e; } },
      battery: () => P.requestBatteryExemption(),
      schedule: (items) => P.scheduleReminders({ items }),
    };

    // Botón en Ajustes, junto a los de respaldo
    const anchor = document.getElementById('jv-s-rs');

    // Lectura sin micrófono: refleja en el botón si el servicio nativo ya estaba corriendo, y recoge órdenes pendientes.
    try { Promise.resolve(P.isRunning()).then((r) => { if (r && r.running) { started = true; paint(); } }).catch(() => {}); } catch (_) {}
    pending();
  } catch (e) { console.warn('bgwake:', e); }
})();
