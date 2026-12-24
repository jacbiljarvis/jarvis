import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
import fs from 'node:fs';
const SIN = !fs.existsSync(new URL('../../public/js/sync.js', import.meta.url)) && 'falta public/js/sync.js';
function env(store = {}) {
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const win = {}; load('sync.js', { window: win, localStorage: ls, document: { addEventListener() {}, hidden: false }, navigator: { onLine: true }, setTimeout() {}, setInterval() {}, location: { reload() {} } });
  return { S: win.JARVIS_SYNC, store };
}
const J = (s) => JSON.stringify(s);
test('suma cobros y clientes nuevos del otro teléfono', { skip: SIN }, () => {
  const { S, store } = env({ jarvis_cobros_v1: J([{ id: 'a', name: 'A' }]) });
  const r = S._merge({ jarvis_cobros_v1: J([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]), jarvis_crm_v1: J([{ id: 'k1', name: 'Ana' }]) });
  assert.equal(r.cobros, 1); assert.deepEqual(JSON.parse(store.jarvis_cobros_v1).map((c) => c.id), ['a', 'b']); assert.equal(r.changed, true);
  assert.deepEqual(JSON.parse(store.jarvis_crm_v1).map((c) => c.name), ['Ana']);   // un teléfono nuevo recibe los clientes
});
test('un cobro pagado en el otro teléfono gana; uno pagado aquí no se revierte', { skip: SIN }, () => {
  const a = env({ jarvis_cobros_v1: J([{ id: 'a', paid: false }, { id: 'b', paid: true }]) });
  a.S._merge({ jarvis_cobros_v1: J([{ id: 'a', paid: true }, { id: 'b', paid: false }]) });
  const l = JSON.parse(a.store.jarvis_cobros_v1); assert.equal(l.find((c) => c.id === 'a').paid, true); assert.equal(l.find((c) => c.id === 'b').paid, true);
});
test('las lápidas borran en ambos lados y no se resucitan', { skip: SIN }, () => {
  const { S, store } = env({ jarvis_cobros_v1: J([{ id: 'a' }, { id: 'b' }]) });
  const r = S._merge({ jarvis_cobros_v1: J([{ id: 'a' }, { id: 'b' }, { id: 'c' }]), jarvis_tomb_v1: J({ a: Date.now(), c: Date.now() }) });
  assert.deepEqual(JSON.parse(store.jarvis_cobros_v1).map((c) => c.id), ['b']); assert.equal(r.quitados, 1);
  assert.equal(S._merge({ jarvis_cobros_v1: J([{ id: 'a' }]) }).changed, false);
});
test('las ventas se unen sin duplicarse', { skip: SIN }, () => {
  const s1 = { ts: 1, usd: 40, qty: 1, name: 'x' }, s2 = { ts: 2, usd: 10, qty: 1, name: 'y' };
  const { S, store } = env({ jarvis_hud_state_v1: J({ proSales: [s1], otro: 7 }) });
  const r = S._merge({ jarvis_hud_state_v1: J({ proSales: [s1, s2] }) });
  const h = JSON.parse(store.jarvis_hud_state_v1); assert.equal(h.proSales.length, 2); assert.equal(h.otro, 7); assert.equal(r.ventas, 1);
  assert.equal(S._merge({ jarvis_hud_state_v1: J({ proSales: [s1, s2] }) }).changed, false);
});
