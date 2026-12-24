import test from 'node:test'; import assert from 'node:assert';
import { load } from './load.mjs';

function nuevo(init = {}) {
  const d = new Map(Object.entries(init));
  const localStorage = { getItem: (k) => (d.has(k) ? d.get(k) : null), setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k) };
  const window = {};
  load('cerebro.js', { window, localStorage });
  return { C: window.JARVIS_CEREBRO, d, m: () => JSON.parse(d.get('jarvis_cerebro_v1') || '{}'), g: () => JSON.parse(d.get('jarvis_v4_gas') || '[]') };
}
const T = new Date(2026, 11, 22, 12).getTime();

test('gustos: guarda, no duplica y olvida', () => {
  const { C, m } = nuevo();
  assert.match(C.command('Jarvis, me gusta el béisbol', T).say, /béisbol/);
  assert.match(C.command('me gusta el beisbol', T).say, /ya lo sabía/);
  C.command('olvida que me gusta el béisbol', T);
  assert.deepEqual(m().gustos, []);
});
test('no guarda preguntas, claves ni frases de conversación', () => {
  const { C } = nuevo();
  for (const t of ['¿me gusta el fútbol?', 'me gusta que mi clave es 1234', 'me gusta esa idea pero explicame', 'hola']) assert.equal(C.command(t, T), null, t);
});
test('gastos: dólares por defecto, córdobas guardados tal cual', () => {
  const { C, g } = nuevo();
  C.command('gasté 10 en comida', T);
  C.command('gasté $2 en el bus', T + 1000);
  assert.equal(g()[0].usd, 10);
  assert.equal(g()[1].usd, 2);
  assert.match(C.command('cuánto gasté hoy', T + 2000).say, /\$12 en 2 gastos/);
  C.command('gasté 365 córdobas en zapatos', T + 3000);
  assert.equal(g()[2].nio, 365); assert.equal(g()[2].usd, 0);
  assert.match(C.command('cuánto gasté hoy', T + 4000).say, /\$12 \+ 365 córdobas en 3 gastos/);
});
test('gasto repetido pide confirmación', () => {
  const { C, g } = nuevo();
  C.command('gasté 100 en recarga', T);
  assert.match(C.command('gasté 100 en recarga', T + 30000).say, /ya registré/);
  assert.equal(g().length, 1);
  C.command('sí, registralo', T + 35000);
  assert.equal(g().length, 2);
  C.command('borra el último gasto', T + 40000);
  assert.equal(g().length, 1);
});
test('metas: cuánto falta', () => {
  const { C } = nuevo();
  C.command('mi meta es juntar 500 dólares para una moto', T);
  assert.match(C.command('ahorré 100 dólares', T).say, /\$400/);
  assert.match(C.command('cuánto me falta para la meta', T).say, /faltan \$400/);
  assert.match(C.command('qué sabes de mí', T).say, /moto/);
});
test('meta sin monto no inventa cifras', () => {
  const { C, m } = nuevo();
  C.command('mi meta es terminar 3 cursos', T);
  assert.equal(m().metas[0].usd, 0);
});
test('repeticiones: detecta la misma pregunta, no una parecida con otro número', () => {
  const { C } = nuevo();
  C.anotar('Jarvis, ¿cómo puedo ganar más dinero?', 'Ofrezca su servicio a tres negocios.', null, T);
  assert.ok(C.repetida('como puedo ganar mas dinero', T + 60000));
  assert.match(C.contexto('como puedo ganar mas dinero', T + 60000), /REPETICIÓN/);
  assert.equal(C.repetida('como puedo dormir mejor', T), null);
  assert.equal(C.repetida('como puedo ganar mas dinero', T + 3600000), null);
  C.anotar('cuánto es 2 por 3 más 10', '16', null, T);
  assert.equal(C.repetida('cuánto es 2 por 4 más 10', T), null);
});
test('la IA no puede guardar lo que el usuario no dijo', () => {
  const { C, m } = nuevo();
  C.anotar('fijate que juego ajedrez los domingos', 'Bien.', [{ tipo: 'gusto', texto: 'ajedrez' }, { tipo: 'dato', texto: 'tiene un perro' }], T);
  assert.deepEqual(m().gustos, ['ajedrez']);
  assert.deepEqual(m().datos, []);
});
test('modo privado: no manda ni anota nada', () => {
  const { C, d } = nuevo({ jarvis_privado_v1: 'true' });
  assert.equal(C.contexto('hola', T), '');
  C.anotar('algo', 'x', null, T);
  assert.equal(d.has('jarvis_cerebro_v1'), false);
});
test('dinero: deudas, cobrado y meta salen de datos reales', () => {
  const { C } = nuevo({ jarvis_hud_state_v1: JSON.stringify({ proSales: [{ client: 'Ana', usd: 20, ts: T }] }), jarvis_cobros_v1: JSON.stringify([{ name: 'Luis', usd: 5, paid: false }, { name: 'Eva', usd: 3, paid: true, paidAt: T, sold: true }]) });
  const r = C.resumen(T);
  assert.equal(r.cobradoMes, 20); // Eva ya está en ventas: no se cuenta dos veces
  assert.equal(r.deben, 5);
  assert.equal(r.meta, null);
});
test('cobros, deudas y metas en córdobas se guardan tal cual', () => {
  const { C, d, m } = nuevo();
  const j = (k) => JSON.parse(d.get(k) || '[]');
  C.command('Juan me debe 100 córdobas', T);
  C.command('cobré 500 córdobas de Ana', T + 1000);
  C.command('le debo 200 córdobas a Pedro', T + 2000);
  C.command('mi meta es juntar 5000 córdobas para una moto', T + 3000);
  C.command('ahorré 1000 córdobas', T + 4000);
  assert.deepEqual(j('jarvis_cobros_v1').map((x) => [x.usd, x.nio, x.paid]), [[0, 100, false], [0, 500, true]]);
  assert.deepEqual(j('jarvis_debo_v1').map((x) => [x.usd, x.nio]), [[0, 200]]);
  assert.equal(m().metas[0].nio, 5000);
  assert.match(C.command('cuánto me falta', T + 5000).say, /4,000 córdobas/);
  C.command('Juan me pagó 100 córdobas', T + 6000);
  assert.equal(j('jarvis_cobros_v1')[0].paid, true);
});
