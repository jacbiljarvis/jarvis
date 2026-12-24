/* J.A.R.V.I.S. · PLAN («¿qué hago ahora?») y MUNDO (clima, dólar, búsquedas). Se engancha a JARVIS_BRIEF.voice: no toca core.js. */
(function () {
  'use strict';
  var p2 = function (n) { return String(n).padStart(2, '0'); };
  var V = function (k, d) { try { var v = JSON.parse(localStorage.getItem('jarvis_v4_' + k)); return v == null ? d : v; } catch (_) { return d; } };
  var core = function () { return window.JARVIS_CORE || {}; };
  var NM = function () { try { return (core().config().name || '').replace(/^Señor$/i, '').trim(); } catch (_) { return ''; } };
  var hm = function (t) { var d = new Date(t); return d.getHours() + ':' + p2(d.getMinutes()); };
  var first = function (n) { return String(n || 'cliente').split(' ')[0]; };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ---------- 1) PLAN: qué hacer AHORA, cruzando agenda, avisos, cobros, clientes, tareas y reto ---------- */
  function cands(at) {
    var now = at ? new Date(at) : new Date(), t = now.getTime(), h = now.getHours(), biz = false, out = [];
    var add = function (s, tag, say) { out.push({ s: s, tag: tag, say: say }); };
    try { var A = window.JARVIS_AGENDA; if (A) A.onDay(t).forEach(function (e) {
      if (e.end <= t) return;
      var m = Math.round((e.start - t) / 60000);
      if (e.start <= t) add(0, 'AGENDA', 'Está en ' + e.title + ' hasta las ' + hm(e.end) + '.');
      else if (m <= 60) add(m <= 30 ? 0 : 1, 'AGENDA', e.title + ' empieza en ' + m + ' minutos.');
      else add(6, 'AGENDA', 'Más tarde, a las ' + hm(e.start) + ': ' + e.title + '.');
    }); } catch (_) {}
    V('rem', []).filter(function (r) { return !r.f && r.at >= t - 300000 && r.at < t + 2700000; }).forEach(function (r) { add(1, 'AVISO', 'Aviso a las ' + hm(r.at) + ': ' + r.t + '.'); });
    try { var hot = window.JARVIS_COBROS ? window.JARVIS_COBROS.hot() : []; if (hot.length && biz) add(2, 'COBROS', (hot.length === 1 ? 'Tiene un cobro vencido' : 'Tiene ' + hot.length + ' cobros vencidos') + ', el primero de ' + first(hot[0].name) + '. Escríbele ahora.'); } catch (_) {}
    try { var due = window.JARVIS_CRM ? window.JARVIS_CRM.due() : []; if (due.length && biz) add(3, 'CLIENTES', 'Escriba ahora a ' + due.slice(0, 2).map(function (c) { return first(c.name); }).join(' y ') + '.'); } catch (_) {}
    var d = new Date(t), key = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), T = V('tareas', null);
    if (T && T.day === key) { var pend = (T.items || []).filter(function (x) { return x.t && !x.d; }); if (pend.length) add(4, 'TAREAS', 'Avanza con: ' + pend[0].t + '.'); }
    try { window.JARVIS_BRIEF.build(at).items.forEach(function (it) { if (/EJERCICIO|CUMPLE|MAMÁ/.test(it.tag)) add(5 + it.pri / 10, it.tag, it.say); }); } catch (_) {}
    return out.sort(function (a, b) { return a.s - b.s; });
  }
  function now(at) { return cands(at)[0] || { tag: 'LIBRE', say: 'No tiene nada urgente. Aprovecha para descansar o adelantar un pendiente.' }; }
  function spoken(at) {
    var c = cands(at); if (!c.length) return now(at).say;
    var s = 'Ahora: ' + c[0].say; if (c[1] && (s + ' Después: ' + c[1].say).length <= 270) s += ' Después: ' + c[1].say;
    return s;
  }

  /* ---------- 2) MUNDO: clima, tipo de cambio y búsquedas ---------- */
  var cache = {};
  function cached(k, ms, fn) { var c = cache[k]; if (c && Date.now() - c.t < ms) return Promise.resolve(c.v); return fn().then(function (v) { cache[k] = { t: Date.now(), v: v }; return v; }); }
  function jget(u) { var c = new AbortController(), to = setTimeout(function () { c.abort(); }, 8000); return fetch(u, { signal: c.signal }).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).finally(function () { clearTimeout(to); }); }
  function desc(c) { return c === 0 ? 'despejado' : c <= 3 ? 'parcialmente nublado' : c <= 48 ? 'con neblina' : c <= 57 ? 'con llovizna' : c <= 67 ? 'con lluvia' : c <= 82 ? 'con chubascos' : 'con tormenta'; }
  function fmtWeather(j) {
    var c = j.current, d = j.daily;
    return 'Ahora hay ' + Math.round(c.temperature_2m) + ' grados en Matagalpa, ' + desc(c.weather_code) + '. Hoy llegará a ' + Math.round(d.temperature_2m_max[0]) + ' y bajará a ' + Math.round(d.temperature_2m_min[0]) + '. Probabilidad de lluvia: ' + Math.round(d.precipitation_probability_max[0]) + ' por ciento.';
  }
  var weather = function () { return cached('w', 600000, function () { return jget('https://api.open-meteo.com/v1/forecast?latitude=12.938&longitude=-85.92&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FManagua&forecast_days=1'); }).then(fmtWeather); };
  async function ask(q) {
    var ks = []; try { ks = (JSON.parse(localStorage.getItem('jarvis_gemini_keys_v1') || '[]') || []).filter(function (k) { return typeof k === 'string' && k.trim(); }); } catch (_) {}
    if (!ks.length) throw new Error('keys');
    var body = { systemInstruction: { parts: [{ text: 'Es Jarvis. Responda en español con la información actual que encuentres en la búsqueda, en máximo 3 frases cortas, sin markdown, sin listas, sin URLs, para leerse en voz alta. Si no encuentras nada confiable, dilo. El usuario está en Matagalpa, Nicaragua.' }] }, contents: [{ role: 'user', parts: [{ text: q }] }], tools: [{ googleSearch: {} }], generationConfig: { temperature: 0.3, maxOutputTokens: 400, thinkingConfig: { thinkingLevel: 'low' } } };
    for (var i = 0; i < ks.length; i++) for (var tr = 0; tr < 2; tr++) {
      var r; try { r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=' + encodeURIComponent(ks[i]), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch (_) { break; }
      if (r.ok) { var j = await r.json(), ps = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [], t = ps.filter(function (p) { return p.text && !p.thought; }).map(function (p) { return p.text; }).join(' ').replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim(); if (t) return t.slice(0, 270); break; }
      if (r.status === 400 && body.generationConfig.thinkingConfig) { delete body.generationConfig.thinkingConfig; continue; }
      break;
    }
    throw new Error('ask');
  }
  function later(fn) {
    fn().then(function (t) { return core().say(t, { keepConvo: true }); }).catch(function () { try { core().say('No logré consultarlo ahora, ' + NM() + '. Revise su conexión.', { keepConvo: true }); } catch (_) {} });
    return { say: 'Consultando, ' + NM() + '.' };
  }
  function mine(q) {
    if (/\b(que hago ahora|que toca ahora|que sigue ahora|en que me enfoco|que hago primero|plan del dia|mi plan de hoy)\b/.test(q)) return { say: spoken() };
    if (/\b(clima|va a llover|llover[aá]?|lluvia|que temperatura|cuantos grados|hace calor|hace frio)\b/.test(q)) return later(weather);
    var s = q.match(/^(?:busca en internet|busca en google|averigua|investiga|dime las noticias|noticias de hoy|noticias)\b(.*)$/);
    if (s) { var topic = (s[1] || '').replace(/^ (de|sobre|que|cual es|cuales son) /, ' ').trim(); return later(function () { return ask(topic || 'noticias de hoy en Nicaragua'); }); }
    return null;
  }
  window.JARVIS_PLAN = { now: now, spoken: spoken, cands: cands, voice: mine, _fmtWeather: fmtWeather };

  /* ---------- enganches (sin tocar brief.js ni core.js) ---------- */
  var B = window.JARVIS_BRIEF;
  if (B && typeof B.voice === 'function') { var ov = B.voice; B.voice = function (q) { return mine(q) || ov.apply(B, arguments); }; }
  if (typeof document !== 'undefined') {
    var sh = document.getElementById('lv-parte');
    if (sh && typeof MutationObserver !== 'undefined') new MutationObserver(function () {
      var b = document.getElementById('lv-p-body'); if (!sh.classList.contains('open') || !b) return;
      var old = document.getElementById('lv-now'); if (old) old.remove();
      b.insertAdjacentHTML('afterbegin', '<div class="cl due" id="lv-now"><small style="margin:0 0 2px">Ahora</small>' + esc(now().say) + '</div>');
    }).observe(sh, { attributes: true, attributeFilter: ['class'] });
  }
})();
