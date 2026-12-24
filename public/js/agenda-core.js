/* Agenda: entender frases en español («reunión con Pedro mañana a las 3 de la tarde») y decir fechas/horas.
   Lógica pura, sin pantalla: se prueba con node --test (tests/unit/agenda.test.mjs). */
(function (root) {
  'use strict';
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const NUM = { una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30 };
  const fold = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const p2 = (n) => String(n).padStart(2, '0');
  const day0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  const at = (dayMs, h, m) => { const d = new Date(dayMs); d.setHours(h, m || 0, 0, 0); return d.getTime(); };
  const wordNum = (s) => (/^\d+$/.test(s) ? Number(s) : NUM[s] || 0);

  /* ------------------------------------------------------------ decir fechas */
  function spokenTime(ms) {
    const d = new Date(ms), h = d.getHours(), m = d.getMinutes();
    if (h === 12 && m === 0) return 'el mediodía';
    if (h === 0 && m === 0) return 'la medianoche';
    const h12 = h % 12 || 12, part = h < 12 ? 'de la mañana' : h < 19 ? 'de la tarde' : 'de la noche';
    return `${h12 === 1 ? 'la una' : 'las ' + h12}${m ? (m === 30 ? ' y media' : ' y ' + m) : ''} ${part}`;
  }
  function spokenDay(ms, now) {
    const t0 = day0(now == null ? Date.now() : now), diff = Math.round((day0(ms) - t0) / 864e5), d = new Date(ms);
    if (diff === 0) return 'hoy'; if (diff === 1) return 'mañana'; if (diff === 2) return 'pasado mañana';
    if (diff > 2 && diff < 7) return 'el ' + DAYS[d.getDay()].replace('miercoles', 'miércoles').replace('sabado', 'sábado');
    return `el ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  }
  const clock = (ms) => { const d = new Date(ms), h = d.getHours(); return `${h % 12 || 12}:${p2(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`; };

  /* ------------------------------------------------------------- entender frases */
  // Quita de la frase lo que ya se entendió, pero conserva los índices para recuperar el título con sus acentos.
  function parse(raw, nowMs) {
    const now = nowMs == null ? Date.now() : nowMs;
    let orig = String(raw || '').normalize('NFC').trim(), n = fold(orig);
    if (n.length !== orig.length) { orig = n; }
    const mask = new Array(orig.length).fill(false);
    const cut = (re) => {
      const m = re.exec(n); if (!m) return null;
      const s = m.index, e = s + m[0].length;
      n = n.slice(0, s) + ' '.repeat(e - s) + n.slice(e);
      for (let i = s; i < e; i++) mask[i] = true;
      return m;
    };
    const today = day0(now);
    let dayMs = null, h = null, mi = 0, endH = null, endM = 0, mer = '', durMin = 0, remind = null, hadDate = false, rel = null;

    // recordatorio: «avísame 30 minutos antes»
    let m = cut(/\b(?:avisame|recuerdame|notificame)?\s*(\d{1,3}|diez|quince|treinta)\s*(minutos|min|horas?)\s+antes\b/);
    if (m) { const v = wordNum(m[1]); remind = /^h/.test(m[2]) ? v * 60 : v; }
    // duración
    if ((m = cut(/\bmedia hora\b/))) durMin = 30;
    else if ((m = cut(/\b(?:por|durante|dura|duracion de)\s+(\d+(?:[.,]\d+)?|una|un|dos|tres)\s*(horas?|hrs?|h|minutos|min)\b/))) {
      const v = /^\d/.test(m[1]) ? Number(m[1].replace(',', '.')) : wordNum(m[1]); durMin = Math.round(/^(h|hr)/.test(m[2]) ? v * 60 : v);
    }
    // «en 2 horas», «dentro de 30 minutos»
    if ((m = cut(/\b(?:dentro de|en)\s+(\d{1,3}|una|un|dos|tres|cinco|diez|quince|treinta)\s*(horas?|minutos|min)\b/))) rel = wordNum(m[1]) * (/^h/.test(m[2]) ? 60 : 1) * 60000;

    // horas escritas con letras después de «a las»
    n = n.replace(/\b(a las?|desde las?|hasta las?|de las?)\s+(una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b/g, (s, a, w) => (a + ' ' + NUM[w]).padEnd(s.length, ' '));
    const MER = '(?:\\s+(?:de la |en la |por la |de )(manana|tarde|noche|madrugada)|\\s+(tarde|noche|madrugada)|\\s*([ap])\\.?m(?:\\.|(?!\\w)))?';
    const meridiem = (a, b, c) => (c ? (c === 'a' ? 'manana' : 'tarde') : (a || b || ''));
    // rango «de 3 a 4 de la tarde»
    if ((m = cut(new RegExp('\\b(?:de|desde)(?: las?)? (\\d{1,2})(?::(\\d{2}))?\\s*(?:a|hasta)(?: las?)? (\\d{1,2})(?::(\\d{2}))?' + MER + '(?!\\w)')))) {
      h = Number(m[1]); mi = Number(m[2] || 0); endH = Number(m[3]); endM = Number(m[4] || 0); mer = meridiem(m[5], m[6], m[7]);
    } else if ((m = cut(/\b(?:a|para) las? (\d{1,2}) menos (cuarto|diez|cinco)\b/))) {
      h = Number(m[1]) - 1; mi = m[2] === 'cuarto' ? 45 : m[2] === 'diez' ? 50 : 55; if (h < 0) h = 23;
    } else if ((m = cut(new RegExp('\\b(?:a|para|desde|como a) las? (\\d{1,2})(?:(?::| y )(\\d{2}|media|cuarto)|\\s*en punto)?' + MER + '(?!\\w)')))) {
      h = Number(m[1]); mer = meridiem(m[3], m[4], m[5]);
      const x = m[2]; mi = x === 'media' ? 30 : x === 'cuarto' ? 15 : Number(x || 0);
    } else if (cut(/\b(?:al|a) mediodia\b/)) { h = 12; mer = 'x'; }
    else if (cut(/\ba medianoche\b/)) { h = 0; mer = 'x'; dayMs = null; }
    if (h !== null && mi > 59) mi = 0;

    // parte del día suelta: «por la tarde»
    let part = '';
    if ((m = cut(/\b(?:de|por|en) la (manana|tarde|noche)\b/))) part = m[1];

    // fechas
    if (cut(/\bpasado manana\b/)) { dayMs = addDays(today, 2); hadDate = true; }
    else if (cut(/\bmanana\b/)) { dayMs = addDays(today, 1); hadDate = true; }
    else if (cut(/\bhoy\b/)) { dayMs = today; hadDate = true; }
    else if (cut(/\b(?:esta noche)\b/)) { dayMs = today; hadDate = true; part = part || 'noche'; }
    else if ((m = cut(new RegExp('\\b(?:(?:el|este|del)\\s+)?(?:proximo\\s+)?(' + DAYS.join('|') + ')\\b')))) {
      const target = DAYS.indexOf(m[1]); let diff = (target - new Date(today).getDay() + 7) % 7; if (diff === 0) diff = 7;
      dayMs = addDays(today, diff); hadDate = true;
    } else if ((m = cut(new RegExp('\\b(?:el\\s+)?(\\d{1,2})\\s+de\\s+(' + MONTHS.join('|') + ')(?:\\s+(?:de|del)\\s+(\\d{4}))?\\b')))) {
      const mo = MONTHS.indexOf(m[2]); let y = m[3] ? Number(m[3]) : new Date(now).getFullYear();
      let t = new Date(y, mo, Number(m[1])).getTime(); if (!m[3] && t < today) t = new Date(y + 1, mo, Number(m[1])).getTime();
      dayMs = t; hadDate = true;
    } else if ((m = cut(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
      let y = m[3] ? Number(m[3]) : new Date(now).getFullYear(); if (y < 100) y += 2000;
      let t = new Date(y, Number(m[2]) - 1, Number(m[1])).getTime(); if (!m[3] && t < today) t = new Date(y + 1, Number(m[2]) - 1, Number(m[1])).getTime();
      dayMs = t; hadDate = true;
    } else if ((m = cut(/\b(?:dentro de|en)\s+(\d{1,2}|una|un|dos|tres)\s+(dias?|semanas?)\b/))) {
      dayMs = addDays(today, wordNum(m[1]) * (/^s/.test(m[2]) ? 7 : 1)); hadDate = true;
    } else if (cut(/\b(?:la\s+)?(?:semana proxima|proxima semana)\b/)) { dayMs = addDays(today, 7); hadDate = true; }
    else if ((m = cut(/\bel\s+(\d{1,2})\b/))) {
      const dd = Number(m[1]); const nd = new Date(now); let t = new Date(nd.getFullYear(), nd.getMonth(), dd).getTime();
      if (dd >= 1 && dd <= 31) { if (t < today) t = new Date(nd.getFullYear(), nd.getMonth() + 1, dd).getTime(); dayMs = t; hadDate = true; }
    }

    // título: lo que queda sin verbos de relleno
    cut(/^\s*(?:por favor\s+)?(?:jarvis\s+)?(?:(?:agenda|agrega|anota|apunta|programa|pon|crea|registra|recuerda|ponme|guarda)\w*\s+)/);
    cut(/\b(?:en|a|al|de|para)\s+(?:mi\s+|el\s+|la\s+)?(?:calendario|agenda)\b/);
    cut(/\b(?:que\s+)?(?:tengo|tengo una?|tienes?)\b/);
    let title = '';
    for (let i = 0; i < orig.length; i++) title += mask[i] ? ' ' : orig[i];
    title = title.replace(/[¿?¡!.,;:"()]/g, ' ').replace(/\s+/g, ' ').trim();
    for (let k = 0; k < 4; k++) title = title.replace(/^(?:una?|el|la|los|las|que|para|de|a|al|mi|me|en|y)\s+/i, '').replace(/\s+(?:y|a|para|el|la|de|del|en|por|con|al|que|mi)$/i, '');
    title = title.trim(); if (title) title = title.charAt(0).toUpperCase() + title.slice(1);
    const hasNoun = /\b(cita|reunion|evento|llamada|junta|clase|cumpleanos|visita|entrega|cobro|turno|consulta)\b/.test(fold(title));

    // ------------------------------------------------------------ armar la hora
    if (rel != null) return { ok: true, title: title || 'Recordatorio', start: now + rel, end: now + rel + (durMin || 30) * 60000, remind, hasNoun };
    if (h === null && part && hadDate) { h = part === 'manana' ? 9 : part === 'tarde' ? 15 : 20; mi = 0; mer = 'x'; }
    if (h === null) return { ok: false, reason: hadDate ? 'hora' : 'fecha', title, date: dayMs, hasNoun, hadDate };
    const norm24 = (hh, mm2, md) => {
      if (hh >= 13 || md === 'x') return hh;
      if (md === 'tarde' || md === 'noche') return hh < 12 ? hh + 12 : hh;
      if (md === 'manana' || md === 'madrugada') return hh === 12 ? 0 : hh;
      return null; // sin indicar: se decide abajo
    };
    const mer2 = mer || part;
    let H = norm24(h, mi, mer2), E = endH == null ? null : norm24(endH, endM, mer2 || (endH <= h ? 'tarde' : ''));
    const implicit = dayMs === null;
    let dBase = implicit ? today : dayMs;
    const guess = (hh) => (hh >= 1 && hh <= 6 ? hh + 12 : hh); // «a las 3» sin más: casi siempre 3 de la tarde
    if (H === null) {
      H = guess(h);
      if (implicit && at(dBase, H, mi) < now && h < 12 && at(dBase, h + 12, mi) > now) H = h + 12; // «a las 9» dicho a las 8 pm = 9 pm
    }
    if (H === 24) H = 0;
    if (mer2 === 'noche' && h === 12) { H = 0; if (!hadDate || implicit) dBase = addDays(dBase, 1); }
    let start = at(dBase, H, mi);
    if (implicit && start < now - 60000) { start = at(addDays(dBase, 1), H, mi); }
    let end;
    if (endH != null) { let EE = E == null ? guess(endH) : E; end = at(day0(start), EE, endM); if (end <= start) end = start + 3600000; }
    else end = start + (durMin || 60) * 60000;
    return { ok: true, title: title || 'Evento', start, end, remind, hasNoun };
  }

  /* ------------------------------------------------------------- intenciones de voz */
  const VERB = /^(?:por favor\s+)?(?:jarvis\s+)?(?:agenda|agendame|agrega|agregame|anota|anotame|apunta|apuntame|programa|programame|pon|ponme|crea|creame|registra|registrame|guarda|recuerda|recuerdame)\b/;
  const NOUN = /\b(cita|reunion|evento|llamada|junta|calendario|agenda|clase|visita|entrega|consulta|turno)\b/;
  const DATEISH = /\b(hoy|manana|pasado manana|esta noche|lunes|martes|miercoles|jueves|viernes|sabado|domingo|a las? \d|al mediodia|en \d+ (?:horas?|minutos|dias)|dentro de|\d{1,2} de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre))\b/;
  // ¿la frase es para agendar? (evita chocar con «agrega cliente», «anota venta», «recuerda que…»)
  function wantsAdd(q) {
    if (!VERB.test(q)) return false;
    if (/\b(cliente|venta|cobro|gasto|dinero|contacto|tarea)\b/.test(q) && !NOUN.test(q)) return false;
    if (/^(?:por favor\s+)?(?:jarvis\s+)?(?:recuerda|recuerdame)\b/.test(q) && !/\b(calendario|agenda)\b/.test(q)) return false;
    return NOUN.test(q) || DATEISH.test(q);
  }
  const wantsOpen = (q) => /\b(abre|abrir|muestra\w*|ver|ensena\w*)\s+(?:me\s+)?(?:mi\s+|el\s+|la\s+)?(?:calendario|agenda)\b/.test(q) || /^(?:mi\s+)?(?:calendario|agenda)$/.test(q);
  const wantsList = (q) => !VERB.test(q) && /\b(que tengo|tengo algo|mi agenda|mis (?:eventos|citas|reuniones)|que (?:citas|eventos|reuniones) tengo|proximo evento|siguiente (?:cita|evento|reunion))\b/.test(q)
    && /\b(hoy|manana|semana|agenda|agendado|calendario|cita|citas|reunion|reuniones|evento|eventos|lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/.test(q);
  const wantsDelete = (q) => /\b(cancela|borra|elimina|quita|suprime)\w*\b/.test(q) && /\b(cita|reunion|evento|llamada|junta|calendario|agenda)\b/.test(q);

  const api = { parse, fold, spokenTime, spokenDay, clock, wantsAdd, wantsOpen, wantsList, wantsDelete, day0, addDays, MONTHS, DAYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JARVIS_AGENDACORE = api;
})(typeof self !== 'undefined' ? self : this);
