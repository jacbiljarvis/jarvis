/* Control TV: hasta dos teles (Sala y Cuarto), pantalla y voz. */
(function () {
  'use strict';
  const P = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.JarvisTv;
  const leer = () => { try { return JSON.parse(localStorage.getItem('jv_tv') || '{}'); } catch (_) { return {}; } };
  const APPS = { netflix: 'https://www.netflix.com/', youtube: 'https://www.youtube.com', 'disney+': 'https://www.disneyplus.com', 'hbo max': 'https://play.max.com', 'prime video': 'https://app.primevideo.com', tiktok: 'https://www.tiktok.com', spotify: 'spotify://', twitch: 'twitch://home' };
  const BUSCAR = { netflix: 'https://www.netflix.com/search?q=', youtube: 'https://www.youtube.com/results?search_query=', spotify: 'spotify:search:' };
  const TECLAS = [['Prender/Apagar', 26], ['Home', 3], ['Volver', 4], ['', 0], ['▲ Arriba', 19], ['', 0], ['◀ Izquierda', 21], ['OK', 23], ['Derecha ▶', 22], ['', 0], ['▼ Abajo', 20], ['', 0], ['Vol −', 25], ['Mute', 164], ['Vol +', 24], ['⏪ 10s', 89], ['Pausa/Play', 85], ['10s ⏩', 90]];
  const manda = async (sala, tipo, valor) => {
    const host = leer()[sala];
    if (!P() || !host) throw new Error('configure la TV ' + sala);
    await P().enviar({ host, tipo, valor: String(valor) });
  };

  async function orden(q, sala) {
    let m;
    if ((m = q.match(/volumen (?:en|a|al) (\d+)/))) { await manda(sala, 'volumen', m[1]); return 'Volumen en ' + m[1]; }
    const k = /\bsubi|sube/.test(q) ? 24 : /\bbaja/.test(q) ? 25 : /pausa/.test(q) ? 127 : /\bplay\b|reanuda/.test(q) ? 126 : /apaga/.test(q) ? 223 : 0;
    if (k) { await manda(sala, 'tecla', k); return 'Hecho'; }
    if (/mute|silencia/.test(q)) { await manda(sala, 'tecla', 164); return 'Silencio alternado'; }
    if (/modo cine/.test(q)) {
      const s = localStorage.getItem('jv_serie');
      await manda(sala, 'app', s ? BUSCAR.netflix + encodeURIComponent(s) : APPS.netflix);
      return s ? 'Modo cine. Busco ' + s + ', confirme con OK' : 'Modo cine. Dígame: mi serie favorita es, y el nombre';
    }
    if (/modo fiesta/.test(q)) { await manda(sala, 'app', 'https://music.youtube.com/search?q=fiesta'); return 'Abro YouTube Music. Elija la música con OK'; }
    const app = Object.keys(APPS).find((a) => q.replace('disney plus', 'disney+').includes(a));
    const que = (q.match(/(?:pone|pon|reproduce|abri|abre) (.*?)(?: en (?:netflix|youtube|disney|hbo|prime|tiktok|spotify|twitch).*)?$/) || [])[1];
    if (app) {
      const busca = que && !que.includes(app.split(' ')[0]) ? que : '';
      await manda(sala, 'app', busca && BUSCAR[app] ? BUSCAR[app] + encodeURIComponent(busca) : APPS[app]);
      return busca && !BUSCAR[app] ? 'Abra ' + app + '. Allí debe buscarlo, Señor' : 'Enviado a la tele';
    }
    return 'No entendí la orden para la tele';
  }

  const M = window.JARVIS_M8, base = M.command;
  let espera = null;
  const DIRECTA = /^((subi|sube|baja)(le)?( el)? volumen|pausa|pausar|play|(pone|pon|abri|abre) (youtube|netflix))$|apaga (la )?(tele|tv)/;
  async function buscar(sala) {
    const r = await P().buscar(), t = leer(); t[sala] = r.host; localStorage.setItem('jv_tv', JSON.stringify(t)); return r;
  }
  M.command = async (raw) => {
    const q = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*(oye )?jarvis[, ]*/, '').replace(/[.!?¿]/g, '').trim();
    const serie = q.match(/^mi serie favorita es (.+)/);
    if (serie) { localStorage.setItem('jv_serie', serie[1]); return { say: 'Guardado, su serie es ' + serie[1] }; }
    const dicha = (q.match(/\b(sala|cuarto)\b/) || [])[1];
    const limpia = q.replace(/\b(en |de )?(la |el )?(tele|tv)?\s*(de |del )?(la |el )?(sala|cuarto)\b/, '').replace(/\b(en )?la (tele|tv)\b,?/g, '').trim();
    let pedido = null, sala = dicha;
    if (espera && dicha && Date.now() < espera.hasta) { pedido = espera.q; espera = null; }
    else if (/\b(tele|tv)\b/.test(q) || DIRECTA.test(q) || (/modo (cine|fiesta)/.test(q) && Object.values(leer()).some(Boolean))) pedido = limpia;
    if (pedido === null) return base(raw);
    if (P() && !Object.values(leer()).some(Boolean)) { try { await buscar('sala'); } catch (e) { return { say: e.message }; } }
    const hay = ['sala', 'cuarto'].filter((s) => leer()[s]);
    if (!sala && hay.length === 1) sala = hay[0];
    if (!sala) {
      if (!hay.length) return { say: 'Primero configure una tele en Control TV' };
      espera = { q: pedido, hasta: Date.now() + 30000 };
      return { say: '¿En cuál tele, sala o cuarto?' };
    }
    try { return { say: await orden(pedido, sala) }; } catch (e) { return { say: 'No pude: ' + e.message }; }
  };

  const est = 'padding:12px 4px;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:8px;font-size:15px;box-sizing:border-box';
  function pantalla() {
    if (document.getElementById('jvtv')) return;
    const d = document.createElement('div'); d.id = 'jvtv';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;color:#00e5ff;font:15px sans-serif;overflow:auto;padding:40px 14px';
    document.body.appendChild(d);
    let sala = 'sala';
    const g = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0';
    d.innerHTML = `<button data-x style="${est}">Cerrar</button> <select id="tvs" style="${est}"><option value="sala">TV Sala</option><option value="cuarto">TV Cuarto</option></select><p id="tvm"></p>`
      + `<div style="${g}">${TECLAS.map(([t, k]) => (t ? `<button data-k="${k}" style="${est}">${t}</button>` : '<span></span>')).join('')}</div>`
      + `<div style="${g}">${Object.keys(APPS).map((a) => `<button data-a="${a}" style="${est}">${a}</button>`).join('')}</div>`
      + `<input id="tvt" placeholder="Escribir en la TV" style="${est};width:100%"><button data-t style="${est};width:100%">Enviar texto</button>`
      + `<h3>Ajustes de esta tele</h3><button data-b style="${est};width:100%">Buscar TV en la WiFi</button><input id="tvip" inputmode="decimal" placeholder="IP, ej. 192.168.1.20" style="${est};width:100%"><button data-p style="${est};width:100%">Guardar y emparejar</button>`
      + `<input id="tvc" placeholder="Código que muestra la TV" style="${est};width:100%"><button data-c style="${est};width:100%">Confirmar código</button>`;
    const $ = (i) => d.querySelector('#' + i), aviso = (t) => { $('tvm').textContent = t; };
    const cargar = () => { sala = $('tvs').value; $('tvip').value = leer()[sala] || ''; };
    $('tvs').onchange = cargar; cargar();
    d.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const x = b.dataset;
      try {
        if ('x' in x) return d.remove();
        if ('b' in x) { aviso('Buscando…'); const r = await buscar(sala); $('tvip').value = r.host; aviso(r.nombre + ': conectando…'); await P().emparejar({ host: r.host }); aviso('Escriba el código que muestra la TV (solo esta vez)'); }
        if (x.k) await manda(sala, 'tecla', x.k);
        if (x.a) await manda(sala, 'app', APPS[x.a]);
        if ('t' in x) await manda(sala, 'texto', $('tvt').value);
        if ('p' in x) { const t = leer(); t[sala] = $('tvip').value.trim(); localStorage.setItem('jv_tv', JSON.stringify(t)); aviso('Conectando…'); await P().emparejar({ host: t[sala] }); aviso('Escriba el código de la TV'); }
        if ('c' in x) { await P().codigo({ codigo: $('tvc').value }); aviso('TV emparejada'); }
      } catch (err) { aviso(err.message || 'Solo funciona en el APK'); }
    };
  }
  document.addEventListener('DOMContentLoaded', () => {
    const boton = (id) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = 'Control TV'; b.style.cssText = est + ';padding:12px 18px;margin:8px 0'; b.onclick = pantalla; return b; };
    const menu = document.getElementById('m8menu'), m8 = document.getElementById('m8');
    if (menu && m8) { const b = boton('jvtv-m'); b.style.display = 'none'; m8.appendChild(b); menu.addEventListener('click', () => { b.style.display = b.style.display ? '' : 'none'; }); }
    setInterval(() => { const r = document.getElementById('jv-s-lang'); if (r && !document.getElementById('jvtv-a')) (r.closest('label') || r).after(boton('jvtv-a')); }, 2000);
  });
})();
