/* Trato único: «Señor» en avisos, diálogos, estados y botones. Las lecciones leídas y los textos para clientes no se tocan. */
(() => {
  const YA = /señor/i;
  const con = (t) => {
    const s = String(t == null ? '' : t);
    if (!s.trim() || YA.test(s)) return s;
    const [, cuerpo, fin] = s.match(/^([\s\S]*?)((?:\s*<\/[a-z0-9]+>)*\s*)$/i);
    const m = cuerpo.match(/^([\s\S]*?)([.!?…:]*)$/);
    return `${m[1]}, Señor${m[2] || '.'}${fin}`;
  };
  window.conSenor = con;
  ['alert', 'confirm', 'prompt'].forEach((n) => { const o = window[n]; if (o) window[n] = (m, ...r) => o.call(window, con(m), ...r); });

  // Botones y mensajes en pantalla: se agrega con CSS, sin cambiar el texto que leen los programas
  const BOTON = 'button', AVISO = '[role="alert"],[role="status"],.vd-out,.jv-err';
  const FUERA = 'nav,.dock,[role="tablist"],.aca-teclas,[data-sin-trato]';
  const esQuiz = (b) => !!b.closest('#larga, #aca') && !/Escuchar|Pausa|Explíqueme|Siguiente|Volver|Cerrar|PROBAR|Empezar|Reintentar|Modo texto|Lista|Academia|Lecciones|Nivel/i.test(b.textContent);
  const marcar = (e) => {
    const t = e.textContent.trim();
    let poner = /\p{L}{3}/u.test(t) && !YA.test(t) && !e.closest(FUERA);
    if (poner && e.matches(BOTON)) poner = !esQuiz(e) && t.length <= 60;
    if (poner !== e.hasAttribute('data-sr')) e.toggleAttribute('data-sr', poner);
  };
  const sombra = () => { const h = document.getElementById('arc-host'); return h && h.shadowRoot; };
  const vistos = new WeakSet();
  const revisar = () => {
    document.querySelectorAll(`${BOTON},${AVISO}`).forEach(marcar);
    const r = sombra(); if (!r) return;
    if (!vistos.has(r)) {
      vistos.add(r);
      const s = document.createElement('style'); s.textContent = '[data-sr]::after{content:", Señor"}'; r.appendChild(s);
      new MutationObserver(pedir).observe(r, { childList: true, subtree: true, characterData: true });
    }
    // solo botones de acción: las tarjetas y filtros se deforman con el agregado
    r.querySelectorAll('main button.p, main button.x').forEach(marcar);
  };
  let espera = 0;
  const pedir = () => { if (!espera) espera = setTimeout(() => { espera = 0; revisar(); }, 120); };
  document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = '[data-sr]::after{content:", Señor"}';
    document.head.appendChild(st);
    new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true, characterData: true });
    revisar();
  });
})();
