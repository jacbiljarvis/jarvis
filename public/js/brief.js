/* Parte del día (JARVIS_BRIEF) */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i);
  const p2 = (n) => String(n).padStart(2, '0');
  const dk = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const day0 = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  const V = (k, d) => { try { const v = JSON.parse(localStorage.getItem('jarvis_v4_' + k)); return v == null ? d : v; } catch (_) { return d; } };
  const hudS = () => { try { return JSON.parse(localStorage.getItem('jarvis_hud_state_v1')) || {}; } catch (_) { return {}; } };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const core = () => window.JARVIS_CORE;
  const nameOf = () => { try { return (core().config().name || '').replace(/^Señor$/i, '').trim(); } catch (_) { return ''; } };
  const first = (n) => String(n).split(' ')[0];
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  /* Devuelve las partes del parte con prioridad (menor = más importante). Solo usa datos reales. */
  function build(at) {
    const now = at ? new Date(at) : new Date(), today = dk(now), t0 = day0(today), N = nameOf(), items = [], before = now.getHours() < 12 ? ' antes del mediodía' : ' antes de que acabe el día';
    const add = (pri, tag, txt, say) => items.push({ pri, tag, txt, say: say || txt });
    const sales = Array.isArray(hudS().proSales) ? hudS().proSales : [];
    const byDay = {}; sales.forEach((s) => { const k = dk(new Date(s.ts)), o = byDay[k] || (byDay[k] = { n: 0, usd: 0 }); o.n += s.qty || 1; o.usd += Number(s.usd) || 0; });
    const dAgo = (i) => dk(new Date(t0 - i * 864e5));
    const y = byDay[dAgo(1)], firstSale = sales.length ? Math.min(...sales.map((s) => s.ts)) : 0;
    let dry = 0; if (firstSale) for (let i = 1; i <= 30; i++) { if (day0(dAgo(i)) < day0(dk(new Date(firstSale)))) break; if (byDay[dAgo(i)]) break; dry++; }
    // ejercicio / reto
    const reto = V('reto', null);
    if (reto && reto.start) {
      const idx = Math.round((t0 - day0(reto.start)) / 864e5) + 1;
      if (idx >= 1 && idx <= 30) {
        let miss = 0, run = 0;
        for (let i = 1; i < idx; i++) { if (reto.done && reto.done[dAgo(i)]) break; miss++; }
        for (let i = 1; i < idx; i++) { if (!(reto.done && reto.done[dAgo(i)])) break; run++; }
        const doneToday = !!(reto.done && reto.done[today]);
        if (!doneToday) {
          if (miss >= 4) add(1, 'EJERCICIO', `${miss} días sin ejercicio y el reto se está cayendo. Párate ahora y haga los 10 minutos.`);
          else if (miss >= 2) add(2, 'EJERCICIO', `Lleva ${miss} días sin ejercicio. Hoy no se negocia: 10 minutos${before}.`);
          else if (miss === 1) add(3, 'EJERCICIO', 'Ayer faltó el ejercicio. Hoy son solo 10 minutos.');
          else add(5, 'EJERCICIO', `Hoy toca su reto de 10 minutos.` + (run >= 2 ? ` Racha de ${run} días: no la rompas.` : ''));
        }
      }
    }
    // agenda de hoy
    try { const A = window.JARVIS_AGENDA, evs = A ? A.onDay(now.getTime()).filter((e) => e.end > now.getTime()) : []; if (evs.length) add(2, 'AGENDA', `Hoy tiene ${pl(evs.length, 'evento', 'eventos')}: ` + evs.slice(0, 3).map((e) => `${e.title} a las ${new Date(e.start).getHours() % 12 || 12}:${String(new Date(e.start).getMinutes()).padStart(2, '0')}`).join('; ') + '.'); } catch (_) {}
    // tareas
    const T = V('tareas', null), items3 = T && T.day === today ? T.items : [], filled = items3.filter((x) => x.t), pend = filled.filter((x) => !x.d);
    if (filled.length < 3) add(3, 'TAREAS', filled.length ? `Le faltan ${3 - filled.length} tareas por escribir hoy.` : 'Aún no escribe sus 3 tareas de hoy.');
    if (pend.length) add(4, 'TAREAS', `Pendientes: ${pend.slice(0, 3).map((x) => x.t).join(', ')}.`);
    // recordatorios de hoy
    const endDay = t0 + 864e5, rems = V('rem', []).filter((r) => !r.f && r.at >= now.getTime() && r.at < endDay).sort((a, b) => a.at - b.at);
    if (rems.length) { const r = rems[0], d = new Date(r.at); add(3, 'AVISOS', `${pl(rems.length, 'aviso', 'avisos')} hoy. El primero, a las ${d.getHours()}:${p2(d.getMinutes())}: ${r.t}.`, `Aviso a las ${d.getHours()}:${p2(d.getMinutes())}: ${r.t}.`); }
    // clientes
    const due = window.JARVIS_CRM ? window.JARVIS_CRM.due() : [];
    if (due.length) add(dry >= 2 ? 1 : 2, 'CLIENTES', `Escribir hoy a ${due.slice(0, 3).map((c) => first(c.name)).join(', ')}${due.length > 3 ? ' y ' + (due.length - 3) + ' más' : ''}.`);
    // cumpleaños y mamá
    const bd = V('bd', []).filter((b) => b.m === now.getMonth() + 1 && b.d === now.getDate());
    if (bd.length) add(2, 'CUMPLE', `Hoy cumple años ${bd.map((b) => b.n).join(' y ')}. Felicítalo.`);
    const mom = V('mom', null);
    if (mom && mom.ph && (!mom.last || Math.round((t0 - day0(mom.last)) / 864e5) >= (mom.ev || 2))) add(4, 'MAMÁ', 'Hoy corresponde llamar a su mamá.');
    items.sort((a, b) => a.pri - b.pri);
    const h = now.getHours(), greet = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    return { N, greet, items };
  }
  function spoken(at) {
    const b = build(at); let s = `${b.greet}, ${b.N}.`;
    if (!b.items.length) return s + ' Todo está al día. Aprovecha para descansar o adelantar un pendiente.';
    for (const it of b.items) { const nx = s + ' ' + it.say; if (nx.length > 270 && s.length > b.greet.length + 4) break; s = nx; }
    return s;
  }
  function short(at) { // para la notificación de las 6 AM
    const b = build(at), t = b.items.slice(0, 3).map((i) => i.tag === 'CLIENTES' ? i.txt.replace(/^Escribir hoy a /, 'Escribir: ') : i.txt.split('.')[0]);
    return t.length ? t.join(' · ').slice(0, 180) : 'Todo al día. Revise sus 3 tareas.';
  }

  /* ---------- hoja ---------- */
  const SEEN = 'jarvis_brief_seen', SPOKE = 'jarvis_brief_spoke';
  const sh = document.createElement('div'); sh.className = 'lvs-back'; sh.id = 'lv-parte';
  sh.innerHTML = '<div class="lvs" role="dialog" aria-label="Parte del día"><h3>Parte del día</h3><div id="lv-p-body"></div><div class="row" style="margin-top:12px"><button class="b ghost" id="lv-p-x" type="button">Cerrar</button><button class="b go" id="lv-p-say" type="button">Escuchar</button></div></div>';
  document.body.appendChild(sh);
  function open() {
    const b = build();
    $('lv-p-body').innerHTML = `<div style="margin-bottom:6px">${esc(b.greet)}, ${esc(b.N)}.</div>` + (b.items.length ? b.items.map((i) => `<div class="cl ${i.pri <= 2 ? 'due' : ''}"><small style="margin:0 0 2px">${esc(i.tag)}</small>${esc(i.txt)}</div>`).join('') : '<div class="cl">Todo al día. Aprovecha para descansar o adelantar un pendiente.</div>');
    sh.classList.add('open'); localStorage.setItem(SEEN, dk()); badge();
  }
  const close = () => sh.classList.remove('open');
  $('lv-p-x').onclick = close; sh.addEventListener('click', (e) => { if (e.target === sh) close(); });
  $('lv-p-say').onclick = () => { try { core().say(spoken()); } catch (_) {} };

  /* ---------- botón junto a CLIENTES ---------- */
  const crm = $('lv-crm-btn'), st = document.createElement('style');
  st.textContent = '#lv-btnrow{flex:0 0 auto;display:flex;gap:8px;margin-top:6px}#lv-btnrow button{flex:1;margin:0!important;width:auto!important;min-width:0}#lv-parte-btn{padding:10px;border:1px solid var(--cyan-dim);border-radius:10px;background:var(--bg-panel);color:var(--cyan-bright);font:700 clamp(11px,3vw,13px) inherit;letter-spacing:normal;cursor:pointer}#lv-parte-btn.new{border-color:#7dffa8;color:#7dffa8}';
  document.head.appendChild(st);
  const pb = document.createElement('button'); pb.id = 'lv-parte-btn'; pb.type = 'button'; pb.addEventListener('click', open);
  function badge() { pb.textContent = localStorage.getItem(SEEN) === dk() ? 'Parte del día' : 'Parte del día · nuevo'; pb.classList.toggle('new', localStorage.getItem(SEEN) !== dk()); }
  if (crm) { const row = document.createElement('div'); row.id = 'lv-btnrow'; crm.insertAdjacentElement('beforebegin', row); row.appendChild(pb); row.appendChild(crm); } else { pb.style.display = 'none'; document.body.appendChild(pb); }
  badge(); document.addEventListener('visibilitychange', () => { if (!document.hidden) badge(); });

  /* ---------- voz y arranque ---------- */
  async function autoSpeak() {
    const h = new Date().getHours(), today = dk();
    if (localStorage.getItem(SPOKE) === today || h < 5 || h >= 14) return;
    localStorage.setItem(SPOKE, today); localStorage.setItem(SEEN, today); badge();
    await core().say(spoken(), { keepConvo: true });
  }
  function voice(q, N) {
    if (/\b(dame el parte|el parte del dia|parte del dia|parte de hoy|resumen del dia|resumen de hoy|como va mi dia|que tengo hoy|que me falta hoy)\b/.test(q)) { localStorage.setItem(SEEN, dk()); badge(); return { say: spoken() }; }
    return null;
  }
  window.JARVIS_BRIEF = { build, spoken, short, open, autoSpeak, voice };
})();
