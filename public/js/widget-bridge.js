/* Envía al widget de la pantalla de inicio el resumen del día (solo dentro del APK de Capacitor).
   En el PWA no hay widget: Android no permite widgets a páginas web. */
(function () {
  'use strict';
  const cap = window.Capacitor;
  if (!(cap && cap.isNativePlatform && cap.isNativePlatform())) return;
  const P = (cap.Plugins && cap.Plugins.JarvisWidget) || (cap.registerPlugin && cap.registerPlugin('JarvisWidget'));
  if (!P) return;
  let last = '';
  function push() {
    try {
      const L = window.JARVIS_LIVE; if (!L || !L.summary) return;
      const s = L.summary(), payload = { day: s.day, line1: s.line1, line2: s.line2, line3: s.line3, ok: s.ok };
      const j = JSON.stringify(payload); if (j === last) return;
      P.update(payload).then(() => { last = j; }).catch(() => {});
    } catch (_) {}
  }
  setTimeout(push, 3000);
  setInterval(push, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
  window.addEventListener('storage', push);
  window.JARVIS_WIDGET = { push };
})();
