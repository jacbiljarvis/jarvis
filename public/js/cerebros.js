/* Cerebro router: Gemini (voz rápida), Meta (conversación), Qwen (números y código), GPT-OSS (planes grandes).
   Las llaves llegan de .env al compilar (window.JARVIS_ENV). Aquí no hay ninguna escrita. */
(() => {
  'use strict';
  const E = () => window.JARVIS_ENV || {};
  const ORDEN = ['gemini', 'meta', 'qwen', 'gptoss'];
  const C = {
    gemini: { nombre: 'Gemini', area: 'Voz Rápida' },
    meta: { nombre: 'Meta', area: 'Conversación', llave: 'META_API_KEY', url: 'META_BASE_URL', modelo: 'META_MODEL', base: 'https://api.meta.ai/v1', m: 'muse-spark-1.3' },
    qwen: { nombre: 'Qwen', area: 'Números y Código', llave: 'QWEN_API_KEY', url: 'QWEN_BASE_URL', modelo: 'QWEN_MODEL', base: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', m: 'qwen-plus' },
    gptoss: { nombre: 'GPT-OSS', area: 'Planes Grandes', llave: 'GPT_OSS_API_KEY', url: 'GPT_OSS_BASE_URL', modelo: 'GPT_OSS_MODEL', base: 'https://api.groq.com/openai/v1', m: 'openai/gpt-oss-120b' },
  };
  // El orden importa: la primera regla que coincide gana.
  const REGLAS = [
    ['gptoss', /\bplan de ventas\b/, 'un plan de ventas'], ['gptoss', /\bidea\w* (de|para( un)?) negocio/, 'una idea de negocio'],
    ['gptoss', /\bestrategia/, 'una estrategia'], ['gptoss', /\bplan grande\b|\b(haz|hace|hazme|haceme|arma|armame|deme|dame) (un )?plan\b|\bplan de negocio/, 'un plan grande'],
    ['gptoss', /\b(pensa\w*|piensa|piense) (mucho|bien|a fondo)/, 'pensar mucho'],
    ['gemini', /\bchiste/, 'un chiste'], ['gemini', /\bque hora\b|\bla hora\b/, 'la hora'], ['gemini', /\bclima\b|\btiempo hace\b|\bllover|\bllueve/, 'el clima'], ['gemini', /\brespuesta rapida\b|\brapido\b/, 'una respuesta rápida'],
    ['meta', /\btriste|\bme siento\b|\bestoy (mal|solo|sola|estresad\w|deprimid\w|preocupad\w)/, 'hablar porque está triste'], ['meta', /\bmotiva|\banimame|\banimeme/, 'motivación'],
    ['meta', /\b(como|como un|mi) amig[oa]\b/, 'hablar como amigo'], ['meta', /\bbonito\b/, 'hablar bonito'],
    ['qwen', /\bcodigo\b|\bprograma(r|cion)\b|\bbug\b|\bjavascript\b|\bpython\b|\bhtml\b/, 'código'], ['qwen', /\bmatematic|\bcalcul|\bcuanto es\b|\d\s*[-+*/x%]\s*\d|\bporcentaje|\bmultiplic|\bdivid/, 'matemáticas'],
    ['qwen', /\blogica\b|\bacertijo/, 'lógica'], ['qwen', /\bdinero\b|\bplata\b|\bgast[eéo]|\bahorr|\bprecio|\bcordobas?\b|\bdolar/, 'dinero'], ['qwen', /\bcuentas?\b/, 'cuentas'], ['qwen', /\bnumeros?\b/, 'números'],
    ['meta', /\bconsejo|\baconsej/, 'un consejo'], ['meta', /\bespanol\b|\bortografia\b/, 'español'],
  ];
  const plano = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const elegir = (texto) => { const q = plano(texto), r = REGLAS.find((x) => x[1].test(q)); return r ? { id: r[0], por: r[2] } : { id: 'gemini', por: 'hablar normal' }; };
  const bloqueo = {};
  const api = { ultimo: '', elegir, reiniciar: () => Object.keys(bloqueo).forEach((k) => delete bloqueo[k]) };
  api.tarjetas = () => ORDEN.map((id) => {
    const n = id === 'gemini' ? (E().GEMINI || []).length : (E()[C[id].llave] ? 1 : 0);
    return `${C[id].nombre} = ${C[id].area}\n${n ? `${n} llave(s) del .env` : id === 'gemini' ? 'Usa las llaves guardadas en el teléfono' : 'Sin llave'}`;
  });
  window.JARVIS_CEREBROS = api;

  function anunciar(t) {
    api.ultimo = t;
    window.dispatchEvent(new CustomEvent('jarvis-cerebro', { detail: t }));
    let a = document.getElementById('cerebro-aviso');
    if (!a) {
      a = document.createElement('div'); a.id = 'cerebro-aviso'; a.setAttribute('role', 'status');
      a.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:2147483500;pointer-events:none;padding:10px;border-radius:12px;border:1px solid #00e5ff;background:#06141c;color:#e6f7ff;font:14px ArcInter,sans-serif;text-align:center';
      document.body.appendChild(a);
    }
    a.textContent = t; a.hidden = false; clearTimeout(anunciar.t); anunciar.t = setTimeout(() => { a.hidden = true; }, 6000);
  }
  const comoGemini = (texto, sse, tokens) => {
    const j = JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] }, finishReason: 'STOP' }], usageMetadata: { totalTokenCount: tokens || 0 } });
    return new Response(sse ? `data: ${j}\n\n` : j, { status: 200, headers: { 'Content-Type': sse ? 'text/event-stream' : 'application/json' } });
  };

  const red = window.fetch.bind(window);
  // En el APK se usa el HTTP de Android, porque algunos proveedores no permiten llamadas desde el WebView.
  async function enviar(url, llave, cuerpo, senal) {
    const headers = { 'Content-Type': 'application/json', ...(window.JARVIS_PRO ? window.JARVIS_PRO.cabeceras() : { Authorization: `Bearer ${llave}` }) };
    const nativo = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.CapacitorHttp;
    if (nativo) {
      const r = await nativo.request({ method: 'POST', url, headers, data: cuerpo, connectTimeout: 8000, readTimeout: 20000 });
      if (senal?.aborted) throw new DOMException('cancelado', 'AbortError');
      return { status: r.status, json: typeof r.data === 'string' ? JSON.parse(r.data || '{}') : r.data };
    }
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000), parar = () => ctl.abort();
    senal?.addEventListener('abort', parar);
    try {
      const r = await red(url, { method: 'POST', headers, body: JSON.stringify(cuerpo), signal: ctl.signal });
      return { status: r.status, json: await r.json().catch(() => ({})) };
    } finally { clearTimeout(to); senal?.removeEventListener('abort', parar); }
  }
  async function otro(id, g, senal) {
    const c = C[id], texto = (p) => (p?.parts || []).map((x) => x.text || '').join('');
    const messages = [{ role: 'system', content: texto(g.systemInstruction) || 'Es J.A.R.V.I.S. Responda en español.' }]
      .concat(g.contents.map((m) => ({ role: m.role === 'model' ? 'assistant' : 'user', content: texto(m) })));
    const r = await enviar(window.JARVIS_PRO ? `${window.JARVIS_PRO.servidor}/api/brain/${id}` : `${(E()[c.url] || c.base).replace(/\/$/, '')}/chat/completions`, E()[c.llave],
      { model: E()[c.modelo] || c.m, messages, max_tokens: Math.max(2048, g.generationConfig?.maxOutputTokens || 0) }, senal);
    if (r.status < 200 || r.status > 299) return { status: r.status };
    const t = String(r.json?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    return { status: t ? 200 : 502, t, tokens: r.json?.usage?.total_tokens };
  }

  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : '';
    if (!url.startsWith('https://generativelanguage.googleapis.com/') || typeof init?.body !== 'string') return red(input, init);
    let g; try { g = JSON.parse(init.body); } catch (_) { return red(input, init); }
    // Voz hablada, fotos y búsqueda en Google solo las sabe hacer Gemini.
    const soloGemini = g.generationConfig?.responseModalities || g.tools || !g.contents || g.contents.some((c) => (c.parts || []).some((p) => p.inline_data || p.inlineData));
    if (soloGemini) return red(input, init);
    const ultimo = [...g.contents].reverse().find((c) => c.role !== 'model');
    const { id: area, por } = elegir((ultimo?.parts || []).map((p) => p.text || '').join(' '));
    const sse = url.includes('streamGenerateContent'), i = ORDEN.indexOf(area);
    let fallos = 0, sinRed = 0, ultimoError = null;
    for (const id of ORDEN.slice(i).concat(ORDEN.slice(0, i))) {
      if (id !== 'gemini' && ((!E()[C[id].llave] && !window.JARVIS_PRO) || bloqueo[id] > Date.now())) continue;
      const avisar = () => anunciar(id === area ? `Señor, estoy usando ${C[id].nombre} porque me pediste ${por}` : `Señor, estoy usando ${C[id].nombre} porque ${C[area].nombre} no está disponible (me pediste ${por})`);
      try {
        if (id === 'gemini') {
          const r = await red(input, init);
          const llaveMala = r.status === 400 && /API.?key/i.test(await r.clone().text());
          if (r.ok) { avisar(); return r; }
          if (![401, 403, 429].includes(r.status) && r.status < 500 && !llaveMala) return r; // la app tiene su propio reintento
        } else {
          const r = await otro(id, g, init.signal);
          if (r.status === 200) { avisar(); return comoGemini(r.t, sse, r.tokens); }
          bloqueo[id] = Date.now() + ([401, 402, 403].includes(r.status) ? 36e5 : 6e4);
        }
        fallos++;
      } catch (e) {
        if (init.signal?.aborted) throw e;
        sinRed++; ultimoError = e;
      }
    }
    if (!fallos && sinRed && navigator.onLine === false) throw ultimoError; // sin internet no es cansancio
    const ocupado = window.JARVIS_OCUPADO();
    anunciar(ocupado);
    return comoGemini(JSON.stringify({ say: ocupado, actions: [] }), sse, 0);
  };
})();
