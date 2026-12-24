/* Voz de Gemini: modelos gratuitos, petición por modelo y decodificación de audio (probado con node --test) */
(function (root) {
  'use strict';
  // Orden: el más nuevo y ligero primero. Todos tienen capa gratuita en la API de Gemini (con llave de un proyecto SIN facturación).
  // gemini-3.1-flash-tts-preview se apaga el 30-ene-2027; gemini-2.5-flash-preview-tts es el último recurso.
  const MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];
  const STYLE = 'Español latino, voz grave, lenta y calmada, como un mayordomo de inteligencia artificial.';
  const EN = 'British English, deep, slow and calm voice, like an AI butler.';
  const is38 = (m) => /^gemini-3\.8-/.test(m);
  // Los modelos 3.8 leen el texto tal cual (verbatim): el estilo va aparte en speech_metadata. Los anteriores aceptan la instrucción en el texto.
  function buildBody(model, text, voice) {
    const en = typeof localStorage !== 'undefined' && localStorage.getItem('jv_idioma') === 'en';
    const estilo = en ? EN : STYLE;
    const part = is38(model) ? { text, speech_metadata: { style: estilo } } : { text: (en ? 'Say in British English with a deep, slow, calm voice: ' : 'Di en español latino, con voz grave, lenta y calmada: ') + text };
    return { contents: [{ role: 'user', parts: [part] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || 'Charon' } } } } };
  }
  // 3.8 devuelve WAV con cabecera RIFF; los anteriores, PCM 16 bits crudo a 24 kHz.
  function decode(b64) {
    const bin = atob(b64), n = bin.length, u8 = new Uint8Array(n); for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    let off = 0, end = n, rate = 24000, ch = 1;
    if (n > 12 && String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) === 'RIFF' && String.fromCharCode(u8[8], u8[9], u8[10], u8[11]) === 'WAVE') {
      const dv = new DataView(u8.buffer); let p = 12, got = false, bits = 16;
      while (p + 8 <= n) {
        const id = String.fromCharCode(u8[p], u8[p + 1], u8[p + 2], u8[p + 3]); let sz = dv.getUint32(p + 4, true);
        if (id === 'fmt ') { ch = dv.getUint16(p + 10, true) || 1; rate = dv.getUint32(p + 12, true) || 24000; bits = dv.getUint16(p + 22, true); }
        else if (id === 'data') { if (bits !== 16) throw new Error('Wav de ' + bits + ' bits no soportado'); off = p + 8; if (sz === 0xFFFFFFFF || off + sz > n) sz = n - off; end = off + sz; got = true; break; }
        p += 8 + sz + (sz & 1);
      }
      if (!got) throw new Error('WAV sin datos');
    }
    const frames = Math.floor((end - off) / (2 * ch)), out = new Float32Array(frames);
    for (let i = 0; i < frames; i++) { const k = off + i * 2 * ch; let v = u8[k] | (u8[k + 1] << 8); if (v & 0x8000) v -= 0x10000; out[i] = v / 32768; }
    out.rate = rate; return out;
  }
  const api = { MODELS, STYLE, buildBody, decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JARVIS_TTS = api;
})(typeof self !== 'undefined' ? self : this);
