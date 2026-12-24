/* Reto de 10 minutos diarios. Datos: jarvis_v4_reto {start, activo, done:{'AAAA-MM-DD':1}} */
(function (g) {
  'use strict';
  const K = 'jarvis_v4_reto', p = (n) => String(n).padStart(2, '0');
  const dia = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const menos = (f, n) => { const [y, m, d] = f.split('-').map(Number); return dia(new Date(y, m - 1, d - n)); };
  function resumen(r, ahora) {
    const n = new Date(ahora), hoy = dia(n);
    const dias = Object.keys((r && r.done) || {}).filter((f) => r.done[f] && f <= hoy).sort().reverse();
    let f = dias.includes(hoy) ? hoy : menos(hoy, 1), racha = 0;
    while (dias.includes(f)) { racha++; f = menos(f, 1); }
    const desde = { dia: hoy, semana: menos(hoy, 6), mes: hoy.slice(0, 8) + '01' };
    const periodo = {};
    for (const k in desde) periodo[k] = dias.filter((x) => x >= desde[k]);
    return { hoy, dias, racha, periodo, hecho: dias.includes(hoy), vacio: !(r && r.activo) && !dias.length };
  }
  const leer = () => { try { return JSON.parse(localStorage.getItem(K)); } catch (_) { return null; } };
  const guardar = (r) => { try { localStorage.setItem(K, JSON.stringify(r)); return true; } catch (_) { return false; } };
  const base = () => { const r = leer() || { start: dia(new Date()), done: {} }; r.done = r.done || {}; r.activo = true; return r; };
  g.JARVIS_RETO = {
    dia, resumen,
    actual: () => resumen(leer(), Date.now()),
    empezar: () => guardar(base()),
    marcar(f) { if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || f > dia(new Date())) return false; const r = base(); r.done[f] = 1; if (!r.start || f < r.start) r.start = f; return guardar(r); },
    borrar(f) { const r = base(); delete r.done[f]; return guardar(r); }
  };
})(globalThis);
