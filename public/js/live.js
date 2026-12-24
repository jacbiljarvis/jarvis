/* Pantalla principal con datos reales, aviso de respaldo, notificaciones nativas */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i);
  const p2 = (n) => String(n).padStart(2, '0');
  const dk = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const day0 = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  const V = (k, d) => { try { const v = JSON.parse(localStorage.getItem('jarvis_v4_' + k)); return v == null ? d : v; } catch (_) { return d; } };
  const hudS = () => { try { return JSON.parse(localStorage.getItem('jarvis_hud_state_v1')) || {}; } catch (_) { return {}; } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const WATER_GOAL = 8;

  function collect() {
    const today = dk(), T = V('tareas', null), items = T && T.day === today ? T.items : [];
    const filled = items.filter((x) => x.t), pend = filled.filter((x) => !x.d);
    const reto = V('reto', null), agua = V('agua', { n: {} }), dia = V('dia', null);
    const retoIdx = reto ? Math.round((day0(today) - day0(reto.start)) / 864e5) + 1 : 0;
    const retoDone = reto ? Object.keys(reto.done || {}).length : 0;
    const vasos = (agua.n && agua.n[today]) || 0;
    const rems = V('rem', []).filter((r) => !r.f && r.at > Date.now()).sort((a, b) => a.at - b.at);
    const mom = V('mom', null), bd = V('bd', []);
    const t0 = day0(today), now = new Date();
    const cumples = bd.map((b) => { let n = new Date(now.getFullYear(), b.m - 1, b.d).getTime(); if (n < t0) n = new Date(now.getFullYear() + 1, b.m - 1, b.d).getTime(); return { n: b.n, left: Math.round((n - t0) / 864e5) }; }).filter((b) => b.left <= 7).sort((a, b) => a.left - b.left);
    const h = hudS();
    return {
      ejercicio: !!(reto && reto.done && reto.done[today]), retoOn: !!reto && retoIdx <= 30, retoIdx, retoDone,
      tareasSinEscribir: 3 - filled.length, tareasPend: pend.length, tareasHechas: filled.length - pend.length, sigTarea: pend[0] && pend[0].t,
      vasos, sigRem: rems[0], mom: mom && mom.ph ? (mom.last ? Math.round((t0 - day0(mom.last)) / 864e5) : 99) >= (mom.ev || 2) : false,
      cumples, dineroHoy: h.dineroHoyDay === today || h.dineroHoyDay === '' || h.dineroHoyDay == null ? Number(h.dineroHoy) || 0 : 0,
    };
  }
  const fmtHora = (t) => { const d = new Date(t), hoy = dk() === dk(d); return (hoy ? '' : p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' ') + p2(d.getHours()) + ':' + p2(d.getMinutes()); };

  // Lo que falta hoy (lo usan la pantalla principal y el widget)
  function faltaOf(c) {
    const falta = [];
    if (c.retoOn && !c.ejercicio) falta.push('ejercicio de 10 min');
    const nt = c.tareasPend + c.tareasSinEscribir; if (nt > 0) falta.push(nt + (nt === 1 ? ' tarea' : ' tareas'));
    if (V('agua', { on: false }).on && c.vasos < WATER_GOAL) falta.push('agua (' + c.vasos + '/' + WATER_GOAL + ')');
    const _dc0 = window.JARVIS_CRM ? window.JARVIS_CRM.due().length : 0; if (_dc0) falta.push(_dc0 + ' por escribir');
    return falta;
  }
  function summary() {
    const c = collect(), falta = faltaOf(c);
    return {
      day: dk(), ok: !falta.length, falta,
      line1: falta.length ? 'Le falta: ' + falta.join(' · ') : 'Hoy lo tiene todo al día',
      line2: '',
      line3: c.sigTarea ? 'Sigue: ' + c.sigTarea : (c.sigRem ? 'Aviso ' + fmtHora(c.sigRem.at) + ': ' + c.sigRem.t : ''),
    };
  }

  function render() {
    if (!$('lv-resumen')) return;
    const c = collect(), falta = faltaOf(c);
    const lines = [];
    lines.push(falta.length ? 'Le falta: ' + esc(falta.join(' · ')) : '<span class="ok">Hoy lo tiene todo al día.</span>');
    const dueC = window.JARVIS_CRM ? window.JARVIS_CRM.due() : [];
    if (dueC.length) { lines.push('Escribir hoy: ' + esc(dueC.slice(0, 3).map((x) => x.name.split(' ')[0]).join(', ')) + (dueC.length > 3 ? ' (+' + (dueC.length - 3) + ')' : '')); }
    if (c.mom) lines.push('Escríbele o llama a su mamá.');
    if (c.cumples.length) lines.push('Cumpleaños: ' + esc(c.cumples.slice(0, 2).map((b) => b.n + (b.left === 0 ? ' (Hoy)' : ' en ' + b.left + ' d')).join(', ')));
    $('lv-resumen').innerHTML = '<b>Mi día</b>' + lines.join('<br>');
    $('lv-hoy-v').textContent = falta.length ? 'Faltan ' + falta.length : 'Al día';
    $('lv-hoy-tag').textContent = c.tareasHechas + '/3 Tareas';
    $('lv-hoy-s').textContent = falta.length ? falta.join(' · ') : 'Todo cumplido';
    $('lv-reto-v').textContent = c.retoOn ? 'Día ' + c.retoIdx + '/30' : (c.retoIdx > 30 ? 'COMPLETO' : 'Sin iniciar');
    $('lv-reto-tag').textContent = c.retoDone + ' Hechos';
    $('lv-reto-s').textContent = c.ejercicio ? 'Hoy cumplido' : 'Hoy falta ejercicio';
    $('lv-reto-b').style.width = Math.min(100, Math.round((c.retoDone / 30) * 100)) + '%';
    $('lv-next-v').textContent = c.sigTarea || 'Sin tareas';
    $('lv-next-s').textContent = c.sigRem ? 'Aviso ' + fmtHora(c.sigRem.at) + ': ' + c.sigRem.t : 'Sin avisos próximos';
  }
  function goV4() { const t = document.querySelector('[data-vent-tab="4"]'); if (t) t.click(); }
  ['lv-resumen', 'lv-hoy', 'lv-reto', 'lv-next'].forEach((id) => { const e = $(id); if (e) e.addEventListener('click', goV4); });

  /* ---------- respaldo semanal con aviso ---------- */
  const BK = 'jarvis_bk_last';
  function bkCheck() {
    const b = $('lv-bk'); if (!b) return;
    const hasData = !!localStorage.getItem('jarvis_hud_state_v1') || !!localStorage.getItem('jarvis_v4_tareas');
    const last = Number(localStorage.getItem(BK) || localStorage.getItem('jv_bk_seed') || 0);
    if (!last && hasData) { localStorage.setItem('jv_bk_seed', String(Date.now() - 6 * 864e5)); return; } // primer aviso en ~1 día (marca falsa aparte: no cuenta como respaldo real)
    b.classList.toggle('show', hasData && Date.now() - last > 7 * 864e5);
  }
  if ($('lv-bk')) $('lv-bk').addEventListener('click', () => {
    const btn = $('jv-s-bk'); if (!btn) return;
    btn.click(); $('lv-bk').classList.remove('show');
  });

  /* ---------- pausa de animaciones cuando no se ven ---------- */
  const setHidden = () => document.body.classList.toggle('app-hidden', document.hidden);
  document.addEventListener('visibilitychange', setHidden); setHidden();

  /* ---------- puente a notificaciones nativas (solo dentro del APK de Capacitor) ---------- */
  const cap = window.Capacitor, LN = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.LocalNotifications;
  async function schedule() {
    if (!LN) return;
    try {
      const perm = await LN.requestPermissions(); if (perm.display !== 'granted') return;
      const pend = await LN.getPending(); if (pend.notifications && pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map((n) => ({ id: n.id })) });
      const out = [], mk = (id, title, body, extra) => out.push(Object.assign({ id, title, body, schedule: {}, smallIcon: 'ic_stat_icon', channelId: 'jarvis' }, extra));
      try { await LN.createChannel({ id: 'jarvis', name: 'Jarvis', importance: 5, vibration: true }); } catch (_) {}
      { const n6 = new Date(); n6.setHours(6, 0, 0, 0); if (n6 <= new Date()) n6.setDate(n6.getDate() + 1);
        let body6 = 'Buenos días. Revise sus 3 tareas del día.'; try { if (window.JARVIS_BRIEF) body6 = window.JARVIS_BRIEF.short(n6.getTime()); } catch (_) {}
        mk(10 + 9, 'Parte del día', body6, { schedule: { at: n6, allowWhileIdle: true } });
        // Si no abres la app en un par de días, el aviso de las 6:00 sigue sonando (con texto genérico).
        for (let d = 1; d <= 2; d++) { const nx = new Date(n6.getTime()); nx.setDate(nx.getDate() + d); mk(70 + d, 'Parte del día', 'Buenos días. Revise sus 3 tareas del día.', { schedule: { at: nx, allowWhileIdle: true } }); } }
      { const r = JSON.parse(localStorage.getItem('jarvis_v4_reto') || 'null'), [hh, mm] = (localStorage.getItem('jarvis_reto_hora') || '18:00').split(':').map(Number);
        if (r && (r.activo || Object.keys(r.done || {}).length)) for (let d = 0; d < 7; d++) { const at = new Date(); at.setDate(at.getDate() + d); at.setHours(hh, mm, 0, 0); if (at > new Date() && !(r.done || {})[window.JARVIS_RETO.dia(at)]) mk(80 + d, 'Reto de 10 minutos', 'Señor, su reto de hoy está pendiente.', { schedule: { at, allowWhileIdle: true } }); } }
      const agua = V('agua', { on: false }); if (agua.on) for (let h = 8; h <= 20; h += 2) mk(30 + h, 'J.A.R.V.I.S.', 'Levántate y toma agua.', { schedule: { on: { hour: h, minute: 0 }, allowWhileIdle: true } });
      // Avisos diarios de las 7 a. m. y 7 p. m. (los dispara Android).
      for (const [h, t, b] of [[7, 'Buenos días, Señor', 'Revise sus tareas de hoy.'], [19, 'Señor, ¿qué hizo hoy?', 'Abra JARVIS y anótelo.']]) mk(5000 + h, t, b, { schedule: { on: { hour: h, minute: 0 }, allowWhileIdle: true } });
      V('rem', []).filter((r) => !r.f && r.at > Date.now()).slice(0, 40).forEach((r, i) => mk(1000 + i, 'Recordatorio', r.t, { schedule: { at: new Date(r.at), allowWhileIdle: true } }));
      try { if (window.JARVIS_AGENDA) window.JARVIS_AGENDA.upcoming(40).forEach((e, i) => { const w = Math.max(Date.now() + 5000, e.start - (e.remind || 0) * 60000); if (w < e.end) mk(2000 + i, 'Agenda · ' + e.title, (e.remind ? 'En ' + e.remind + ' min · ' : 'Ahora · ') + fmtHora(e.start) + (e.note ? ' · ' + e.note : ''), { schedule: { at: new Date(w), allowWhileIdle: true } }); }); } catch (_) {}
      await LN.schedule({ notifications: out });
    } catch (e) { console.warn('notificaciones nativas:', e); }
  }
  let schedTm = 0; const reschedule = () => { clearTimeout(schedTm); schedTm = setTimeout(schedule, 1500); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) reschedule(); });
  window.addEventListener('jarvis-agenda', reschedule);
  setInterval(reschedule, 5 * 60000);

  window.JARVIS_LIVE = { render, summary };
  render(); bkCheck(); reschedule();
  setInterval(() => { if (!document.hidden) render(); }, 15000);
  setInterval(bkCheck, 600000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); bkCheck(); } });
  window.addEventListener('storage', render);
  window.addEventListener('hashchange', render);
})();
