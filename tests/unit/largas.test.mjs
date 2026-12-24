import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const window = {}, lee = (f) => fs.readFileSync(new URL('../../public/js/' + f, import.meta.url), 'utf8');
new Function('window', lee('largas-prog2.js'))(window);
new Function('window', lee('largas-prog3.js'))(window);
new Function('window', lee('largas-prog4.js'))(window);
new Function('window', lee('largas-ingles.js'))(window);
new Function('window', lee('largas.js'))(window);
test('cada lección larga tiene el formato completo', () => {
  const L = window.JARVIS_LARGAS_DATOS; assert.strictEqual(L.length, 30); assert.strictEqual(new Set(L.map((l) => l.t)).size, 30); assert.strictEqual(L.filter((l) => l.c === 'Programación').length, 30);
  for (const l of L) { assert.ok(l.teoria.length >= 3, l.t); assert.strictEqual(l.ej.length, 5, l.t); assert.strictEqual(l.err.length, 3, l.t); assert.strictEqual(l.quiz.length, 5, l.t); for (const q of l.quiz) assert.strictEqual(new Set(q.slice(1)).size, 3, l.t + q[0]); }
});
test('cada lección de Programación trae su inglés', () => {
  assert.strictEqual(window.JARVIS_INGLES.length, 30);
  for (const l of window.JARVIS_LARGAS_DATOS.filter((x) => x.c === 'Programación')) { assert.strictEqual(l.en.palabras.length, 3, l.t); for (const w of l.en.palabras) assert.strictEqual(w.length, 3, l.t); assert.ok(l.en.codigo, l.t); assert.strictEqual(l.en.frase.length, 2, l.t); }
});
