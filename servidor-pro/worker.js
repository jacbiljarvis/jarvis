/* Servidor PRO de J.A.R.V.I.S. (Cloudflare Workers). Aquí viven las llaves; el teléfono del cliente nunca las ve. */
export const LIMITE = 50, MAX_LLAVES = 100;
export const PLANES = { gratis: { tope: 50, horas: 12 }, basico: { tope: 80, dias: 15 }, completo: { tope: 150, dias: 30 }, mensual: { tope: 300, dias: 30 } };
const MODELOS = /^(gemini-3-flash-preview|gemini-3\.0-flash|gemini-flash-latest)$/;
export const MODELO = 'gemini-3-flash-preview';
const MODELOS_VOZ = /^gemini-\d(\.\d)?-flash(-lite)?(-preview)?-tts(-preview)?$/;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, x-jarvis-codigo, x-jarvis-equipo', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Expose-Headers': 'x-jarvis-usados' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
const hoy = () => new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10); // día de Nicaragua
const limpio = (c) => String(c || '').trim().toUpperCase();
const azar = () => [...crypto.getRandomValues(new Uint8Array(4))].map((b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
const todasLlaves = (env, extra) => [...new Set([...llaves(env), ...extra])].slice(0, MAX_LLAVES);
export const llaves = (env) => [...new Set(`${env.GEMINI_KEYS || ''}\n${env.GEMINI_KEYS_2 || ''}`.split(/[\s,]+/).filter(Boolean))].slice(0, MAX_LLAVES);

const nica = (ms = Date.now()) => new Date(ms - 6 * 36e5).toISOString().slice(0, 10);
/* Un solo objeto guarda todo: así dos teléfonos no pueden ganar el mismo código a la vez. */
export class Codigos {
  constructor(state, env) { this.s = state.storage; this.env = env || {}; }
  async fetch(req) { const d = await req.json(); return json(await (d.freno ? this.freno(d) : d.prueba ? this.prueba(d.prueba) : d.pago ? this.cfg().then((c) => ({ whatsapp: c.whatsapp || '' })) : d.admin ? this.admin(d) : d.op ? this.interno(d) : this.usar(d))); }
  // 5 claves malas desde la misma conexión: 15 minutos de espera.
  async freno({ ip, fallo }) {
    const k = 'f:' + ip, ahora = Date.now(); let f = (await this.s.get(k)) || { n: 0, hasta: 0 };
    if (f.hasta > ahora) return { bloqueado: true };
    if (fallo) { f.n++; if (f.n >= 5) f = { n: 0, hasta: ahora + 15 * 6e4 }; await this.s.put(k, f); }
    else if (f.n) await this.s.delete(k);
    return { bloqueado: f.hasta > ahora };
  }
  async cfg() {
    const c = { llaves: [], pagos: [], cuota: 0, apagado: false, aviso: null, ...(await this.s.get('cfg')) };
    // Cobros guardados en la moneda anterior: se pasan a dólares una sola vez y quedan así.
    if (c.pagos.some((p) => !p.usd)) { c.pagos = c.pagos.map((p) => (p.usd ? p : { ...p, monto: Math.round((p.monto / 36.5) * 100) / 100, usd: true })); await this.s.put('cfg', c); }
    return c;
  }
  async stats() { const t = await this.s.get('stats'); return t && t.dia === hoy() ? t : { dia: hoy(), k: {} }; }
  async interno({ op, codigo, id, ok }) { // solo lo llama el Worker, nunca el teléfono
    if (op === 'llaves') { const g = await this.cfg(); return { llaves: g.llaves, modelo: g.modelo || '' }; }
    const t = await this.stats(), k = (t.k[id] ||= { n: 0, agotada: false });
    if (ok) k.n++; k.agotada = !ok;
    await this.s.put('stats', t);
    const n = 'c:' + limpio(codigo), c = await this.s.get(n);
    if (ok && c) { c.llaves = [...new Set([...(c.llaves || []), id])]; await this.s.put(n, c); }
    return {};
  }
  tope(c) { return c.jefe ? 1e9 : (PLANES[c.plan]?.tope ?? LIMITE) + (c.extraDia === hoy() ? c.extra : 0); }
  // Prueba gratis: una por teléfono y por WhatsApp, y máximo 10 al día desde la misma conexión.
  async prueba({ equipo, cliente, ip, aparato }) {
    const wa = String(cliente?.whatsapp || '').replace(/\D/g, '').slice(-8), nom = String(cliente?.nombre || '').trim().slice(0, 40);
    if (!equipo || wa.length < 8 || !nom || (await this.cfg()).apagado) return {};
    const ap = String(aparato || '').slice(0, 64);
    const usada = (await this.s.get('pe:' + equipo)) || (ap && (await this.s.get('pa:' + ap))) || (await this.s.get('pw:' + wa));
    if (usada) { const c = await this.s.get('c:' + usada); return c && c.equipo === equipo && Date.now() < c.expira ? { codigo: usada } : {}; }
    const k = 'pi:' + hoy() + ':' + ip, n = (await this.s.get(k)) || 0;
    if (n >= 10) return {};
    const codigo = 'JARVIS-PRUEBA-' + azar() + azar(), expira = Date.now() + PLANES.gratis.horas * 36e5;
    await this.s.put('c:' + codigo, { nombre: nom, plan: 'gratis', expira, vence: nica(expira), equipo, dia: '', usados: 0, total: 0, voz: 0, ult: [] });
    await this.s.put(k, n + 1); await this.s.put('pe:' + equipo, codigo); await this.s.put('pw:' + wa, codigo); if (ap) await this.s.put('pa:' + ap, codigo);
    return { codigo };
  }
  async usar({ codigo, equipo, huella, tipo, cliente }) {
    const k = 'c:' + limpio(codigo), c = await this.s.get(k), cfg = await this.cfg();
    if (!c || !equipo || hoy() > c.vence || (c.expira && Date.now() >= c.expira) || c.bloqueado || (cfg.apagado && !c.jefe)) return { estado: 'inactivo' };
    if (!c.equipo) c.equipo = equipo;
    if (c.equipo !== equipo) return { estado: 'otro_telefono' };
    if (cliente && !c.jefe) { // registro de la página inicial; lo ve solo el Jefe
      const t = (x) => String(x || '').trim().slice(0, 40);
      c.cliente = { nombre: t(cliente.nombre), whatsapp: t(cliente.whatsapp), paquete: t(cliente.paquete) };
      c.nombre ||= c.cliente.nombre;
    }
    if (c.dia !== hoy()) Object.assign(c, { dia: hoy(), usados: 0, voz: 0, ult: [], llaves: [] });
    let estado = 'activo';
    const tope = this.tope(c);
    if (tipo === 'voz') { if (++c.voz > tope * 4) estado = 'limite'; }
    else if (tipo === 'mensaje') {
      // Un reintento del mismo mensaje no cuenta dos veces (máximo 3 repeticiones en 2 minutos).
      const u = c.ult.find((x) => x.h === huella && Date.now() - x.t < 12e4);
      if (u && u.n < 3) u.n++;
      else if ((c.plan === 'gratis' ? c.total : c.usados) >= tope) estado = 'limite';
      else { c.usados++; c.total = (c.total || 0) + 1; c.ult = [{ h: huella, t: Date.now(), n: 1 }, ...c.ult].slice(0, 5); }
    }
    await this.s.put(k, c);
    return { estado, usados: c.plan === 'gratis' ? c.total || 0 : c.usados, limite: tope, plan: c.plan || '', expira: c.expira || 0, vence: c.vence, aviso: c.jefe ? null : cfg.aviso, perfil: !!c.perfil };
  }
  async todos() { return [...(await this.s.list({ prefix: 'c:' }))].map(([n, c]) => ({ n: n.slice(2), c })); }
  async resumen(env) {
    const cfg = await this.cfg(), t = await this.stats(), d = hoy();
    const usuarios = (await this.todos()).map(({ n, c }) => {
      const usados = c.plan === 'gratis' ? c.total || 0 : c.dia === d ? c.usados : 0, tope = this.tope(c);
      return { codigo: n, cliente: c.cliente || null, nombre: c.nombre || '', jefe: !!c.jefe, usados, limite: tope >= 1e9 ? null : tope, plan: c.plan || '', llaves: c.dia === d ? (c.llaves || []).length : 0, vence: c.vence, con_telefono: !!c.equipo, perfil: !!c.perfil, bloqueado: !!c.bloqueado,
        estado: c.bloqueado ? 'bloqueado' : d > c.vence || (c.expira && Date.now() >= c.expira) ? 'vencido' : cfg.apagado && !c.jefe ? 'apagado' : usados >= tope ? 'en límite' : 'activo' };
    });
    const lista = await Promise.all(todasLlaves(env, cfg.llaves).map(async (key) => {
      const id = await huella(key), k = t.k[id] || { n: 0, agotada: false };
      const queda = k.agotada ? 0 : cfg.cuota ? Math.max(0, Math.round(100 - (k.n * 100) / cfg.cuota)) : null;
      return { id, fin: key.slice(-4), usadas: k.n, queda, color: k.agotada || (queda !== null && queda <= 20) ? 'rojo' : queda !== null && queda <= 50 ? 'amarillo' : 'verde', delPanel: cfg.llaves.includes(key) };
    }));
    const suma = (desde) => Math.round(100 * cfg.pagos.filter((p) => p.dia >= desde).reduce((a, p) => a + p.monto, 0)) / 100;
    return { ganadoHoy: suma(d), ganadoMes: suma(d.slice(0, 8) + '01'), pagos: cfg.pagos.slice(-30).reverse(), activosHoy: usuarios.filter((u) => u.usados && !u.jefe).length,
      mensajesHoy: usuarios.reduce((a, u) => a + u.usados, 0), usuarios, llaves: lista, maximo: MAX_LLAVES, cuota: cfg.cuota, apagado: cfg.apagado, whatsapp: cfg.whatsapp || '', modelo: cfg.modelo || MODELO };
  }
  async admin(p, env = this.env) {
    const { accion, codigo, dias, nombre, equipo } = p, cfg = await this.cfg();
    const guardar = async () => { await this.s.put('cfg', cfg); };
    if (accion === 'listar') return { codigos: (await this.todos()).map(({ n, c }) => ({ codigo: n, vence: c.vence, con_telefono: !!c.equipo, usados_hoy: c.dia === hoy() ? c.usados : 0 })) };
    if (accion === 'resumen') return this.resumen(env);
    if (accion === 'agregarLlaves') {
      const nuevas = String(p.llaves || '').split(/[\s,]+/).filter((x) => x.length > 20);
      const antes = todasLlaves(env, cfg.llaves).length;
      const juntas = [...new Set([...cfg.llaves, ...nuevas])];
      const total = new Set([...llaves(env), ...juntas]).size;
      if (total > MAX_LLAVES) return { error: `Pasa de ${MAX_LLAVES} llaves` };
      cfg.llaves = juntas; await guardar(); return { ok: `Agregadas ${total - antes}. Tienes ${total}/${MAX_LLAVES}` };
    }
    if (accion === 'quitarLlave') { const ids = await Promise.all(cfg.llaves.map(huella)); cfg.llaves = cfg.llaves.filter((_, i) => ids[i] !== p.id); await guardar(); return { ok: 'Quitada' }; }
    if (accion === 'cuota') { cfg.cuota = Math.max(0, Math.floor(Number(p.cuota) || 0)); await guardar(); return { ok: 'Cuota guardada' }; }
    if (accion === 'aviso') { const t = String(p.texto || '').trim().slice(0, 300); if (!t) return { error: 'Escriba el aviso' }; cfg.aviso = { id: Date.now(), texto: t }; await guardar(); return { ok: 'Aviso enviado' }; }
    if (accion === 'apagar' || accion === 'encender') { cfg.apagado = accion === 'apagar'; await guardar(); return { ok: cfg.apagado ? 'Todos apagados' : 'Todos encendidos' }; }
    if (accion === 'soyjefe') {
      if (!equipo) return { error: 'Falta el teléfono' };
      const viejo = (await this.todos()).find(({ c }) => c.jefe);
      const n = viejo ? viejo.n : 'JARVIS-JEFE-' + azar();
      await this.s.put('c:' + n, { ...(viejo ? viejo.c : { dia: '', usados: 0, voz: 0, ult: [] }), nombre: 'Jefe', jefe: true, equipo, vence: '2099-12-31' });
      return { ok: 'Modo Jefe sin límite', codigo: n };
    }
    if (accion === 'whatsapp') { const w = String(p.numero || '').replace(/\D/g, ''); if (w && w.length < 8) return { error: 'Número incompleto' }; cfg.whatsapp = w.length === 8 ? '505' + w : w; await guardar(); return { ok: w ? 'WhatsApp de cobro guardado' : 'WhatsApp de cobro borrado' }; }
    if (accion === 'modelo') { // se prueba con Google antes de guardar, para no dejar a todos sin respuesta
      const m = String(p.modelo || '').trim();
      if (!/^gemini-[a-z0-9.-]+$/.test(m) || /tts|live|image/.test(m)) return { error: 'Nombre de modelo no válido' };
      const key = todasLlaves(env, cfg.llaves)[0];
      if (!key) return { error: 'Primero agregue una llave' };
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'hola' }] }] }) });
      if (!r.ok) return { error: `Google respondió ${r.status}. No se cambió el modelo.` };
      cfg.modelo = m; await guardar(); return { ok: 'Modelo cambiado a ' + m };
    }
    let cod = limpio(codigo);
    if (accion === 'crear' && !cod) cod = `JARVIS-${String(nombre || 'CLIENTE').normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12)}-${hoy().slice(0, 4)}-${azar()}`;
    if (!/^JARVIS-[A-Z0-9-]{3,40}$/.test(cod)) return { error: 'El código debe ser como JARVIS-JUAN-2026' };
    const plan = PLANES[p.plan] ? p.plan : '';
    const k = 'c:' + cod, c = await this.s.get(k), dur = Number(dias) || PLANES[plan || c?.plan]?.dias || 30, monto = Math.max(0, Number(p.monto) || 0);
    if (accion === 'crear' && !plan) return { error: 'Elija el plan' };
    const paga = plan || c?.plan;
    if ((accion === 'crear' || accion === 'renovar') && paga !== 'gratis' && !monto) return { error: 'Escriba el monto cobrado' };
    const vence = nica(Date.now() + dur * 864e5);
    const cobrar = async () => { if (monto) { cfg.pagos = [...cfg.pagos, { dia: hoy(), codigo: cod, monto, usd: true }].slice(-2000); await guardar(); } };
    if (accion === 'crear') { if (c) return { error: 'Ese código ya existe' }; await this.s.put(k, { nombre: String(nombre || '').slice(0, 40), plan, ...(plan === 'gratis' ? { expira: Date.now() + 12 * 36e5 } : {}), vence: plan === 'gratis' ? nica(Date.now() + 12 * 36e5) : vence, total: 0, equipo: '', dia: '', usados: 0, voz: 0, ult: [] }); await cobrar(); return { ok: 'Creado ' + cod, codigo: cod, vence }; }
    if (!c) return { error: 'No existe ese código' };
    if (accion === 'borrar') { await this.s.delete(k); return { ok: 'Borrado' }; }
    if (accion === 'liberar') c.equipo = '';
    else if (accion === 'renovar') { // los días se suman a los que le quedan
      if (c.plan === 'gratis' && !(plan && plan !== 'gratis')) return { error: 'Elija un plan pagado para renovar una prueba' };
      if (c.plan === 'gratis') { delete c.expira; c.vence = hoy(); }
      if (plan && plan !== 'gratis') c.plan = plan;
      c.vence = new Date(Date.parse((c.vence > hoy() ? c.vence : hoy()) + 'T00:00:00Z') + dur * 864e5).toISOString().slice(0, 10); await cobrar(); }
    else if (accion === 'bloquear') c.bloqueado = true;
    else if (accion === 'desbloquear') c.bloqueado = false;
    else if (accion === 'perfil') c.perfil = !c.perfil;
    else if (accion === 'darmas') { c.extra = (c.extraDia === hoy() ? c.extra : 0) + 50; c.extraDia = hoy(); }
    else return { error: 'Acción desconocida' };
    await this.s.put(k, c); return { ok: 'Listo', vence: c.vence };
  }
}

