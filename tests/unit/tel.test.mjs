import test from 'node:test'; import assert from 'node:assert/strict';
import { load } from './load.mjs';
const T = load('tel-core.js').JARVIS_TELCORE;

test('entiende consultas del teléfono', () => {
  assert.equal(T.intent('¿Tengo correos nuevos?').t, 'correo');
  assert.equal(T.intent('revisa mi gmail').t, 'correo');
  assert.equal(T.intent('lee mis mensajes de WhatsApp').t, 'mensaje');
  assert.equal(T.intent('quién me escribió por whatsapp').t, 'mensaje');
  assert.equal(T.intent('qué notificaciones tengo').t, 'notif');
  assert.equal(T.intent('tengo notificaciones').t, 'notif');
  assert.equal(T.intent('sincroniza mi calendario de Google').t, 'sync');
  assert.equal(T.intent('borra las notificaciones').t, 'clear');
  assert.equal(T.intent('abre el acceso al teléfono').t, 'panel');
});
test('NO se roba frases de escribir/enviar', () => {
  ['envía un correo a Pedro', 'escríbele un mensaje a Ana', 'redacta un correo para el cliente', 'qué mensaje le mando a Luis', 'genera una plantilla de mensaje', 'tengo que mandar un correo', 'agenda reunión con Pedro mañana', 'dame el parte del día', 'cuánto vendí hoy'].forEach((f) => assert.equal(T.intent(f), null, f));
});
test('resumen de correos', () => {
  const r = T.summarize([{ title: 'Juan Pérez', text: 'Cotización tienda web' }, { title: 'Banco', text: 'Estado de cuenta' }], 'correo', 'Señor');
  assert.match(r, /^Tiene 2 correos nuevos(, Señor)?\. de Juan Pérez: Cotización tienda web\. de Banco: Estado de cuenta\.$/);
  assert.match(T.summarize([], 'correo', 'Señor'), /No tiene correos nuevos/);
});
test('resumen de mensajes cuenta cada mensaje', () => {
  const r = T.summarize([{ title: 'Ana', text: 'Cuánto cuesta?', n: 3 }, { title: 'Luis', text: 'ok', n: 1 }], 'mensaje', 'Señor');
  assert.match(r, /4 mensajes sin leer en 2 chats/); assert.match(r, /Ana, 3 mensajes: Cuánto cuesta\?/);
});
test('resumen general agrupa por app', () => {
  const r = T.summarize([{ app: 'WhatsApp' }, { app: 'WhatsApp' }, { app: 'Gmail' }], 'notif', 'Señor');
  assert.match(r, /3 notificaciones, Señor: 2 de WhatsApp, 1 de Gmail/);
});
test('hace cuánto', () => { const n = 1e12; assert.equal(T.ago(n - 30000, n), 'hace un momento'); assert.equal(T.ago(n - 25 * 60000, n), 'hace 25 minutos'); assert.equal(T.ago(n - 3 * 3600000, n), 'hace 3 horas'); });
test('calendario: importa, actualiza y quita sin tocar lo tuyo', () => {
  const H = 3600000, t0 = new Date(2026, 11, 21, 9, 0).getTime(), from = t0 - 9 * H, to = from + 30 * 864e5;
  const mine = { id: 'ev1', title: 'Dentista', start: t0 + 5 * H, end: t0 + 6 * H, remind: 10 };
  let r = T.mergeAgenda([mine], [{ id: 7, title: 'Reunión', start: t0, end: t0 + H, place: 'Oficina', calendar: 'Trabajo' }, { id: 8, title: 'Dentista', start: t0 + 5 * H, end: t0 + 6 * H }], from, to, 1);
  assert.equal(r.list.length, 2, 'el dentista duplicado no se importa'); assert.equal(r.added, 1);
  const imp = r.list.find((x) => x.src === 'tel'); assert.equal(imp.id, 'tel:7:' + t0); assert.match(imp.note, /Oficina.*Trabajo/);
  imp.remind = 30;                                             // el usuario cambia el aviso
  r = T.mergeAgenda(r.list, [{ id: 7, title: 'Reunión con Pedro', start: t0, end: t0 + H }], from, to, 2);
  assert.equal(r.list.find((x) => x.src === 'tel').title, 'Reunión con Pedro'); assert.equal(r.list.find((x) => x.src === 'tel').remind, 30); assert.equal(r.added, 0);
  r = T.mergeAgenda(r.list, [], from, to, 3);                  // lo borraron en Google
  assert.equal(r.list.length, 1); assert.equal(r.list[0].id, 'ev1');
});
