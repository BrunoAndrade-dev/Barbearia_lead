import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filtroDeEmbalo } from '../lib/passos.ts';
const conta = (deltas, passo = 16) => { const f = filtroDeEmbalo(); return deltas.map((d, i) => f(d, 1000 + i * passo)).map((n, i) => (n ? i : -1)).filter((i) => i >= 0); };
test('embalo do touchpad não conta como gesto novo depois do pico', () => {
  const subida = [2, 8, 30, 70, 110], queda = Array.from({ length: 60 }, (_, i) => Math.max(1, Math.round(108 * .93 ** i)));
  assert.ok(conta([...subida, ...queda]).every((i) => i < subida.length));
});
test('cada clique da rodinha conta, mesmo rápido', () => assert.equal(conta([120, 120, 120], 60).length, 3));
test('pausa ou troca de sentido é gesto novo', () => {
  assert.deepEqual(conta([40, 30], 300), [0, 1]);
  assert.deepEqual(conta([40, -30]), [0, 1]);
});
