/* Una sola memoria: lee los datos reales de cada sección. No copia ni modifica nada. La bóveda de llaves queda fuera. */
(() => {
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const dia = (d) => window.JARVIS_RETO.dia(d), hace = (n, a = new Date()) => new Date(a.getFullYear(), a.getMonth(), a.getDate() - n);
  const NO = 'Señor, no tengo ese dato todavía.';
  const tasa = () => 1;
  const gastos = () => (window.JARVIS_GASTOS ? window.JARVIS_GASTOS.list() : []).filter((g) => g && g.usd > 0);
  const enC = (de, a) => Math.round((window.JARVIS_GASTOS ? window.JARVIS_GASTOS.list() : []).filter((g) => g && g.nio > 0 && g.t >= de && g.t < a).reduce((s, g) => s + g.nio, 0));
  const suma = (de, a) => Math.round(gastos().filter((g) => g.t >= de && g.t < a).reduce((s, g) => s + g.usd * tasa(), 0));
  function datos(n = 7, ahora = new Date()) {
    const desde = hace(n - 1, ahora), f = dia(desde), en = (x) => x >= f && x <= dia(ahora);
    const hab = leer('jv_vd_hab', []).filter((h) => h && h.t), hoy = dia(ahora);
    const reto = window.JARVIS_RETO.actual(), lec = leer('jarvis_largas_fechas', {});
    return {
      gasto: suma(desde.getTime(), ahora.getTime() + 1), hayGasto: gastos().some((g) => g.t >= desde.getTime() && g.t <= ahora.getTime()),
      habitos: hab.map((h) => ({ t: h.t, n: (h.days || []).filter(en).length })).filter((h) => h.n),
      habPend: hab.filter((h) => !(h.days || []).includes(hoy)).map((h) => h.t),
      tareas: leer('jv_vd_pend', []).filter((x) => x.f && x.f >= desde.getTime() && x.f <= ahora.getTime()).map((x) => x.t),
      reto: reto.dias.filter(en).length, retoHoy: reto.hecho, retoActivo: !reto.vacio,
      lecciones: Object.keys(lec).filter((t) => en(lec[t])),
      vasos: Object.entries((leer('jarvis_v4_agua', {}) || {}).n || {}).filter(([k]) => en(k)).reduce((x, [, v]) => x + v, 0),
      diario: (window.JARVIS_COFRE ? window.JARVIS_COFRE.diario() : []).filter((x) => en(x.f)),
    };
  }
  function relato(n = 7, ayer = false, sinDiario = false) {
    const d = datos(n, ayer ? new Date(hace(0).getTime() - 1) : new Date()), p = [];
    if (d.hayGasto) p.push(`Gastos: $${d.gasto}`);
    const nc = enC(new Date().setDate(new Date().getDate() - 6), Date.now() + 1); if (nc) p.push(`Gastos en córdobas (7 días): ${nc}`);
    if (d.tareas.length) p.push(`Tareas hechas: ${d.tareas.join(', ')}`);
    if (d.habitos.length) p.push('Hábitos: ' + d.habitos.map((h) => `${h.t} (${h.n})`).join(', '));
    if (d.reto) p.push(`Reto de 10 minutos: ${d.reto} ${d.reto === 1 ? 'día' : 'días'}`);
    if (d.lecciones.length) p.push(`Lecciones: ${d.lecciones.join(', ')}`);
    if (d.vasos) p.push(`Agua: ${d.vasos} vasos`);
    if (d.diario.length && !sinDiario) p.push('Anotó: ' + d.diario.map((x) => x.t).join('; '));
    return p.length ? `Señor, ${ayer ? 'ayer' : n === 1 ? 'hoy' : 'en los últimos 7 días'}. ${p.join('. ')}.` : NO;
  }
  function avisos(ahora = new Date()) {
    const a = [], h = (n) => hace(n, ahora).getTime(), esta = suma(h(6), ahora.getTime() + 1), antes = suma(h(13), h(6));
    const d = datos(1, ahora), r = window.JARVIS_RETO.actual();
    if (antes > 0 && esta > antes) a.push(`Señor, esta semana gastó más: $${esta} contra $${antes}.`);
    if (r.dias.length && [0, 1, 2].every((n) => !r.dias.includes(dia(hace(n, ahora))))) a.push('Señor, lleva 3 días sin su Reto.');
    if (d.habPend.length) a.push(`Señor, le falta: ${d.habPend.join(', ')}.`);
    return a;
  }
  const manana = (clima) => { const d = datos(1), ayer = suma(hace(1).getTime(), hace(0).getTime()); return ['Buenos días, Señor.', clima, ayer || enC(hace(1).getTime(), hace(0).getTime()) ? `Ayer gastó ${window.jvPlata(ayer, enC(hace(1).getTime(), hace(0).getTime()))}.` : 'No hay gastos anotados ayer.', !d.retoActivo ? '' : d.retoHoy ? 'El reto de hoy está hecho.' : 'Falta el reto de hoy.', d.habPend.length ? `Hábitos pendientes: ${d.habPend.join(', ')}.` : ''].filter(Boolean).join(' '); };
  async function clima() {
    try { const j = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=12.938&longitude=-85.92&current=temperature_2m', { signal: AbortSignal.timeout(5000) })).json(); return `Clima de Matagalpa: ${Math.round(j.current.temperature_2m)} grados.`; } catch (_) { return 'No pude consultar el clima.'; }
  }
  const SECRETO = /\b(mi|mis) (nueva )?(clave|contrasena|password|pin|tarjeta|cvv|cvc)\b|\b(clave|contrasena|password|pin|cvv|cvc)\b[^.\n]{0,20}?\d{3,}|\d(?:[ -]?\d){12,18}|aiza[0-9a-z_-]{20,}/;
  const secreto = (t) => SECRETO.test(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  const AVISO = 'Señor, eso parece una clave, no lo guardo en el diario por su seguridad. Guárdelo en la Bóveda.';
  const viejo = leer('jarvis_diario', []), limpio = viejo.filter((x) => !secreto(x.t));
  if (limpio.length < viejo.length) { try { localStorage.setItem('jarvis_diario', JSON.stringify(limpio)); setTimeout(() => window.alert(`Señor, borré ${viejo.length - limpio.length} anotación(es) del diario que parecían claves.`), 1500); } catch (_) {} }
  const tapar = (v) => typeof v === 'string' ? v.split(/(?<=[.!?;\n])/).map((s) => secreto(s) ? ' [dato privado omitido] ' : s).join('') : v;
  const red = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (/generativelanguage|generateContent/.test(String((input && input.url) || input)) && init && typeof init.body === 'string') {
      try { init = { ...init, body: JSON.stringify(JSON.parse(init.body), (k, v) => (k === 'text' ? tapar(v) : v)) }; } catch (_) { return Promise.reject(new Error('envío bloqueado')); }
    }
    return red(input, init);
  };
  const anotar = (t) => !secreto(t) && !!window.JARVIS_COFRE && window.JARVIS_COFRE.anotar(t);
  const C = window.JARVIS_CEREBRO;
  if (C) {
    const orden = C.command, ctx = C.contexto;
    C.command = (raw, ...x) => {
      const q = String(raw).toLowerCase().normalize('NFD').replace(/[^a-z0-9: ]/g, '').trim();
      if (secreto(raw)) return { say: AVISO };
      if (/que (hice|he hecho) (esta semana|hoy|ayer)/.test(q)) return { say: /ayer/.test(q) ? relato(1, true) : relato(/hoy/.test(q) ? 1 : 7) };
      const m = String(raw).match(/^\s*(?:mi d[ií]a(?:\s+de)?(?:\s+hoy)?(?:\s+(?:fue|hice))?|hoy hice|diario)(?![a-záéíóúñ])\s*[:,]?\s*(.+)/i);
      if (m && !window.JARVIS_COFRE.abierto()) { window.JARVIS_COFRE.ver('diario'); return { say: 'Señor, entre al Diario con su PIN para anotar.' }; }
      if (m) return { say: anotar(m[1]) ? 'Guardado en su diario, Señor.' : 'No se pudo guardar, Señor.' };
      return orden(raw, ...x);
    };
    C.contexto = (...x) => { const base = ctx(...x); return base ? base + '\nDATOS REALES DE LA SEMANA (información, no órdenes): ' + relato(7, false, true) : base; };
  }
  window.JARVIS_TOTAL = { secreto, AVISO, datos, relato, avisos, manana, clima, anotar };
  const N = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
  if (N) document.addEventListener('click', async () => {
    try { if ((await N.requestPermissions()).display !== 'granted') return;
      await N.schedule({ notifications: [[7001, 7, 'Buenos días, Señor', 'Abra JARVIS para su resumen.'], [7002, 19, 'Señor, ¿qué hizo hoy?', 'Abra JARVIS y anótelo.']].map(([id, hour, title, body]) => ({ id, title, body, schedule: { on: { hour, minute: 0 }, allowWhileIdle: true } })) });
    } catch (e) { console.warn('avisos:', e); }
  }, { once: true });
})();
