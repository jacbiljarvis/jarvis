/* jarvis-brain.js: cerebro local. Todas las respuestas fijas viven aquí. */
(function () {
  'use strict';
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]/g, '').trim().replace(/^(oye |hola )?jarvis */, '');
  const CHISTES = ['¿Por qué el robot fue al médico? Porque tenía un virus.', '¿Qué le dice un bit a otro? Nos vemos en el bus.',
    '¿Por qué el libro de matemáticas está triste? Porque tiene muchos problemas.', '¿Qué hace una abeja en el gimnasio? Zumba.', '¿Cuál es el colmo de un electricista? No encontrar su corriente.'];
  let ultimo = -1;
  const media = async (key, say) => {
    const p = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.JarvisSystem;
    if (!p) return 'El control de música solo funciona en el teléfono.';
    await p.media({ key }); return say;
  };
  const fecha = (o) => new Date().toLocaleString(en() ? 'en-GB' : 'es-NI', { timeZone: 'America/Managua', ...o });
  const en = () => localStorage.getItem('jv_idioma') === 'en';
  const T = (es, ing) => (en() ? ing : es);
  const JOKES = ['Why did the robot see a doctor? It had a virus, Sir.', 'What did one bit say to the other? See you on the bus, Sir.'];
  async function responder(q, h) {
    let m;
    if (/^(hola|estas ahi|jarvis)?$/.test(q)) return T('A sus órdenes.', 'At your service, Sir.');
    if (/\bque hora\b|^la hora$/.test(q)) return T('Son las ', 'Sir, the time is ') + fecha({ hour: 'numeric', minute: '2-digit' }) + '.';
    if (/\bque (dia|fecha)\b|^la fecha$/.test(q)) return T('Hoy es ', 'Sir, today is ') + fecha({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.';
    if (/\b(clima|temperatura)\b/.test(q)) {
      if (h.habito) h.habito(q);
      try {
        const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=12.938&longitude=-85.92&current=temperature_2m,precipitation');
        if (!r.ok) throw new Error();
        const c = (await r.json()).current;
        if (en()) return 'Sir, it is ' + Math.round(c.temperature_2m) + ' degrees in Matagalpa' + (c.precipitation > 0 ? ' and raining.' : ' with no rain.');
        return 'En Matagalpa hay ' + Math.round(c.temperature_2m) + ' grados' + (c.precipitation > 0 ? ' y está lloviendo.' : ' y no llueve.');
      } catch (_) { return T('No pude consultar el clima. Revise el internet.', 'Sir, I could not check the weather.'); }
    }
    if (/\bchiste\b/.test(q)) { if (en()) return JOKES[++ultimo % JOKES.length]; ultimo = (ultimo + 1) % CHISTES.length; return CHISTES[ultimo]; }
    if (/^(pausa|pausar?( la)? (musica|cancion)|deten( la)? musica)$/.test(q)) return media('pause', T('Enseguida. Música en pausa.', 'Right away, Sir. Music paused.'));
    if (/^(siguiente|(pon )?(la )?siguiente cancion|cambia( de)? cancion)$/.test(q)) return media('next', T('Enseguida. Siguiente canción.', 'Right away, Sir. Next song.'));
    if (/^(anterior|(la )?cancion anterior)$/.test(q)) return media('previous', T('Canción anterior.', 'Previous song, Sir.'));
    if (/^(pon|reproduce|continua|reanuda)( la)? musica$/.test(q)) return media('play', T('Enseguida. Reproduciendo.', 'Right away, Sir. Playing.'));
    if ((m = q.match(/^(?:recordame|recuerdame) (?:(.+?) )?en (\d+|un|una) (minutos?|horas?)(?: (?:que )?(.+))?$/)) && (m[1] || m[4]) && h.addReminder) {
      const que = m[1] || m[4], min = (Number(m[2]) || 1) * (m[3][0] === 'h' ? 60 : 1);
      h.addReminder(que, min); if (en()) return 'Right away, Sir. Reminder set for ' + min + ' minutes.'; return 'Enseguida. Le recordaré ' + que + ' en ' + m[2] + ' ' + m[3] + '.';
    }
    if (/\b(mis )?recordatorios\b/.test(q)) {
      let l = []; try { l = JSON.parse(localStorage.getItem('jarvis_core_rem_v1') || '[]'); } catch (_) {}
      return l.length ? 'Tiene: ' + l.map((r) => r.text).join('. ') + '.' : 'No tiene recordatorios pendientes.';
    }
    return null;
  }
  window.JARVIS_RESP = {
    noEntendi: 'No entendí, ¿puede repetir?',
    async command(raw, h = {}) { const say = await responder(norm(raw), h); return say ? { say } : null; },
  };
})();
