/* Herramientas extra: cuadrícula y una herramienta a la vez. Mueve las tarjetas, no cambia su lógica. */
(function () {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  window.jvExtras = (titulo, tarjetas, nombres) => {
    const id = 'ex-' + titulo.toLowerCase(); let ov = document.getElementById(id);
    if (!ov) {
      ov = el('div', 'ex'); ov.id = id; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Herramientas de ' + titulo);
      const caja = el('div', 'ex-caja'), h = el('h2', '', titulo), volver = el('button', 'ex-volver', 'Volver'), malla = el('div', 'ex-malla');
      volver.type = 'button'; caja.append(volver, h, malla);
      const inicio = () => { malla.hidden = false; h.textContent = titulo; tarjetas.forEach((c) => c.classList.remove('ex-on')); };
      volver.onclick = () => (malla.hidden ? inicio() : ov.classList.remove('on'));
      tarjetas.forEach((c, i) => {
        const n = (nombres && nombres(c, i)) || (c.querySelector('h3') || {}).textContent || 'Herramienta';
        const limpio = n.replace(/^[^\p{L}\p{N}¿]+/u, '');
        const b = el('button', 'ex-ficha', limpio); b.type = 'button';
        b.onclick = () => { malla.hidden = true; h.textContent = limpio; c.classList.add('ex-on'); if (c.matches('.plegable:not(.abierta)')) c.querySelector('h3').click(); ov.scrollTop = 0; };
        malla.appendChild(b); c.classList.add('ex-tool'); caja.appendChild(c);
      });
      caja.addEventListener('click', (e) => { if (e.target.closest('[data-ir]')) ov.classList.remove('on'); }, true);
      ov.abrir = () => { inicio(); ov.classList.add('on'); };
      ov.appendChild(caja); document.body.appendChild(ov);
    }
    ov.abrir();
  };
})();
