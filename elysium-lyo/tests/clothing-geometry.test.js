import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Float32BufferAttribute } from 'three';
import { buildClothingGeometry } from '../src/elysium/clothing-geometry.js';

test('shell trang phục cắt mép mới, giữ nguyên mesh nguồn và skin weights hợp lệ', () => {
  const base = new BoxGeometry(50, 160, 30).translate(0, 100, 0);
  const count = base.attributes.position.count;
  base.setAttribute('skinIndex', new Float32BufferAttribute(Array.from({ length: count }, () => [0, 1, 0, 0]).flat(), 4));
  base.setAttribute('skinWeight', new Float32BufferAttribute(Array.from({ length: count }, (_, i) => {
    const weight = base.attributes.position.getY(i) / 180;
    return [weight, 1 - weight, 0, 0];
  }).flat(), 4));
  const positions = [...base.attributes.position.array], weights = [...base.attributes.skinWeight.array];
  for (const kind of ['shirt', 'shorts']) {
    const shell = buildClothingGeometry(base, kind);
    assert.ok(shell.attributes.position.count > 0);
    assert.equal(shell.attributes.position.count % 3, 0);
    assert.equal(shell.attributes.lyoCloth.count, shell.attributes.position.count);
    for (const attribute of Object.values(shell.attributes)) assert.ok([...attribute.array].every(Number.isFinite));
    for (let i = 0; i < shell.attributes.skinWeight.count; i++) {
      const sum = [...shell.attributes.skinWeight.array.slice(i * 4, i * 4 + 4)].reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - 1) < 1e-6);
    }
    assert.ok([...shell.attributes.lyoCloth.array].some((v, i) => i % 2 === 1 && v === 1), 'có dải mép vải');
    assert.ok(shell.boundingBox.min.y >= (kind === 'shirt' ? 108 : 58));
    assert.ok(shell.boundingBox.max.y <= (kind === 'shirt' ? 165 : 113));
  }
  assert.deepEqual([...base.attributes.position.array], positions);
  assert.deepEqual([...base.attributes.skinWeight.array], weights);
});
