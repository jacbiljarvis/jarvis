/* MARK VIII: voz nativa, huella de tono, pantalla limpia, teclado de respaldo y HUD vivo. No borra nada. */
(function () {
  'use strict';
  const P = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.JarvisListener;
  const nativo = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();

  if (nativo) { // voz de Android por el altavoz
    if (!window.SpeechSynthesisUtterance) window.SpeechSynthesisUtterance = class extends EventTarget { constructor(t) { super(); this.text = t; } };
    let n = 0, turno = 0;
    const fin = (u, tipo) => { const e = new Event(tipo); try { u.dispatchEvent(e); } catch (_) {} if (u['on' + tipo]) u['on' + tipo](e); };
    let cola = Promise.resolve();
    // Voz del teléfono (con reintento).
    const decir = async (d) => {
      for (let i = 0; ; i++) { try { return await P().hablar(d); } catch (e) { if (i >= 9) throw e; await new Promise((s) => setTimeout(s, 700)); } }
    };
    const voz = {
      get speaking() { return n > 0; }, pending: false, paused: false,
      getVoices: () => [], addEventListener() {}, pause() {}, resume() {},
      cancel() { turno++; n = 0; cola = Promise.resolve(); if (P()) P().callar(); },
      speak(u) {
        const t = turno; n++;
        fin(u, 'start');
        cola = cola.then(async () => {
          if (t !== turno) { fin(u, 'end'); return; }
          try {
            const M = window.JARVIS_M8 || {}, t8 = document.getElementById('m8t');
            if (u.volume !== 0 && String(u.text).trim()) {
              if (t8) t8.textContent = u.text;
              if (!M.sigilo) await decir({ text: u.text, viernes: !!M.viernes, idioma: /^en/i.test(u.lang || '') ? 'en' : localStorage.getItem('jv_idioma') === 'en' && !/[áéíóúñ¿¡]|\b(señor|el|la|que|de|no)\b/i.test(u.text) ? 'en' : 'es' });
            }
            fin(u, 'end');
          }
          catch (_) { fin(u, 'error'); }
          if (t === turno) n--;
        });
      }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: voz, configurable: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div');
    d.innerHTML = `<style>
#m8{position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;color:#00e5ff;font:16px sans-serif;touch-action:none}
#m8.off{display:none}
#m8c{width:200px;height:200px;border-radius:50%;border:8px dashed #00e5ff;box-shadow:0 0 50px #00e5ff,inset 0 0 50px #00e5ff;animation:m8l 4s ease-in-out infinite}
#m8[data-s=listen] #m8c{animation:m8o .9s ease-in-out infinite}
#m8[data-voz="1"] #m8c{animation:m8o .9s ease-in-out infinite}
#m8[data-s=speak] #m8c{animation:m8v .12s linear infinite}
#m8[data-s=think] #m8c{animation:m8g 1.2s linear infinite}
@keyframes m8l{50%{transform:scale(1.06);opacity:.6}}@keyframes m8o{50%{transform:scale(1.3)}}
@keyframes m8v{25%{transform:translate(3px,-2px) scale(1.04)}75%{transform:translate(-3px,2px)}}@keyframes m8g{to{transform:rotate(360deg)}}
#m8 button,#m8h{background:#000;color:#00e5ff;border:2px solid #00e5ff;border-radius:40px;padding:10px 18px;font-size:18px}
#m8 #m8mic{width:110px;height:110px;border-radius:50%;font-size:44px}
#m8menu{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top,0px))}
#m8h{position:fixed;right:8px;top:calc(8px + env(safe-area-inset-top,0px));z-index:2147483000}
#m8in{width:80%;padding:12px;font-size:18px;display:none}
</style>
<div id="m8"><button id="m8menu">≡</button><div id="m8c"></div><div id="m8t">Toque el micrófono</div><button id="m8mic">🎤</button>
<input id="m8in" placeholder="Escriba y pulse Enter"><button id="m8all">Abrir todas las funciones</button><button id="m8v">Entrenar mi voz</button><button id="m8x">Borrar huella</button></div><button id="m8h">⌂</button>`;
    document.body.append(...d.children);
    const $ = (i) => document.getElementById(i);
    const m = $('m8'), txt = $('m8t'), inp = $('m8in');
    // Opciones ocultas dentro de ≡
    const extra = [$('m8all'), $('m8v'), $('m8x')]; extra.forEach((b) => { b.style.display = 'none'; });
    const teclado = () => { inp.style.display = 'block'; inp.focus(); };
    const decir = (t) => { txt.textContent = t; try { window.JARVIS_CORE.say(t); } catch (_) {} };
    $('m8menu').onclick = () => { extra.forEach((b) => { b.style.display = b.style.display ? '' : 'none'; }); };
    $('m8all').onclick = () => { m.classList.add('off'); };
    $('m8h').onclick = () => { m.classList.remove('off'); };
    let y0 = 0; m.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; });
    m.addEventListener('touchend', (e) => { if (y0 - e.changedTouches[0].clientY > 120) $('m8menu').click(); });
    let ultimo = 0; $('m8c').onclick = () => { if (Date.now() - ultimo < 450) teclado(); ultimo = Date.now(); };
    inp.onkeydown = (e) => { if (e.key === 'Enter' && inp.value.trim()) { const v = inp.value; inp.value = ''; window.JARVIS_CORE.open(); window.JARVIS_CORE.dispatch(v); } };

    let fallos = 0, espera = 0, oyendo = false;
    const escuchar = () => {
      const c = window.JARVIS_CORE; if (!c) return;
      c.open(); const b = document.getElementById('jv-b-mic'); if (b) b.click();
      clearTimeout(espera); txt.textContent = 'Escuchando…';
      espera = setTimeout(() => {
        if (++fallos >= 2) { fallos = 0; decir('¿Pasamos a modo táctil?'); teclado(); }
        else txt.textContent = 'No le escuché. Toque otra vez.';
      }, 10000);
    };
    $('m8mic').onclick = escuchar;
    const conectar = () => {
      if (oyendo || !P()) return; oyendo = true;
      P().addListener('heard', (e) => { clearTimeout(espera); fallos = 0; txt.textContent = e.text; });
      P().addListener('voz', (e) => { m.dataset.voz = e.activa ? '1' : ''; });
      P().addListener('huella', (e) => { clearTimeout(espera); if (window.JARVIS_M8) window.JARVIS_M8.quien = e.msg.startsWith('Advertencia') ? 'La última vez habló una voz que no reconozco' : e.msg.startsWith('Bienvenido') ? 'Habló usted' : window.JARVIS_M8.quien; decir(e.msg); });
    };
    $('m8v').onclick = async () => {
      if (!P()) return decir('Solo funciona en el APK.');
      conectar();
      try { await P().entrenar(); await P().start(); decir('Diga tres veces: Hola Jarvis, soy su. Haga una pausa entre cada una.'); }
      catch (e) { decir(e.message); }
    };
    $('m8x').onclick = async () => { if (P()) { await P().borrarHuella(); decir('Huella borrada. Toque Entrenar mi voz para crear otra.'); } };
    setTimeout(conectar, 2500); // sin arranque automático del micrófono
    if (localStorage.getItem('jv_lock')) m.classList.add('off'); // no tapa la pantalla de bloqueo
    // Botones de huella dentro de Ajustes
    const enAjustes = () => {
      const ref = $('jv-s-lang');
      if (!ref || $('m8aj')) return;
      const caja = document.createElement('div'); caja.id = 'm8aj';
      [['Entrenar mi voz', 'm8v'], ['Borrar huella', 'm8x']].forEach(([t, id]) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
        b.style.cssText = 'display:block;width:100%;margin:8px 0;padding:12px;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:8px';
        b.onclick = () => $(id).click();
        caja.appendChild(b);
      });
      (ref.closest('label') || ref).after(caja);
    };
    setInterval(() => {
      if (document.hidden) return;
      conectar();
      enAjustes();
      const r = document.querySelector('.st-listen,.st-think,.st-speak');
      m.dataset.s = window.speechSynthesis && speechSynthesis.speaking ? 'speak' : r ? r.className.match(/st-(listen|think|speak)/)[1] : '';
    }, 1500);
  });
})();
