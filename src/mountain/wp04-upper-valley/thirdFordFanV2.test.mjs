import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {
  bakeFanCover, coverAttribute, fanDelta, fanSection, verifyFanV2
} from './thirdFordFanV2.mjs';

const name = 'Valley_right_graded_banks_and_main_road_bed_1';
const before = (x, z) => ({name, y: 100 - .45 * (x + 382) + .025 * (z - 4314)});
function fitted(x, z) {
  const dy = fanDelta(x, z);
  return {
    name, y: before(x, z).y + dy,
    cover: dy > 0 ? Math.min(1, dy / 2.6) : Math.max(-1, dy / 1.15)
  };
}

test('signed fan passes on a descending, cross-sloped bank and fades at its limits', () => {
  assert.equal(verifyFanV2(before, fitted, name).length, 9);
  for (const t of [0, .2, .5, .8, 1]) {
    const {x, z, width} = fanSection(t);
    assert.equal(fanDelta(x, z - width - .001), 0);
    assert.equal(fanDelta(x, z + width + .001), 0);
    if (t === 0 || t === 1) assert.equal(fanDelta(x, z), 0);
  }
});

test('rejects uniform fill, pigment alone, absent pigment and an occluding surface', () => {
  for (const bad of [
    (x,z) => ({...fitted(x,z), y: before(x,z).y + 2}),
    (x,z) => ({...fitted(x,z), y: before(x,z).y}),
    (x,z) => ({...fitted(x,z), cover: 0}),
    (x,z) => ({...fitted(x,z), name: 'other-bank'}),
    (x,z) => ({...fitted(x,z), y: NaN})
  ]) assert.throws(() => verifyFanV2(before, bad, name));
});

test('rejects one interrupted reach even when the other eight sections fit', () => {
  const {x: middle} = fanSection(.5);
  assert.throws(() => verifyFanV2(before, (x,z) => {
    const h = fitted(x,z);
    return Math.abs(x - middle) < .01 ? {...h, cover: 0} : h;
  }, name));
});

test('rejects a fitted swale draining uphill despite correct local cut and fill', () => {
  const uphill = (x,z) => ({...before(x,z), y: before(x,z).y + 1.4 * (x + 382)});
  assert.throws(() => verifyFanV2(uphill, (x,z) => ({
    ...fitted(x,z), y: uphill(x,z).y + fanDelta(x,z)
  }), name), /uphill|net fall/);
});

test('a long protected triangle keeps all corners unpainted and must survive intact', () => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([
    -374, 2, 4293, -368, 2, 4293, -371, 2, 4300
  ], 3));
  g.setIndex([0, 1, 2]);
  const mesh = new T.Mesh(g);
  mesh.name = name;
  const box = (...p) => [
    Math.min(...p.map(v => v.x)), Math.min(...p.map(v => v.z)),
    Math.max(...p.map(v => v.x)), Math.max(...p.map(v => v.z))
  ];
  // Guard lies between vertices. A vertex-only containment test misses it.
  const locked = (...p) => {
    const [x0,z0,x1,z1] = box(...p);
    return x0 <= -371 && x1 >= -371 && z0 <= 4296 && z1 >= 4296;
  };
  const ground = () => ({name, y: 0});
  const control = g.clone();
  bakeFanCover(T, mesh, control, ground, () => false, box);
  assert.ok(control.getAttribute(coverAttribute).array.some(v => v > 0));

  const kept = g.clone();
  bakeFanCover(T, mesh, kept, ground, locked, box);
  assert.deepEqual([...kept.getAttribute(coverAttribute).array], [0,0,0]);

  const changed = g.clone();
  changed.getAttribute('position').setY(0, 2.25);
  assert.throws(() => bakeFanCover(T, mesh, changed, ground, locked, box),
    /protected native triangle/);
});
