import test from 'node:test'; import assert from 'node:assert/strict';
import vm from 'node:vm'; import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL('../../public/js/' + f, import.meta.url), 'utf8');

function env({ native = true, st = {}, items = [], events = [] } = {}) {
  const store = {}, spoken = [], calls = [];
  const el = () => ({ classList: { add() {}, remove() {}, contains: () => false }, setAttribute() {}, addEventListener() {}, insertAdjacentElement() {}, appendChild() {}, style: {} });
  const P = {
    status: async () => ({ notifAccess: true, notifConnected: true, capture: true, scope: 'msg', calendar: true, stored: items.length, ...st }),
    getNotifications: async (o) => { calls.push(['get', o]); return { items: items.filter((i) => (!o.kind || i.kind === o.kind) && (!o.pending || !i.gone)) }; },
    getCalendarEvents: async (o) => { calls.push(['cal', o]); return { items: events }; },
    requestCalendar: async () => ({ granted: true }), clearNotifications: async () => { calls.push(['clear']); },
    addListener() {}, listenStats: async () => ({}), openNotifSettings: async () => {},
  };
  const sb = {
    console, Date, JSON, Promise, setTimeout: () => 0, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    Capacitor: native ? { isNativePlatform: () => true, Plugins: { JarvisPhone: P } } : undefined,
    document: { createElement: el, body: { appendChild() {}, classList: { add() {}, remove() {} } }, getElementById: () => null, addEventListener() {}, hidden: false },
    Event: class { constructor(t) { this.type = t; } }, StorageEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o); } },
    JARVIS_CORE: { say: (t) => spoken.push(t), config: () => ({ name: 'Señor' }) },
  };
  sb.window = sb; sb.self = sb; sb.dispatchEvent = () => true;
  vm.runInNewContext(read('tel-core.js'), sb); vm.runInNewContext(read('telefono.js'), sb);
  return { sb, spoken, calls, store, tel: sb.JARVIS_TEL };
}
const wait = () => new Promise((r) => setImmediate(r));

test('correos pendientes: lee solo los que siguen sin leer', async () => {
  const e = env({ items: [{ kind: 'correo', title: 'Juan', text: 'Cotización', gone: false }, { kind: 'correo', title: 'Viejo', text: 'Leído', gone: true }, { kind: 'mensaje', title: 'Ana', text: 'Hola', n: 1 }] });
  const r = e.tel.voice('tengo correos nuevos', 'tengo correos nuevos', 'Señor'); assert.match(r.say, /Revisando/);
  await wait(); await wait(); await wait();
  assert.equal(e.spoken.length, 1); assert.match(e.spoken[0], /1 correo nuevo.*de Juan: Cotización/); assert.ok(!/Viejo/.test(e.spoken[0]));
  assert.deepEqual(e.calls.find((c) => c[0] === 'get')[1].kind, 'correo');
});
test('sin acceso a notificaciones: lo dice y no inventa', async () => {
  const e = env({ st: { notifAccess: false } }); e.tel.voice('que notificaciones tengo', 'que notificaciones tengo', 'Señor');
  await wait(); await wait(); await wait(); assert.match(e.spoken[0], /Todavía no me dio acceso/);
});
test('en el navegador explica que necesita el APK', () => {
  const e = env({ native: false }); const r = e.tel.voice('lee mis mensajes de whatsapp', 'lee mis mensajes de whatsapp', 'Señor'); assert.match(r.say, /app instalada, el APK/);
  assert.equal(e.tel.voice('agenda reunión mañana', 'agenda reunión mañana', 'Señor'), null);
});
test('sincroniza el calendario hacia la agenda', async () => {
  const t0 = Date.now() + 36e5;
  const e = env({ events: [{ id: 5, title: 'Reunión con Pedro', start: t0, end: t0 + 36e5, place: 'Oficina', calendar: 'Google' }] });
  e.tel.voice('sincroniza mi calendario de google', 'sincroniza mi calendario de google', 'Señor');
  await wait(); await wait(); await wait(); await wait();
  const list = JSON.parse(e.store.jarvis_agenda_v1); assert.equal(list.length, 1); assert.equal(list[0].src, 'tel'); assert.equal(list[0].title, 'Reunión con Pedro');
  assert.match(e.spoken[0], /Traje 1 evento.*1 nuevos/);
});
test('borrar historial', async () => {
  const e = env(); e.tel.voice('borra las notificaciones', 'borra las notificaciones', 'Señor'); await wait(); await wait(); await wait();
  assert.ok(e.calls.some((c) => c[0] === 'clear')); assert.match(e.spoken[0], /Borré el historial/);
});
