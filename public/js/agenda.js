/* Agenda / calendario de Jarvis (JARVIS_AGENDA): vista de día con horas, franja de días, botón +, avisos y voz. */
(function () {
  'use strict';
  const C = window.JARVIS_AGENDACORE; if (!C) return;
  const $ = (i) => document.getElementById(i);
  const KEY = 'jarvis_agenda_v1', FIRED = 'jarvis_agenda_fired', HOUR = 56, SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MONTH = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const MONTH_LONG = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p2 = (n) => String(n).padStart(2, '0');
  const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const hm = (t) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const fromYmd = (s, t) => { const [y, m, d] = String(s).split('-').map(Number), [h, mi] = String(t || '00:00').split(':').map(Number); return new Date(y, m - 1, d, h || 0, mi || 0).getTime(); };
  const day0 = C.day0, addDays = C.addDays;

  /* ------------------------------------------------------------------ datos */
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter((e) => e && e.id && e.start > 0) : []; } catch (_) { return []; } };
  let list = load();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (_) {}
    try { window.dispatchEvent(new Event('jarvis-data')); window.dispatchEvent(new Event('jarvis-agenda')); } catch (_) {}
    if ($('ag-screen') && $('ag-screen').classList.contains('open')) render(); badge();
  };
  const newId = () => 'ev' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function add(o) {
    const title = String(o.title || '').trim().slice(0, 120) || 'Evento';
    const start = Number(o.start); if (!(start > 0)) return null;
    let end = Number(o.end); if (!(end > start)) end = start + 3600000;
    const rem = o.remind == null ? 10 : Math.max(0, Math.min(1440, Number(o.remind) || 0));
    const e = { id: newId(), title, start, end, note: String(o.note || '').slice(0, 500), remind: rem, upd: Date.now() };
    list.push(e); save(); return e;
  }
  function update(id, patch) { const e = list.find((x) => x.id === id); if (!e) return null; Object.assign(e, patch, { upd: Date.now() }); if (!(e.end > e.start)) e.end = e.start + 3600000; save(); return e; }
  function remove(id) { try { window.JARVIS_SYNC && window.JARVIS_SYNC.tomb(id); } catch (_) {} list = list.filter((x) => x.id !== id); save(); }
  const onDay = (t) => { const a = day0(t), b = addDays(a, 1); return list.filter((e) => e.start < b && e.end > a).sort((x, y) => x.start - y.start); };
  const upcoming = (n) => list.filter((e) => e.end > Date.now()).sort((a, b) => a.start - b.start).slice(0, n || 20);
  const conflicts = (s, e, skip) => list.filter((x) => x.id !== skip && x.start < e && x.end > s);

  /* --------------------------------------------------------------- pantalla */
  let sel = day0(Date.now()), view = 'cal', editing = null, monthRef = null;
  const scr = document.createElement('div'); scr.id = 'ag-screen'; scr.setAttribute('role', 'dialog'); scr.setAttribute('aria-label', 'Calendario de Jarvis');
  scr.innerHTML = `<header class="ag-head"><button type="button" id="ag-close" aria-label="Cerrar calendario">✕</button>
      <button type="button" id="ag-title" class="ag-title" aria-haspopup="true"><span id="ag-title-t"></span> <i>▾</i></button>
      <button type="button" id="ag-today" aria-label="Ir a hoy" class="ag-ic"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></button></header>
    <div id="ag-month" class="ag-month" hidden></div>
    <div id="ag-strip" class="ag-strip" role="tablist" aria-label="Días"></div>
    <div id="ag-body" class="ag-body"><div id="ag-tl" class="ag-tl"></div><div id="ag-list" class="ag-list" hidden></div></div>
    <button type="button" id="ag-fab" aria-label="Agregar evento">+</button>
    <nav class="ag-nav"><button type="button" id="ag-n-cal" class="on">Calendario</button><button type="button" id="ag-n-list">Próximos</button></nav>
    <div id="ag-sheet-back" class="ag-sheet-back"><div class="ag-sheet" role="dialog" aria-label="Evento"><h3 id="ag-sh-h">Nuevo evento</h3>
      <div id="ag-quick-row" class="ag-row"><input id="ag-quick" placeholder="Dile a Jarvis: reunión mañana a las 3" autocomplete="off"><button type="button" id="ag-quick-go" class="ag-b">Añadir</button><button type="button" id="ag-mic" class="ag-b ghost" aria-label="Dictar" hidden>🎤</button></div>
      <div id="ag-quick-msg" class="ag-msg" role="status"></div>
      <label for="ag-t">Título</label><input id="ag-t" autocomplete="off" maxlength="120">
      <label for="ag-d">Fecha</label><input id="ag-d" type="date">
      <div class="ag-row"><div><label for="ag-s">Inicio</label><input id="ag-s" type="time"></div><div><label for="ag-e">Fin</label><input id="ag-e" type="time"></div></div>
      <label for="ag-r">Avisarme</label><select id="ag-r"><option value="0">A la hora</option><option value="10" selected>10 minutos antes</option><option value="30">30 minutos antes</option><option value="60">1 hora antes</option><option value="1440">1 día antes</option></select>
      <label for="ag-n">Nota</label><textarea id="ag-n" rows="2" maxlength="500"></textarea>
      <div id="ag-sh-msg" class="ag-msg" role="status"></div>
      <div class="ag-row"><button type="button" id="ag-save" class="ag-b">Guardar</button><button type="button" id="ag-del" class="ag-b ghost danger" hidden>Eliminar</button><button type="button" id="ag-cancel" class="ag-b ghost">Cancelar</button></div></div></div>`;
  document.body.appendChild(scr);

  const titleOf = () => { const d = new Date(sel); return `${MONTH[d.getMonth()]} ${d.getFullYear()}`; };
  function renderStrip() {
    const el = $('ag-strip'), today = day0(Date.now()); let h = '';
    for (let i = -21; i <= 60; i++) {
      const t = addDays(sel, i), d = new Date(t), n = onDay(t).length;
      h += `<button type="button" role="tab" class="ag-day${t === sel ? ' sel' : ''}${t === today ? ' today' : ''}" data-t="${t}" aria-selected="${t === sel}"><small>${SHORT[d.getDay()]}</small><b>${d.getDate()}</b><i class="${n ? 'dot' : ''}"></i></button>`;
    }
    el.innerHTML = h;
    const b = el.querySelector('.sel'); if (b) el.scrollLeft = b.offsetLeft - 8;
  }
  function renderTimeline() {
    const tl = $('ag-tl'), a = day0(sel), evs = onDay(sel); let h = '';
    for (let i = 0; i < 24; i++) h += `<div class="ag-hr" style="top:${i * HOUR}px"><span>${p2(i)}:00</span></div>`;
    // columnas para eventos que se cruzan
    const cols = []; let cluster = [], clusterEnd = 0; const out = [];
    evs.forEach((e) => {
      if (cluster.length && e.start >= clusterEnd) { cluster.forEach((x) => { x.n = Math.max(...cluster.map((y) => y.col)) + 1; out.push(x); }); cluster = []; clusterEnd = 0; cols.length = 0; }
      let c = 0; while (cols[c] && cols[c] > e.start) c++; cols[c] = Math.max(e.end, a); clusterEnd = Math.max(clusterEnd, e.end);
      cluster.push({ e, col: c });
    });
    cluster.forEach((x) => { x.n = Math.max(...cluster.map((y) => y.col)) + 1; out.push(x); });
    out.forEach(({ e, col, n }) => {
      const s = Math.max(e.start, a), en = Math.min(e.end, addDays(a, 1)), top = ((s - a) / 36e5) * HOUR, hh = Math.max(30, ((en - s) / 36e5) * HOUR - 2);
      h += `<button type="button" class="ag-ev" data-id="${esc(e.id)}" style="top:${top}px;height:${hh}px;left:calc(58px + (100% - 64px) * ${col / n});width:calc((100% - 64px) / ${n} - 3px)"><b>${esc(e.title)}</b><small>${C.clock(e.start)} – ${C.clock(e.end)}</small></button>`;
    });
    h += '<div id="ag-now" class="ag-now" hidden></div>';
    tl.style.height = 24 * HOUR + 'px'; tl.innerHTML = h; tickNow();
  }
  function tickNow() {
    const n = $('ag-now'); if (!n) return; const a = day0(sel), now = Date.now();
    if (day0(now) !== a) { n.hidden = true; return; }
    n.hidden = false; n.style.top = ((now - a) / 36e5) * HOUR + 'px';
  }
  function renderList() {
    const el = $('ag-list'), up = upcoming(60); let last = '', h = '';
    if (!up.length) h = '<p class="ag-empty">No tiene eventos próximos.<br>Toque + o dígale a Jarvis: «agenda reunión con Pedro mañana a las 3».</p>';
    up.forEach((e) => {
      const k = ymd(e.start); if (k !== last) { last = k; const d = new Date(e.start), t0 = day0(Date.now()), diff = Math.round((day0(e.start) - t0) / 864e5); h += `<h4>${diff === 0 ? 'HOY' : diff === 1 ? 'MAÑANA' : SHORT[d.getDay()].toUpperCase() + ' ' + d.getDate() + ' ' + MONTH[d.getMonth()].toUpperCase()}</h4>`; }
      h += `<button type="button" class="ag-li" data-id="${esc(e.id)}"><span>${C.clock(e.start)}</span><b>${esc(e.title)}</b></button>`;
    });
    el.innerHTML = h;
  }
  function render() {
    $('ag-title-t').textContent = titleOf();
    $('ag-n-cal').classList.toggle('on', view === 'cal'); $('ag-n-list').classList.toggle('on', view === 'list');
    $('ag-strip').hidden = view !== 'cal'; $('ag-tl').hidden = view !== 'cal'; $('ag-list').hidden = view !== 'list';
    if (view === 'cal') { renderStrip(); renderTimeline(); } else renderList();
  }
  function scrollToNow() {
    const b = $('ag-body'), a = day0(sel), isToday = day0(Date.now()) === a;
    const first = onDay(sel)[0]; const t = isToday ? Date.now() : first ? first.start : a + 8 * 36e5;
    b.scrollTop = Math.max(0, ((t - a) / 36e5 - 1) * HOUR);
  }
  function go(t, keepScroll) { sel = day0(t); closeMonth(); render(); if (!keepScroll) scrollToNow(); }

  /* ---- mes (se abre al tocar el título) ---- */
  function closeMonth() { $('ag-month').hidden = true; }
  function renderMonth() {
    const el = $('ag-month'), ref = new Date(monthRef), y = ref.getFullYear(), mo = ref.getMonth(), first = new Date(y, mo, 1), start = first.getDay(), days = new Date(y, mo + 1, 0).getDate(), today = day0(Date.now());
    let h = `<div class="ag-mh"><button type="button" data-m="-1" aria-label="Mes anterior">‹</button><b>${MONTH_LONG[mo]} ${y}</b><button type="button" data-m="1" aria-label="Mes siguiente">›</button></div><div class="ag-mg">${SHORT.map((d) => `<small>${d[0]}</small>`).join('')}`;
    for (let i = 0; i < start; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) { const t = new Date(y, mo, d).getTime(); h += `<button type="button" data-t="${t}" class="${t === sel ? 'sel' : ''}${t === today ? ' today' : ''}">${d}${onDay(t).length ? '<i class="dot"></i>' : ''}</button>`; }
    el.innerHTML = h + '</div>';
  }
  $('ag-title').onclick = () => { const m = $('ag-month'); if (!m.hidden) { closeMonth(); return; } monthRef = new Date(sel).setDate(1); renderMonth(); m.hidden = false; };
  $('ag-month').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { const d = new Date(monthRef); d.setMonth(d.getMonth() + Number(b.dataset.m)); monthRef = d.getTime(); renderMonth(); } else if (b.dataset.t) { view = 'cal'; go(Number(b.dataset.t)); }
  });

  /* ---- eventos del usuario ---- */
  $('ag-strip').addEventListener('click', (e) => { const b = e.target.closest('.ag-day'); if (b) go(Number(b.dataset.t)); });
  $('ag-tl').addEventListener('click', (e) => { const b = e.target.closest('.ag-ev'); if (b) openSheet(b.dataset.id); });
  $('ag-list').addEventListener('click', (e) => { const b = e.target.closest('.ag-li'); if (b) openSheet(b.dataset.id); });
  $('ag-today').onclick = () => { view = 'cal'; go(Date.now()); };
  $('ag-n-cal').onclick = () => { view = 'cal'; render(); scrollToNow(); };
  $('ag-n-list').onclick = () => { view = 'list'; closeMonth(); render(); };
  $('ag-fab').onclick = () => openSheet(null);
  let sx = 0, sy = 0;
  $('ag-body').addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $('ag-body').addEventListener('touchend', (e) => { if (view !== 'cal') return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 80 && Math.abs(dy) < 40) go(addDays(sel, dx < 0 ? 1 : -1), true); }, { passive: true });

  /* ---- hoja para crear / editar ---- */
  const sheetBack = $('ag-sheet-back');
  const sm = (id, t, bad) => { const el = $(id); el.textContent = t || ''; el.classList.toggle('bad', !!bad); };
  function openSheet(id, pre) {
    editing = id; const e = id ? list.find((x) => x.id === id) : null; sm('ag-sh-msg', ''); sm('ag-quick-msg', '');
    $('ag-sh-h').textContent = e ? 'Editar evento' : 'Nuevo evento'; $('ag-quick-row').hidden = !!e; $('ag-quick-msg').hidden = !!e; $('ag-del').hidden = !e; $('ag-del').textContent = 'ELIMINAR'; $('ag-quick').value = '';
    const base = e ? e.start : (pre && pre.start) || (() => { const n = new Date(); const t = day0(sel) === day0(n) ? n.getTime() : sel + 9 * 36e5; const d = new Date(t); d.setMinutes(0, 0, 0); if (day0(sel) === day0(n)) d.setHours(d.getHours() + 1); return d.getTime(); })();
    $('ag-t').value = e ? e.title : (pre && pre.title) || ''; $('ag-d').value = ymd(pre && pre.date ? pre.date : base); $('ag-s').value = hm(base); $('ag-e').value = hm(e ? e.end : (pre && pre.end) || base + 3600000);
    $('ag-r').value = String(e ? e.remind : 10); $('ag-n').value = e ? e.note : '';
    sheetBack.classList.add('open'); setTimeout(() => { try { (e || (pre && pre.title) ? $('ag-t') : $('ag-quick')).focus({ preventScroll: true }); } catch (_) {} }, 120);
  }
  const closeSheet = () => { sheetBack.classList.remove('open'); editing = null; };
  $('ag-cancel').onclick = closeSheet; sheetBack.addEventListener('click', (e) => { if (e.target === sheetBack) closeSheet(); });
  $('ag-save').onclick = () => {
    const title = $('ag-t').value.trim(), d = $('ag-d').value; if (!title) { sm('ag-sh-msg', 'Escriba un título.', 1); $('ag-t').focus(); return; } if (!d) { sm('ag-sh-msg', 'Elija la fecha.', 1); return; }
    const start = fromYmd(d, $('ag-s').value || '09:00'); let end = fromYmd(d, $('ag-e').value || $('ag-s').value || '10:00'); if (end <= start) end = start + 3600000;
    const rem = Number($('ag-r').value), note = $('ag-n').value.trim(), cx = conflicts(start, end, editing);
    if (editing) update(editing, { title, start, end, remind: rem, note }); else add({ title, start, end, remind: rem, note });
    closeSheet(); go(start, false);
    if (cx.length) toast(`<strong>Se cruza con</strong> ${esc(cx[0].title)} (${C.clock(cx[0].start)}).`, 'warn');
  };
  $('ag-del').onclick = () => { const b = $('ag-del'); if (b.dataset.arm === editing) { remove(editing); b.dataset.arm = ''; closeSheet(); } else { b.dataset.arm = editing; b.textContent = '¿SEGURO?'; setTimeout(() => { b.dataset.arm = ''; b.textContent = 'ELIMINAR'; }, 4000); } };
  function quick() {
    const v = $('ag-quick').value.trim(); if (!v) return;
    const r = C.parse(v);
    if (r.ok) { const e = add(r); closeSheet(); go(e.start); toast(`<strong>Agendado</strong><br>${esc(e.title)} · ${esc(C.spokenDay(e.start))} ${esc(C.clock(e.start))}`, 'good'); return; }
    // incompleto: se pasa al formulario con lo que sí se entendió
    openSheet(null, { title: r.title, date: r.date || undefined }); sm('ag-sh-msg', r.reason === 'hora' ? 'Falta la hora: complétela y guarde.' : 'Falta la fecha y la hora: complételas y guarde.', 1);
  }
  $('ag-quick-go').onclick = quick; $('ag-quick').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); quick(); } });

  /* ---- abrir / cerrar ---- */
  function open(t) { if (t) sel = day0(t); else sel = day0(Date.now()); view = 'cal'; closeMonth(); scr.classList.add('open'); document.body.classList.add('ag-on'); render(); setTimeout(scrollToNow, 30); }
  function close() { closeSheet(); closeMonth(); scr.classList.remove('open'); document.body.classList.remove('ag-on'); }
  $('ag-close').onclick = close;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && scr.classList.contains('open')) { if (sheetBack.classList.contains('open')) closeSheet(); else close(); } });
  setInterval(() => { if (scr.classList.contains('open') && view === 'cal') tickNow(); }, 30000);

  /* ----------------------------------------------------------- botón en la Ventana 1 */
  let btn = null;
  function badge() {
    if (!btn) return; const t = onDay(Date.now()).filter((e) => e.end > Date.now()), nx = t[0];
    btn.textContent = nx ? `Agenda · ${C.clock(nx.start)} ${nx.title.length > 22 ? nx.title.slice(0, 21) + '…' : nx.title}` : 'Agenda · libre hoy';
    btn.classList.toggle('hot', !!nx);
  }
  function mount() {
    if ($('ag-btn')) return true; const ref = $('cb-btn') || $('lv-crm-btn'); if (!ref) return false;
    btn = document.createElement('button'); btn.id = 'ag-btn'; btn.type = 'button'; btn.className = ref.className.replace(/\bhot\b/, '').trim(); btn.style.cssText = ref.style.cssText;
    btn.setAttribute('aria-label', 'Abrir calendario'); btn.addEventListener('click', () => open());
    ref.insertAdjacentElement('afterend', btn); badge(); return true;
  }
  let tries = 0; const mt = setInterval(() => { if (mount() || ++tries > 40) clearInterval(mt); }, 250);
  setInterval(badge, 60000);

  /* ----------------------------------------------------------- avisos con la app abierta */
  const toast = (h, k, ms) => { try { const T = window.JARVIS_HOST && window.JARVIS_HOST.toast; if (T) T(h, k || '', ms || 7000); } catch (_) {} };
  const fired = () => { try { const v = JSON.parse(localStorage.getItem(FIRED)); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };
  function remindTick() {
    if (window.JARVIS_LOCKED) return; const f = fired(), now = Date.now(); let ch = false;
    list.forEach((e) => {
      const k = e.id + ':' + e.start, due = e.start - (e.remind || 0) * 60000;
      if (f[k] || now < due || now > e.end) return;
      f[k] = now; ch = true; const left = Math.round((e.start - now) / 60000);
      const when = left > 1 ? `en ${left >= 60 ? Math.round(left / 60) + ' h' : left + ' min'}` : left >= -1 ? 'ahora' : 'ya empezó';
      toast(`<strong>AGENDA · ${esc(when)}</strong><br>${esc(e.title)} · ${C.clock(e.start)}`, 'warn', 12000);
      try { const H = window.JARVIS_HOST, K = window.JARVIS_CORE; if (K && K.say && !(H && H.isSoundOff && H.isSoundOff())) K.say(`${left > 1 ? 'En ' + left + ' minutos' : 'ahora'}: ${e.title}.`); } catch (_) {}
    });
    if (ch) { Object.keys(f).forEach((k) => { if (f[k] < now - 3 * 864e5) delete f[k]; }); try { localStorage.setItem(FIRED, JSON.stringify(f)); } catch (_) {} }
  }
  setInterval(remindTick, 15000); setTimeout(remindTick, 4000);
  window.addEventListener('storage', (e) => { if (e.key === KEY) { list = load(); if (scr.classList.contains('open')) render(); badge(); } });

  /* ----------------------------------------------------------- voz */
  const evSay = (e, now) => `${e.title} ${C.spokenDay(e.start, now)} a ${C.spokenTime(e.start)}`;
  function voice(q, raw, N) {
    const K = C;
    if (K.wantsOpen(q)) { open(); return { say: `Aquí está su calendario, ${N}.` }; }
    if (K.wantsDelete(q)) {
      const m = q.match(/\b(?:cancela|borra|elimina|quita|suprime)\w*\s+(?:la |el |mi |una |un )?(?:cita|reunion|evento|llamada|junta)?\s*(?:de |con |del |para )?(.*)$/), key = K.fold(m && m[1] || '').replace(/\b(del calendario|de la agenda|de mi agenda|de mi calendario|del dia|de hoy|de manana)\b/g, '').trim();
      const cand = upcoming(100).filter((e) => !key || K.fold(e.title).includes(key) || key.split(' ').filter((w) => w.length > 2).every((w) => K.fold(e.title).includes(w)));
      if (!cand.length) return { say: `No encontré ese evento en su agenda, ${N}.` };
      const e = cand[0]; remove(e.id); return { say: `Cancelé ${e.title} de ${C.spokenDay(e.start)}, ${N}.` };
    }
    if (K.wantsList(q)) {
      const now = Date.now(); let a = day0(now), b = addDays(a, 1), label = 'hoy';
      if (/\bpasado manana\b/.test(q)) { a = addDays(a, 2); b = addDays(a, 1); label = 'pasado mañana'; }
      else if (/\bmanana\b/.test(q)) { a = addDays(a, 1); b = addDays(a, 1); label = 'mañana'; }
      else if (/\b(semana|proximos|proximas)\b/.test(q)) { b = addDays(a, 7); label = 'esta semana'; }
      else if (/\b(proximo|siguiente)\b/.test(q)) { const n = upcoming(1)[0]; return n ? { say: `Su próximo evento es ${evSay(n, now)}, ${N}.` } : { say: `No tiene eventos próximos, ${N}.` }; }
      else { const dm = q.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/); if (dm) { const diff = ((K.DAYS.indexOf(dm[1]) - new Date(a).getDay() + 7) % 7) || 7; a = addDays(a, diff); b = addDays(a, 1); label = 'el ' + dm[1]; } }
      const evs = list.filter((e) => e.start < b && e.end > a && e.end > now).sort((x, y) => x.start - y.start);
      if (!evs.length) return { say: `No tiene eventos ${label}, ${N}. Su agenda está libre.` };
      const parts = evs.slice(0, 5).map((e) => (b - a > 864e5 ? evSay(e, now) : `${e.title} a ${C.spokenTime(e.start)}`));
      return { say: `${label === 'hoy' ? 'Hoy' : label.charAt(0).toUpperCase() + label.slice(1)} tiene ${evs.length} evento${evs.length > 1 ? 's' : ''}: ${parts.join('; ')}${evs.length > 5 ? ' y más' : ''}, ${N}.` };
    }
    if (K.wantsAdd(q)) {
      const r = K.parse(String(raw).replace(/^\s*(?:oye\s+|hey\s+)?jarvis[\s,.:;!]*/i, ''));
      if (!r.ok) {
        open(r.date || undefined); openSheet(null, { title: r.title, date: r.date || undefined });
        return { say: r.reason === 'hora' ? `¿A qué hora, ${N}? Ya abro el formulario.` : `¿Para qué día y a qué hora, ${N}? Ya abro el formulario.` };
      }
      const cx = conflicts(r.start, r.end), e = add(r); if (!e) return { say: `No pude agendarlo, ${N}.` };
      return { say: `Agendado, ${N}: ${evSay(e)}.${cx.length ? ` Atención, se cruza con ${cx[0].title}.` : ''}` };
    }
    return null;
  }

  window.JARVIS_AGENDA = { add, update, remove, upcoming, onDay, voice, open, close, all: () => list.slice(), reload: () => { list = load(); badge(); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { list = load(); badge(); if (scr.classList.contains('open')) render(); } });
})();
