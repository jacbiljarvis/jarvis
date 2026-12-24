import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
const W = load('wake-core.js').JARVIS_WAKE;
test('detecta variantes de «Jarvis»', () => {
  for (const t of ['jarvis', 'hey jarvis abre ventas', 'yarvis dime', 'oye jarbis', 'jarves', 'yarvos', 'jarvise', 'yar vis', 'jar bis hola']) assert.ok(W.find(t), t);
});
test('no se activa con palabras comunes', () => {
  for (const t of ['marvin', 'jarabe de maiz', 'harvard', 'nervios', 'servicio al cliente', 'hola como estas', 'carvajal', 'garbanzos', 'diarios', 'ver las ventas']) assert.equal(W.find(t), null, t);
});
test('devuelve la posición para recortar el comando', () => {
  const t = 'oye jarvis cuanto me deben', r = W.find(t);
  assert.equal(t.slice(r.index, r.end), 'jarvis'); assert.equal(t.slice(r.end).trim(), 'cuanto me deben');
});
