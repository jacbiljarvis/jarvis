import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const window = {}; new Function('window', fs.readFileSync(new URL('../../public/js/monto.js', import.meta.url), 'utf8'))(window);
test('montos con miles', () => { for (const t of ['1,500', '1.500', '1 500', 'C$ 1,500.00', '1500']) assert.strictEqual(window.limpiarMonto(t), 1500, t); });
test('monto inválido o vacío', () => { for (const t of ['abc', '', '0', '-5', '1,5,0']) assert.strictEqual(window.limpiarMonto(t), null, t); });
