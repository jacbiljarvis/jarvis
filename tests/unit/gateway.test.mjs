import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
import fs from 'node:fs';
const SIN = !fs.existsSync(new URL('../../public/js/gateway.js', import.meta.url)) && 'falta public/js/gateway.js';

// Entorno falso: servidor "dormido" que contesta con la página de espera de Render hasta que despierta.
function env({ asleepFor = 2, online = true } = {}) {
  const store = { jarvis_gw_v1: JSON.stringify({ url: 'https://mi-jarvis.test', token: 'frase-larga-de-prueba' }) };
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, key: (i) => Object.keys(store)[i], get length() { return Object.keys(store).length; } };
  const calls = { health: 0, gemini: 0 };
  const html = () => ({ ok: false, status: 503, headers: { get: () => 'text/html' }, json: async () => { throw new Error('no json'); }, text: async () => '<html>despertando</html>' });
  const json = (status, body) => ({ ok: status < 400, status, headers: { get: () => 'application/json' }, json: async () => body });
  const net = async (url) => {
    if (/\/api\/health$/.test(url)) { calls.health++; return asleepFor > 0 && calls.health <= asleepFor ? html() : json(200, { ok: true, up: 3 }); }
    if (/\/api\/gemini\//.test(url)) { calls.gemini++; return asleepFor > 0 && asleepFor > 0 && calls.health <= asleepFor ? html() : json(200, { candidates: [{ content: { parts: [{ text: 'hola' }] } }] }); }
    throw new Error('url inesperada ' + url);
  };
  const win = { fetch: net, Capacitor: null };
  const doc = { hidden: true, readyState: 'complete', addEventListener() {}, getElementById: () => null, createElement: () => ({ setAttribute() {}, remove() {} }), body: { appendChild() {} } };
  load('gateway.js', {
    window: win, localStorage: ls, document: doc, navigator: { onLine: online }, Headers, URL, URLSearchParams, AbortController, DOMException,
    setTimeout: (f, ms) => (ms >= 10000 ? 0 : setTimeout(f, Math.min(ms, 3))), clearTimeout, setInterval() {},
  });
  return { win, calls, store };
}
const GEM = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=x';

test('servidor dormido: despierta, espera y repite la petición sin fallar', { skip: SIN }, async () => {
  const { win, calls } = env({ asleepFor: 3 });
  const r = await win.fetch(GEM, { method: 'POST', body: '{}' });
  assert.equal(r.status, 200); assert.equal((await r.json()).candidates[0].content.parts[0].text, 'hola');
  assert.ok(calls.health >= 4, 'comprobó la salud hasta que despertó'); assert.equal(calls.gemini, 2, 'primer intento dormido + un reintento');
});

test('servidor despierto: no hace nada extra', { skip: SIN }, async () => {
  const { win, calls } = env({ asleepFor: 0 });
  const r = await win.fetch(GEM, { method: 'POST', body: '{}' });
  assert.equal(r.status, 200); assert.equal(calls.gemini, 1); assert.equal(calls.health, 0);
});

test('sin internet no espera 90 s: falla de inmediato', { skip: SIN }, async () => {
  const { win, calls } = env({ asleepFor: 99, online: false });
  const r = await win.fetch(GEM, { method: 'POST', body: '{}' });
  assert.equal(r.status, 503); assert.equal(calls.health, 0);
});

test('un 503 JSON de Gemini (sobrecarga) no se confunde con servidor dormido', { skip: SIN }, async () => {
  const { win, calls } = env({ asleepFor: 0 });
  const n = { c: 0 };
  win.fetch = async (u) => { n.c++; return { ok: false, status: 503, headers: { get: () => 'application/json' }, json: async () => ({ error: { message: 'overloaded' } }) }; };
  // el wrapper ya está instalado sobre el fetch original; se vuelve a probar con guarded directo
  const g = win.JARVIS_GW._test.guarded;
  const r = await g(async () => ({ ok: false, status: 503, headers: { get: () => 'application/json' } }), { body: '{}' });
  assert.equal(r.status, 503); assert.equal(calls.health, 0);
});

test('cuerpos que no son texto (streams) no se repiten: no se pueden reenviar', { skip: SIN }, async () => {
  const { win, calls } = env({ asleepFor: 99 });
  const r = await win.JARVIS_GW._test.guarded(async () => ({ ok: false, status: 502, headers: { get: () => 'text/html' } }), { body: new Uint8Array(2) });
  assert.equal(r.status, 502); assert.equal(calls.health, 0);
});

test('sin servidor configurado, el puente queda apagado', () => {
  const win = { fetch: async () => ({}) };
  load('gateway.js', { window: win, localStorage: { getItem: () => null }, navigator: { onLine: true } });
  assert.equal(win.JARVIS_GW.on(), false);
});
test('el estado informa la fecha del último respaldo', () => {
  const win = { fetch: async () => ({}) };
  load('gateway.js', { window: win, localStorage: { getItem: (k) => (k === 'jv_sync_at' ? '123' : null) }, navigator: { onLine: true } });
  assert.equal(win.JARVIS_GW.status().cloud.at, 123);
});
