/* Ahorro de batería: con 20 % o menos y sin cargar, apaga animaciones. No toca el micrófono ni el reactor. */
(() => {
  'use strict';
  const LIMITE = 20;
  const css = document.createElement('style');
  css.textContent = 'body.jv-ahorro *,body.jv-ahorro *::before,body.jv-ahorro *::after{animation:none!important;transition:none!important;backdrop-filter:none!important}'
    + 'body.jv-ahorro #space-canvas,body.jv-ahorro #v4-cv{display:none!important}';
  document.head.appendChild(css);
  async function leer() {
    const c = window.Capacitor, p = c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.JarvisSystem;
    if (p) { const s = await p.stats(); return { nivel: s.battery, cargando: !!s.charging }; }
    const b = await navigator.getBattery(); return { nivel: Math.round(b.level * 100), cargando: b.charging };
  }
  async function revisar() {
    if (document.hidden) return;
    try { const b = await leer(); document.body.classList.toggle('jv-ahorro', b.nivel != null && b.nivel <= LIMITE && !b.cargando); } catch (_) { /* sin dato: queda como estaba */ }
  }
  setInterval(revisar, 60000);
  document.addEventListener('visibilitychange', revisar);
  revisar();
})();
