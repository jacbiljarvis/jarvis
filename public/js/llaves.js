/* Llaves Gemini: bóveda de Android (cifrada), pantalla inicial y rotación 1 a 5. */
(function () {
  'use strict';
  if (window.JARVIS_PRO) return; // Versión PRO: el cliente nunca ve llaves
  const CORE = 'jarvis_gemini_keys_v1', MARCA = 'llave-en-boveda';
  const original = window.fetch.bind(window), bloqueo = {};
  const P = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.JarvisListener;
  let llaves = [], fallo = false, forzar = 0;
  // Llaves del .env (hasta 5 de Gemini): van primero y no se copian a la bóveda.
  const env = window.JARVIS_ENV || {}, delEnv = env.GEMINI || [];
  const hayEnv = !!(delEnv.length || env.META_API_KEY || env.QWEN_API_KEY || env.GPT_OSS_API_KEY);
  const marcar = () => localStorage.setItem(CORE, JSON.stringify(llaves.length || hayEnv ? [MARCA] : []));
  const sueltas = () => { try { return (JSON.parse(localStorage.getItem(CORE) || '[]') || []).filter((k) => typeof k === 'string' && k.trim() && k !== MARCA).map((k) => k.trim()); } catch (_) { return []; } };
  async function guardar(nuevas) {
    // Si no se pudieron leer las llaves guardadas, no se pisan sin confirmar dos veces
    if (fallo && Date.now() - forzar > 30000) { forzar = Date.now(); throw new Error('no pude leer las llaves guardadas. Cierre y abra la app; para reemplazarlas pulse Guardar otra vez'); }
    fallo = false;
    if (P()) await P().guardarLlaves({ json: JSON.stringify(nuevas) });
    llaves = nuevas; Object.keys(bloqueo).forEach((k) => delete bloqueo[k]); marcar();
  }
  window.JARVIS_LLAVES = { leer: async () => { await lista; if (fallo) throw new Error('no pude leer las llaves'); return [...llaves]; }, guardar: async (n) => { await lista; if (!P()) { const c = window.Capacitor; if (c && c.isNativePlatform && c.isNativePlatform()) throw new Error('sin bóveda'); const t = [...new Set([...sueltas(), ...n])]; if (t.length > 5) throw new Error('Ya hay 5 llaves; borre una antes'); if (t.length) localStorage.setItem(CORE, JSON.stringify(t)); return; } if (!n.length) return; const todas = [...new Set([...llaves, ...n])]; if (todas.length > 5) throw new Error('Ya hay 5 llaves; borre una antes'); await guardar(todas); } };
  // Pasa a la bóveda las llaves escritas en el lugar antiguo de la app
  async function migrar() {
    const s = sueltas();
    if (s.length && P()) await guardar([...new Set([...s, ...llaves])].slice(0, 5));
  }
  const lista = (async () => {
    if (P()) llaves = JSON.parse((await P().leerLlaves()).json || '[]');
    await migrar(); if (llaves.length || (hayEnv && !sueltas().length)) marcar();
  })().catch((e) => { if (!llaves.length) fallo = true; console.warn('llaves:', e); });

  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : '';
    if (!url.startsWith('https://generativelanguage.googleapis.com/')) return original(input, init);
    await lista;
    const usar = [...new Set([...delEnv, ...llaves])].slice(0, 5);
    if (!usar.length) return original(input, init);
    const modelo = (url.match(/models\/([^:?]+)/) || [])[1];
    let sinDia = 0;
    for (let i = 0; i < usar.length; i++) {
      const id = modelo + '|' + i;
      if (bloqueo[id] > Date.now()) { if (bloqueo[id + "|d"]) sinDia++; continue; }
      const u = new URL(url); u.searchParams.delete('key');
      const headers = new Headers((init && init.headers) || {}); headers.set('x-goog-api-key', usar[i]);
      const r = await original(u.toString(), { ...init, headers });
      let mala = r.status === 401 || r.status === 403;
      if (r.status === 400) mala = /API.?key/i.test(await r.clone().text());
      if (r.status !== 429 && r.status < 500 && !mala) return r;
      const diaria = r.status === 429 && /PerDay/i.test(await r.clone().text());
      bloqueo[id + '|d'] = diaria; if (diaria) sinDia++;
      bloqueo[id] = Date.now() + (mala || diaria ? 36e5 : 6e4);
    }
    return new Response(JSON.stringify({ error: { message: sinDia === usar.length ? 'SIN_CUOTA_HOY' : 'SATURADO' } }), { status: 429, headers: { 'Content-Type': 'application/json' } });
  };

  function avisoSin() {
    if (document.getElementById('jvk-sin')) return;
    const a = document.createElement('button'); a.type = 'button'; a.id = 'jvk-sin';
    a.textContent = 'Está sin llaves. La voz y el cerebro inteligente no van a funcionar hasta que pegue una llave. Toque aquí para pegarla.';
    a.style.cssText = 'display:block;width:100%;padding:12px 16px;background:#FFF8E1;color:#212121;border:2px solid #FFC107;font:14px sans-serif';
    a.onclick = () => pantalla(true); document.body.prepend(a);
  }

  function pantalla(cancelable) {
    if (document.getElementById('jvk')) return;
    const d = document.createElement('div'); d.id = 'jvk';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;color:#00e5ff;font:16px sans-serif;overflow:auto;padding:48px 24px';
    const estilo = 'display:block;width:100%;box-sizing:border-box;margin:10px 0;padding:14px;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:8px;font-size:16px';
    d.innerHTML = `<h2>Configuración inicial</h2><p id="jvk-n">Tiene ${llaves.length} llaves puestas, Señor. ${llaves.length ? 'Deje vacío lo que no quiera cambiar.' : ''}</p>`
      + [0, 1, 2, 3, 4].map((i) => `<input type="password" autocomplete="off" style="${estilo}" placeholder="Llave ${i + 1}${llaves[i] ? ' (puesta, termina en ' + llaves[i].slice(-4).replace(/[<>"&]/g, '') + ')' : ''}">`).join('')
      + `<button type="button" id="jvk-ok" style="${estilo}">Guardar y continuar</button><button type="button" id="jvk-no" style="${estilo}">${cancelable ? 'Cancelar' : 'Entrar sin llaves'}</button>`;
    document.body.appendChild(d);
    d.querySelector('#jvk-ok').onclick = async () => {
      const nuevas = [...d.querySelectorAll('input')].map((x, i) => x.value.trim() || llaves[i] || '').filter(Boolean);
      const aviso = d.querySelector('#jvk-n');
      if (!nuevas.length) { aviso.textContent = 'Pegue al menos una llave.'; return; }
      try { await guardar(nuevas); d.remove(); const a = document.getElementById('jvk-sin'); if (a) a.remove(); } catch (e) { aviso.textContent = 'No pude guardar: ' + e.message; }
    };
    llaves.forEach((_, i) => { // borrar una llave
      const q = document.createElement('button'); q.type = 'button'; q.textContent = 'Borrar llave ' + (i + 1); q.style.cssText = estilo;
      q.onclick = async () => { try { await guardar(llaves.filter((_, j) => j !== i)); d.remove(); pantalla(true); } catch (e) { d.querySelector('#jvk-n').textContent = 'No pude borrar: ' + e.message; } };
      d.querySelector('#jvk-ok').before(q);
    });
    const no = d.querySelector('#jvk-no'); if (no) no.onclick = () => { if (!cancelable) { localStorage.setItem('jarvis_sin_llaves', '1'); avisoSin(); } d.remove(); };
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await lista;
    if (!llaves.length && !hayEnv) { if (localStorage.getItem('jarvis_sin_llaves')) avisoSin(); else pantalla(false); }
    const boton = (id) => {
      const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = 'Pegar llave / Mis llaves';
      b.style.cssText = 'padding:12px 18px;margin:8px 0;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:8px';
      b.onclick = () => pantalla(true); return b;
    };
    const menu = document.getElementById('m8menu'), m8 = document.getElementById('m8');
    if (menu && m8) {
      const b = boton('jvk-m'); b.style.display = 'none'; m8.appendChild(b);
      menu.addEventListener('click', () => { b.style.display = b.style.display ? '' : 'none'; });
    }
    setInterval(() => {
      migrar().catch(() => {});
      const ref = document.getElementById('jv-s-lang');
      if (ref && !document.getElementById('jvk-a')) (ref.closest('label') || ref).after(boton('jvk-a'));
    }, 2000);
  });
})();
