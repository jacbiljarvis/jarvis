import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
const T0 = new Date(2026, 11, 20, 10, 0).getTime();
globalThis.JARVIS_BRIEF = { voice: () => null, build: () => ({ items: [{ tag: 'EJERCICIO', pri: 5, say: 'Toca tu ejercicio.' }] }) };
globalThis.JARVIS_AGENDA = { onDay: (t) => [{ title: 'Reunión con Pedro', start: t + 20 * 60000, end: t + 80 * 60000 }] };
globalThis.JARVIS_CRM = { due: () => [{ name: 'Ana Pérez' }, { name: 'Luis' }] };
await import('../../public/js/plan.js');
const P = globalThis.JARVIS_PLAN;
test('lo más urgente va primero', () => { const c = P.cands(T0); assert.equal(c[0].tag, 'AGENDA'); assert.match(c[0].say, /empieza en 20 minutos/); assert.ok(!c.some((x) => x.tag === 'CLIENTES')); });
test('voz: ¿qué hago ahora?', () => { const r = globalThis.JARVIS_BRIEF.voice('que hago ahora'); assert.match(r.say, /^Ahora: Reunión con Pedro empieza en/); assert.match(r.say, /Después:/); });
test('clientes solo en horario de trabajo', () => { assert.ok(!P.cands(new Date(2026, 11, 20, 22, 0).getTime()).some((x) => x.tag === 'CLIENTES')); });
test('clima y dólar se leen bien', () => {
  assert.match(P._fmtWeather({ current: { temperature_2m: 24.4, weather_code: 2 }, daily: { temperature_2m_max: [28.2], temperature_2m_min: [19.1], precipitation_probability_max: [60] } }), /24 grados en Matagalpa, parcialmente nublado.*28.*19.*60 por ciento/);
});
