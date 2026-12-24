/* Bloqueo con PIN: derivación de clave y espere tras fallos (lógica pura, probada con node --test) */
(function (root) {
  'use strict';
  const subtle = () => (root.crypto && root.crypto.subtle) || null;
  const b64 = (u8) => { let s = ''; u8.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const validPin = (p) => /^\d{4,8}$/.test(String(p || ''));
  async function derive(pin, saltB64, iters) {
    const S = subtle(); if (!S) throw new Error('Este navegador no permite el bloqueo (necesita https).');
    const key = await S.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
    const bits = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: iters || 120000 }, key, 256);
    return b64(new Uint8Array(bits));
  }
  async function create(pin) { const salt = b64(root.crypto.getRandomValues(new Uint8Array(16))); return { salt, iters: 120000, hash: await derive(pin, salt, 120000) }; }
  async function verify(pin, rec) { if (!rec || !rec.hash) return false; const h = await derive(pin, rec.salt, rec.iters); if (h.length !== rec.hash.length) return false; let d = 0; for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ rec.hash.charCodeAt(i); return d === 0; }
  // espera tras fallos: al 3.er fallo 1 min, luego 2, 4 … máximo 15 min
  const waitMs = (fails) => (fails < 3 ? 0 : Math.min(60000 * Math.pow(2, fails - 3), 15 * 60000));
  const api = { validPin, create, verify, waitMs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JARVIS_LOCKCORE = api;
})(typeof self !== 'undefined' ? self : this);
