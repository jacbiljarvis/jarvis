/* CÓDIGO PRO: el cliente solo escribe su código. Las llaves viven en el servidor. */
(function () {
  'use strict';
  const SERVIDOR = String((window.JARVIS_ENV || {}).PRO_SERVER || '').replace(/\/+$/, '');
  const INACTIVO = 'Señor, su código no está activo, hable con quien le vendió J.A.R.V.I.S.';
  const LIMITE = 'Señor, llegó al límite de mensajes de su plan.';
  const OTRO = 'Señor, este código ya está en otro teléfono. Escriba al WhatsApp para liberarlo.';
  const G = 'https://generativelanguage.googleapis.com';
  const leer = (k) => { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } };
  const poner = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  let equipo = leer('jarvis_pro_equipo');
  if (!equipo) { equipo = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); poner('jarvis_pro_equipo', equipo); }
  let codigo = leer('jarvis_pro_codigo'), estado = 'inactivo', pendiente = null;
  const hoy = () => new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10);
  const limitado = () => leer('jarvis_pro_limite') === hoy() + '|' + codigo;
  const cabeceras = () => ({ 'x-jarvis-codigo': codigo, 'x-jarvis-equipo': equipo });
  const red = window.fetch.bind(window);

  // Identificador del teléfono Android: sigue igual al reinstalar (con la misma firma del APK).
  async function aparato() { try { return (await window.Capacitor.Plugins.JarvisJefe.aparato()).id || ''; } catch (_) { return ''; } }

  function hablar(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-US'; speechSynthesis.speak(u); } catch (_) {} }
  const PLANES = [
    ['gratis', 'OFERTA - GRATIS', 'GRATIS', '12 horas para probar', 'Probar Gratis', ['Tocar el centro para hablar', 'Botón HORA', 'Sin ARMADURA, sin chistes, sin recordatorios', '50 mensajes total']],
    ['basico', 'BÁSICO - $7', '$7', '15 días - Hablar, hora y chistes', 'Elegir Básico', ['Centro para hablar', 'Botón ARMADURA: NO', 'Botón HORA: SÍ', 'Chistes: SÍ', 'Recordatorios: NO', '80 mensajes por día']],
    ['completo', 'COMPLETO - $18', '$18', '30 días - Todo: Hablar, Armadura, Hora, Chistes y Recordatorios', 'Elegir Completo', ['Centro para hablar', 'ARMADURA: SÍ', 'HORA: SÍ', 'Chistes: SÍ', 'Recordatorios: SÍ', '150 mensajes por día']],
    ['mensual', 'MENSUAL - $33', '$33', '30 días - Todo incluido - Más mensajes que el COMPLETO', 'Elegir Mensual', ['Todo lo del COMPLETO', '300 mensajes por día']],
  ];
  const MALO = 'Señor, ese código no es válido, hable con quien le vendió J.A.R.V.I.S.';
  const entro = () => !!(leer('jarvis_cliente') || leer('jarvis_pro_gracia'));
  let elegido = '';
  const tarjeta = ([id, nombre, precio, desc, boton, lista]) => `<section class="pl ${id}">${id === 'completo' ? '<p class="mas">EL MÁS ELEGIDO</p>' : ''}<h2>${nombre}</h2><p class="precio">${precio}</p><p>${desc}</p><ul>${lista.map((x) => `<li>${x}</li>`).join('')}</ul><button type="button" data-plan="${id}">${boton}</button></section>`;
  const ESTILO = `<style>#pro-candado{position:fixed;inset:0;z-index:2147483640;background:#000;color:#e6f7ff;font:16px sans-serif;overflow:auto;padding:calc(40px + env(safe-area-inset-top,0px)) 20px calc(40px + env(safe-area-inset-bottom,0px));text-align:center}
#pro-candado [hidden]{display:none!important}#pro-candado h1{color:#00e5ff!important;font-size:52px!important;line-height:1.2!important;font-weight:700!important;letter-spacing:.08em!important;margin:0 0 6px!important}#pro-candado .sub{font-size:14px;opacity:.8;margin:0 0 16px}
#pro-candado input{display:block;width:100%;box-sizing:border-box;padding:16px;margin:10px 0;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:12px;font-size:18px;text-align:center}
#pro-candado .pl{border:1px solid #16485a;border-radius:18px;padding:18px;margin:16px 8px;background:#06141c}#pro-candado .pl h2{font-size:16px;margin:0;color:#00e5ff}
#pro-candado .precio{font-size:40px;font-weight:bold;margin:8px 0}#pro-candado ul{text-align:left;padding-left:20px;font-size:14px;line-height:1.7}
#pro-candado button{display:block;width:100%;padding:16px;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:12px;font-size:17px}
#pro-candado .pl.completo{margin:20px 0;padding:26px 20px;border:3px solid #00e5ff;box-shadow:0 0 28px #00e5ff}#pro-candado .mas{margin:0 0 10px;font-weight:bold;letter-spacing:.15em;color:#00e5ff}
#pro-candado .completo button,#pro-candado #pro-ok{background:#00e5ff;color:#000;font-weight:bold}#pro-candado button.elegido{outline:3px solid #fff}</style>`;
  const datos = (d) => ({ nombre: d.querySelector('#pro-nom').value.trim(), whatsapp: d.querySelector('#pro-wa').value.trim() });
  function faltan(c) { return !c.nombre || c.whatsapp.replace(/\D/g, '').length < 8 ? 'Escriba su nombre y su WhatsApp.' : ''; }
  // El número lo pone el Jefe en su panel; se guarda para verlo también sin internet.
  async function numeroPago(d) {
    const pintar = () => { const n = leer('jarvis_pago'), p = d.querySelector('#pro-pago'); if (!p || !/^\d{8,15}$/.test(n)) return; p.innerHTML = `Para pagar, escribí al WhatsApp del Jefe: <a style="color:#00e5ff" target="_blank" rel="noopener" href="https://wa.me/${n}">+${n}</a>`; };
    pintar();
    try { const j = await (await red(SERVIDOR + '/api/pago', { method: 'POST' })).json(); poner('jarvis_pago', j.whatsapp || ''); pintar(); } catch (_) {}
  }
  function candado(mensaje) {
    if (!document.body) return;
    let d = document.getElementById('pro-candado');
    if (!d) {
      d = document.createElement('div'); d.id = 'pro-candado'; d.setAttribute('data-sin-trato', '');
      d.innerHTML = ESTILO + `<h1>J.A.R.V.I.S.</h1><div data-alta><p class="sub">Tu asistente personal. Toca el centro para hablar.</p><input id="pro-nom" autocomplete="off" maxlength="30" placeholder="Nombre" aria-label="Nombre"><input id="pro-wa" type="tel" inputmode="tel" autocomplete="off" maxlength="20" placeholder="WhatsApp" aria-label="WhatsApp">${PLANES.map(tarjeta).join('')}</div><input id="pro-in" autocomplete="off" autocapitalize="characters" placeholder="Código que le dio el Jefe" aria-label="Código que le dio el Jefe"><p id="pro-pago">Para pagar, escribí al WhatsApp del Jefe</p><p class="sub">Sus datos los recibe quien le vendió J.A.R.V.I.S. y sus preguntas se procesan con Google Gemini. Solo para mayores de edad.</p><p id="pro-msg" role="alert"></p><button id="pro-ok" type="button">ENTRAR</button>`;
      document.body.appendChild(d);
      const msg = d.querySelector('#pro-msg');
      numeroPago(d);
      d.querySelector('#pro-in').value = codigo; d.querySelector('#pro-nom').value = leer('jarvis_nombre');
      d.querySelectorAll('[data-plan]').forEach((b) => { b.onclick = async () => {
        elegido = b.dataset.plan;
        d.querySelectorAll('[data-plan]').forEach((x) => x.classList.toggle('elegido', x === b));
        if (elegido !== 'gratis') { msg.textContent = ''; d.querySelector('#pro-in').focus(); d.querySelector('#pro-ok').scrollIntoView({ block: 'end' }); return; }
        const c = datos(d), f = faltan(c);
        const decir = (t) => { msg.textContent = t; msg.scrollIntoView({ block: 'center' }); };
        if (f) return decir(f);
        decir('Verificando…');
        try {
          const j = await (await red(SERVIDOR + '/api/prueba', { method: 'POST', headers: cabeceras(), body: JSON.stringify({ cliente: { ...c, paquete: 'GRATIS' }, aparato: await aparato() }) })).json();
          if (!j.codigo) return decir('Señor, la prueba gratis ya se usó.');
          codigo = j.codigo; poner('jarvis_pro_codigo', codigo); pendiente = { ...c, paquete: 'GRATIS' }; poner('jarvis_nombre', c.nombre);
          await verificar();
        } catch (_) { decir('No pude verificar. Revise su internet.'); }
      }; });
      d.querySelector('#pro-ok').onclick = async () => {
        const c = datos(d), escrito = d.querySelector('#pro-in').value.trim().toUpperCase();
        if (!entro()) { const f = faltan(c); if (f) { msg.textContent = f; return; } pendiente = { ...c, paquete: (PLANES.find((p) => p[0] === elegido) || [])[1] || '' }; poner('jarvis_nombre', c.nombre); }
        if (!escrito) { msg.textContent = MALO; return; }
        codigo = escrito; poner('jarvis_pro_codigo', codigo); poner('jarvis_pro_limite', '');
        msg.textContent = 'Verificando…';
        if (!(await verificar())) hablar(estado === 'otro_telefono' ? OTRO : MALO);
      };
    }
    d.querySelectorAll('[data-alta]').forEach((e) => { e.hidden = entro(); });
    d.querySelector('#pro-msg').textContent = mensaje;
  }
  function aplicar(e) {
    estado = e === 'limite' ? 'activo' : e;
    if (e === 'limite') poner('jarvis_pro_limite', hoy() + '|' + codigo);
    if (estado === 'activo' && pendiente) { poner('jarvis_cliente', JSON.stringify(pendiente)); pendiente = null; window.dispatchEvent(new Event('jarvis-cliente')); setTimeout(() => aviso('Sus datos los recibe quien le vendió J.A.R.V.I.S. y sus preguntas se procesan con Google Gemini. Solo para mayores de edad.', 3000), 800); }
    if (estado === 'activo') { const d = document.getElementById('pro-candado'); if (d) d.remove(); setTimeout(renovar, 4000); }
    else candado(estado === 'otro_telefono' ? OTRO : leer('jarvis_plan') === 'gratis' ? 'Señor, terminó su prueba gratis. Escriba el código de su plan.' : codigo ? MALO : '');
    return estado === 'activo';
  }
  // Aviso de renovación: desde 3 días antes, una vez al día. No aplica a la prueba gratis ni al Jefe.
  function renovar() {
    try {
      const g = JSON.parse(leer('jarvis_pro_gracia') || 'null');
      if (!g || leer('jarvis_plan') === 'gratis' || leer('jarvis_renovar') === hoy() || document.hidden) return;
      const n = Math.round((Date.parse(g.vence) - Date.parse(hoy())) / 864e5);
      if (!(n >= 0 && n <= 3)) return;
      const cuando = n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`;
      const t = `Señor, su plan vence ${cuando}. Escriba al WhatsApp para renovar.`;
      poner('jarvis_renovar', hoy()); aviso(leer('jarvis_pago') ? `${t} +${leer('jarvis_pago')}` : t, 8000); hablar(t);
    } catch (_) {}
  }
  const ficha = () => { try { return JSON.stringify({ cliente: pendiente || JSON.parse(leer('jarvis_cliente') || 'null') }); } catch (_) { return '{}'; } };
  // Sin respuesta del servidor no se abre: nadie puede usar un código vencido quitando el internet.
  async function verificar() {
    if (!SERVIDOR || !codigo) return aplicar('inactivo');
    try {
      const r = await red(SERVIDOR + '/api/estado', { method: 'POST', headers: cabeceras(), body: ficha() });
      const j = await r.json();
      if (!r.ok || !j.estado) throw new Error('sin estado');
      if (j.estado === 'activo') { const pf = j.perfil ? '1' : ''; if (leer('jarvis_perfil') !== pf) { poner('jarvis_perfil', pf); window.dispatchEvent(new Event('jarvis-cliente')); } }
      if (j.estado === 'activo') { const antes = leer('jarvis_plan'); poner('jarvis_plan', j.plan || ''); if (antes !== (j.plan || '')) window.dispatchEvent(new Event('jarvis-cliente')); }
      poner('jarvis_pro_gracia', j.estado === 'activo' ? JSON.stringify({ codigo, t: Date.now(), vence: j.vence, expira: j.expira }) : '');
      if (j.estado === 'activo' && j.usados < j.limite) poner('jarvis_pro_limite', '');
      if (j.estado === 'activo') poner('jarvis_pro_uso', JSON.stringify({ u: j.usados, l: j.limite }));
      if (j.aviso && leer('jarvis_pro_visto') !== String(j.aviso.id)) { poner('jarvis_pro_visto', String(j.aviso.id)); setTimeout(() => aviso('Aviso del Jefe: ' + j.aviso.texto, 20000), 300); }
      return aplicar(j.estado === 'activo' && j.usados >= j.limite ? 'limite' : j.estado);
    } catch (_) {
      if (gracia()) return aplicar('activo'); // sin internet: sigue abierta mientras no venza
      estado = 'inactivo'; candado('No pude verificar su código. Revise su internet y toque ENTRAR.'); return false; }
  }

  // Sin internet vale el último código aprobado, hasta que venza. Si atrasan el reloj, no abre.
  function gracia() {
    try {
      const g = JSON.parse(leer('jarvis_pro_gracia')), ahora = Date.now();
      if (g.codigo !== codigo || ahora < (g.visto || g.t) - 3e5 || hoy() > g.vence || (g.expira && ahora >= g.expira)) return false;
      g.visto = Math.max(ahora, g.visto || 0); poner('jarvis_pro_gracia', JSON.stringify(g)); return true;
    } catch (_) { return false; }
  }
  // ¿Puede hablar? Lo consulta el núcleo antes de atender cualquier orden.
  // Funciones de cada plan. Un código sin plan (los anteriores y el del Jefe) lo tiene todo.
  const SIN = { gratis: ['armadura', 'chistes', 'recordatorios', 'apps'], basico: ['armadura', 'recordatorios', 'apps'], completo: ['apps'], mensual: ['apps'] };
  window.JARVIS_SUS = { nombre: () => leer('jarvis_plan'), puede: (f) => !(SIN[leer('jarvis_plan')] || []).includes(f) };
  window.JARVIS_PRO = {
    verificar, INACTIVO, LIMITE, servidor: SERVIDOR, cabeceras, equipo,
    usar(c) { codigo = c; poner('jarvis_pro_codigo', c); poner('jarvis_pro_limite', ''); return verificar(); },
    puede() {
      if (estado !== 'activo') { candado(INACTIVO); return false; }
      if (limitado()) { aviso(LIMITE); hablar(LIMITE); return false; }
      return true;
    },
  };
  function aviso(t, ms = 6000) {
    let a = document.getElementById('pro-aviso');
    if (!a) { a = document.createElement('div'); a.id = 'pro-aviso'; a.setAttribute('role', 'alert'); a.setAttribute('data-sin-trato', ''); a.style.cssText = 'position:fixed;left:12px;right:52px;top:calc(8px + env(safe-area-inset-top,0px));font-size:13px;z-index:2147483600;padding:16px;border:1px solid #00e5ff;border-radius:12px;background:#06141c;color:#e6f7ff;font:16px sans-serif;text-align:center'; document.body.appendChild(a); }
    a.textContent = t; a.hidden = false; setTimeout(() => { a.hidden = true; }, ms);
  }
  const fingir = (texto, pideJson, sse) => {
    const j = JSON.stringify({ candidates: [{ content: { parts: [{ text: pideJson ? JSON.stringify({ say: texto, actions: [] }) : texto }] }, finishReason: 'STOP' }] });
    return new Response(sse ? `data: ${j}\n\n` : j, { status: 200, headers: { 'Content-Type': sse ? 'text/event-stream' : 'application/json' } });
  };

  // Todo lo que iba a Google pasa por el servidor, sin llaves del teléfono.
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : '';
    if (!url.startsWith(G + '/')) return red(input, init);
    const u = new URL(url); u.searchParams.delete('key');
    const cuerpo = String((init && init.body) || '{}'), voz = /"responseModalities"/.test(cuerpo), sse = url.includes('streamGenerateContent');
    const no = (t) => (voz ? new Response('{}', { status: 403 }) : fingir(t, /"responseMimeType"\s*:\s*"application\/json"/.test(cuerpo), sse));
    if (!SERVIDOR || estado !== 'activo') return no(INACTIVO);
    const r = await red(SERVIDOR + '/api/gemini' + u.pathname + u.search, { method: 'POST', headers: { 'Content-Type': 'application/json', ...cabeceras() }, body: cuerpo, signal: init && init.signal });
    if (r.status === 403 || r.status === 429) {
      const e = (await r.clone().json().catch(() => ({}))).pro;
      if (e) { if (!(voz && e === 'limite')) aplicar(e); return no(e === 'limite' ? LIMITE : e === 'otro_telefono' ? OTRO : INACTIVO); }
    }
    return r;
  };

  // La app cree que tiene llave (marcador sin valor) y no muestra pantallas de llaves.
  poner('jarvis_gemini_keys_v1', JSON.stringify(['llave-en-boveda']));
  const css = document.createElement('style');
  css.textContent = '#jvk,#jvk-sin,#jvk-m,#jvk-a,#jv-s-keys,#gemini-keys-bar,#sg-kill,.g:has(input.kk){display:none!important}';
  document.head.appendChild(css);
  document.addEventListener('DOMContentLoaded', () => { candado(''); if (codigo) { if (gracia()) aplicar('activo'); verificar(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && codigo) verificar(); });
  setInterval(() => { if (codigo && !document.hidden) verificar(); }, 60000);
})();
