/* Widget Reactor ARC: abrir con ?listen=1 -> escuchar UNA vez, responder y apagar el micrófono.
 * Dos vías: ?listen=1 en la URL (PWA/navegador) o la marca nativa que deja MainActivity (APK).
 * El micrófono lo gobierna core.js (listenOnce); este archivo solo avisa, una vez por apertura. */
(function () {
  'use strict';
  let running = false, last = 0;

  async function fire() {
    if (running || Date.now() - last < 4000) return;      // anti-rebote: nunca dos escuchas seguidas
    running = true; last = Date.now();
    try { const c = window.JARVIS_CORE; if (c && c.listenOnce) await c.listenOnce(); }
    catch (e) { console.warn('listen-once:', e); }
    finally { running = false; }
  }
  async function checkNative() {
    try {
      const P = window.JARVIS_LISTENER;
      if (!P || !P.takeListen) return;
      const r = await P.takeListen();                     // lee y borra la marca: un solo uso
      if (r && r.listen) fire();
    } catch (_) {}
  }

  // App ya abierta: MainActivity avisa con este evento cuando se vuelve a tocar el reactor.
  window.addEventListener('jarvis-listen', checkNative);

  // Apertura en frío: esperar a que core.js termine su arranque (startOpen) antes de tocar el micrófono.
  function onceReady(fn) {
    const go = () => setTimeout(fn, 900);
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }
  let web = false;
  try { web = new URLSearchParams(location.search).get('listen') === '1'; } catch (_) {}
  if (web) {
    // quitar ?listen=1 de la URL para que recargar o restaurar la página no vuelva a encender el micrófono
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (_) {}
    onceReady(fire);
  } else onceReady(checkNative);
})();
