/* Une datos de dos teléfonos sin duplicar ni resucitar borrados. Reconstruido a partir de las pruebas. */
(function () {
  'use strict';
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const poner = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const de = (o, k, d) => { try { const v = JSON.parse(o[k]); return v == null ? d : v; } catch (_) { return d; } };
  const CLAVES = ['jarvis_cobros_v1', 'jarvis_crm_v1', 'jarvis_tomb_v1', 'jarvis_hud_state_v1', 'jarvis_agenda_v1'];
  function _merge(otro) {
    const res = { agenda: 0, cobros: 0, clientes: 0, ventas: 0, quitados: 0, changed: false };
    const antes = CLAVES.map((k) => localStorage.getItem(k)).join('|');
    const tumbas = Object.assign({}, de(otro, 'jarvis_tomb_v1', {}), leer('jarvis_tomb_v1', {}));
    if (Object.keys(tumbas).length) poner('jarvis_tomb_v1', tumbas);
    for (const [k, campo] of [['jarvis_cobros_v1', 'cobros'], ['jarvis_crm_v1', 'clientes'], ['jarvis_agenda_v1', 'agenda']]) {
      const mio = leer(k, []), suyo = de(otro, k, []), todos = new Map(mio.map((x) => [x.id, x]));
      for (const x of suyo) {
        const y = todos.get(x.id);
        if (!y) { if (!tumbas[x.id]) { todos.set(x.id, x); res[campo]++; } } else if (x.paid && !y.paid) todos.set(x.id, x);
      }
      for (const x of mio) if (tumbas[x.id]) { todos.delete(x.id); res.quitados++; }
      const fin = [...todos.values()].filter((x) => !tumbas[x.id]);
      if (mio.length || fin.length) poner(k, fin);
    }
    const h = leer('jarvis_hud_state_v1', {}), ajenas = de(otro, 'jarvis_hud_state_v1', {}).proSales || [];
    const id = (s) => [s.ts, s.usd, s.qty, s.name].join('~'), mias = h.proSales || [], vistas = new Set(mias.map(id));
    const nuevas = ajenas.filter((s) => !vistas.has(id(s)));
    if (nuevas.length) { h.proSales = mias.concat(nuevas); poner('jarvis_hud_state_v1', h); res.ventas = nuevas.length; }
    res.changed = antes !== CLAVES.map((k) => localStorage.getItem(k)).join('|');
    return res;
  }
  async function sync() {
    const gw = window.JARVIS_GW, c = gw && gw.config();
    if (!c) throw new Error('Conecte su servidor primero.');
    const url = c.url.replace(/\/+$/, '') + '/api/backup', headers = { Authorization: 'Bearer ' + c.token, 'Content-Type': 'application/json' };
    const r = await window.fetch(url + '/latest', { headers });
    if (!r.ok && r.status !== 404) throw new Error('El servidor no respondió.');
    const res = _merge(r.ok ? (await r.json()).data || {} : {}), data = {};
    for (const k of CLAVES) { const v = localStorage.getItem(k); if (v != null) data[k] = v; }
    if (!(await window.fetch(url, { method: 'PUT', headers, body: JSON.stringify({ jarvis: 1, at: new Date().toISOString(), data }) })).ok) throw new Error('No se pudo subir.');
    localStorage.setItem('jv_sync_at', String(Date.now()));
    return res;
  }
  async function auto() {
    if (!window.JARVIS_GW || !window.JARVIS_GW.config() || Date.now() - Number(localStorage.getItem('jv_sync_at') || 0) < 1200000) return null;
    const res = await sync();
    if (res.changed && document.body) { const p = document.getElementById('sy-pill') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'sy-pill' })); p.textContent = 'Datos sincronizados'; p.style.cssText = 'position:fixed;left:16px;right:16px;top:16px;z-index:99;padding:12px;border-radius:24px;background:#03131a;color:#00E5FF;text-align:center'; setTimeout(() => p.remove(), 5000); }
    return res;
  }
  window.JARVIS_SYNC = { _merge, sync, auto, tomb(i) { const t = leer('jarvis_tomb_v1', {}); t[i] = Date.now(); poner('jarvis_tomb_v1', t); }, autoOn: () => localStorage.getItem('jv_sync_auto') === '1' };
  setInterval(() => { if (window.JARVIS_SYNC.autoOn() && !document.hidden && navigator.onLine) auto().catch(() => {}); }, 300000);
})();
