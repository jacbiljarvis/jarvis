import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
function env() {
  const win = {}; const doc = { getElementById: () => null, createElement: () => ({ addEventListener() {}, setAttribute() {}, insertAdjacentElement() {} }), body: { appendChild() {}, classList: { add() {}, remove() {} } } };
  load('salud.js', { window: win, document: doc, localStorage: { getItem: () => null, setItem() {} }, navigator: { onLine: true, userAgent: 'x' }, setInterval: () => 0, clearInterval() {}, setTimeout, clearTimeout, Promise });
  return win.JARVIS_SALUD;
}
const gw = (o = {}) => ({ on: () => true, health: async () => o.awake !== false, wake: async () => o.wakes !== false, status: () => ({ cloud: o.cloud || { at: Date.now() - 3600e3 } }) });
const by = (l, id) => l.find((r) => r.id === id);

test('todo bien: servidor despierto, Gemini y Drive en orden', async () => {
  const S = env();
  const l = await S._checks({ gw: gw(), nav: { onLine: true }, ask: async () => ({ ok: true }) });
  assert.equal(by(l, 'srv').s, 'ok'); assert.equal(by(l, 'gem').s, 'ok'); assert.equal(by(l, 'bk').s, 'ok');
  assert.equal(S._summary(l).bad, 0);
});
test('servidor dormido pero despierta: aviso, no falla', async () => {
  const S = env(); const l = await S._checks({ gw: gw({ awake: false, wakes: true }), nav: { onLine: true }, ask: async () => ({ ok: true }) });
  assert.equal(by(l, 'srv').s, 'warn'); assert.match(by(l, 'srv').d, /dormido/);
});
test('servidor que no despierta: falla y no gasta una pregunta de Gemini', async () => {
  const S = env(); let asked = 0;
  const l = await S._checks({ gw: gw({ awake: false, wakes: false }), nav: { onLine: true }, ask: async () => { asked++; return { ok: true }; } });
  assert.equal(by(l, 'srv').s, 'bad'); assert.equal(asked, 0); assert.equal(by(l, 'gem'), undefined);
});
test('Gemini rechazado por el servidor se marca como falla con el motivo', async () => {
  const S = env(); const l = await S._checks({ gw: gw(), nav: { onLine: true }, ask: async () => ({ err: 'quota' }) });
  assert.equal(by(l, 'gem').s, 'bad'); assert.match(by(l, 'gem').d, /quota/);
});
test('en navegador explica lo que solo existe en el APK; informe legible', async () => {
  const S = env(); const l = await S._checks({ gw: null, nav: { onLine: true }, ask: async () => ({}) });
  assert.equal(by(l, 'apk').s, 'na'); assert.equal(by(l, 'srv').s, 'warn');
  const txt = S._report(l, { at: Date.now(), ua: 'SM-A155F', native: false });
  assert.match(txt, /Equipo: SM-A155F/); assert.match(txt, /Servidor/);
});

test('APK: batería, alarmas exactas y permisos sin conceder salen como falla con su botón de arreglo', async () => {
  const win = { Capacitor: { isNativePlatform: () => true } };
  load('salud.js', { window: win, document: { getElementById: () => null, createElement: () => ({ addEventListener() {}, setAttribute() {}, insertAdjacentElement() {} }), body: {} }, localStorage: { getItem: () => null, setItem() {} }, navigator: { onLine: true, userAgent: 'x' }, setInterval: () => 0, clearInterval() {}, setTimeout, clearTimeout, Promise });
  let asked = '';
  const ln = { checkPermissions: async () => ({ display: 'denied' }), requestPermissions: async () => { asked += 'perm,'; }, checkExactNotificationSetting: async () => ({ exact_alarm: 'denied' }), changeExactNotificationSetting: async () => { asked += 'exact,'; }, getPending: async () => ({ notifications: [] }) };
  const listener = { status: async () => ({ mic: true, recognizer: true, battery: false, running: false }), requestBatteryExemption: async () => { asked += 'bat,'; } };
  const l = await win.JARVIS_SALUD._checks({ gw: null, ln, listener, phone: { status: async () => ({ notifAccess: false }) }, nav: { onLine: true } });
  for (const id of ['not', 'exa', 'bat']) { assert.equal(by(l, id).s, 'bad', id); await by(l, id).fix.do(); }
  assert.equal(asked, 'perm,exact,bat,'); assert.equal(by(l, 'mic').s, 'ok'); assert.equal(by(l, 'pen').s, 'warn');
  assert.equal(win.JARVIS_SALUD._summary(l).verdict, 'FALLA');
});
