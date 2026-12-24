/* Puente con su servidor (opcional). Sin servidor configurado no toca nada. Reconstruido a partir de las pruebas. */
(function () {
  'use strict';
  const cfg = () => { try { const c = JSON.parse(localStorage.getItem('jarvis_gw_v1')); return c && /^https:\/\//.test(c.url) && c.token ? c : null; } catch (_) { return null; } };
  const base = () => cfg().url.replace(/\/+$/, '');
  const crudo = window.fetch;
  const dormido = (r) => [502, 503, 504].includes(r.status) && !/json/i.test((r.headers && r.headers.get('content-type')) || '');
  async function despertar() {
    for (let i = 0; i < 30; i++) {
      try { const r = await crudo(base() + '/api/health'); if (r.ok && !dormido(r)) return true; } catch (_) {}
      await new Promise((s) => setTimeout(s, 3000));
    }
    return false;
  }
  async function guarded(hacer, opts) {
    const r = await hacer();
    const cuerpo = opts && opts.body;
    if (!dormido(r) || !cfg() || navigator.onLine === false || (cuerpo != null && typeof cuerpo !== 'string')) return r;
    return (await despertar()) ? hacer() : r;
  }
  window.fetch = function (url, opts) {
    const c = cfg(), u = String((url && url.url) || url);
    if (!c || !u.startsWith('https://generativelanguage.googleapis.com/') || typeof url !== 'string') return crudo(url, opts);
    const d = new URL(u); d.searchParams.delete('key');
    const h = new Headers((opts && opts.headers) || {}); h.delete('x-goog-api-key'); h.set('Authorization', 'Bearer ' + c.token);
    const o = Object.assign({}, opts, { headers: h });
    return guarded(() => crudo(base() + '/api/gemini' + d.pathname + d.search, o), o);
  };
  window.JARVIS_GW = { get url() { const c = cfg(); return c ? c.url : ''; }, get token() { const c = cfg(); return c ? c.token : ''; }, config: cfg, _test: { guarded },
    on: () => !!cfg(),
    health: async (ms) => { const t = new AbortController(), id = setTimeout(() => t.abort(), ms || 8000); try { const r = await crudo(base() + '/api/health', { signal: t.signal }); return r.ok && !dormido(r); } finally { clearTimeout(id); } },
    wake: despertar,
    status: () => ({ cloud: { at: Number(localStorage.getItem('jv_sync_at')) || 0 } }) };
})();
