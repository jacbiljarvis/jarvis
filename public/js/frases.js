/* Cerebro de frases (public/cerebro_frases.json). Exactas: antes que la IA. Parecidas: solo si ninguna orden real aplicó. */
(function () {
  'use strict';
  const RELLENO = new Set('el la los las un una unos unas de del al a en y me te le mi tu su jarvis senor oye porfa favor pues'.split(' '));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const limpio = (s) => norm(s).replace(/^(?:(?:oye|hey) )?(?:jarvis |yarvis )/, '');
  const claves = (s) => new Set(limpio(s).split(' ').filter((w) => w && !RELLENO.has(w)));
  let exactas = new Map(), lista = [], chistes = [], chiste = 0;
  const lista_ = fetch('/cerebro_frases.json').then((r) => r.json()).then((d) => {
    chistes = d.chistes || [];
    lista = d.frases.map((f) => ({ ...f, k: claves(f.pregunta) }));
    exactas = new Map(d.frases.map((f) => [norm(f.pregunta), f]));
  }).catch((e) => console.warn('frases:', e));

  // Parecido estricto: ante la duda no contesta, para no responder otra cosa.
  function parecida(raw) {
    const q = claves(raw); if (q.size < 2 || /\d/.test(raw)) return null;
    let mejor = null, nota = 0, empate = false;
    for (const f of lista) {
      let com = 0; q.forEach((w) => { if (f.k.has(w)) com++; });
      if (com < 2 || q.has('no') !== f.k.has('no')) continue;
      const p = (2 * com) / (q.size + f.k.size);
      if (p > nota) { nota = p; mejor = f; empate = false; } else if (p === nota && mejor && f.respuesta !== mejor.respuesta) empate = true;
    }
    return nota >= 0.8 && !empate ? mejor : null;
  }

  const hora = (o, d = new Date()) => d.toLocaleString('es-NI', { timeZone: 'America/Managua', ...o });
  const hoyNica = () => { const [a, m, d] = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Managua' }).split('-').map(Number); return { a, t: Date.UTC(a, m - 1, d) }; };
  const faltan = (mes, dia) => { const h = hoyNica(); let t = Date.UTC(h.a, mes - 1, dia); if (t < h.t) t = Date.UTC(h.a + 1, mes - 1, dia); return Math.round((t - h.t) / 864e5); };
  async function clima() {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 7000);
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=12.136&longitude=-86.251&current=temperature_2m,precipitation', { signal: c.signal });
      const x = (await r.json()).current;
      return Math.round(x.temperature_2m) + ' grados y ' + (x.precipitation > 0 ? 'está lloviendo' : 'no está lloviendo');
    } finally { clearTimeout(t); }
  }
  async function mensajes() {
    if (window.JARVIS_PRO && navigator.onLine) await window.JARVIS_PRO.verificar();
    const u = JSON.parse(localStorage.getItem('jarvis_pro_uso') || 'null');
    if (!u) return 'No pude leer su contador, Señor. Revise su internet.';
    return u.l >= 1e9 ? 'Usted no tiene límite, Señor.' : `Le quedan ${Math.max(0, u.l - u.u)} de ${u.l} consultas de hoy, Señor.`;
  }
  async function valor(a) {
    const manana = new Date(Date.now() + 864e5);
    if (a === 'hora') return hora({ hour: 'numeric', minute: '2-digit' });
    if (a === 'fecha') return hora({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (a === 'dia_semana') return hora({ weekday: 'long' });
    if (a === 'mes') return hora({ month: 'long' });
    if (a === 'anio') return hora({ year: 'numeric' });
    if (a === 'manana') return hora({ weekday: 'long', day: 'numeric', month: 'long' }, manana);
    if (a === 'navidad') return faltan(12, 25);
    if (a === 'fin_anio') return faltan(1, 1);
    if (a === 'chiste') return chistes[chiste++ % chistes.length];
    if (a === 'recordatorios') { const l = JSON.parse(localStorage.getItem('jarvis_core_rem_v1') || '[]'); return l.length ? l.map((r) => r.text).join('. ') + '.' : 'ninguno pendiente, Señor.'; }
    if (a === 'tareas') {
      const t = window.JARVIS_ARC && window.JARVIS_ARC.pendientes ? window.JARVIS_ARC.pendientes() : [];
      const ag = window.JARVIS_AGENDA && window.JARVIS_AGENDA.voice('que tengo hoy', 'qué tengo hoy', 'Señor');
      return (t.length ? 'Tareas pendientes: ' + t.map((x) => x.t).join('. ') + '.' : 'No tiene tareas pendientes, Señor.') + (ag && ag.say ? ' ' + ag.say : '');
    }
    if (a === 'mensajes') return mensajes();
    return '';
  }

  // Solo para consejos e ideas: con internet la IA amplía, sin poder añadir cifras nuevas.
  async function mejorar(raw, base) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=servidor', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: c.signal,
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `Eres J.A.R.V.I.S. Responde en español, máximo 3 frases, tratando de «Señor». Amplía esta respuesta base sin inventar precios, cifras, botones ni funciones.\nPregunta: ${raw}\nRespuesta base: ${base}` }] }] }),
      });
      if (!r.ok) return base;
      const s = ((await r.json()).candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').replace(/[*#_`]/g, '').trim();
      const cifras = (x) => x.match(/\d+/g) || [];
      return s && s.length < 600 && cifras(s).every((n) => cifras(base).includes(n)) ? s : base;
    } catch (_) { return base; } finally { clearTimeout(t); }
  }

  async function responder(f, raw) {
    let say = f.respuesta;
    if (/^(clima|temperatura|lluvia)$/.test(f.accion)) {
      try { say = say.replace('{v}', await clima()); } catch (_) { say = 'Sin internet no puedo consultar el clima, Señor.'; }
    } else if (say.includes('{v}')) say = say.replace('{v}', await valor(f.accion));
    const abrir = (f.accion.match(/^abrir_(\w+)/) || [])[1];
    if (abrir && window.JARVIS_ARC && window.JARVIS_ARC.abrir) setTimeout(() => window.JARVIS_ARC.abrir(abrir), 300);
    if (f.mejorar && navigator.onLine) say = await mejorar(raw, say);
    return { say };
  }

  window.JARVIS_OCUPADO = () => 'Señor, ahorita estoy ocupado. Probá en un momento o pedime la hora' + (!window.JARVIS_SUS || window.JARVIS_SUS.puede('chistes') ? ' o un chiste.' : '.');
  window.JARVIS_FRASES = {
    lista: lista_, parecidaA: parecida,
    async exacta(raw) { await lista_; const f = exactas.get(norm(raw)) || exactas.get(limpio(raw)); return f ? responder(f, raw) : null; },
    async parecida(raw) { await lista_; const f = parecida(raw); return f ? responder(f, raw) : null; },
    noSe() { return navigator.onLine ? window.JARVIS_OCUPADO() : 'Señor, para responder eso necesito internet.'; },
  };
})();
