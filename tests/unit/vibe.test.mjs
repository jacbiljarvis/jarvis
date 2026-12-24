import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const w = {}; new Function('window', fs.readFileSync(new URL('../../public/js/largas-vibe.js', import.meta.url), 'utf8'))(w);
test('las 30 lecciones con IA están completas', () => {
  assert.strictEqual(w.JARVIS_VIBE.length, 30);
  for (const l of w.JARVIS_VIBE) { assert.ok(l.teoria.length >= 2 && l.ej.length >= 2 && l.err.length >= 2 && l.quiz.length >= 3, l.t); for (const q of l.quiz) assert.strictEqual(new Set(q.slice(1)).size, q.length - 1, l.t); }
});
