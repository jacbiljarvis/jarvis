/* J.A.R.V.I.S. V13 · comandos de teléfono, estado y archivos. No toca el micrófono ni el reactor. */
(() => {
  'use strict';
  if (window.JARVIS_V13) return;
  const plugin = () => { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins ? c.Plugins.JarvisSystem || null : null; };
  const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[¿?¡!,;"()]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  const NUM = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
  const NEED = 'Para eso necesito la aplicación instalada con la versión trece.';

  // "a las 6 y media de la tarde" -> {h, m}. Sin mañana/tarde: la próxima vez que caiga esa hora.
  // Devuelve {h, m}, {ask: true} si no se sabe si es mañana o tarde, o null si no hay hora. Nunca adivina AM/PM.
  const MIN = { media: 30, cuarto: 15, cinco: 5, diez: 10, quince: 15, veinte: 20, veinticinco: 25, cuarenta: 40 };
  function parseTime(t) {
    const H = '(\\d{1,2}|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)';
    const MM = '(\\d{1,2}|media|cuarto|cinco|diez|quince|veinte|veinticinco|cuarenta)';
    const r = t.match(new RegExp(`\\b(?:(?:a|para) (?:las|la) |alarma (?:a |para )?)${H}\\b(?:(?:[:.h]| y | con )${MM}| menos ${MM})?`))
      || t.match(new RegExp(`\\b${H}(?:[:.h](\\d{2}))?(?= ?(?:a\\.? ?m\\b|p\\.? ?m\\b|de la (?:manana|tarde|noche|madrugada)))`));
    if (!r) {
      if (/\bmediodia\b/.test(t)) return { h: 12, m: 0 };
      if (/\bmedianoche\b/.test(t)) return { h: 0, m: 0 };
      return null;
    }
    const num = (x) => (NUM[x] != null ? NUM[x] : Number(x));
    let h = num(r[1]);
    let m = r[2] == null ? 0 : MIN[r[2]] != null ? MIN[r[2]] : Number(r[2]);
    if (h > 23 || m > 59) return null;
    const spoken = h; // la hora dicha decide el período (12 menos cuarto de la noche = 23:45)
    if (r[3]) { const less = MIN[r[3]] != null ? MIN[r[3]] : Number(r[3]); if (less < 1 || less > 59) return null; h = h === 1 ? 12 : h === 0 ? 23 : h - 1; m = 60 - less; }
    const am = /\ba\.? ?m\b|\b(?:de|por|en) la (?:manana|madrugada)\b|\besta manana\b/.test(t);
    const pm = /\bp\.? ?m\b|\b(?:de|por|en) la (?:tarde|noche)\b|\besta (?:tarde|noche)\b|\bdel (?:medio ?dia)\b/.test(t);
    const night = /\b(?:de|por|en) la noche\b|\besta noche\b/.test(t);
    if (spoken > 12 || spoken === 0) return { h, m };
    if (am === pm) return { ask: true };
    // «de la noche»: 12 es medianoche y de 1 a 4 es madrugada
    const isPm = pm && !(night && (spoken === 12 || spoken <= 4));
    if (spoken === 12) { if (r[3]) h = isPm ? 11 : 23; else h = isPm ? 12 : 0; }
    else h = (h % 12) + (isPm ? 12 : 0);
    return { h, m };
  }

  // Devuelve {type, ...} o null (null = sigue el camino de siempre)
  function parse(raw) {
    const t = fold(raw).replace(/^(oye |hey )?(jarvis|yarvis)[ .]*/, '').replace(/ (por favor|porfa)$/, '');
    if (/\btemperatura (del |de mi |de la |de )?(telefono|celular|cel|bateria)\b/.test(t)) return { type: 'temp' };
    // 3 · preguntas sobre escuchar con la pantalla apagada
    if (/pantalla (apagada|bloqueada)/.test(t) && /\b(escuch\w*|oi\w*|oye\w*|funcion\w*)\b/.test(t)) return { type: 'screenoff' };
    if (/^(crea|cree|crear|pone|pon|ponga|ponme|programa|activa)(me)?\b.*\balarma\b|^(una )?alarma (a|al|para)\b|^despertame\b/.test(t)) return { type: 'alarm', text: t, time: parseTime(t) };
    let r = t.match(/^(?:(?:podes|puedes|podrias) )?(prend|encend|enciend|activ|conect|apag|desactiv|desconect)[a-z]{0,4}(?: el| la| mi)? (bluetooth|blutu|wifi|wi-fi|wi fi)(?: y (?:el |la )?(bluetooth|blutu|wifi|wi-fi|wi fi))?$/);
    if (r) return { type: 'radio', on: !/^(apag|desac|descon)/.test(r[1]), which: [r[2], r[3]].filter(Boolean).map((x) => (/^wi/.test(x) ? 'wifi' : 'bt')) };
    const SONG = '(?: (?:la |el )?(?:cancion|musica|tema|pista|rola))';
    if (new RegExp(`^(pausa|pausar|pausa?la|deten|detene)${SONG}$|^pausa$`).test(t)) return { type: 'media', key: 'pause' };
    if (new RegExp(`^(siguiente|proxima|otra|cambia|salta)(?: de)?${SONG}$|^siguiente$`).test(t)) return { type: 'media', key: 'next' };
    if (new RegExp(`^(anterior|volve a la anterior)${SONG}?$|^${SONG.trim()} anterior$`).test(t)) return { type: 'media', key: 'previous' };
    if (new RegExp(`^(reproduci|reproduce|reanuda|continua|segui)${SONG}$`).test(t)) return { type: 'media', key: 'play' };
    r = t.match(/^(?:abri|abre|abra|abrime|abreme|abrir)(?: (?:la |el )?(?:app |aplicacion |pagina |web |sitio )?(?:de )?)?\s*(.+)$/);
    if (r) {
      const q = r[1].trim();
      if (/^((la|mi|el) )?(agenda|ventana|hud|ajustes|vision)\b|^mi hud/.test(q)) return null; // pantallas propias de Jarvis
      if (/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/.test(q)) return { type: 'web', url: /^http/.test(q) ? q : 'https://' + q };
      return { type: 'app', name: q };
    }
    return null;
  }

  // Ejecuta. Devuelve el texto que Jarvis dirá, o null para que core.js lo atienda como antes.
  let pending = null; // alarma que espera «de la mañana» o «de la tarde»
  async function command(raw) {
    let c = parse(raw);
    if (pending) {
      const a = fold(raw).replace(/^(oye |hey )?(jarvis|yarvis)[ .]*/, '').replace(/\.$/, '');
      if (!c && Date.now() < pending.until && /^((de|por|en) la (manana|tarde|noche|madrugada)|a\.? ?m|p\.? ?m)$/.test(a)) c = { type: 'alarm', text: `${pending.text} ${a}`, time: parseTime(`${pending.text} ${a}`) };
      pending = null;
    }
    if (!c) return null;
    const p = plugin();
    if (c.type === 'screenoff') return 'Con pantalla apagada solo puedo escucharle si me activa.';
    if (c.type === 'temp') {
      try { const s = p && await p.stats(); if (s && s.temp != null) return `Temperatura de batería: ${s.temp.toFixed(1)} grados.`; } catch (_) {}
      return 'No pude leer la temperatura de batería.';
    }
    if (!p) return c.type === 'alarm' || c.type === 'radio' || c.type === 'media' ? NEED : null;
    try {
      if (c.type === 'app') { const r = await p.openApp({ name: c.name }); return r.opened ? `Abriendo ${r.label}.` : null; }
      if (c.type === 'web') { await p.openUrl({ url: c.url }); return 'Abriendo la página.'; }
      if (c.type === 'alarm') {
        if (!c.time) return '¿A qué hora quiere la alarma? Diga, por ejemplo: cree alarma a las seis y media.';
        if (c.time.ask) { pending = { text: c.text, until: Date.now() + 60000 }; return '¿De la mañana o de la tarde?'; }
        await p.setAlarm({ hour: c.time.h, minute: c.time.m });
        const h = c.time.h, franja = h < 12 ? 'de la mañana' : h < 19 ? 'de la tarde' : 'de la noche';
        return `Le pido al reloj una alarma para las ${h % 12 || 12}:${String(c.time.m).padStart(2, '0')} ${franja}. Revísela en el reloj.`;
      }
      if (c.type === 'media') { await p.media({ key: c.key }); return `Mandé la orden de ${{ pause: 'pausa', play: 'reproducir', next: 'siguiente', previous: 'anterior' }[c.key]}.`; }
      const verb = c.on ? 'prenda' : 'apague';
      try { await p.radio({ which: c.which[0] }); } catch (_) { return `No pude abrir el panel. Abra los ajustes del teléfono para que lo ${verb}, Señor.`; }
      return `Abro el panel para que lo ${verb}, Señor.${c.which.length > 1 ? ` Abra primero el de ${c.which[0] === 'wifi' ? 'WiFi' : 'Bluetooth'}.` : ''}`;
    } catch (e) { return `No pude hacerlo. ${(e && e.message) || ''}`; }
  }
  window.JARVIS_V13 = { command, parse, parseTime };

  /* ------------------------------------------------------------ pantallas */
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const gb = (b) => (b >= 1073741824 ? (b / 1073741824).toFixed(1) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.ceil(b / 1024) + ' KB');
  document.head.appendChild(el(`<style>
.v13-card{border:1px solid #1ec8e6;border-radius:12px;padding:12px;background:#06141f}
.v13-card b{display:block;font-size:24px}
.v13-tabs{display:flex;gap:6px;overflow-x:auto;flex:none}
.v13-tabs button{flex:none}.v13-tabs button[aria-selected=true]{background:#1ec8e6;color:#001018}
.v12-box .v13-item{text-align:left;display:flex;justify-content:space-between;gap:10px;font-weight:400;overflow-wrap:anywhere}
.v13-item small{flex:none;opacity:.7}
</style>`));
  let ov = null, timer = 0;
  const close = () => { clearInterval(timer); if (ov) ov.remove(); ov = null; };
  const open = (title) => {
    close();
    ov = el(`<div class="v12-ov" role="dialog" aria-modal="true"><div class="v12-box"><h2></h2><div style="display:contents"></div><button type="button">Cerrar</button></div></div>`);
    ov.querySelector('h2').textContent = title; ov.querySelector('.v12-box>button').onclick = close;
    document.body.appendChild(ov);
    return ov.querySelector('h2').nextElementSibling;
  };

  async function readStats() {
    const p = plugin();
    if (p) return p.stats();
    const s = {};
    try { const b = await navigator.getBattery(); s.battery = Math.round(b.level * 100); s.charging = b.charging; } catch (_) {}
    return s;
  }
  function statusScreen() {
    const box = open('Estado del teléfono');
    const draw = async () => {
      let s; try { s = await readStats(); } catch (e) { box.textContent = 'No pude leer el estado: ' + e.message; return; }
      const card = (name, val, extra) => `<div class="v13-card">${name}<b>${val}</b><small>${extra || ''}</small></div>`;
      const NA = 'solo en la APK';
      box.innerHTML = [
        card('Temperatura de batería', s.temp != null ? s.temp.toFixed(1) + ' °C' : '--', s.temp != null ? (s.temp >= 42 ? 'Caliente: deje descansar el teléfono' : 'Normal') : NA),
        card('RAM libre', s.ramFree != null ? gb(s.ramFree) : '--', s.ramFree != null ? 'de ' + gb(s.ramTotal) : NA),
        card('Batería', s.battery != null ? s.battery + '%' : '--', s.battery != null ? (s.charging ? 'Cargando' : 'Sin cargar') : NA),
        card('Almacenamiento libre', s.diskFree != null ? gb(s.diskFree) : '--', s.diskFree != null ? 'de ' + gb(s.diskTotal) : NA),
      ].join('');
    };
    draw(); timer = setInterval(draw, 3000);
  }

  const TABS = [['Inicio', ''], ['Descargas', 'Download'], ['Documentos', 'Documents'], ['Cámara', 'DCIM'], ['Imágenes', 'Pictures'], ['Música', 'Music'], ['Videos', 'Movies']];
  function filesScreen() {
    const box = open('Archivos'), p = plugin();
    if (!p) { box.textContent = 'El explorador funciona en la aplicación instalada (APK).'; return; }
    const tabs = el('<div class="v13-tabs" role="tablist"></div>'), path = el('<div class="v12-out"></div>'), list = el('<div style="display:contents"></div>');
    box.append(tabs, path, list);
    let req = 0, here = '';
    const item = (name, info, fn) => { const b = el('<button type="button" class="v13-item"><span></span><small></small></button>'); b.firstChild.textContent = name; b.lastChild.textContent = info; b.onclick = fn; list.appendChild(b); };
    const go = async (dir) => {
      const n = ++req; here = dir; path.textContent = '/' + dir; list.innerHTML = '';
      try {
        const r = await p.list({ path: dir });
        if (n !== req) return;
        if (r.needsAccess) {
          path.textContent = 'Falta el permiso de archivos. Actívelo y vuelva a tocar la pestaña.';
          item('Dar permiso', '', () => p.requestAccess());
          return;
        }
        if (dir) item('⬆ Subir', '', () => go(dir.split('/').slice(0, -1).join('/')));
        r.items.sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name, 'es'));
        for (const f of r.items) {
          const full = dir ? dir + '/' + f.name : f.name;
          item((f.dir ? '📁 ' : '📄 ') + f.name, f.dir ? '' : gb(f.size), f.dir ? () => go(full) : () => p.openFile({ path: full }).catch((e) => { path.textContent = e.message; }));
        }
        if (!r.items.length) path.textContent = '/' + dir + ' · vacía';
      } catch (e) { if (n === req) path.textContent = e.message; }
    };
    for (const [name, dir] of TABS) {
      const b = el('<button type="button" role="tab"></button>'); b.textContent = name;
      b.onclick = () => { tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); go(dir); };
      tabs.appendChild(b);
    }
    tabs.firstChild.click();
  }

  const bar = document.querySelector('.v12-bar');
  if (bar) {
    const a = el('<button id="v13-stats" type="button">Estado del teléfono</button>'), b = el('<button id="v13-files" type="button">Archivos</button>');
    a.onclick = statusScreen; b.onclick = filesScreen; bar.append(a, b);
  }
})();
