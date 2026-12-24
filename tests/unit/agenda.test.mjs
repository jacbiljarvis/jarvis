import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
const A = load('agenda-core.js').JARVIS_AGENDACORE;
const NOW = new Date(2026, 11, 20, 14, 0).getTime(); // dom 20-dic-2026 14:00
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const P = (t) => A.parse(t, NOW);
test('mañana a las 3 de la tarde', () => { const r = P('reunión con Pedro mañana a las 3 de la tarde'); assert.ok(r.ok); assert.equal(r.start, at(21, 15)); assert.equal(r.end, at(21, 16)); assert.equal(r.title, 'Reunión con Pedro'); });
test('hora sin indicar: 3 = tarde, 9 = mañana', () => { assert.equal(P('cita con Ana mañana a las 3').start, at(21, 15)); assert.equal(P('dentista el lunes a las 9').start, at(21, 9)); });
test('hoy y hora ya pasada pasa a mañana; hora futura queda hoy', () => { assert.equal(P('llamar a Juan a las 6 y media').start, at(20, 18, 30)); assert.equal(P('gimnasio a las 5 de la mañana').start, at(21, 5)); });
test('día de la semana, número y mes', () => {
  assert.equal(P('junta el viernes a las 10 de la mañana').start, at(25, 10));
  assert.equal(P('cumpleaños de mamá el 25 de diciembre a las 8 de la noche').start, at(25, 20));
  assert.equal(P('cita el 3 de enero a las 11').start, new Date(2027, 0, 3, 11).getTime());
  assert.equal(P('pago el 28 a las 9 de la mañana').start, at(28, 9));
});
test('rango, duración, recordatorio y relativos', () => {
  const r = P('clase de inglés mañana de 3 a 5 de la tarde'); assert.equal(r.start, at(21, 15)); assert.equal(r.end, at(21, 17));
  const d = P('reunión hoy a las 4 de la tarde por 2 horas'); assert.equal(d.end - d.start, 2 * 3600000);
  assert.equal(P('cita mañana a las 3 avísame 30 minutos antes').remind, 30);
  const e = P('llamada en 2 horas'); assert.equal(e.start, NOW + 2 * 3600000);
  assert.equal(P('visita pasado mañana a las 2 y media pm').start, at(22, 14, 30));
  assert.equal(P('entrega mañana a las 3 menos cuarto').start, at(21, 14, 45));
});
test('faltan datos', () => {
  assert.equal(P('reunión con Pedro').reason, 'fecha');
  const r = P('reunión con Pedro mañana'); assert.equal(r.reason, 'hora'); assert.equal(r.date, at(21, 0));
});
test('qué frases son para agendar (y cuáles no)', () => {
  const W = (t) => A.wantsAdd(A.fold(t));
  for (const t of ['agenda reunión con Pedro mañana a las 3', 'agrega a mi calendario una cita el lunes', 'anota que mañana a las 4 tengo dentista', 'programa una llamada hoy a las 6']) assert.ok(W(t), t);
  for (const t of ['agrega cliente Pedro 88887777', 'anota venta de 100', 'agrega cobro a Pedro 120', 'recuerda que me gusta el café', 'recuérdame tomar agua mañana a las 3', 'hola cómo estás']) assert.ok(!W(t), t);
});
test('consultas y borrar', () => {
  assert.ok(A.wantsList('que tengo hoy')); assert.ok(A.wantsList('que tengo en mi agenda manana')); assert.ok(!A.wantsList('que tengo que hacer')); assert.ok(A.wantsOpen('abre mi calendario'));
  assert.ok(A.wantsDelete('cancela la reunion con pedro')); assert.ok(!A.wantsDelete('borra el cliente pedro'));
});
test('cómo se dice', () => {
  assert.equal(A.spokenTime(at(21, 15)), 'las 3 de la tarde'); assert.equal(A.spokenTime(at(21, 9, 30)), 'las 9 y media de la mañana'); assert.equal(A.spokenTime(at(21, 12)), 'el mediodía');
  assert.equal(A.spokenDay(at(21, 9), NOW), 'mañana'); assert.equal(A.spokenDay(at(25, 9), NOW), 'el viernes'); assert.equal(A.spokenDay(at(30, 9), NOW), 'el 30 de diciembre');
});