const db = async (env, datos) => (await env.CODIGOS.get(env.CODIGOS.idFromName('v1')).fetch('https://db/', { method: 'POST', body: JSON.stringify(datos) })).json();
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 8).join('.');
const enfriadas = new Map(); let turno = 0;

async function gemini(env, ruta, cuerpo, codigo) {
  const g = await db(env, { op: 'llaves' }), todas = todasLlaves(env, g.llaves); let intentos = 0;
  const elegido = g.modelo || env.GEMINI_MODEL; // manda el servidor, no el teléfono (la voz no se toca)
  if (elegido && !/-tts/.test(ruta.split(':')[0])) ruta = ruta.replace(/models\/[^:]+:/, `models/${elegido}:`);
  const inicio = turno++;
  for (let i = 0; i < todas.length && intentos < 20; i++) {
    const n = (inicio + i) % todas.length, id = ruta.split(':')[0] + n;
    if (enfriadas.get(id) > Date.now()) continue;
    intentos++;
    const r = await fetch('https://generativelanguage.googleapis.com' + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': todas[n] }, body: cuerpo });
    const mala = r.status === 401 || r.status === 403 || (r.status === 400 && /API.?key/i.test(await r.clone().text()));
    if (r.status !== 429 && r.status < 500 && !mala) { if (r.ok) await db(env, { op: 'gasto', codigo, id: await huella(todas[n]), ok: true }); return r; }
    if (r.status === 429) await db(env, { op: 'gasto', codigo, id: await huella(todas[n]), ok: false });
    enfriadas.set(id, Date.now() + (mala ? 36e5 : 6e4));
  }
  return json({ error: { message: 'SATURADO' } }, 429);
}

const CEREBROS = { meta: ['META', 'https://api.meta.ai/v1', 'muse-spark-1.3'], qwen: ['QWEN', 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1', 'qwen-plus'], gptoss: ['GPT_OSS', 'https://api.groq.com/openai/v1', 'openai/gpt-oss-120b'] };

const PANEL = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Panel del Jefe</title><style>body{font:16px sans-serif;max-width:480px;margin:auto;padding:16px}input,select,button{width:100%;box-sizing:border-box;padding:12px;margin:5px 0;font-size:16px}pre{white-space:pre-wrap}</style><h2>Panel del Jefe</h2><input id="t" type="password" placeholder="Clave de Jefe"><input id="n" placeholder="Nombre del cliente"><input id="c" placeholder="Código (vacío = automático)"><select id="p"><option value="">Elija el plan</option><option value="gratis">GRATIS 12 horas</option><option value="basico">BÁSICO $7</option><option value="completo">COMPLETO $18</option><option value="mensual">MENSUAL $33</option></select><input id="m" type="number" placeholder="Monto cobrado $"><input id="d" type="number" placeholder="Días (vacío = los del plan)"><button data-a="crear">Crear código</button><button data-a="renovar">Renovar</button><button data-a="liberar">Liberar teléfono</button><button data-a="perfil">Activar o quitar Perfil</button><button data-a="borrar">Borrar código</button><button data-a="resumen">Ver clientes y cobros</button><input id="w" type="tel" placeholder="Su WhatsApp para cobrar"><button data-a="whatsapp">Guardar WhatsApp</button><input id="g" placeholder="Modelo Gemini nuevo"><button data-a="modelo">Cambiar modelo</button><pre id="o"></pre><script>document.querySelectorAll('button').forEach(b=>b.onclick=async()=>{const a=b.dataset.a;if(a==='borrar'&&b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Toque otra vez para borrar';return}b.dataset.ok='';if(a==='borrar')b.textContent='Borrar código';const r=await fetch('/admin',{method:'POST',headers:{Authorization:'Bearer '+t.value},body:JSON.stringify({accion:a,codigo:c.value,nombre:n.value,plan:p.value,monto:m.value,dias:d.value,numero:w.value,modelo:g.value})});const j=await r.json();o.textContent=JSON.stringify(a==='resumen'&&j.usuarios?{hoy:j.ganadoHoy,mes:j.ganadoMes,cobros:j.pagos,clientes:j.usuarios.map(u=>[u.codigo,u.plan,u.estado,u.vence])}:j,null,2)})</script>`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (p === '/admin') {
      if (req.method === 'GET') return new Response(PANEL, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      const ip = req.headers.get('CF-Connecting-IP') || 'local';
      const mala = !env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 12 || req.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_TOKEN;
      if ((await db(env, { freno: true, ip, fallo: mala })).bloqueado) return json({ error: 'Demasiados intentos. Espere 15 minutos.' }, 429);
      if (mala) return json({ error: 'Clave de Jefe incorrecta' }, 401);
      return json(await db(env, { ...(await req.json()), admin: true }));
    }
    if (req.method !== 'POST') return json({ ok: true });
    if (p === '/api/pago') return json(await db(env, { pago: true }));
    const codigo = req.headers.get('x-jarvis-codigo'), equipo = req.headers.get('x-jarvis-equipo'), cuerpo = await req.text();
    if (p === '/api/prueba') {
      let cliente = null, aparato = ''; try { ({ cliente = null, aparato = '' } = JSON.parse(cuerpo || '{}')); } catch (_) {}
      return json(await db(env, { prueba: { equipo, cliente, aparato, ip: req.headers.get('CF-Connecting-IP') || 'local' } }));
    }
    if (p === '/api/estado') {
      let cliente = null; try { cliente = JSON.parse(cuerpo || '{}').cliente || null; } catch (_) {}
      return json(await db(env, { codigo, equipo, cliente }));
    }

    const esGemini = /^\/api\/gemini\/v1beta\/models\/[\w.-]+:(generateContent|streamGenerateContent)$/.test(p);
    const cerebro = CEREBROS[(p.match(/^\/api\/brain\/(\w+)$/) || [])[1]];
    if (!esGemini && !cerebro) return json({ error: 'no existe' }, 404);
    let g; try { g = JSON.parse(cuerpo); } catch (_) { return json({ error: 'cuerpo inválido' }, 400); }
    const ultimo = cerebro ? [...(g.messages || [])].reverse().find((m) => m.role === 'user')?.content : (g.contents || []).filter((c) => c.role !== 'model').pop()?.parts;
    const modelo = esGemini ? p.split('/').pop().split(':')[0] : '';
    // El tipo lo decide el modelo, nunca lo que diga el teléfono.
    const tipo = MODELOS_VOZ.test(modelo) ? 'voz' : 'mensaje';
    if (esGemini && tipo === 'mensaje' && !MODELOS.test(modelo)) return json({ error: { message: 'modelo no permitido' } }, 404);
    const e = await db(env, { codigo, equipo, tipo, huella: await huella(JSON.stringify(ultimo || cuerpo)) });
    if (e.estado !== 'activo') return json({ pro: e.estado }, e.estado === 'limite' ? 429 : 403);

    let r;
    if (esGemini) r = await gemini(env, p.slice('/api/gemini'.length) + (url.searchParams.get('alt') === 'sse' ? '?alt=sse' : ''), cuerpo, codigo);
    else {
      const [pre, base, modelo] = cerebro, llave = env[pre + '_API_KEY'];
      if (!llave) return json({ error: 'sin cerebro' }, 503);
      r = await fetch(`${(env[pre + '_BASE_URL'] || base).replace(/\/$/, '')}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + llave }, body: JSON.stringify({ ...g, model: env[pre + '_MODEL'] || modelo }) });
    }
    return new Response(r.body, { status: r.status, headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'x-jarvis-usados': String(e.usados), ...CORS } });
  },
};
