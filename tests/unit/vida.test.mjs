import test from 'node:test';
import assert from 'node:assert/strict';
import '../../public/js/vida-resumen.js';
const { resumen, dia } = globalThis.JARVIS_VIDA;
const ahora = new Date(2026, 11, 22, 20, 0).getTime();
const ms = (d) => new Date(2026, 11, d, 12).getTime();

test('vida: sin datos queda vacía', () => {
  const r = resumen(null, undefined, ahora);
  assert.equal(r.vacio, true);
  assert.equal(r.periodo.mes.total, 0);
});
test('vida: usa la fecha local de noche', () => {
  assert.equal(dia(new Date(ahora)), '2026-12-22');
});
test('vida: separa día, semana y mes', () => {
  const t = [22, 18, 2].map((d) => ({ t: 'x' + d, d: 1, f: ms(d) }));
  const r = resumen(t, [{ t: 'leer', days: ['2026-12-22', '2026-12-17', '2026-11-30'] }], ahora);
  assert.deepEqual(['dia', 'semana', 'mes'].map((k) => r.periodo[k].total), [2, 4, 5]);
});
test('vida: pendientes e historial ordenado', () => {
  const r = resumen([{ t: 'pagar luz', d: 0 }], [{ t: 'agua', days: ['2026-12-01', '2026-12-20'] }], ahora);
  assert.equal(r.pendientes.length, 1);
  assert.deepEqual(r.eventos.map((e) => e.fecha), ['2026-12-20', '2026-12-01', '']);
});
