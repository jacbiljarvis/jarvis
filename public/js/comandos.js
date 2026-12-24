/* MARK VIII FINAL: comandos extra, modos y rutina de clima. */
(function () {
  'use strict';
  const P = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.JarvisListener;
  const M = window.JARVIS_M8 = { viernes: false, sigilo: false, quien: 'Todavía no he comparado ninguna voz' };
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*(oye )?jarvis[, ]*/, '').trim();
  const pedir = async (m, a) => { if (!P()) throw new Error('Solo funciona en el APK'); return P()[m](a); };
  const link = (u) => { window.location.href = u; };
  const PROTO = { casa: 'Bienvenido a casa', salida: 'Antes de salir: llaves, teléfono y billetera', estudio: 'Modo estudio. Veinticinco minutos de concentración', dormir: 'Que descanse. Ponga su alarma y deje el teléfono' };
  const APPS = { whatsapp: 'com.whatsapp', tiktok: 'com.zhiliaoapp.musically', youtube: 'com.google.android.youtube' };
  const habito = (q) => {
    if (!/\bclima\b/.test(q)) return;
    const h = JSON.parse(localStorage.getItem('jv_clima') || '{}'), k = new Date().getHours();
    h[k] = [...new Set([...(h[k] || []), new Date().toDateString()])].slice(-5);
    localStorage.setItem('jv_clima', JSON.stringify(h));
  };
  setInterval(() => { // solo con la app abierta
    const h = JSON.parse(localStorage.getItem('jv_clima') || '{}'), d = new Date(), hoy = d.toDateString();
    if ((h[d.getHours()] || []).length >= 3 && localStorage.getItem('jv_clima_hoy') !== hoy && window.JARVIS_CORE) {
      localStorage.setItem('jv_clima_hoy', hoy); window.JARVIS_CORE.dispatch('clima en Matagalpa');
    }
  }, 60000);

  M.command = async function (raw) {
    const q = norm(raw), ok = (say = 'Como ordene') => ({ say });
    let m;
    habito(q);
    try {
      if (/llama(r)? a viernes|modo viernes/.test(q)) { M.viernes = !M.viernes; return ok(M.viernes ? '¡Viernes al habla, jefe! ¿Qué rompemos hoy?' : 'Vuelve Jarvis'); }
      if (/(desactiva|quita|salir del?) .*sigilo|modo normal/.test(q)) { M.sigilo = false; M.viernes = false; return ok('Voz restaurada'); }
      if (/modo sigilo|protocolo sigilo/.test(q)) { M.sigilo = true; return ok('Modo sigilo. Respondo solo con texto'); }
      if ((m = q.match(/^(llama|llamar|llamale) a (.+)/))) { const c = await pedir('contacto', { nombre: m[2] }); link('tel:' + c.numero); return ok('Marcando a ' + c.nombre); }
      if ((m = q.match(/(?:manda(?:le)?|envia(?:le)?) (?:un )?mensaje a (.+)/))) { const c = await pedir('contacto', { nombre: m[1] }); link('sms:' + c.numero); return ok('Escriba su mensaje para ' + c.nombre); }
      if ((m = q.match(/^abr[ei]r? (?:la |el )?(whatsapp|tiktok|youtube|camara)/))) { await pedir('abrir', { app: APPS[m[1]] || 'camara' }); return ok('Abriendo ' + m[1]); }
      if (/toma(r)? (una )?foto/.test(q)) { await pedir('abrir', { app: 'camara' }); return ok('Cámara lista, toque el disparador'); }
      if (/modo avion/.test(q)) { await pedir('abrir', { app: 'avion' }); return ok('Android no me deja cambiarlo. Le abro el ajuste'); }
      if (/(sub|baj)\w* (el )?brillo/.test(q)) { const r = await pedir('brillo', { sube: /sub/.test(q) }); return ok('Brillo de la app al ' + r.nivel + ' por ciento'); }
      if (/bloque(a|ar)\b.*(celular|telefono)/.test(q)) { const r = await pedir('bloquear'); return ok(r.bloqueado ? 'Bloqueando' : 'Active el permiso de administrador y repita la orden'); }
      if (/bateria/.test(q) && navigator.getBattery) { const b = await navigator.getBattery(); return ok('Batería al ' + Math.round(b.level * 100) + ' por ciento'); }
      if ((m = q.match(/protocolo (casa|salida|estudio|dormir)/))) { if (m[1] === 'estudio') setTimeout(() => window.JARVIS_CORE.say('Terminó el bloque de estudio'), 15e5); return ok(PROTO[m[1]]); }
      if (/modo fiesta/.test(q)) { link('https://www.youtube.com/results?search_query=musica+de+fiesta'); return ok('¡Que empiece la fiesta!'); }
      if (/quien es el mejor/.test(q)) return ok('Usted, Señor, sin discusión');
      if (/soy iron ?man/.test(q)) return ok('Y yo, su fiel asistente. El traje sigue en el taller');
      if (/quien es tony stark/.test(q)) return ok('Un personaje de ficción: inventor, millonario y el hombre dentro de Iron Man');
      if (/quien hablo/.test(q)) return ok(M.quien);
    } catch (e) { return ok('No pude: ' + e.message); }
    return null;
  };
  M.habito = habito;
})();
