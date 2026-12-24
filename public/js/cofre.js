/* Cofre: Bóveda y Diario cifrados (AES-GCM) con el PIN, respaldo cifrado y Diagnóstico. El PIN nunca se guarda. */
(() => {
  'use strict';
  const L = window.JARVIS_LOCKCORE, K = 'jarvis_cofre_v1', F = 'jv_lock_fail', ITER = 600000;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u) => { let s = ''; new Uint8Array(u).forEach((c) => { s += String.fromCharCode(c); }); return btoa(s); };
  const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const dia = (n = 0) => { const a = new Date(), d = new Date(a.getFullYear(), a.getMonth(), a.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const plug = (n) => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.[n] : null;

  async function derivar(pin, sal) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function sellar(key, sal, obj) { const iv = rand(12); return { s: b64(sal), iv: b64(iv), c: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)))) }; }
  const abrirSello = async (key, o) => JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin(o.iv) }, key, bin(o.c))));

  // 3 intentos malos = 1 minuto (luego 2, 4… hasta 15)
  async function intento(f) {
    const x = leer(F, { n: 0, until: 0 });
    if (x.until > Date.now()) throw new Error(`Demasiados intentos. Espere ${Math.ceil((x.until - Date.now()) / 1000)} s.`);
    try { const r = await f(); localStorage.removeItem(F); return r; } catch (_) {
      x.n++; x.until = Date.now() + L.waitMs(x.n); localStorage.setItem(F, JSON.stringify(x));
      throw new Error(x.n >= 3 ? 'Demasiados intentos. Espere un momento.' : `PIN incorrecto (${x.n}/3)`);
    }
  }

  let S = null, cola = Promise.resolve();
  const existe = () => !!leer(K, null) || !!leer('jv_lock', {}).hash;
  // Marca local: el PIN ya se comprobó que tiene 6 a 8 números (no entra en respaldos).
  const OK = 'jv_lock_ok', AVISO4 = 'Señor, su PIN de 4 ya no es seguro';
  const porRevisar = () => existe() && !localStorage.getItem(OK);
  const guardar = () => { const s = S; cola = cola.then(async () => localStorage.setItem(K, JSON.stringify(await sellar(s.key, s.sal, s.data)))); return cola; };
  const nuevoPin = (p) => { if (!L.validPin(p) || String(p).length < 6) throw new Error('El PIN nuevo debe tener de 6 a 8 números.'); };

  // pasa al cofre lo que estaba sin cifrar y borra la copia legible
  async function migrar() {
    const limpio = (l) => l.filter((x) => !window.JARVIS_TOTAL?.secreto(x.t));
    const d = S.data;
    d.diario = d.diario.concat(limpio(leer('jarvis_diario', []))); d.archivo = d.archivo.concat(limpio(leer('jarvis_diario_archivo', [])));
    const lim = dia(90); d.archivo = d.archivo.concat(d.diario.filter((x) => x.f < lim)); d.diario = d.diario.filter((x) => !(x.f < lim));
    localStorage.setItem('jarvis_diario_v1', JSON.stringify(leer('jarvis_diario_v1', []).filter((x) => !/^\s*(mi d[ií]a|hoy hice|diario)/i.test(x.t))));
    await guardar();
    ['jarvis_diario', 'jarvis_diario_archivo', 'jv_lock'].forEach((k) => localStorage.removeItem(k));
  }
  async function crear(pin) {
    if (existe()) throw new Error('Ya hay un PIN.');
    nuevoPin(pin); const sal = rand(16);
    S = { key: await derivar(pin, sal), sal, data: { diario: [], archivo: [], boveda: [] } };
    await migrar(); localStorage.setItem(OK, '1');
  }
  async function abrir(pin) {
    await intento(async () => {
      const o = leer(K, null);
      if (o) { const sal = bin(o.s), key = await derivar(pin, sal); S = { key, sal, data: await abrirSello(key, o) }; return; }
      if (!(await L.verify(pin, leer('jv_lock', null)))) throw new Error('pin'); // PIN de la versión anterior
      const sal = rand(16); S = { key: await derivar(pin, sal), sal, data: { diario: [], archivo: [], boveda: [] } };
    });
    await migrar();
  }
  async function cambiar(viejo, nuevo) { nuevoPin(nuevo); await abrir(viejo); S.sal = rand(16); S.key = await derivar(nuevo, S.sal); await guardar(); localStorage.setItem(OK, '1'); }
  const cerrar = () => { S = null; };
  const diario = () => (S ? S.data.diario.slice() : []);
  const anotar = (t) => { if (!S) return false; S.data.diario = S.data.diario.concat({ f: dia(), t }).slice(-400); guardar(); return true; };

  /* ---- respaldo ---- */
  const NO = /^(jarvis_gemini_keys_v1|jarvis_gw_v1|jarvis_cloud_v1|jv_lock.*|jv_sync_auto|jarvis_v5_.*)$/, SI = /^(jarvis|jv|lv)/;
  const datos = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (SI.test(k) && !NO.test(k)) o[k] = localStorage.getItem(k); } return o; };
  async function empacar(pin) {
    await abrir(pin); await cola; // confirma el PIN y cifra lo pendiente
    cerrar(); const sal = rand(16);
    return JSON.stringify({ jarvis: 11, ...(await sellar(await derivar(pin, sal), sal, { at: new Date().toISOString(), data: datos() })) });
  }
  async function escribirArchivo(nombre, texto) {
    const fs = plug('JarvisFiles');
    if (fs) { const r = await fs.save({ name: nombre, data: b64(enc.encode(texto)), mime: 'application/json' }); return r.where; }
    if (plug('JarvisListener')) throw new Error('falta el guardado de archivos en este APK');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' })); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    return 'Descargas';
  }
  async function crearRespaldo(pin) {
    if (String(pin).length < 6) throw new Error('Señor, su PIN es corto. Cámbielo a 6 números o más en Configuración.');
    const donde = await escribirArchivo(`mi-jarvis-${dia()}-${Date.now()}.json`, await empacar(pin));
    localStorage.setItem('jarvis_v10_respaldo', JSON.stringify(dia())); localStorage.setItem('jarvis_bk_last', String(Date.now()));
    return donde;
  }
  async function restaurar(texto, pin) {
    const f = JSON.parse(texto); let data = f.data;
    if (f.jarvis === 11) data = (await intento(async () => abrirSello(await derivar(pin, bin(f.s)), f))).data;
    if (!data) throw new Error('No es un respaldo de J.A.R.V.I.S.');
    Object.keys(data).forEach((k) => { if (SI.test(k) && !NO.test(k)) localStorage.setItem(k, data[k]); });
    if (f.jarvis === 11 && String(pin).length >= 6) localStorage.setItem(OK, '1'); else localStorage.removeItem(OK); // el respaldo v11 usa el mismo PIN
    cerrar();
  }

  /* ---- diagnóstico ---- */
  const limite = (p, ms = 8000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('no respondió a tiempo')), ms))]);
  const PRUEBAS = [
    ['Voz', async () => {
      const n = plug('JarvisListener');
      if (n) { await limite(n.hablar({ text: 'Prueba de voz, Señor' })); return 'voz de Android (¿la escuchó?)'; }
      if (!window.speechSynthesis) throw new Error('no hay voz en este navegador');
      await limite(new Promise((si, no) => { const u = new SpeechSynthesisUtterance('Prueba de voz, Señor'); u.lang = 'es-US'; u.onstart = si; u.onerror = (e) => no(new Error(e.error || 'error de voz')); speechSynthesis.speak(u); }), 5000);
      return 'voz iniciada (¿la escuchó?)';
    }],
    ['Cámara', async () => { const s = await limite(navigator.mediaDevices.getUserMedia({ video: true }), 15000); s.getTracks().forEach((t) => t.stop()); return 'abre y cierra'; }],
    ['Notificaciones', async () => {
      const l = plug('LocalNotifications');
      if (!l && !window.Notification) throw new Error('no disponibles');
      const p = await limite(l ? l.requestPermissions().then((r) => r.display) : Notification.requestPermission(), 15000);
      if (p !== 'granted') throw new Error('permiso: ' + p);
      return 'permiso concedido';
    }],
    ['Memoria', async () => { localStorage.setItem('jv_prueba', '1'); const ok = localStorage.getItem('jv_prueba') === '1'; localStorage.removeItem('jv_prueba'); if (!ok) throw new Error('no guarda'); return 'guarda y lee'; }],
    ['Respaldo', async () => {
      const sal = rand(16), key = await derivar('prueba', sal);
      if ((await abrirSello(key, await sellar(key, sal, { a: 1 }))).a !== 1) throw new Error('el cifrado falló');
      return 'cifra y guarda en ' + await limite(escribirArchivo('jarvis-prueba-diagnostico.json', '{"prueba":true}'));
    }],
  ];
  async function diagnosticar() {
    const r = [];
    for (const [n, f] of PRUEBAS) { try { r.push({ n, ok: true, d: await f() }); } catch (e) { r.push({ n, ok: false, d: String(e?.message || e?.name || e) }); } }
    return r;
  }

  /* ---- pantallas ---- */
  const css = document.createElement('style');
  css.textContent = '#cf{position:fixed;inset:0;z-index:2147483600;background:#000;color:#e6f7ff;overflow:auto;padding:calc(16px + env(safe-area-inset-top,0px)) 16px 40px;font:16px ArcInter,sans-serif;display:none}#cf button,#cf input,#cf textarea{font-family:ArcInter,sans-serif}#cf.on{display:block}#cf button,#cf input,#cf textarea{box-sizing:border-box;width:100%;min-height:52px;margin:0 0 10px;padding:12px;border-radius:12px;border:1px solid #00e5ff;background:#06141c;color:#e6f7ff;font-size:16px}#cf .i{border:1px solid #1d6f8a;border-radius:10px;padding:10px;margin:0 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}';
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'cf'; box.setAttribute('role', 'dialog'); document.body.appendChild(box);
  let turno = 0;
  const el = (tag, text, extra) => { const e = Object.assign(document.createElement(tag), extra || {}); if (text) e.textContent = text; box.appendChild(e); return e; };
  const campo = (ph, id) => el('input', '', { id, type: 'password', inputMode: 'numeric', maxLength: 8, placeholder: ph, autocomplete: 'off' });
  const boton = (t, f, id) => el('button', t, { type: 'button', id: id || '', onclick: async (ev) => { const b = ev.currentTarget; b.disabled = true; try { await f(); } catch (e) { msg(e.message); } b.disabled = false; } });
  const msg = (t) => { const m = box.querySelector('#cf-msg'); if (m) m.textContent = t; };
  const salir = () => { turno++; box.classList.remove('on'); box.textContent = ''; cerrar(); };
  function base(titulo) { turno++; box.textContent = ''; box.classList.add('on'); el('button', '‹ Volver', { type: 'button', id: 'cf-x', onclick: salir }); el('h2', titulo); }
  const pie = () => el('p', '', { id: 'cf-msg' });

  function ver(v) {
    cerrar();
    if (v === 'config') { base('CONFIGURACIÓN'); boton('🩺 Diagnóstico de mi teléfono', () => ver('diag'), 'cf-diag'); boton('💾 Respaldar mi J.A.R.V.I.S.', () => ver('respaldo')); boton('📂 Restaurar mi J.A.R.V.I.S.', () => ver('restaurar')); boton(existe() ? '🔒 Cambiar PIN' : '🔒 Crear PIN', () => ver('pin')); el('h2', 'Mis 4 cerebros'); (window.JARVIS_CEREBROS?.tarjetas() || []).forEach((t) => el('div', t, { className: 'i' })); return; }
    if (['boveda', 'diario', 'respaldo', 'revisar'].includes(v) && porRevisar()) return verRevisar(v);
    if (v === 'diag') return verDiag();
    if (v === 'restaurar') return verRestaurar();
    if (v === 'pin' || !existe()) return verPin(v);
    if (v === 'respaldo') {
      base('RESPALDO CIFRADO'); const p = campo('Su PIN', 'cf-p');
      boton('Crear respaldo cifrado', async () => { msg('Cifrando…'); const d = await crearRespaldo(p.value); p.value = ''; msg(`Señor, respaldo creado y cifrado con su PIN. Guárdelo en un lugar seguro. (${d})`); }, 'cf-ok'); pie(); return;
    }
    base(v === 'boveda' ? 'BÓVEDA' : 'DIARIO'); const p = campo('PIN', 'cf-p');
    boton('Entrar', async () => { await abrir(p.value); contenido(v); }, 'cf-ok'); pie();
  }
  function verRevisar(v) {
    base('REVISE SU PIN'); el('p', 'Señor, escriba su PIN actual una sola vez para revisarlo.');
    const p = campo('PIN actual', 'cf-p');
    boton('Revisar', async () => {
      const pin = p.value; await abrir(pin); cerrar();
      if (pin.length < 6) return verPin(v, pin);
      localStorage.setItem(OK, '1'); if (v === 'revisar') salir(); else ver(v);
    }, 'cf-ok'); pie();
  }
  function verPin(volver, corto) {
    const cambia = existe(); base(cambia ? 'CAMBIAR PIN' : 'CREE SU PIN');
    if (corto) el('p', AVISO4);
    el('p', 'De 6 a 8 números (mejor 8). Si lo olvida, Señor, Bóveda, Diario y respaldos NO se pueden recuperar.');
    const a = cambia && campo('PIN actual', 'cf-a'), b = campo('PIN nuevo', 'cf-p'), c = campo('Repita el PIN nuevo', 'cf-p2');
    if (corto) a.value = corto;
    boton('Guardar PIN', async () => {
      if (b.value !== c.value) throw new Error('Los dos PIN no son iguales.');
      if (cambia) await cambiar(a.value, b.value); else await crear(b.value);
      if (volver === 'revisar') salir(); else ver(volver && volver !== 'pin' ? volver : 'config');
    }, 'cf-ok'); pie();
  }
  function contenido(v) {
    if (!S) return ver(v);
    base(v === 'boveda' ? 'BÓVEDA' : 'DIARIO');
    const t = v === 'boveda' && el('input', '', { id: 'cf-t', placeholder: 'Título', autocomplete: 'off' });
    const x = el('textarea', '', { id: 'cf-n', rows: 3, placeholder: v === 'boveda' ? 'Dato secreto' : 'Señor, ¿qué hizo hoy?' });
    boton('Guardar', async () => {
      const n = x.value.trim(); if (!n || !S) return;
      if (v === 'boveda') S.data.boveda.push({ id: Date.now(), t: t.value.trim() || 'Sin título', x: n });
      else if (window.JARVIS_TOTAL?.secreto(n)) throw new Error(window.JARVIS_TOTAL.AVISO);
      else S.data.diario.push({ f: dia(), t: n });
      await guardar(); contenido(v);
    }, 'cf-add'); pie();
    if (v === 'boveda') S.data.boveda.slice().reverse().forEach((i) => {
      el('div', `${i.t}\n${i.x}`, { className: 'i' });
      let listo = false; const b = el('button', 'Borrar', { type: 'button' });
      b.onclick = async () => { if (!listo) { listo = true; b.textContent = 'Toque otra vez para borrar'; return; } if (!S) return; S.data.boveda = S.data.boveda.filter((y) => y.id !== i.id); await guardar(); contenido(v); };
    });
    else S.data.archivo.concat(S.data.diario).reverse().forEach((i) => el('div', `${i.f}\n${i.t}`, { className: 'i' }));
  }
  function verRestaurar() {
    base('RESTAURAR'); el('p', 'Reemplaza los datos actuales con los del archivo.');
    const file = el('input', '', { type: 'file', id: 'cf-file', accept: '.json' }), p = campo('PIN del respaldo', 'cf-p');
    boton('Restaurar', async () => {
      if (!file.files[0]) throw new Error('Elija el archivo, Señor.');
      const txt = await file.files[0].text();
      try { await restaurar(txt, p.value); } catch (e) { throw new Error(e instanceof SyntaxError ? 'Ese archivo no sirve. Los respaldos viejos con clave de letras se restauran desde el menú Aplicaciones.' : e.message); }
      location.reload();
    }, 'cf-ok'); pie();
  }
  async function verDiag() {
    base('DIAGNÓSTICO DE MI TELÉFONO'); const yo = turno; el('p', 'Probando, Señor…', { id: 'cf-wait' });
    const r = await diagnosticar(); if (yo !== turno) return;
    box.querySelector('#cf-wait').remove();
    r.forEach((i) => el('div', `${i.ok ? '✅' : '❌'} ${i.n}: ${i.d}`, { className: 'i' }));
    el('p', `${r.filter((i) => i.ok).length} de ${r.length} en verde · ${new Date().toLocaleString('es-NI')} · ${plug('JarvisListener') ? 'APK' : 'navegador'} · ${(navigator.userAgent.match(/Android [^;)]+(; [^;)]+)?/) || ['sin dato de Android'])[0]}`);
    boton('Probar otra vez', () => verDiag());
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden && S) { if (box.classList.contains('on')) salir(); else cerrar(); } });
  window.JARVIS_COFRE = { existe, crear, abrir, cambiar, cerrar, abierto: () => !!S, diario, anotar, empacar, crearRespaldo, restaurar, diagnosticar, ver, listo: () => cola };
  if (porRevisar()) ver('revisar'); // al abrir la app
})();
