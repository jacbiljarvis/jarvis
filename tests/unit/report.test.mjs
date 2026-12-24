import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
const R = load('report-core.js').JARVIS_REPORT_CORE;
const D = 864e5, now = new Date(2026, 11, 20, 12).getTime();       // domingo 20 dic 2026
const mon = R.weekStart(now);
test('la semana empieza el lunes', () => { assert.equal(new Date(mon).getDay(), 1); assert.equal(new Date(mon).getDate(), 14); });
test('suma ventas de la semana, compara con la anterior y proyecta el mes', () => {
  const r = R.build({ now, goalUsd: 500, sales: [{ ts: mon + D + 3600e3, usd: 120 }, { ts: mon + 2 * D, usd: 80 }, { ts: mon - 2 * D, usd: 100 }] });
  assert.equal(r.weekUsd, 200); assert.equal(r.weekCount, 2); assert.equal(r.prevUsd, 100); assert.equal(r.deltaPct, 100);
  assert.equal(r.bestDay.name, 'martes'); assert.equal(r.goalPct, 60); assert.equal(r.projection, Math.round(300 / 20 * 31)); assert.equal(r.onTrack, false);
});
test('cobros pendientes, atrasados y clientes sin contactar', () => {
  const r = R.build({ now, goalUsd: 0, sales: [], cobros: [{ usd: 50, paid: false, due: '2026-12-10' }, { usd: 30, paid: false, due: '2027-01-05' }, { usd: 40, paid: true, paidAt: mon + D }],
    clientes: [{ name: 'Ana Gomez', stage: 'nuevo', last: 0, born: mon + D }, { name: 'Luis', stage: 'cliente', last: 0, born: 0 }, { name: 'Pedro', stage: 'nuevo', last: now - D, born: 0 }] });
  assert.equal(r.pendingUsd, 80); assert.equal(r.overdueCount, 1); assert.equal(r.overdueUsd, 50); assert.equal(r.paidWeekUsd, 40);
  assert.equal(r.newClients, 1); assert.equal(r.sinContacto, 1); assert.deepEqual(r.sinContactoNames, ['Ana']);
});
test('sin datos no inventa nada', () => { const r = R.build({ now }); assert.equal(r.weekUsd, 0); assert.equal(r.deltaPct, null); assert.equal(r.bestDay, null); assert.match(r.say, /no registró ventas/); });
