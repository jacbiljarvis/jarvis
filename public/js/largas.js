/* Lecciones largas con voz: teoría, 5 ejemplos, 3 errores, ejercicio y 5 preguntas. [pregunta, correcta, otra, otra] */
(() => {
  const L = [
    { c: 'Programación', t: 'Variables: la memoria de un programa', teoria: ['Una variable es un nombre que guarda un valor para usarlo después. Piense en una caja con etiqueta: la etiqueta es el nombre y lo de adentro es el valor.', 'En JavaScript se crea con let cuando el valor puede cambiar, y con const cuando no se va a reasignar. El signo igual no significa «es igual», significa «guarde lo de la derecha en el nombre de la izquierda».', 'Los valores tienen tipo. Los números sirven para calcular. El texto va entre comillas. Los booleanos solo son true o false. Sumar dos textos los pega: "2" + "3" da "23".'],
      ej: ['let precio = 100;', 'const negocio = "Pulpería Ana";', 'let abierto = true;', 'let total = precio * 3;  // 300', 'precio = 120;  // cambia el valor; total sigue en 300'],
      err: ['Usar una variable antes de crearla: el programa se detiene.', 'Escribir Precio y precio como si fueran lo mismo: las mayúsculas importan.', 'Poner un número entre comillas y querer sumarlo: se pega como texto.'],
      practica: 'Cree las variables de una venta: producto, precio y cantidad. Calcule el total y muéstrelo con console.log.',
      quiz: [['¿Qué hace el signo = ?', 'Guarda un valor', 'Compara', 'Borra'], ['¿Cuál se usa si no va a reasignar?', 'const', 'let', 'if'], ['¿Cuánto da "2" + "3"?', '"23"', '5', 'Error'], ['¿Qué es true?', 'Un booleano', 'Un texto', 'Un número'], ['¿precio y Precio son la misma?', 'No', 'Sí', 'A veces']] },
  ];
  const corta = (x) => x.split('~');
  L.splice(1, 0, ...[...(window.JARVIS_PROG2 || []), ...(window.JARVIS_PROG3 || []), ...(window.JARVIS_PROG4 || [])].map(([t, teo, ej, err, practica, quiz]) => ({ c: 'Programación', t, teoria: corta(teo), ej: corta(ej), err: corta(err), practica, quiz: corta(quiz).map((q) => q.split('^')) })));
  L.filter((l) => l.c === 'Programación').forEach((l, i) => { l.en = (window.JARVIS_INGLES || [])[i]; });
  L.push(...(window.JARVIS_DINERO || []), ...(window.JARVIS_DISCIPLINA || []), ...(window.JARVIS_VIBE || []));
  window.JARVIS_LARGAS_DATOS = L;
  const K = 'jarvis_largas', leer = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch (_) { return []; } };
  let turno = 0, ov;
  const callar = () => { turno++; if (window.speechSynthesis) speechSynthesis.cancel(); };
  let partes = [], pos = 0;
  function leerDesde() {
    if (!window.speechSynthesis) { alert('Modo texto: este teléfono no tiene voz. La lección está en pantalla.'); return; } const t = ++turno; speechSynthesis.cancel(); partes = partes.flatMap((p) => typeof p === 'string' ? (p.match(/[^.!?]+[.!?]*/g) || [p]) : [p]); document.getElementById('voz-fallo')?.remove();
    const sig = () => { if (t !== turno || pos >= partes.length) return; const x = partes[pos], u = new SpeechSynthesisUtterance(x.en || x); u.lang = x.en ? 'en-US' : 'es-US'; u.pitch = 0.7; u.rate = 0.9; u.onend = () => { if (t === turno) { pos++; sig(); } }; u.pitch = 0.6; u.onerror = () => { if (t !== turno) return; turno++; const d = document.createElement('div'); d.id = 'voz-fallo'; d.textContent = 'La voz falló. '; [['🔁 Reintentar', leerDesde], ['📄 Modo texto', () => d.remove()]].forEach(([n, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = fn; d.appendChild(b); }); ov.prepend(d); ov.scrollTop = 0; }; speechSynthesis.speak(u); };
    sig();
  }
  const el = (tag, txt, fn) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (fn) { e.type = 'button'; e.onclick = fn; } ov.appendChild(e); return e; };
  const cerrar = () => { callar(); ov.remove(); ov = null; };
  function menu() {
    callar(); ov.replaceChildren(); const h = leer(), xp = h.length * 100;
    el('h2', 'Lecciones largas'); el('p', `${h.length} de ${L.length} · ${xp} XP · Nivel ${1 + Math.floor(xp / 200)}`);
    [['vibe', 'Camino a mejor programador 1-30'], ['dinero', 'Dinero 1-30']].forEach(([k, n]) => { const x = L.findIndex((l) => l[k]); if (x >= 0) el('button', n, () => leccion(x)); });
    const dis = L.findIndex((l) => l.mental); if (dis >= 0) el('button', 'Disciplina Espartana 1-30', () => leccion(dis));
    L.forEach((l, i) => el('button', `${h.includes(l.t) ? '✓ ' : ''}${l.c}: ${l.t}`, () => leccion(i)));
    el('button', 'Cerrar', cerrar); ov.scrollTop = 0;
  }
  function leccion(i) {
    const l = L[i]; callar(); ov.replaceChildren(); pos = 0;
    partes = [l.t, ...l.teoria, ...(l.ej.length ? ['Ejemplos.', ...l.ej] : []), ...(l.err.length ? [l.mental ? 'Tres errores mentales.' : 'Errores comunes.', ...l.err] : []), ...(l.ahorro ? ['Su ahorro de empresario.', l.ahorro] : []), 'Su ejercicio.', l.practica];
    if (l.en) partes.push('Ahora, el inglés de esta lección.', ...l.en.palabras.flatMap(([w, , m]) => [{ en: w }, 'significa ' + m]), 'La frase para aprender.', { en: l.en.frase[0] }, l.en.frase[1], { en: l.en.frase[0] });
    el('h2', l.t);
    el('button', '▶️ Escuchar lección completa', leerDesde); el('button', '⏸️ Pausa', callar);
    el('button', '🔁 Explíqueme de nuevo con voz', () => { pos = 0; leerDesde(); });
    l.teoria.forEach((x) => el('p', x));
    if (l.ej.length) el('h3', l.c === 'Programación' ? '5 ejemplos' : '5 situaciones de ejemplo (no son casos reales)'); l.ej.forEach((x) => el('p', '• ' + x));
    if (l.err.length) el('h3', l.ahorro ? '3 errores mentales que lo hacen pobre' : l.mental ? '3 errores mentales' : '3 errores comunes'); l.err.forEach((x) => el('p', '• ' + x));
    if (l.ahorro) { el('h3', 'Ahorro de empresario'); el('p', l.ahorro); } el('h3', 'Ejercicio'); el('p', l.practica); const nota = document.createElement('textarea'), KN = 'jarvis_ejercicios', ej = () => { try { return JSON.parse(localStorage.getItem(KN)) || {}; } catch (_) { return {}; } }; nota.setAttribute('aria-label', 'Su respuesta'); nota.placeholder = 'Su respuesta (se guarda sola)'; nota.rows = 4; nota.style.width = '100%'; nota.value = ej()[l.t] || ''; nota.oninput = () => { const o = ej(); o[l.t] = nota.value; localStorage.setItem(KN, JSON.stringify(o)); }; ov.appendChild(nota);
    if (l.en) {
      const oir = (t) => () => { partes = [{ en: t }]; pos = 0; leerDesde(); partes = todo; };
      const todo = partes;
      el('h3', 'Inglés de este tema');
      l.en.palabras.forEach(([w, p, m]) => el('button', `🔊 ${w} · «${p}» · ${m}`, oir(w)));
      el('pre', l.en.codigo);
      el('p', 'Frase para aprender:'); el('button', `🔊 ${l.en.frase[0]} = ${l.en.frase[1]}`, oir(l.en.frase[0]));
    } el('h3', 'Quiz');
    const bien = new Set();
    l.quiz.forEach(([q, ...o], n) => {
      el('p', `${n + 1}. ${q}`);
      o.map((x, k) => ({ x, ok: k === 0, r: Math.random() })).sort((a, b) => a.r - b.r).forEach((op) => {
        const b = el('button', op.x, () => {
          b.className = op.ok ? 'bien' : 'mal'; if (!op.ok) return; bien.add(n);
          if (bien.size === l.quiz.length) { const h = leer(); if (!h.includes(l.t)) localStorage.setItem(K, JSON.stringify([...h, l.t])); callar(); partes = ['¡Excelente! Completó la lección.']; pos = 0; leerDesde(); if (window.jvOk) window.jvOk(); }
        });
      });
    });
    el('button', '⏩ Siguiente lección', () => leccion((i + 1) % L.length)); el('button', 'Volver', portada); ov.scrollTop = 0;
  }
  const CATS = [['Dinero', 'Dinero'], ['Disciplina', 'Disciplina'], ['Programación', 'Programación + Inglés'], ['Vibe Coding', 'Camino a mejor programador']];
  const nuevo = () => { if (!ov) { ov = document.createElement('div'); ov.id = 'larga'; document.body.appendChild(ov); } callar(); ov.replaceChildren(); ov.scrollTop = 0; };
  function categoria(c, n) {
    nuevo(); const h = leer(); el('h2', n); el('button', '← Academia', portada);
    L.forEach((l, i) => { if (l.c === c) el('button', (h.includes(l.t) ? '✓ ' : '') + l.t, () => leccion(i)); });
  }
  function portada() {
    nuevo(); el('h2', 'J.A.R.V.I.S.').className = 'ac-marca'; el('p', 'APRENDER').className = 'ac-sec';
    CATS.forEach(([c, n]) => el('button', `${n} (${L.filter((l) => l.c === c).length})`, () => categoria(c, n)));
    el('button', 'Nivel 1: primeros pasos', () => { cerrar(); window.JARVIS_ACADEMIA.abrir(); });
    el('button', 'Cerrar', cerrar);
  }
  window.JARVIS_LARGAS = { abrir: portada };
})();
