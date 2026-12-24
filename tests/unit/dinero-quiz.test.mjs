import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const w = {}; new Function('window', fs.readFileSync(new URL('../../public/js/largas-dinero.js', import.meta.url), 'utf8'))(w);
test('cada lección de Dinero tiene 5 preguntas', () => {
  for (const l of w.JARVIS_DINERO) { assert.strictEqual(l.quiz.length, 5, l.t); for (const q of l.quiz) assert.strictEqual(new Set(q.slice(1)).size, 3, l.t); }
});
