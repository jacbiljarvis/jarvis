/* J.A.R.V.I.S. · ACCESO AL TELÉFONO, lógica pura (sin pantalla ni Android): entender la frase, decir las
   notificaciones y mezclar el calendario del teléfono con la agenda. Se prueba con node --test (tests/unit/tel.test.mjs). */
(function (root) {
  'use strict';
  const fold = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const clip = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };

  // Verbos que significan «quiero ESCRIBIR/ENVIAR algo»: esas frases NO son consultas y las atiende otro módulo.
  const SEND = /\b(envia|enviar|enviale|manda|mandar|mandale|escribe|escribir|escribele|redacta|redactar|genera|generar|crea|crear|plantilla|responde|responder|contesta|contestar|reenvia|reenviar|borrador|copia|mando|envio|escribo|mandare|enviare|escribire)\b/;
  const ASK = /\b(nuevos?|nuevas?|pendientes?|sin leer|llego|llegaron|tengo|tiene|hay|revisa|revisar|lee|leeme|leer|dime|ultimos?|ultimas?|entro|entraron|alguno|alguna|algun|escribio|escribieron|cuantos|cuantas)\b/;
  const NASK = /\b(que|cuales|cuantas|tengo|tiene|hay|revisa|revisar|lee|leeme|leer|dime|nuevas?|pendientes?|sin leer|llegaron)\b/;

  /** Qué quiso decir: {t:'panel'|'clear'|'sync'|'correo'|'mensaje'|'notif'} o null si no es de este módulo. */
  function intent(raw) {
    const q = fold(raw); if (!q) return null;
    if (/\b(acceso al telefono|permisos del telefono|panel del telefono|permisos de notificaciones|activa las notificaciones|acceso a mis notificaciones)\b/.test(q)) return { t: 'panel' };
    if (/\b(borra|limpia|elimina|vacia|vaciar|limpiar|borrar)\b.*\bnotificaciones\b/.test(q)) return { t: 'clear' };
    if (/\b(sincroniza|sincronizar|importa|importar|trae|jala)\b.*\b(calendario|agenda|google)\b/.test(q) || /\b(calendario|agenda) de google\b.*\b(sincroniza|actualiza)/.test(q)) return { t: 'sync' };
    if (SEND.test(q)) return null;
    if (/\b(correos?|e mails?|emails?|gmail|mails?|outlook)\b/.test(q) && ASK.test(q)) return { t: 'correo' };
    if (/\b(whatsapp|wasap|guasap|mensajes?|sms|telegram|chats?)\b/.test(q) && ASK.test(q) && !/\b(mensaje de voz)\b/.test(q)) return { t: 'mensaje' };
    if (/\bnotificaciones?\b/.test(q) && NASK.test(q)) return { t: 'notif' };
    return null;
  }

  function ago(ms, now) {
    const m = Math.max(0, Math.round(((now == null ? Date.now() : now) - ms) / 60000));
    if (m < 2) return 'hace un momento';
    if (m < 60) return 'hace ' + m + ' minutos';
    const h = Math.round(m / 60); if (h < 24) return h === 1 ? 'hace una hora' : 'hace ' + h + ' horas';
    return 'hace ' + Math.round(h / 24) + ' días';
  }
  const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);

  /** Texto para decir en voz alta. items: de más nuevo a más viejo, ya filtrados por tipo y «pendientes». */
  function summarize(items, kind, N) {
    items = Array.isArray(items) ? items : [];
    if (!items.length) {
      if (kind === 'correo') return `No tiene correos nuevos pendientes, ${N}.`;
      if (kind === 'mensaje') return `No tiene mensajes sin leer, ${N}.`;
      return `No tiene notificaciones pendientes, ${N}.`;
    }
    if (kind === 'correo') {
      const top = items.slice(0, 3).map((i) => (i.title ? 'de ' + clip(i.title, 40) : '') + (i.text ? (i.title ? ': ' : '') + clip(i.text, 90) : '')).filter(Boolean);
      return `Tiene ${plural(items.length, 'correo nuevo', 'correos nuevos')}, ${N}. ${top.join('. ')}.${items.length > 3 ? ' Y ' + (items.length - 3) + ' más.' : ''}`;
    }
    if (kind === 'mensaje') {
      const total = items.reduce((s, i) => s + (Number(i.n) || 1), 0);
      const top = items.slice(0, 3).map((i, k) => clip(i.title || i.app, 30) + ((Number(i.n) || 1) > 1 ? ', ' + (Number(i.n)) + ' mensajes' : '') + (i.text && k < 2 ? ': ' + clip(i.text, 80) : ''));
      return `Tiene ${plural(total, 'mensaje', 'mensajes')} sin leer en ${plural(items.length, 'chat', 'chats')}, ${N}. ${top.join('. ')}.${items.length > 3 ? ' Y ' + (items.length - 3) + ' chats más.' : ''}`;
    }
    const by = {}; items.forEach((i) => { const a = i.app || i.pkg || 'otra app'; by[a] = (by[a] || 0) + 1; });
    const apps = Object.keys(by).sort((a, b) => by[b] - by[a]);
    const parts = apps.slice(0, 4).map((a) => by[a] + ' de ' + clip(a, 24));
    return `Tiene ${plural(items.length, 'notificación', 'notificaciones')}, ${N}: ${parts.join(', ')}${apps.length > 4 ? ' y otras' : ''}.`;
  }

  /**
   * Mezcla los eventos del calendario del teléfono dentro de la lista de la agenda.
   * - Los importados llevan id «tel:<idEvento>:<inicio>» y src «tel», así se actualizan solos en cada sincronización.
   * - Los importados que ya no existen en el teléfono (los borraste o los moviste) se quitan dentro de la ventana from..to.
   * - Si ya tienes en la agenda un evento propio igual (mismo título y misma hora), no se duplica.
   */
  function mergeAgenda(list, items, from, to, now) {
    list = Array.isArray(list) ? list : []; items = Array.isArray(items) ? items : []; now = now == null ? Date.now() : now;
    const incoming = []; const seen = new Set();
    items.forEach((e) => {
      const start = Number(e && e.start), end = Number(e && e.end); if (!(start > 0)) return;
      const id = 'tel:' + e.id + ':' + start; if (seen.has(id)) return; seen.add(id);
      incoming.push({ id, title: clip(e.title || 'Evento', 120), start, end: end > start ? end : start + 3600000, note: clip((e.place ? '📍 ' + e.place + (e.calendar ? ' · ' : '') : '') + (e.calendar ? e.calendar : ''), 200), remind: e.allDay ? 0 : 10, upd: now, src: 'tel' });
    });
    const mine = list.filter((x) => !(x && typeof x.id === 'string' && x.id.indexOf('tel:') === 0 && x.start >= from && x.start < to));
    const own = mine.filter((x) => !(x && x.src === 'tel'));
    const prev = {}; list.forEach((x) => { if (x && x.src === 'tel') prev[x.id] = x; });
    const fresh = incoming.filter((n) => !own.some((o) => fold(o.title) === fold(n.title) && o.start === n.start)).map((n) => {
      const p = prev[n.id]; if (p && typeof p.remind === 'number') n.remind = p.remind;   // si cambiaste el aviso de uno, se respeta
      return n;
    });
    return { list: mine.concat(fresh), added: fresh.filter((n) => !prev[n.id]).length, total: fresh.length };
  }

  const api = { fold, intent, summarize, ago, mergeAgenda, clip };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JARVIS_TELCORE = api;
})(typeof self !== 'undefined' ? self : this);
