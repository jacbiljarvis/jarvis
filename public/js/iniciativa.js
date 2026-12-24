/* Iniciativa propia: Jarvis habla primero, solo con datos reales (JARVIS_INIT) */
(function () {
  'use strict';
  const LOG = 'jarvis_init_log', ON = 'jarvis_init_on', MAXDAY = 4, GAP = 45 * 60000;
  const p2 = (n) => String(n).padStart(2, '0');
  const dk = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const hudS = () => { try { return JSON.parse(localStorage.getItem('jarvis_hud_state_v1')) || {}; } catch (_) { return {}; } };
  const core = () => window.JARVIS_CORE;
  const N = () => { try { return (core().config().name || '').replace(/^Señor$/i, '').trim(); } catch (_) { return ''; } };
  const enabled = () => localStorage.getItem(ON) !== '0';
  const rd = () => { try { const v = JSON.parse(localStorage.getItem(LOG)); return v && v.day === dk() ? v : { day: dk(), done: {}, n: 0, last: 0 }; } catch (_) { return { day: dk(), done: {}, n: 0, last: 0 }; } };
  const wr = (v) => { try { localStorage.setItem(LOG, JSON.stringify(v)); } catch (_) {} };
  const sales = () => (Array.isArray(hudS().proSales) ? hudS().proSales : []);
  const todaySales = () => sales().filter((s) => dk(new Date(s.ts)) === dk());
  const monthUsd = () => { const n = new Date(); return sales().filter((s) => { const d = new Date(s.ts); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth(); }).reduce((a, s) => a + (Number(s.usd) || 0), 0); };
  const first = (n) => String(n).split(' ')[0];
  const names = (a) => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0];

  // Cada regla devuelve texto o null. Solo cuentan datos reales del teléfono.
  const RULES = [
    { id: 'semanal', ok: (h) => new Date().getDay() === 0 && h >= 17 && h < 20, say: () => { const R = window.JARVIS_REPORT; return R ? `${N()}, su reporte semanal. ${R.build().say}` : null; } }
  ];

  function tick(force, hourTest) {
    if (!enabled() && !force) return null;
    const c = core(); if (!c || !c.say) return null;
    const now = new Date(), h = hourTest != null ? hourTest : now.getHours() + now.getMinutes() / 60;
    if (window.JARVIS_LOCKED && !force) return null;
    if (!force) {
      if (h < 6.5 || h >= 21.5 || document.hidden) return null;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    }
    const st = rd();
    if (!force && (st.n >= MAXDAY || Date.now() - st.last < GAP)) return null;
    for (const r of RULES) {
      if (st.done[r.id] || !r.ok(Math.floor(h))) continue;
      let txt = null; try { txt = r.say(); } catch (_) {}
      st.done[r.id] = 1;                       // se evalúa una sola vez al día, haya o no algo que decir
      if (!txt) { wr(st); continue; }
      st.n++; st.last = Date.now(); wr(st);
      try { c.say(txt); } catch (_) {}
      return { rule: r.id, text: txt };
    }
    wr(st); return null;
  }
  // Avisos nativos (suenan con la app cerrada): se recalculan con los datos de hoy.
  const SLOTS = [];
  function planNative() {
    const N_ = window.JARVIS_NATIVE; if (!enabled() || !N_ || !N_.schedule) return null;
    const items = [], now = Date.now();
    for (let d = 0; d < 2; d++) for (const sl of SLOTS) {
      const t = new Date(); t.setDate(t.getDate() + d); t.setHours(sl.h, sl.m, 0, 0); if (t.getTime() <= now + 60000) continue;
      const r = RULES.find((x) => x.id === sl.rule); let txt = null;
      if (d === 0 || !sl.generic) { try { txt = r.say(); } catch (_) {} } else txt = sl.generic;
      if (!txt && d > 0 && sl.generic) txt = sl.generic;
      if (txt) items.push({ id: sl.id + d * 10, at: t.getTime(), title: sl.title, text: txt });
    }
    { const t = new Date(); t.setHours(18, 0, 0, 0); t.setDate(t.getDate() + ((7 - t.getDay()) % 7)); if (t.getTime() <= now + 60000) t.setDate(t.getDate() + 7);
      const R = window.JARVIS_REPORT, hoy = dk(t) === dk(new Date());
      items.push({ id: 5, at: t.getTime(), title: 'Reporte semanal', text: hoy && R ? R.build().say : 'Su reporte semanal está listo. Ábralo en Jarvis.' }); }
    N_.schedule(items).catch(() => {}); return items;
  }
  setTimeout(planNative, 15000); setInterval(planNative, 30 * 60000);
  window.addEventListener('jarvis-data', () => setTimeout(planNative, 1500)); document.addEventListener('visibilitychange', () => { if (document.hidden) planNative(); });
  setTimeout(() => tick(), 12000); setInterval(() => tick(), 60000);

  const anchor = document.getElementById('jv-s-bk');
  if (anchor) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'jv-btn ghost'; b.id = 'jv-s-init';
    const label = () => 'Iniciativa de JARVIS: ' + (enabled() ? 'ON' : 'OFF');
    b.textContent = label(); b.addEventListener('click', () => { localStorage.setItem(ON, enabled() ? '0' : '1'); b.textContent = label(); });
    anchor.insertAdjacentElement('beforebegin', b);
  }
  window.JARVIS_INIT = { tick, enabled, planNative, rules: RULES.map((r) => r.id) };
})();
