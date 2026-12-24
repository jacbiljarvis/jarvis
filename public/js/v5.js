/* v5: aviso de errores y sin internet, restaurar y modo oscuro. */
(() => {
  'use strict';
  const css = document.createElement('style');
  css.textContent = ':root{color-scheme:dark}button,input,select,textarea{background-color:#08202c;color:#e8fbff;border-color:#1d6b7d}button{min-height:44px;touch-action:manipulation}#v5-aviso{position:fixed;left:8px;right:8px;bottom:8px;z-index:2147482000;padding:12px;background:#122b38;color:#fff;border:1px solid #46d9ff;border-radius:10px;font:15px sans-serif}';
  document.head.appendChild(css);
  let t;
  const aviso = (m) => { let a = document.getElementById('v5-aviso'); if (!a) { a = document.createElement('div'); a.id = 'v5-aviso'; a.setAttribute('role', 'status'); document.body.appendChild(a); } a.textContent = m; a.hidden = false; clearTimeout(t); t = setTimeout(() => { a.hidden = true; }, 6000); };
  addEventListener('error', (e) => { if (e.message) aviso('Algo falló. Sus datos siguen guardados. Si no responde, cierre y abra la app.'); });
  addEventListener('unhandledrejection', () => aviso('No se pudo completar. Revise el internet e intente de nuevo.'));
  const red = () => { if (!navigator.onLine) aviso('Sin internet. Las lecciones y herramientas siguen; la IA necesita conexión.'); };
  addEventListener('offline', red); red();

  const SECRETO = /^(jarvis_gemini_keys_v1|jarvis_gw_v1|jarvis_cloud_v1|jarvis_v5_)/;
  const datos = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^jarvis/.test(k) && !SECRETO.test(k)) o[k] = localStorage.getItem(k); } return o; };
  addEventListener('load', () => {
    const casa = document.getElementById('inicio'); if (!casa) return;
    const caja = document.createElement('div'); caja.className = 'in-card';
    caja.innerHTML = '<h3>Restaurar respaldo</h3><p>Elija el archivo jarvis-respaldo más reciente de Descargas.</p><input type="file" accept=".json,application/json" aria-label="Archivo de respaldo">';
    caja.querySelector('input').onchange = async (e) => {
      try {
        const j = JSON.parse(await e.target.files[0].text());
        const claves = Object.keys(j.data).filter((k) => /^jarvis/.test(k) && !SECRETO.test(k));
        if (!claves.length || !confirm('¿Reemplazar los datos actuales con este respaldo?')) return;
        claves.forEach((k) => localStorage.setItem(k, j.data[k])); location.reload();
      } catch (_) { aviso('Ese archivo no es un respaldo válido.'); }
    };
    casa.appendChild(caja);
  });
})();
