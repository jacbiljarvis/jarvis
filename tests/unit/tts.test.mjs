import { test } from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
const T = load('tts-core.js').JARVIS_TTS;
const b64 = (u8) => Buffer.from(u8).toString('base64');
const pcm = (...v) => { const b = new Uint8Array(v.length * 2); v.forEach((x, i) => { b[2 * i] = x & 255; b[2 * i + 1] = (x >> 8) & 255; }); return b; };
function wav(samples, { rate = 24000, ch = 1, extra = false, sizeFF = false } = {}) {
  const data = pcm(...samples), fmt = new Uint8Array(16), dv = new DataView(fmt.buffer); dv.setUint16(0, 1, true); dv.setUint16(2, ch, true); dv.setUint32(4, rate, true); dv.setUint32(8, rate * 2 * ch, true); dv.setUint16(12, 2 * ch, true); dv.setUint16(14, 16, true);
  const ck = (id, body) => { const h = new Uint8Array(8); [...id].forEach((c, i) => { h[i] = c.charCodeAt(0); }); new DataView(h.buffer).setUint32(4, body.length, true); return [...h, ...body]; };
  const parts = [...ck('fmt ', fmt), ...(extra ? ck('LIST', new Uint8Array([1, 2, 3, 4])) : []), ...ck('data', data)];
  if (sizeFF) { const i = parts.length - data.length - 4; parts[i] = parts[i + 1] = parts[i + 2] = parts[i + 3] = 255; }
  const head = new Uint8Array(12); [...'RIFF'].forEach((c, i) => { head[i] = c.charCodeAt(0); }); [...'WAVE'].forEach((c, i) => { head[8 + i] = c.charCodeAt(0); }); new DataView(head.buffer).setUint32(4, parts.length + 4, true);
  return new Uint8Array([...head, ...parts]);
}
test('todos los modelos de la lista son gratuitos y el que cierra el 30-ene-2027 no va primero', () => { assert.equal(T.MODELS[0], 'gemini-3.8-flash-lite-tts'); assert.ok(T.MODELS.includes('gemini-3.8-flash-tts')); assert.notEqual(T.MODELS[0], 'gemini-3.1-flash-tts-preview'); });
test('3.8 recibe el texto sin instrucciones (si no, las leería en voz alta) y el estilo en speech_metadata', () => {
  const p = T.buildBody('gemini-3.8-flash-lite-tts', 'Buenos días, Señor.', 'Charon').contents[0].parts[0];
  assert.equal(p.text, 'Buenos días, Señor.'); assert.match(p.speech_metadata.style, /grave/);
});
test('los modelos anteriores llevan la instrucción dentro del texto', () => {
  const p = T.buildBody('gemini-3.1-flash-tts-preview', 'Hola', 'Charon').contents[0].parts[0]; assert.match(p.text, /^Di en español latino.*: Hola$/); assert.equal(p.speech_metadata, undefined);
});
test('PCM crudo a 24 kHz', () => { const o = T.decode(b64(pcm(0, 16384, -16384, 32767))); assert.equal(o.length, 4); assert.equal(o.rate, 24000); assert.equal(o[1], 0.5); assert.equal(o[2], -0.5); });
test('WAV con cabecera: se quita y se respeta la frecuencia', () => { const o = T.decode(b64(wav([0, 16384, -16384], { rate: 22050 }))); assert.equal(o.length, 3); assert.equal(o.rate, 22050); assert.equal(o[1], 0.5); });
test('WAV con bloque extra antes de los datos y tamaño desconocido', () => { const o = T.decode(b64(wav([100, 200], { extra: true, sizeFF: true }))); assert.equal(o.length, 2); assert.ok(Math.abs(o[0] - 100 / 32768) < 1e-9); });
test('WAV estéreo toma el canal izquierdo', () => { const o = T.decode(b64(wav([8192, 0, 16384, 0], { ch: 2 }))); assert.equal(o.length, 2); assert.equal(o[0], 0.25); assert.equal(o[1], 0.5); });
test('WAV dañado lanza error en vez de sonar mal', () => { const bad = wav([1, 2]); bad[bad.length - 6] = 0; assert.doesNotThrow(() => T.decode(b64(bad))); assert.throws(() => T.decode(b64(new Uint8Array([...'RIFFxxxxWAVEabcd'].map((c) => c.charCodeAt(0))))), /sin datos/); });
