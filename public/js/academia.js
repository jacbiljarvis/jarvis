/* Academia Jarvis · Nivel 1. El avance se guarda en jarvis_academia_v1 (entra en el respaldo). */
(function () {
  'use strict';
  const CLAVE = 'jarvis_academia_v1';
  const pagina = (cuerpo) => `<body style="font-family:sans-serif;padding:12px">\n${cuerpo}\n</body>`;
  const L = [
    { t: '¿Qué es programar?', p: ['Programar es darle instrucciones exactas a una computadora, en orden.', 'La computadora no adivina: hace lo que se le escribe, línea por línea. Si algo sale mal, se revisa la instrucción. A eso se le llama corregir errores.', 'En esta academia va a usar HTML (lo que se ve), CSS (cómo se ve) y JavaScript (lo que hace).'],
      c: pagina('<h3>Mi receta</h3>\n<ol>\n  <li>Hervir agua</li>\n  <li>Echar el café</li>\n  <li>Servir</li>\n</ol>'), r: 'Cambie los pasos por los de algo que hace todos los días y toque PROBAR.',
      q: 'Si la computadora hace algo mal, ¿qué se revisa?', o: ['Las instrucciones que se le dieron', 'El color de la pantalla', 'La batería del teléfono'], ok: 0 },
    { t: 'Hola Mundo', p: ['«Hola Mundo» es el primer programa de casi todos: solo muestra un saludo.', '<h1> es un título grande. Lo que va entre <script> y </script> es JavaScript.', 'document.write() escribe texto en la página.'],
      c: pagina('<h1>Hola Mundo</h1>\n<script>\n  document.write("Lo escribió JavaScript");\n</script>'), r: 'Cambie «Mundo» por su nombre y toque PROBAR.',
      q: '¿Qué muestra <h1>?', o: ['Un título grande', 'Un botón', 'Una foto'], ok: 0 },
    { t: 'Botones', p: ['Un botón se crea con <button>.', 'onclick dice qué hacer cuando lo tocan.', 'Aquí el botón suma 1 cada vez. «n» es una variable: una caja que guarda un valor.'],
      c: pagina('<button onclick="sumar()" style="font-size:22px;padding:14px">Tóqueme</button>\n<p id="res">0</p>\n<script>\n  let n = 0;\n  function sumar() {\n    n = n + 1;\n    document.getElementById("res").textContent = n;\n  }\n</script>'), r: 'Haga que sume de 5 en 5.',
      q: '¿Para qué sirve onclick?', o: ['Para hacer algo al tocar el botón', 'Para cambiar el título', 'Para apagar la página'], ok: 0 },
    { t: 'Colores', p: ['CSS cambia la apariencia. Va entre <style> y </style>.', 'color cambia la letra y background cambia el fondo.', 'Los colores se escriben en inglés (red, blue, green) o con códigos como #00e5ff.'],
      c: pagina('<style>\n  body { background: black; }\n  h1 { color: #00e5ff; }\n  p { color: white; }\n</style>\n<h1>JARVIS</h1>\n<p>Sistema en línea.</p>'), r: 'Cambie el fondo a navy y el título a gold.',
      q: '¿Qué propiedad cambia el fondo?', o: ['color', 'background', 'font-size'], ok: 1 },
    { t: 'Mi primera página', p: ['Ahora junte todo: un título, un texto, colores y un botón.', 'Esto ya es una página web de verdad. Puede copiarla y guardarla en un archivo que termine en .html.'],
      c: pagina('<style>\n  body { background: #04121c; color: white; text-align: center; }\n  button { font-size: 20px; padding: 12px; }\n</style>\n<h1>Mi página</h1>\n<p>Hola, soy ...</p>\n<button onclick="alert(\'¡Funciona!\')">Saludar</button>'), r: 'Ponga su nombre, escriba algo que le guste y cambie un color.',
      q: '¿Cómo debe terminar el nombre del archivo de una página web?', o: ['.mp3', '.html', '.jpg'], ok: 1 },
  ];
  // Nivel 2 de programación e inglés básico: se agregan al final para no mover el avance ya guardado
  L.push(
    { t: 'Variables', p: ['Una variable guarda un valor con un nombre.', 'let precio = 100; crea la caja «precio» con 100 adentro.', 'Con + - * / se hacen cuentas con ellas.'],
      c: pagina('<p id="res"></p>\n<script>\n  let precio = 100;\n  let cantidad = 3;\n  document.getElementById("res").textContent = precio * cantidad;\n</script>'), r: 'Cambie el precio y la cantidad.',
      q: '¿Cuánto es precio * cantidad con 100 y 3?', o: ['103', '300', '1003'], ok: 1 },
    { t: 'Decisiones con if', p: ['if significa «si». El programa decide según una condición.', 'else es lo que pasa si la condición no se cumple.'],
      c: pagina('<p id="res"></p>\n<script>\n  let gasto = 250;\n  let texto = "Va bien";\n  if (gasto > 200) { texto = "Cuidado con el gasto"; }\n  document.getElementById("res").textContent = texto;\n</script>'), r: 'Cambie el gasto a 50 y toque PROBAR.',
      q: '¿Qué significa if?', o: ['Si se cumple algo', 'Repetir', 'Borrar'], ok: 0 },
    { t: 'Listas y repetir', p: ['Una lista guarda varios valores: ["arroz", "leche"].', 'for repite una acción una vez por cada elemento.'],
      c: pagina('<ul id="res"></ul>\n<script>\n  let compras = ["arroz", "leche", "café"];\n  for (let cosa of compras) {\n    document.getElementById("res").innerHTML += "<li>" + cosa + "</li>";\n  }\n</script>'), r: 'Agregue dos cosas a la lista.',
      q: '¿Para qué sirve for?', o: ['Para cambiar colores', 'Para repetir una acción', 'Para cerrar la app'], ok: 1 },
  );
  const n2 = L.length;
  const CURSOS = [{ n: 'Programación · nivel 1', de: 0, a: 5 }, { n: 'Programación · nivel 2', de: 5, a: n2 }];
  const leer = () => { try { const v = JSON.parse(localStorage.getItem(CLAVE)); return { hechas: Array.isArray(v.hechas) ? v.hechas : [], actual: v.actual || 0, codigo: v.codigo || {} }; } catch (_) { return { hechas: [], actual: 0, codigo: {} }; } };
  const guardar = (e) => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch (_) {} };
  const siguiente = (e) => { const i = L.findIndex((_, k) => !e.hechas.includes(k)); return i < 0 ? L.length - 1 : i; };
  const estado = () => { const e = leer(); return { hechas: e.hechas.length, total: L.length, sig: siguiente(e), titulo: L[siguiente(e)].t }; };

  function voice(raw) {
    const q = String(raw).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]/g, '').replace(/^\s*(oye )?jarvis */, '').trim();
    if (/^(en que leccion voy|como voy en (la )?academia)$/.test(q)) { const s = estado(); return { say: s.hechas === s.total ? 'Completó todas las lecciones.' : `Lleva ${s.hechas} de ${s.total}. Continúa la lección: ${s.titulo}.` }; }
    if (/^(abre (la )?academia|quiero aprender( a programar)?|abre aprender)$/.test(q)) { if (window.JARVIS_CORE) window.JARVIS_CORE.close(); abrir(); return { say: 'Abriendo la Academia.' }; }
    return null;
  }

  let caja = null, ov = null;
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  const boton = (txt, fn, cls) => { const b = el('button', txt, 'in-btn' + (cls ? ' ' + cls : '')); b.type = 'button'; b.onclick = fn; return b; };
  function montar() {
    if (ov) return;
    ov = el('div'); ov.id = 'aca'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Academia Jarvis');
    caja = el('div', null, 'caja'); ov.appendChild(caja); document.body.appendChild(ov);
  }
  const cerrar = () => { ov.classList.remove('on'); window.dispatchEvent(new Event('jarvis-data')); };
  function lista() {
    const e = leer();
    caja.replaceChildren(el('h2', 'Academia JARVIS'), el('p', `Lleva ${e.hechas.length} de ${L.length} lecciones.`));
    const barra = el('div', null, 'aca-barra'), avance = el('i'); avance.style.width = (100 * e.hechas.length / L.length) + '%'; barra.appendChild(avance); caja.appendChild(barra);
    CURSOS.forEach((curso) => {
      caja.appendChild(el('p', curso.n));
      let sig = curso.de; while (sig < curso.a && e.hechas.includes(sig)) sig++;
      for (let i = curso.de; i < curso.a; i++) {
        const hecha = e.hechas.includes(i);
        const b = boton(`${hecha ? '✓' : i === sig ? '▶' : '🔒'}  ${i - curso.de + 1}. ${L[i].t}`, () => leccion(i), i === sig ? 'fuerte' : '');
        b.disabled = !(hecha || i === sig); caja.appendChild(b);
      }
    });
    caja.appendChild(boton('Lecciones largas con voz', () => { cerrar(); window.JARVIS_LARGAS.abrir(); }, 'fuerte'));
    caja.appendChild(boton('Cerrar', cerrar)); ov.scrollTop = 0;
  }
  function leccion(i) {
    const l = L[i], e = leer(); e.actual = i; guardar(e);
    const area = el('textarea'); area.value = e.codigo[i] || l.c; area.spellcheck = false; area.setAttribute('aria-label', 'Su código');
    const vista = el('iframe'); vista.title = 'Resultado'; vista.setAttribute('sandbox', 'allow-scripts allow-modals'); vista.hidden = true; // aislado: no ve los datos de la app
    const nota = el('p'); nota.setAttribute('role', 'status');
    area.oninput = () => { const s = leer(); s.codigo[i] = area.value.slice(0, 4000); guardar(s); };
    const curso = CURSOS.find((c) => i >= c.de && i < c.a);
    const teclas = el('div', null, 'aca-teclas');
    ['<', '>', '/', '{', '}', ';', '=', '"', '(', ')', ':'].forEach((s) => { const b = el('button', s); b.type = 'button';
      b.onpointerdown = (ev) => ev.preventDefault();
      b.onclick = () => { area.setRangeText(s, area.selectionStart, area.selectionEnd, 'end'); area.focus(); area.oninput(); };
      teclas.appendChild(b); });
    const practica = l.c ? [el('p', 'Su turno: ' + l.r), area, teclas,
      boton('PROBAR', () => { vista.hidden = false; vista.srcdoc = '<meta name="viewport" content="width=device-width">' + area.value; }, 'fuerte'), vista,
      boton('Volver al ejemplo', () => { area.value = l.c; area.oninput(); }, 'chico')] : [];
    caja.replaceChildren(el('h2', `${curso.n} · ${i - curso.de + 1}: ${l.t}`), ...l.p.map((x) => el('p', x)), ...practica, el('p', 'Pregunta: ' + l.q));
    l.o.map((o, k) => ({ o, k })).sort((a, b) => ((a.k + i) % 3) - ((b.k + i) % 3)).forEach(({ o, k }) => caja.appendChild(boton(o, () => {
      if (k !== l.ok) { nota.textContent = 'Todavía no. Lea otra vez e intente de nuevo.'; return; }
      const s = leer(); if (!s.hechas.includes(i)) s.hechas.push(i); guardar(s);
      nota.textContent = s.hechas.length === L.length ? 'Correcto. Completó la Academia.' : 'Correcto. Lección completada.';
      if (i + 1 < curso.a && !caja.querySelector('#aca-sig')) { const b = boton('Siguiente lección', () => leccion(i + 1), 'fuerte'); b.id = 'aca-sig'; nota.after(b); }
    })));
    caja.append(nota, boton('Lista de lecciones', lista), boton('Cerrar', cerrar)); ov.scrollTop = 0;
  }
  function abrir() { montar(); lista(); ov.classList.add('on'); }
  window.JARVIS_ACADEMIA = { abrir, voice, estado, lecciones: L };
})();
