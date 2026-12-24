import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
const L = load('lock-core.js').JARVIS_LOCKCORE;
test('solo acepta PIN de 4 a 8 dígitos', () => { assert.ok(L.validPin('1234')); assert.ok(L.validPin('12345678')); for (const p of ['123', '123456789', 'abcd', '12 34', '', null]) assert.ok(!L.validPin(p), String(p)); });
test('verifica el PIN correcto y rechaza el incorrecto, sin guardar el PIN', async () => {
  const rec = await L.create('4821'); assert.ok(!JSON.stringify(rec).includes('4821'));
  assert.ok(await L.verify('4821', rec)); assert.ok(!(await L.verify('4822', rec))); assert.ok(!(await L.verify('4821', null)));
});
test('dos PIN iguales no dan el mismo hash (sal distinta)', async () => { const a = await L.create('1111'), b = await L.create('1111'); assert.notEqual(a.hash, b.hash); });
test('3 fallos bloquean 1 minuto, máximo 15', () => { assert.equal(L.waitMs(2), 0); assert.equal(L.waitMs(3), 60000); assert.equal(L.waitMs(4), 120000); assert.equal(L.waitMs(30), 900000); });
