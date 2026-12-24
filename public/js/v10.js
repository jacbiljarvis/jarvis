/* v10 anti-futuro: respaldo, aviso Gemini, archivo del diario, diagnóstico, PIN del diario, reto y resumen. */
(() => {
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const dia = (n = 0) => { const a = new Date(); return window.JARVIS_RETO.dia(new Date(a.getFullYear(), a.getMonth(), a.getDate() - n)); };
  const NO = /^(jarvis_gemini_keys_v1|jarvis_gw_v1|jarvis_cloud_v1|jv_lock.*|jv_sync_auto)$/, SI = /^(jarvis|jv|lv)/;
  function aviso(t) {
    const d = document.createElement('button'); d.type = 'button'; d.className = 'v10-aviso'; d.textContent = t + '  ✕'; d.onclick = () => d.remove();
    d.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:9000;padding:14px;border-radius:12px;border:1px solid #38bdf8;background:#07111f;color:#fff;font:15px sans-serif;white-space:pre-line;text-align:left';
    document.body.appendChild(d);
  }
  function armar() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (SI.test(k) && !NO.test(k)) data[k] = localStorage.getItem(k); }
    return JSON.stringify({ jarvis: 10, at: new Date().toISOString(), data });
  }
  function aplicar(txt) {
    const f = JSON.parse(txt); if (f.jarvis !== 10 || !f.data) throw new Error('no es un respaldo v10');
    Object.entries(f.data).forEach(([k, v]) => { if (SI.test(k) && !NO.test(k)) localStorage.setItem(k, v); });
  }
  const respaldar = () => window.JARVIS_COFRE.ver('respaldo'), restaurar = () => window.JARVIS_COFRE.ver('restaurar');
  const tocaRespaldo = (hoy = new Date()) => hoy.getDay() === 0 && leer('jarvis_v10_respaldo', '') < dia(6);
  function archivar() {
    const todo = leer('jarvis_diario', []), lim = dia(90), viejo = todo.filter((x) => x.f < lim);
    if (viejo.length && poner('jarvis_diario_archivo', leer('jarvis_diario_archivo', []).concat(viejo))) poner('jarvis_diario', todo.filter((x) => !(x.f < lim)));
  }
  function semana() {
    const d = [0, 1, 2, 3, 4, 5, 6].map(dia), reto = leer('jarvis_v4_reto', {}).done || {}, agua = leer('jarvis_v4_agua', {}).n || {};
    const lec = Object.values(leer('jarvis_largas_fechas', {})), g = window.JARVIS_GASTOS ? window.JARVIS_GASTOS.list() : [];
    return { reto: d.filter((x) => reto[x]).length, agua: d.filter((x) => agua[x] > 0).length, lecciones: lec.filter((x) => d.includes(x)).length,
      gasto: g.filter((x) => x && x.usd > 0 && d.includes(window.JARVIS_RETO.dia(new Date(x.t)))).reduce((s, x) => s + x.usd, 0) };
  }
  function resumen() {
    const s = semana();
    return `Señor, su semana (últimos 7 días):\n🔥 Reto: ${s.reto} de 7 días\n💧 Agua anotada: ${s.agua} de 7 días\n📚 Lecciones: ${s.lecciones}\n💵 Gastos anotados: US$ ${s.gasto.toFixed(2)}\n${s.reto >= 5 ? '¡Qué máquina! Le felicito.' : s.reto ? `Buen arranque. Le reto a llegar a ${s.reto + 2} días.` : 'El sillón va ganando. Le reto: 10 minutos hoy.'}`;
  }
  const diagnostico = () => window.JARVIS_COFRE.ver('diag');
  const original = window.fetch;
  window.fetch = async function (u, o) {
    const r = await original(u, o);
    if (r.status === 429 && /SIN_CUOTA_HOY/.test(await r.clone().text()) && leer('jarvis_v10_agotado', '') !== dia()) {
      poner('jarvis_v10_agotado', dia()); aviso('Señor, hoy ya usé todo Gemini, sigo con memoria local.');
    }
    return r;
  };
  const C = window.JARVIS_CEREBRO, previo = C.command;
  C.command = function (t, ...m) {
    const s = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/que hice|(ver|lea|leame|muestre|muestreme|abra) (mi |el )?diario/.test(s) && window.JARVIS_LOCK && !window.JARVIS_LOCK.enabled()) { window.JARVIS_LOCK.open(); return { say: 'Señor, primero cree su PIN para usar el diario.' }; }
    if (/resumen (del )?domingo|resumen de (la|mi) semana|^\s*retame/.test(s)) { const say = resumen(); aviso(say); return { say }; }
    return previo.call(this, t, ...m);
  };
  const raiz = [document, ...[...document.body.children].map((e) => e.shadowRoot).filter(Boolean)].find((r) => r.querySelector('#jv-sheet-set'));
  if (raiz) {
    const caja = document.createElement('div');
    [['💾 Respaldar mi J.A.R.V.I.S.', respaldar], ['📂 Restaurar mi J.A.R.V.I.S.', restaurar], ['🩺 Diagnóstico de mi teléfono', diagnostico], ['🏆 Resumen y reto de la semana', () => aviso(resumen())], ['🔒 PIN y huella', () => window.JARVIS_LOCK.open()]].forEach(([t, f]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f;
      b.style.cssText = 'display:block;width:100%;margin:8px 0;padding:13px;border-radius:10px;border:1px solid #38bdf8;background:#07111f;color:#fff;font-size:15px';
      caja.appendChild(b);
    });
    raiz.querySelector('#jv-sheet-set h2').after(caja);
  }
  archivar();
  if (tocaRespaldo()) aviso('Señor, hoy es domingo y falta su respaldo. Está en Ajustes.');
  else if (new Date().getDay() === 0) aviso(resumen());
  window.JARVIS_V10 = { armar, aplicar, archivar, tocaRespaldo, resumen, diagnostico };
})();
