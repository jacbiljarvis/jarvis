/* Acceso oculto. Nada de esto se ve hasta pasar PIN + huella. */
(function () {
  'use strict';
  const K = 'jarvis_jefe_', BLOQUEO = 10 * 60000;
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(K + k)) ?? d; } catch (_) { return d; } };
  const poner = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (_) {} };
  const cap = () => (window.Capacitor && window.Capacitor.Plugins) || {};
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));
  const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const servidor = () => (window.JARVIS_PRO && window.JARVIS_PRO.servidor) || '';

  async function llavePin(pin, sal) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function admin(clave, datos) {
    const r = await fetch(servidor() + '/admin', { method: 'POST', headers: { Authorization: 'Bearer ' + clave }, body: JSON.stringify(datos) });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(j.error || 'error'), { status: r.status });
    return j;
  }
  async function huella() {
    const p = cap().JarvisJefe;
    if (!p) throw new Error('La huella solo funciona en el APK');
    await p.huella();
  }

  // La clave queda cifrada con el PIN y, en el APK, además con el Keystore de ese teléfono.
  async function abrirSobre(g, pin) {
    const c = g.k ? (await cap().JarvisJefe.descifrar({ texto: g.c })).texto : g.c;
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin(g.iv) }, await llavePin(pin, bin(g.sal)), bin(c)));
  }

  function capa() {
    cerrar();
    const d = document.createElement('div'); d.id = 'jf';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#000;color:#e6f7ff;font:16px sans-serif;overflow:auto;padding:48px 20px';
    document.body.appendChild(d); return d;
  }
  function cerrar() { const d = document.getElementById('jf'); if (d) d.remove(); }
  function el(padre, tipo, texto, extra) {
    const e = document.createElement(tipo);
    if (texto) e.textContent = texto;
    e.style.cssText = tipo === 'button' || tipo === 'input' ? 'display:block;width:100%;box-sizing:border-box;margin:8px 0;padding:14px;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:10px;font-size:16px' : 'margin:8px 0';
    Object.assign(e, extra || {}); padre.appendChild(e); return e;
  }
  const pinCampo = (d, ph) => el(d, 'input', '', { type: 'password', placeholder: ph, autocomplete: 'off', ariaLabel: ph });

  // Alarma: solo en un teléfono donde el Jefe ya registró su PIN. Nunca se fotografía a un cliente.
  async function alarma() {
    let foto = '', st;
    try {
      st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = st; await v.play();
      await new Promise((s) => setTimeout(s, 700));
      const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * v.videoHeight / v.videoWidth) || 240;
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); foto = c.toDataURL('image/jpeg', 0.6);
    } catch (_) {} finally { if (st) st.getTracks().forEach((t) => t.stop()); }
    const hora = new Date().toLocaleString('es-NI');
    poner('intrusos', [{ hora, foto }, ...leer('intrusos', [])].slice(0, 5));
    poner('nuevo', true);
    const n = cap().LocalNotifications;
    if (n) n.schedule({ notifications: [{ id: Date.now() % 2000000000, title: 'J.A.R.V.I.S.', body: 'Señor, alguien intentó entrar. ' + hora }] }).catch(() => {});
  }
  async function fallo() {
    const n = leer('fallos', 0) + 1;
    if (n < 3) { poner('fallos', n); return false; }
    poner('fallos', 0); poner('hasta', Date.now() + BLOQUEO);
    if (leer('pin', null)) await alarma();
    return true;
  }

  let abriendo = false;
  function pedir() {
    if (abriendo || document.getElementById('jf')) return;
    const d = capa();
    el(d, 'h2', '¿Señor, es usted?');
    const msg = el(d, 'p', '', { role: 'alert' });
    const pin = pinCampo(d, 'PIN');
    const ok = el(d, 'button', 'Entrar');
    el(d, 'button', 'Cancelar', { onclick: cerrar });
    const bloqueado = () => { const f = leer('hasta', 0) - Date.now(); if (f > 0) msg.textContent = `Bloqueado. Espere ${Math.ceil(f / 60000)} min.`; return f > 0; };
    bloqueado();
    ok.onclick = async () => {
      if (abriendo || bloqueado()) return;
      const v = pin.value; pin.value = ''; if (!v) return;
      abriendo = true; msg.textContent = 'Verificando…';
      try {
        const guardado = leer('pin', null);
        if (v.length >= 12) { // Primera vez (o PIN olvidado): la Clave de Jefe registra este teléfono.
          await admin(v, { accion: 'listar' });
          await huella();
          registrar(d, v);
          return;
        }
        let clave = '';
        if (guardado && /^\d{6,8}$/.test(v)) {
          try { clave = await abrirSobre(guardado, v); } catch (_) {}
        }
        if (!clave) throw Object.assign(new Error('PIN incorrecto'), { status: 401 });
        await huella();
        poner('fallos', 0);
        panel(clave);
      } catch (e) {
        if (e.status === 401) { msg.textContent = 'PIN incorrecto'; if (await fallo()) bloqueado(); }
        else msg.textContent = 'No se pudo: ' + (e.message || 'sin conexión');
      } finally { abriendo = false; }
    };
  }
  function registrar(d, clave) {
    d.textContent = '';
    el(d, 'h2', 'Cree su PIN de 6 a 8 números');
    const msg = el(d, 'p', '', { role: 'alert' });
    const a = pinCampo(d, 'PIN nuevo'), b = pinCampo(d, 'Repita el PIN');
    a.inputMode = b.inputMode = 'numeric';
    el(d, 'button', 'Guardar', { onclick: async () => {
      if (!/^\d{6,8}$/.test(a.value) || a.value !== b.value) { msg.textContent = 'Deben ser iguales, de 6 a 8 números.'; return; }
      const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llavePin(a.value, sal), enc.encode(clave));
      const sobre = { sal: b64(sal), iv: b64(iv), c: b64(c) };
      if (cap().JarvisJefe) { sobre.c = (await cap().JarvisJefe.cifrar({ texto: sobre.c })).texto; sobre.k = 1; }
      poner('pin', sobre); poner('fallos', 0); poner('hasta', 0);
      // Pide el permiso de cámara y de avisos ahora, no en medio de una intrusión.
      try { (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach((t) => t.stop()); } catch (_) {}
      try { await cap().LocalNotifications.requestPermissions(); } catch (_) {}
      panel(clave);
    } });
    el(d, 'button', 'Cancelar', { onclick: cerrar });
  }
  function panel(clave) {
    const d = capa();
    const s = el(d, 'button', 'SALIR RÁPIDO', { onclick: cerrar }); s.style.cssText += ';position:sticky;top:0;z-index:1;background:#00e5ff;color:#000;font-weight:bold';
    el(d, 'h2', 'Panel del Jefe');
    if (leer('nuevo', false)) { el(d, 'p', 'Señor, alguien intentó entrar').style.color = '#ffb300'; poner('nuevo', false); }
    const msg = el(d, 'p', 'Cargando…', { role: 'status' }), cuerpo = el(d, 'div');
    const COLOR = { verde: '#4caf50', amarillo: '#ffc107', rojo: '#ff5252' };
    const caja = (t) => { el(cuerpo, 'h3', t).style.marginTop = '24px'; const c = el(cuerpo, 'div'); c.style.cssText = 'border:1px solid #16485a;border-radius:12px;padding:10px'; return c; };
    const campo = (c, ph, extra) => el(c, 'input', '', { placeholder: ph, ariaLabel: ph, ...extra });
    const hacer = async (datos) => {
      msg.textContent = 'Un momento…';
      try { const j = await admin(clave, datos); if (j.error) { msg.textContent = j.error; return null; } await cargar(j.ok); return j; }
      catch (e) { msg.textContent = 'No se pudo: ' + e.message; return null; }
    };
    // Botones delicados: piden un segundo toque.
    const doble = (c, t, f) => { const b = el(c, 'button', t, { onclick: () => { if (b.dataset.ok) return f(); b.dataset.ok = '1'; b.textContent = 'Toque otra vez: ' + t; setTimeout(() => { b.dataset.ok = ''; b.textContent = t; }, 4000); } }); return b; };
    async function cargar(nota) {
      const r = await admin(clave, { accion: 'resumen' });
      msg.textContent = nota || ''; const y = d.scrollTop; cuerpo.textContent = '';
      let c = caja('Resumen de hoy');
      for (const t of [`Ganado hoy: $${r.ganadoHoy}`, `Clientes activos hoy: ${r.activosHoy}`, `Mensajes gastados hoy: ${r.mensajesHoy}`, `Llaves activas: ${r.llaves.filter((k) => k.queda !== 0).length}/${r.maximo}`]) el(c, 'p', t);

      c = caja('Mis Llaves'); el(c, 'p', `Tienes ${r.llaves.length}/${r.maximo} llaves puestas`);
      r.llaves.forEach((k, i) => {
        el(c, 'p', `● Llave ${i + 1} (…${k.fin}): ${k.queda === null ? '% sin calcular' : 'queda ' + k.queda + '%'} · ${k.usadas} usos hoy`).style.color = COLOR[k.color];
        if (k.delPanel) doble(c, 'Quitar llave ' + (i + 1), () => hacer({ accion: 'quitarLlave', id: k.id }));
      });
      el(c, 'p', 'El % es un estimado con la cuota que usted ponga (mírela en AI Studio). Google no informa cuánto queda.').style.fontSize = '13px';
      const cuota = campo(c, 'Cuota diaria por llave', { type: 'number', value: r.cuota || '' });
      el(c, 'button', 'Guardar cuota', { onclick: () => hacer({ accion: 'cuota', cuota: cuota.value }) });
      const nuevas = campo(c, 'Pegue llaves nuevas separadas por coma', { type: 'password', autocomplete: 'off' });
      el(c, 'button', '+ AGREGAR MÁS LLAVES', { onclick: () => hacer({ accion: 'agregarLlaves', llaves: nuevas.value }) });

      const selPlan = (p, vacio) => { const x = el(p, 'select'); x.setAttribute('aria-label', 'Plan'); x.style.cssText = 'display:block;width:100%;margin:8px 0;padding:14px;background:#000;color:#00e5ff;border:1px solid #00e5ff;border-radius:10px;font-size:16px'; for (const [v, t] of [['', vacio], ['basico', 'BÁSICO $7 · 15 días'], ['completo', 'COMPLETO $18 · 30 días'], ['mensual', 'MENSUAL $33 · 30 días']]) el(x, 'option', t, { value: v }); return x; };
      c = caja('Mis Usuarios'); if (!r.usuarios.length) el(c, 'p', 'Todavía no hay usuarios');
      for (const u of r.usuarios) {
        const f = el(c, 'div'); f.style.cssText = 'border-bottom:1px solid #16485a;padding:8px 0'; f.dataset.codigo = u.codigo;
        el(f, 'b', u.nombre || 'Sin nombre');
        el(f, 'p', `${u.codigo}\nMensajes hoy: ${u.usados} / ${u.limite ?? 'sin límite'}\nLlaves gastadas: ${u.llaves}\nEstado: ${u.estado}`).style.whiteSpace = 'pre-line';
        if (u.cliente) el(f, 'p', `WhatsApp: ${u.cliente.whatsapp}\nEligió: ${u.cliente.paquete || '-'} · Plan activo: ${u.plan || 'anterior'}`).style.whiteSpace = 'pre-line';
        const mas = el(f, 'div'); mas.hidden = true;
        el(mas, 'p', `Vence ${u.vence} · ${u.con_telefono ? 'con teléfono' : 'libre'}`);
        const monto = campo(mas, 'Cobro $', { type: 'number' });
        const nuevoPlan = el(mas, 'div'); selPlan(nuevoPlan, 'Mismo plan');
        el(mas, 'button', 'Renovar', { onclick: () => hacer({ accion: 'renovar', codigo: u.codigo, plan: nuevoPlan.firstChild?.value, monto: monto.value }) });
        el(mas, 'button', 'Liberar teléfono', { onclick: () => hacer({ accion: 'liberar', codigo: u.codigo }) });
        doble(mas, 'Borrar código', () => hacer({ accion: 'borrar', codigo: u.codigo }));
        el(f, 'button', 'VER', { onclick: () => { mas.hidden = !mas.hidden; } });
        if (u.jefe) continue;
        el(f, 'button', u.bloqueado ? 'DESBLOQUEAR' : 'BLOQUEAR', { onclick: () => hacer({ accion: u.bloqueado ? 'desbloquear' : 'bloquear', codigo: u.codigo }) });
        el(f, 'button', u.perfil ? 'QUITAR PERFIL' : 'ACTIVAR PERFIL', { onclick: () => hacer({ accion: 'perfil', codigo: u.codigo }) });
        el(f, 'button', 'DAR MÁS (+50 hoy)', { onclick: () => hacer({ accion: 'darmas', codigo: u.codigo }) });
      }

      c = caja('Crear Código PRO nuevo');
      const nom = campo(c, 'Nombre del cliente'), cod = campo(c, 'Código (vacío = automático)'), dias = campo(c, 'Días (vacío = los del plan)', { type: 'number' }), plan = selPlan(c, 'Elija el plan'), cobro = campo(c, 'Cobro $', { type: 'number' });
      el(c, 'button', 'Crear Código PRO', { onclick: () => (plan.value ? hacer({ plan: plan.value, accion: 'crear', nombre: nom.value, codigo: cod.value, dias: dias.value, monto: cobro.value }) : (msg.textContent = 'Elija el plan')) });

      c = caja('WhatsApp para cobrar');
      const numero = campo(c, 'Su número', { type: 'tel', value: r.whatsapp || '' });
      el(c, 'button', 'Guardar WhatsApp', { onclick: () => hacer({ accion: 'whatsapp', numero: numero.value }) });

      c = caja('Modelo de Gemini');
      el(c, 'p', 'En uso: ' + (r.modelo || ''));
      const mod = campo(c, 'Modelo nuevo');
      el(c, 'button', 'Cambiar modelo', { onclick: () => hacer({ accion: 'modelo', modelo: mod.value }) });

      c = caja('Ver Dinero'); const ver = el(c, 'div'); ver.hidden = true;
      el(c, 'button', 'Ver Dinero', { onclick: () => { ver.hidden = !ver.hidden; } });
      el(ver, 'p', `Hoy: $${r.ganadoHoy} · Este mes: $${r.ganadoMes}`);
      for (const p of r.pagos) el(ver, 'p', `${p.dia} · ${p.codigo} · $${p.monto}`);

      c = caja('Mis Funciones');
      const texto = campo(c, 'Aviso para todos');
      el(c, 'button', 'Mandar Aviso a Todos', { onclick: () => hacer({ accion: 'aviso', texto: texto.value }) });
      el(c, 'button', 'Modo Jefe ilimitado para mí', { onclick: async () => { const j = await hacer({ accion: 'soyjefe', equipo: window.JARVIS_PRO.equipo }); if (j) await window.JARVIS_PRO.usar(j.codigo); } });
      if (r.apagado) el(c, 'button', 'Encender a Todos', { onclick: () => hacer({ accion: 'encender' }) });
      else doble(c, 'Apagar a Todos', () => hacer({ accion: 'apagar' }));

      c = caja('Intentos de entrar'); const lista = leer('intrusos', []);
      if (!lista.length) el(c, 'p', 'Ninguno');
      for (const i of lista) { el(c, 'p', i.hora + (i.foto ? '' : ' (sin foto)')); if (i.foto) el(c, 'img', '', { src: i.foto, alt: 'Foto del intento' }).style.width = '100%'; }
      if (lista.length) el(c, 'button', 'Borrar fotos', { onclick: () => { poner('intrusos', []); cargar(); } });
      d.scrollTop = y;
    }
    cargar().catch((e) => { msg.textContent = 'No se pudo cargar: ' + e.message + '. ¿Ya subió el servidor nuevo?'; });
  }

  const plano = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\./g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  window.JARVIS_JEFE = {
    pedir,
    // 'pin' = frase secreta, 'no' = pide el panel, '' = orden normal
    orden(t) {
      const q = plano(t).replace(/^(oye |hey )?(jarvis )?/, '');
      if (/^protocolo (del )?jefe$/.test(q)) return 'pin';
      if (/^(abre|abrir|abri|abra|muestra|mostrar)( me)? (el )?panel( del jefe| jefe)?$/.test(q)) return 'no';
      return '';
    },
  };

  // Reactor: 5 toques en menos de 3 segundos, o dedo 5 segundos.
  const esReactor = (e) => e.composedPath().some((n) => n.id === 'r' || n.id === 'reactor-touch-zone' || n.id === 'jv-orb');
  let toques = [], reloj = 0, x = 0, y = 0;
  const soltar = () => clearTimeout(reloj);
  document.addEventListener('pointerdown', (e) => {
    soltar(); if (!esReactor(e) || !leer('pin', null)) return; // en un teléfono de cliente el reactor no abre nada
    x = e.clientX; y = e.clientY;
    const t = Date.now(); toques = [...toques.filter((v) => t - v < 3000), t];
    if (toques.length >= 5) { toques = []; pedir(); return; }
    reloj = setTimeout(() => { toques = []; pedir(); }, 5000);
  }, true);
  document.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 20) soltar(); }, true);
  ['pointerup', 'pointercancel'].forEach((n) => document.addEventListener(n, soltar, true));
  document.addEventListener('contextmenu', (e) => { if (esReactor(e)) e.preventDefault(); }, true);
  // Si la app pasa a segundo plano, el panel se cierra solo.
  document.addEventListener('visibilitychange', () => { if (document.hidden && !abriendo) cerrar(); });
})();
