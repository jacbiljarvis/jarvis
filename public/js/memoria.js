/* Memoria permanente, búsqueda en DuckDuckGo y modo local. */
(function () {
  'use strict';
  const CLAVE = 'jv_memoria';
  const leer = () => { try { return Object.assign({ nombre: '', gustos: [], favoritos: [] }, JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch (_) { return { nombre: '', gustos: [], favoritos: [] }; } };
  const guardar = (m) => localStorage.setItem(CLAVE, JSON.stringify(m));
  const LOCAL = 'Sigo en línea en modo local.';

  window.JARVIS_MEMORIA = {
    context() {
      const m = leer();
      return `DATOS DEL USUARIO: nombre ${m.nombre || 'sin dato'}; gustos: ${m.gustos.join(', ') || 'sin dato'}; contactos favoritos: ${m.favoritos.join(', ') || 'ninguno'}.`;
    },
    async buscar(q) {
      try {
        const r = await fetch('https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&kl=es-es&q=' + encodeURIComponent(q));
        const j = await r.json();
        return String(j.Answer || j.AbstractText || j.Definition || ((j.RelatedTopics || [])[0] || {}).Text || '').slice(0, 600);
      } catch (_) { return ''; }
    },
  };

  const M = window.JARVIS_M8, base = M.command;
  M.command = async (raw) => {
    const limpio = raw.normalize('NFC').replace(/^\s*(oye )?jarvis[, ]*/i, '').replace(/[.!¿?]/g, '').trim();
    const q = limpio.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const m = leer(), ok = (say) => ({ say });
    const resto = (re) => { const x = q.match(re); return x ? limpio.slice(x[0].length).trim() : ''; };
    let v;
    if ((v = resto(/^(me llamo|mi nombre es) /))) { m.nombre = v; guardar(m); return ok('Guardado. Su nombre es ' + v); }
    if ((v = resto(/^(recorda que )?me gustan? /))) { m.gustos = [...new Set([...m.gustos, v])].slice(-30); guardar(m); return ok('Anotado, le gusta ' + v); }
    if ((v = resto(/^(agrega|guarda) (a )?(?=.+ (a|en) (mis )?favoritos)/))) {
      v = v.replace(/ (a|en) (mis )?favoritos$/i, ''); m.favoritos = [...new Set([...m.favoritos, v])].slice(-20); guardar(m); return ok(v + ' está en sus favoritos');
    }
    if (/que (sabes|recordas|recuerdas) de mi|como me llamo/.test(q)) return ok(`Se llama ${m.nombre || ''}. Le gusta ${m.gustos.join(', ') || 'algo que aún no me ha dicho'}. Favoritos: ${m.favoritos.join(', ') || 'ninguno'}`);
    if (/de que hablamos/.test(q)) {
      let h = []; try { h = JSON.parse(localStorage.getItem('jarvis_core_hist_v1') || '[]'); } catch (_) {}
      const t = h.filter((x) => x.r === 'user' && !/de qu[eé] hablamos/i.test(x.t)).slice(-3).map((x) => x.t);
      return ok(t.length ? 'Lo último que me dijo: ' + t.join('. ') : 'Todavía no tengo conversaciones guardadas');
    }
    if (/(borra|olvida) (tu |mi )?memoria/.test(q)) { localStorage.removeItem(CLAVE); return ok('Memoria personal borrada'); }
    return base(raw);
  };

  const avisar = () => { if (window.JARVIS_CORE) window.JARVIS_CORE.say(LOCAL); };
  window.addEventListener('offline', avisar);
  window.addEventListener('load', () => { if (!navigator.onLine) setTimeout(avisar, 2500); });
})();
