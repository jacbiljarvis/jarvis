/* Botón gigante de micrófono. El núcleo late al escuchar, se pone verde al entender y dice «Repetime» si no. */
(() => {
  const b = document.createElement('button'); b.id = 'mic-big'; b.type = 'button'; b.textContent = '🎙️'; b.setAttribute('aria-label', 'Hablar con Jarvis'); document.body.appendChild(b);
  let hasta = 0, t1 = 0, t2 = 0, puesto = false;
  const apagar = () => { hasta = 0; clearTimeout(t1); clearTimeout(t2); b.className = ''; };
  const escuchar = () => { b.className = 'oye'; hasta = Date.now() + 15000; clearTimeout(t1); t1 = setTimeout(apagar, 15000); };
  function enganchar() {
    const P = window.JARVIS_LISTENER; if (puesto || !P || !P.addListener) return; puesto = true;
    P.addListener('heard', () => { if (!hasta) return; apagar(); b.className = 'ok'; if (navigator.vibrate) navigator.vibrate(30); setTimeout(() => { b.className = ''; }, 1200); });
    P.addListener('voz', (e) => {
      if (!hasta) return; clearTimeout(t2);
      if (!e.activa) t2 = setTimeout(() => { if (Date.now() < hasta && window.JARVIS_V4) { window.JARVIS_V4.speak('Repetime'); escuchar(); } }, 2500);
    });
  }
  b.onclick = () => { enganchar(); escuchar(); const c = window.JARVIS_CORE; if (c && c.listenOnce) Promise.resolve(c.listenOnce()).catch(apagar); };
})();
