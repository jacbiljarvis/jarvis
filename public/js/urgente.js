/* Menú sin botones amontonados, respaldo cifrado y borrado total */
(function () {
  'use strict';
  const plug = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.JarvisListener;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u) => { let s = ''; new Uint8Array(u).forEach((c) => { s += String.fromCharCode(c); }); return btoa(s); };
  const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const NO = /^(jarvis_gemini_keys_v1|jarvis_gw_v1|jarvis_cloud_v1|jarvis_pro_.*|jarvis_jefe_.*|jv_lock.*)$/;

  async function clave(pass, sal) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function crear(pass) {
    const datos = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^(jarvis|jv|lv)/.test(k) && !NO.test(k)) datos[k] = localStorage.getItem(k); }
    const llaves = window.JARVIS_LLAVES ? await window.JARVIS_LLAVES.leer() : [];
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await clave(pass, sal), enc.encode(JSON.stringify({ datos, llaves })));
    return JSON.stringify({ jarvis: 2, sal: b64(sal), iv: b64(iv), c: b64(c) });
  }
  async function restaurar(texto, pass) {
    const f = JSON.parse(texto);
    if (f.jarvis !== 2) throw new Error('No es un respaldo de esta versión');
    const o = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin(f.iv) }, await clave(pass, bin(f.sal)), bin(f.c))));
    if (o.llaves.length && window.JARVIS_LLAVES) await window.JARVIS_LLAVES.guardar(o.llaves);
    Object.keys(o.datos).forEach((k) => { if (!NO.test(k)) localStorage.setItem(k, o.datos[k]); });
  }
  async function borrarTodo() {
    if (plug()) { await plug().borrarTodo(); return; } // Android borra todos los datos de la app y la cierra
    localStorage.clear(); sessionStorage.clear();
    await new Promise((ok) => { const q = indexedDB.deleteDatabase('jarvis_backup'); q.onsuccess = q.onerror = q.onblocked = ok; });
    location.reload();
  }
  window.JARVIS_BORRAR = borrarTodo;

  const css = document.createElement('style');
  css.textContent = `#jvu{position:fixed;inset:0;z-index:2147482000;background:#030c14f7;overflow:auto;padding:calc(16px + env(safe-area-inset-top,0px)) 16px 32px;display:none;color:#e6f7ff;font:16px sans-serif}
  #jvu.on{display:block}#jvu button,#jvu select,#jvu input{box-sizing:border-box;min-height:52px;font-size:16px}
  #jvu .u,#jvu input{display:block;width:100%;margin:0 0 12px;padding:12px;border-radius:12px;border:1px solid #46d9ff;background:#061a27;color:#e6f7ff}
  #jvu .rojo{border-color:#ff5a5a;color:#ff8a8a}
  #jvu .jv-chip{display:flex!important;align-items:center;justify-content:center;gap:8px;width:100%;margin:0;padding:8px;border-radius:12px;border:1px solid #1d6f8a;background:#061a27;color:#e6f7ff;font-weight:700;letter-spacing:normal}#jvu .jv-chip svg{width:22px;height:22px;flex:none}
  #jvu .v12-bar select,#jvu .v12-bar button{width:100%;border-radius:12px;border:1px solid #1d6f8a;background:#061a27;color:#e6f7ff}
  #jvu .jv-chips,#jvu .v12-bar{display:grid!important;grid-template-columns:1fr 1fr;gap:12px;position:static!important;margin:0 0 12px;padding:0;max-height:none}
  #jvu .v12-bar>*{display:block!important;width:100%}#jvu .v12-bar>.quitar{display:none!important}
  #jv .jv-reply{font-size:18px!important;line-height:1.45;overflow-y:auto;min-height:0;flex:1 1 0}`;
  document.head.appendChild(css);

  function montar() {
    const root = document.getElementById('jv'), apps = document.getElementById('jv-b-apps'), chips = root && root.querySelector('.jv-chips'), bar = root && root.querySelector('.v12-bar');
    if (!apps || !chips || !bar) return false;
    const m = document.createElement('div'); m.id = 'jvu';
    m.innerHTML = '<button class="u" id="u-x">Cerrar</button><button class="u rojo" id="u-del">Borrar todo (emergencia)</button><div id="u-top"></div><button class="u" id="u-apps">Aplicaciones</button><input type="password" id="u-pass" placeholder="Solo para respaldos viejos: su clave" autocomplete="off"><button class="u" id="u-save">Guardar respaldo</button><button class="u" id="u-load">Restaurar respaldo viejo</button><input type="file" id="u-file" hidden><p id="u-msg" role="status"></p>';
    document.body.appendChild(m);
    const $ = (i) => m.querySelector('#' + i), decir = (t) => { $('u-msg').textContent = t; };
    $('u-top').append(chips, bar);
    [...bar.children].forEach((x) => { if (/^Herramientas/.test(x.textContent.trim()) && x.tagName === 'BUTTON') x.classList.add('quitar'); });
    bar.classList.remove('v15-min');
    let abrirApps = false;
    apps.addEventListener('click', (e) => { if (abrirApps) return; e.stopImmediatePropagation(); m.classList.add('on'); }, true);
    chips.addEventListener('click', () => m.classList.remove('on'));
    $('u-x').onclick = () => m.classList.remove('on');
    $('u-apps').onclick = () => { m.classList.remove('on'); abrirApps = true; apps.click(); abrirApps = false; };
    let armado = 0;
    $('u-del').onclick = () => {
      if (Date.now() - armado > 6000) { armado = Date.now(); $('u-del').textContent = 'Pulse otra vez: se borra TODO'; return; }
      borrarTodo().catch((e) => decir('No pude borrar: ' + e.message));
    };
    const pass = () => { const p = $('u-pass').value; if (p.length < 8) throw new Error('La clave necesita 8 letras o más'); return p; };
    $('u-save').onclick = () => { m.classList.remove('on'); window.JARVIS_COFRE.ver('respaldo'); };
    $('u-load').onclick = () => { try { pass(); $('u-file').click(); } catch (e) { decir(e.message); } };
    $('u-file').onchange = async () => {
      try { await restaurar(await $('u-file').files[0].text(), pass()); location.reload(); }
      catch (e) { decir('No pude restaurar. Revise la clave y el archivo.'); }
      $('u-file').value = '';
    };
    return true;
  }
  window.JARVIS_RESPALDO = { crear, restaurar }; // formato viejo (jarvis: 2), solo para restaurar
  let n = 0; const t = setInterval(() => { if (montar() || ++n > 40) clearInterval(t); }, 300);
})();
